"""Final art-only build entry for the Gon V03 production candidate.

Requires the preserved V03 blend and the Tripo API v2.0 smart-retopology GLB.
Builds a fresh editable blend without touching the game runtime or atlas code.
"""
from pathlib import Path
import json
import math
import sys
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[4]
BASE = ROOT / "character/production/gon"
sys.path.insert(0, str(BASE / "scripts"))
from build_production import (HEIGHT, FPS, SOURCE_PATH, SOURCE_SHA256, prepare_source, collection,
    make_rig, make_actions, make_bake_mesh, studio_setup, mesh_stats, activate)

V = Vector


def landmarks():
    result = {}
    for suffix, sign in (("L", -1), ("R", 1)):
        shoulder = V((sign * 0.150, 0.012, 0.970))
        elbow = V((sign * 0.218, 0.010, 0.885))
        wrist = V((sign * 0.263, -0.002, 0.825))
        palm = V((sign * 0.277, -0.008, 0.790))
        fingers = {}
        for finger, across, length in (("index", -0.030, 0.043), ("middle", -0.010, 0.050),
                                       ("ring", 0.010, 0.046), ("little", 0.030, 0.036)):
            base = palm + V((sign * across, -0.002, 0.002))
            axis = V((sign * 0.10, -0.05, -1)).normalized()
            fingers[finger] = [base, base + axis * length * 0.40,
                               base + axis * length * 0.73, base + axis * length]
        thumb_base = wrist.lerp(palm, 0.65) + V((-sign * 0.032, -0.010, 0.005))
        thumb_axis = V((-sign * 0.65, -0.20, -0.73)).normalized()
        fingers["thumb"] = [thumb_base, thumb_base + thumb_axis * 0.020,
                            thumb_base + thumb_axis * 0.039]
        result[suffix] = dict(shoulder=shoulder, elbow=elbow, wrist=wrist, palm=palm,
            hip=V((sign * 0.083, 0.012, 0.735)), knee=V((sign * 0.098, -0.018, 0.385)),
            ankle=V((sign * 0.155, 0.018, 0.145)), fingers=fingers)
    return result


def joint_support_cuts(obj, rig):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    joints = ["upper_arm.L", "upper_arm.R", "forearm.L", "forearm.R", "hand.L", "hand.R",
              "thigh.L", "thigh.R", "shin.L", "shin.R", "foot.L", "foot.R"]
    cut_edges = 0
    for name in joints:
        bone = rig.data.bones[name]
        axis = (bone.tail_local - bone.head_local).normalized()
        for offset in (-0.012, 0.012):
            result = bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
                dist=0.00001, plane_co=bone.head_local + axis * offset, plane_no=axis,
                clear_inner=False, clear_outer=False)
            cut_edges += sum(isinstance(item, bmesh.types.BMEdge) for item in result.get("geom_cut", []))
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(obj.data)
    bm.free()
    return cut_edges


def nearest_bone(point, rig):
    best_name, best_distance = None, float("inf")
    for bone in rig.data.bones:
        if not bone.use_deform or bone.name == "Root":
            continue
        a, b = bone.head_local, bone.tail_local
        axis = b - a
        t = max(0.0, min(1.0, (point - a).dot(axis) / max(axis.length_squared, 1e-12)))
        distance = (point - (a + axis * t)).length
        if distance < best_distance:
            best_name, best_distance = bone.name, distance
    return best_name


def analytic_weights(point, rig, candidates=None, offset=0.012):
    distances = []
    allowed = set(candidates) if candidates is not None else None
    for bone in rig.data.bones:
        if not bone.use_deform or bone.name == "Root":
            continue
        if allowed is not None and bone.name not in allowed:
            continue
        a, b = bone.head_local, bone.tail_local
        axis = b - a
        t = max(0.0, min(1.0, (point - a).dot(axis) / max(axis.length_squared, 1e-12)))
        distance = (point - (a + axis * t)).length
        weight = 1.0 / ((distance + offset) ** 4)
        distances.append((bone.name, weight))
    distances.sort(key=lambda item: item[1], reverse=True)
    return distances[:4]


def normalize_weights(obj, rig):
    repaired = 0
    max_influences = 0
    groups = {group.index: group.name for group in obj.vertex_groups}
    for vertex in obj.data.vertices:
        values = sorted(((groups[item.group], item.weight) for item in vertex.groups if item.weight > 0),
                        key=lambda item: item[1], reverse=True)[:4]
        if not values:
            values = analytic_weights(vertex.co, rig)
            repaired += 1
        total = sum(weight for _, weight in values)
        for name, weight in values:
            obj.vertex_groups[name].add([vertex.index], weight / total, "REPLACE")
        for item in vertex.groups:
            if groups[item.group] not in dict(values):
                obj.vertex_groups[groups[item.group]].add([vertex.index], 0.0, "REPLACE")
        max_influences = max(max_influences, len(values))
    return repaired, max_influences


def smooth_gate(value, start, end):
    t = max(0.0, min(1.0, (value - start) / (end - start)))
    return t * t * (3.0 - 2.0 * t)


def continuous_anatomical_weights(point, rig):
    """Continuous inverse-distance field with smooth anatomical attenuation.

    Every bone is evaluated for every vertex before the four-influence cap.
    Spatial gates are continuous, so adjacent support-cut vertices cannot be
    assigned to unrelated chains merely because they cross a zoning threshold.
    """
    side = "L" if point.x < 0 else "R"
    opposite = ".R" if side == "L" else ".L"
    fingers = {"thumb", "index", "middle", "ring", "little"}
    arm_gate = smooth_gate(abs(point.x), 0.10, 0.18)
    clavicle_gate = smooth_gate(abs(point.x), 0.02, 0.07)
    leg_gate = smooth_gate(abs(point.x), 0.02, 0.06)
    finger_x = smooth_gate(abs(point.x), 0.16, 0.20)
    finger_z = 1.0 - smooth_gate(point.z, 0.790, 0.825)
    head_gate = smooth_gate(point.z, 1.08, 1.12)
    values = []
    for bone in rig.data.bones:
        if not bone.use_deform or bone.name == "Root" or bone.name.endswith(opposite):
            continue
        a, b = bone.head_local, bone.tail_local
        axis = b - a
        t = max(0.0, min(1.0, (point - a).dot(axis) / max(axis.length_squared, 1e-12)))
        distance = (point - (a + axis * t)).length
        weight = 1.0 / ((distance + 0.008) ** 4)
        base = bone.name.split(".")[0]
        if base in {"upper_arm", "forearm", "hand"}:
            weight *= arm_gate
        elif base in fingers:
            weight *= arm_gate * finger_x * finger_z
        elif base == "clavicle":
            weight *= clavicle_gate
        elif base in {"thigh", "shin", "foot", "toe"}:
            weight *= leg_gate
        if bone.name != "head":
            weight *= 1.0 - head_gate
        if weight > 1e-12:
            values.append((bone.name, weight))
    values.sort(key=lambda item: item[1], reverse=True)
    return values[:4]


def anatomical_weight_guards(obj, rig):
    """Rebuild all skin weights as one continuous anatomical field."""
    changed = {"continuous_field_vertices": 0, "head_rigid": 0}
    for vertex in obj.data.vertices:
        point = vertex.co
        current = {group.index: group.name for group in obj.vertex_groups}
        values = continuous_anatomical_weights(point, rig)
        allowed = {name for name, _ in values}
        for item in vertex.groups:
            name = current[item.group]
            if name not in allowed:
                obj.vertex_groups[name].add([vertex.index], 0.0, "REPLACE")
        total = sum(weight for _, weight in values)
        for name, weight in values:
            group = obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)
            group.add([vertex.index], weight / total, "REPLACE")
        changed["continuous_field_vertices"] += 1
        if point.z >= 1.12:
            changed["head_rigid"] += 1
    normalize_weights(obj, rig)
    return changed


def calibrate_poles(rig):
    report = {}
    for suffix in ("L", "R"):
        for kind, lower, upper in (("foot", f"shin.{suffix}", f"thigh.{suffix}"),
                                   ("hand", f"forearm.{suffix}", f"upper_arm.{suffix}")):
            ik = next(item for item in rig.pose.bones[lower].constraints if item.type == "IK")
            best = (float("inf"), 0.0)
            for angle in range(-180, 180, 10):
                ik.pole_angle = math.radians(angle)
                bpy.context.view_layer.update()
                error = 0.0
                for name in (lower, upper):
                    pose = rig.pose.bones[name]
                    delta = pose.matrix.to_quaternion().rotation_difference(pose.bone.matrix_local.to_quaternion())
                    error += min(delta.angle, math.tau - delta.angle)
                if error < best[0]:
                    best = (error, float(angle))
            center = best[1]
            for offset in range(-9, 10):
                angle = center + offset
                ik.pole_angle = math.radians(angle)
                bpy.context.view_layer.update()
                error = 0.0
                for name in (lower, upper):
                    pose = rig.pose.bones[name]
                    delta = pose.matrix.to_quaternion().rotation_difference(pose.bone.matrix_local.to_quaternion())
                    error += min(delta.angle, math.tau - delta.angle)
                if error < best[0]:
                    best = (error, angle)
            ik.pole_angle = math.radians(best[1])
            rig[f"calibrated_pole_{kind}.{suffix}"] = best[1]
            report[f"{kind}.{suffix}"] = {"pole_angle_degrees": best[1], "rest_rotation_error_sum": best[0]}
    bpy.context.view_layer.update()
    return report


def clean_retopo_soles(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    parent = list(range(len(bm.verts)))

    def find(index):
        while parent[index] != index:
            parent[index] = parent[parent[index]]
            index = parent[index]
        return index

    def union(a, b):
        a, b = find(a), find(b)
        if a != b:
            parent[b] = a

    for edge in bm.edges:
        union(edge.verts[0].index, edge.verts[1].index)
    groups = {}
    for vert in bm.verts:
        groups.setdefault(find(vert.index), []).append(vert)
    removed = []
    delete = []
    for verts in groups.values():
        if len(verts) >= 500:
            continue
        points = [vert.co for vert in verts]
        lo = V(tuple(min(point[i] for point in points) for i in range(3)))
        hi = V(tuple(max(point[i] for point in points) for i in range(3)))
        span = hi - lo
        ratio = min(span) / max(max(span), 1e-9)
        if hi.z < 0.030 and span.z < 0.008 and ratio < 0.15:
            removed.append({"vertices": len(verts), "min": list(lo), "max": list(hi),
                            "thickness_ratio": ratio})
            delete.extend(verts)
    if delete:
        bmesh.ops.delete(bm, geom=delete, context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(obj.data)
    bm.free()
    return removed


def clean_bright_heel_faces(obj):
    mesh = obj.data
    material = mesh.materials[0]
    image = next(node.image for node in material.node_tree.nodes
                 if node.type == "TEX_IMAGE" and "BaseColor" in node.image.name)
    width, height = image.size
    pixels = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(height, width, 4)
    uv = mesh.uv_layers.active.data
    delete_ids = []
    for polygon in mesh.polygons:
        center = polygon.center
        if center.z >= 0.025 or center.y <= 0.060:
            continue
        samples = []
        for loop_index in polygon.loop_indices:
            u, v = uv[loop_index].uv
            x = min(width - 1, max(0, int(u * width)))
            y = min(height - 1, max(0, int(v * height)))
            samples.append(pixels[y, x, :3])
        rgb = np.mean(samples, axis=0)
        if rgb.min() > 0.35:
            delete_ids.append(polygon.index)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()
    selected = set(delete_ids)
    bmesh.ops.delete(bm, geom=[face for face in bm.faces if face.index in selected], context="FACES")
    bm.to_mesh(mesh)
    bm.free()
    return {"bright_heel_faces_removed": len(delete_ids),
            "rule": "Z<0.025m, Y>0.060m behind heel, mean BaseColor minimum channel>0.35"}


def clean_heel_fins(obj):
    """Remove the measured flat V03 heel remnants behind the actual boot shell."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    delete = [vert for vert in bm.verts if vert.co.z < 0.050 and vert.co.y > 0.088]
    report = {"heel_fin_vertices_removed": len(delete),
              "rule": "Z<0.050m and Y>0.088m; boot heel shell ends at Y=0.085891m"}
    if delete:
        bmesh.ops.delete(bm, geom=delete, context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(obj.data)
    bm.free()
    return report


def import_retopo(coll):
    path = BASE / "gon-v03-smart-retopo.glb"
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    imported = [obj for obj in bpy.data.objects if obj not in before]
    meshes = [obj for obj in imported if obj.type == "MESH"]
    assert len(meshes) == 1, f"Expected one smart-retopology mesh, got {len(meshes)}"
    obj = meshes[0]
    for other in imported:
        if other != obj:
            bpy.data.objects.remove(other, do_unlink=True)
    move_coll = obj.users_collection[0]
    move_coll.objects.unlink(obj)
    coll.objects.link(obj)
    obj.data.transform(obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    bounds = [vert.co.z for vert in obj.data.vertices]
    z_min, z_max = min(bounds), max(bounds)
    scale = HEIGHT / (z_max - z_min)
    normalization = Matrix(((0, scale, 0, 0), (-scale, 0, 0, 0),
                            (0, 0, scale, -scale * z_min), (0, 0, 0, 1)))
    obj.data.transform(normalization)
    obj.data.update()
    obj.name = "GON_DEFORM__TRIPO_SMART_RETOPO_JOINT_LOOPS"
    obj.data.name = "GON_DEFORM__25358_TRIS_PLUS_SUPPORT_CUTS"
    obj["production_asset"] = False
    obj["tripo_operation"] = "decimate v2.0 smart low-poly/retopology"
    obj["tripo_source_task"] = "fe707d28-f76e-437c-ba81-e12e051cd03c"
    obj["tripo_output_task"] = "f7d6549f-642d-4c12-8563-5d176f6087e3"
    obj["triangle_target"] = 20000
    obj["triangle_actual_before_support_cuts"] = 25358
    return obj


def main():
    source, cleaned, cleanup = prepare_source()
    source_coll = bpy.data.collections["00_V03_HIGH_DETAIL__READONLY_AND_CLEANED"]
    deform_coll = collection("10_DEFORM_MESH__SMART_RETOPO_AND_JOINT_LOOPS")
    bake_coll = collection("20_BAKE_MESH__OPTIMIZED_CANDIDATE")
    rig_coll = collection("30_STANDARD_RIG__ACTIONS_AND_SOCKETS")
    deform = import_retopo(deform_coll)
    sole_cleanup = clean_retopo_soles(deform)
    sole_cleanup.append(clean_bright_heel_faces(deform))
    sole_cleanup.append(clean_heel_fins(deform))
    rig = make_rig(rig_coll, landmarks())
    pole_calibration = calibrate_poles(rig)
    cuts = joint_support_cuts(deform, rig)
    rig.data.pose_position = "REST"
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    deform.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    rig.data.pose_position = "POSE"
    deform.parent = rig
    for modifier in deform.modifiers:
        if modifier.type == "ARMATURE":
            modifier.name = "PRODUCTION_SKIN__PRESERVE_VOLUME"
            modifier.use_deform_preserve_volume = True
    activate(deform)
    bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
    bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.35, repeat=2)
    bpy.ops.object.mode_set(mode="OBJECT")
    repaired, influences = normalize_weights(deform, rig)
    weight_guards = anatomical_weight_guards(deform, rig)
    deform["topology_method"] = "Tripo API v2.0 smart retopology + 24 authored joint support planes"
    deform["skin_method"] = "Continuous anatomical inverse-distance field + normalized four-influence cap"
    deform["known_limits"] = "Automated retopology and weights remain art candidates; seams and extreme deformation need artist approval"
    bake = make_bake_mesh(deform, rig, bake_coll)
    actions = make_actions(rig, landmarks())
    studio_setup()
    for obj in (source, cleaned, bake):
        obj.hide_render = True
        obj.hide_set(True)
    source_coll.hide_render = True
    bake_coll.hide_render = True
    bpy.context.scene["production_asset"] = False
    bpy.context.scene["asset_status"] = "ART_CANDIDATE_UNAPPROVED"
    bpy.context.scene["scope"] = "Art resources only; no game code, atlas, runtime integration or device performance acceptance"
    bpy.context.scene.frame_set(1)
    activate(deform)
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    blend_path = BASE / "gon-production-candidate.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
    bpy.ops.object.select_all(action="DESELECT")
    deform.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    glb_path = BASE / "gon-production-candidate.glb"
    bpy.ops.export_scene.gltf(filepath=str(glb_path), export_format="GLB", use_selection=True,
        export_animations=True, export_animation_mode="ACTIONS", export_frame_range=False,
        export_force_sampling=True, export_extras=True)
    report = {
        "schema_version": 1,
        "status": "ART_CANDIDATE_UNAPPROVED",
        "production_asset": False,
        "source": {"path": str(SOURCE_PATH.relative_to(ROOT)), "sha256": SOURCE_SHA256,
                   "external_source_modified": False, **cleanup},
        "tripo_api": {"operation": "decimate", "model": "v2.0", "face_limit_target": 20000,
                      "source_task": deform["tripo_source_task"], "output_task": deform["tripo_output_task"],
                      "actual_triangles": 25358},
        "working_scale": {"height_m": HEIGHT, "sole_z_m": 0, "front": "-Y", "up": "+Z"},
        "topology": {"deform": mesh_stats(deform), "bake_optimized": mesh_stats(bake),
                     "joint_support_cut_edges": cuts, "retopo_sole_cleanup": sole_cleanup},
        "ik_calibration": pole_calibration,
        "skin": {"method": deform["skin_method"], "unweighted_repaired": repaired,
                 "max_influences": influences, "anatomical_weight_guards": weight_guards},
        "rig": {"bones": len(rig.data.bones), "deform_bones": sum(bone.use_deform for bone in rig.data.bones),
                "socket_bones": [bone.name for bone in rig.data.bones if bone.name.startswith("SOCKET_")],
                "actions": actions},
        "files": {"blend": blend_path.name, "glb": glb_path.name},
        "not_accepted": ["Production topology and UV seam approval", "Extreme-pose art approval",
                         "Atlas bake and runtime integration", "Real-device performance"],
    }
    (BASE / "validation/asset-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("ART_BUILD_COMPLETE", json.dumps(report, indent=2), flush=True)


if __name__ == "__main__":
    main()
