"""Build an editable, unapproved Gon production candidate from immutable V03.

The high-detail source is never overwritten. The deformation mesh is generated
as closed quad-ring sections with explicit joint support loops, not by decimating
V03. Run from the repository root with /usr/local/bin/3dpy.
"""
from pathlib import Path
from collections import defaultdict
import hashlib
import json
import math
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ROOT = Path(__file__).resolve().parents[4]
BASE = ROOT / "character/production/gon"
SOURCE_PATH = ROOT / "character/review_assets/gon/gon-tripo-v03-full-review.blend"
SOURCE_SHA256 = "4222ec8cadda4f0fa92be926546d0ab9a2ebb00a307c9679519fb3180b2b91e3"
HEIGHT = 1.54
FPS = 30
V = Vector
PI = math.pi


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def collection(name):
    coll = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    return coll


def move_to(obj, coll):
    for current in list(obj.users_collection):
        current.objects.unlink(obj)
    coll.objects.link(obj)


def activate(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def mesh_stats(obj):
    mesh = obj.data
    mesh.calc_loop_triangles()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    stats = {
        "vertices": len(mesh.vertices),
        "edges": len(mesh.edges),
        "polygons": len(mesh.polygons),
        "triangles": len(mesh.loop_triangles),
        "quad_faces": sum(len(poly.vertices) == 4 for poly in mesh.polygons),
        "boundary_edges": sum(edge.is_boundary for edge in bm.edges),
        "non_manifold_edges": sum(not edge.is_manifold for edge in bm.edges),
        "uv_layers": [layer.name for layer in mesh.uv_layers],
        "materials": [mat.name if mat else None for mat in mesh.materials],
        "unweighted_vertices": sum(not vert.groups for vert in mesh.vertices),
    }
    bm.free()
    coords = np.array([obj.matrix_world @ vert.co for vert in mesh.vertices])
    stats["bounds_m"] = {"min": coords.min(axis=0).tolist(), "max": coords.max(axis=0).tolist()}
    return stats


def component_labels(mesh):
    edges = np.empty(len(mesh.edges) * 2, dtype=np.int32)
    mesh.edges.foreach_get("vertices", edges)
    edges = edges.reshape(-1, 2)
    rows = np.concatenate((edges[:, 0], edges[:, 1]))
    cols = np.concatenate((edges[:, 1], edges[:, 0]))
    graph = coo_matrix((np.ones(len(rows), dtype=np.uint8), (rows, cols)),
                       shape=(len(mesh.vertices), len(mesh.vertices))).tocsr()
    return connected_components(graph, directed=False)


def prepare_source():
    assert sha256(SOURCE_PATH) == SOURCE_SHA256, "Immutable V03 hash mismatch"
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE_PATH))
    coll = collection("00_V03_HIGH_DETAIL__READONLY_AND_CLEANED")
    source = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    for obj in list(bpy.context.scene.objects):
        if obj != source:
            bpy.data.objects.remove(obj, do_unlink=True)
    source.name = "V03_SOURCE_READONLY__DO_NOT_EDIT"
    source.data.name = "V03_SOURCE_ORIGINAL_1481894_TRIS"
    source["source_sha256"] = SOURCE_SHA256
    source["source_path"] = str(SOURCE_PATH.relative_to(ROOT))
    source["production_asset"] = False
    source["immutability"] = "Original mesh datablock retained inside this file; external V03 is never overwritten."
    move_to(source, coll)
    count, labels = component_labels(source.data)
    coords = np.empty(len(source.data.vertices) * 3, dtype=np.float64)
    source.data.vertices.foreach_get("co", coords)
    coords = coords.reshape(-1, 3)
    cleanup = []
    for index in range(count):
        selected = labels == index
        points = coords[selected]
        lo, hi = points.min(axis=0), points.max(axis=0)
        span = hi - lo
        ratio = float(span.min() / max(span.max(), 1e-12))
        # Measured sole-only candidates: tiny, disconnected, almost flat, and
        # separated from the boot volume. This is a reviewable cleanup rule,
        # not a claim that all V03 boundary or sole defects are solved.
        if (selected.sum() < 2000 and hi[2] < -0.495 and span[2] < 0.004
                and ratio < 0.10):
            cleanup.append({
                "component": index,
                "vertices": int(selected.sum()),
                "bounds_source": {"min": lo.tolist(), "max": hi.tolist()},
                "thickness_ratio": ratio,
            })
    cleaned = source.copy()
    cleaned.data = source.data.copy()
    cleaned.name = "V03_HIGH_DETAIL_CLEANED_CANDIDATE"
    cleaned.data.name = "V03_HIGH_DETAIL_CLEANED_MESH"
    coll.objects.link(cleaned)
    ids = {item["component"] for item in cleanup}
    bm = bmesh.new()
    bm.from_mesh(cleaned.data)
    bm.verts.ensure_lookup_table()
    delete = [vert for vert in bm.verts if labels[vert.index] in ids]
    bmesh.ops.delete(bm, geom=delete, context="VERTS")
    bm.to_mesh(cleaned.data)
    bm.free()
    normalization = Matrix(((0, HEIGHT, 0, 0),
                            (-HEIGHT, 0, 0, 0),
                            (0, 0, HEIGHT, HEIGHT),
                            (0, 0, 0, 1)))
    source.data.transform(normalization)
    cleaned.data.transform(normalization)
    source.data.update()
    cleaned.data.update()
    source["orientation"] = "+X left/right is source Y; front is -Y; Z up; sole Z=0; metres"
    cleaned["cleanup_rule"] = json.dumps(cleanup)
    return source, cleaned, {"connected_components_before": count, "removed_sole_candidates": cleanup}


class RingBuilder:
    def __init__(self, target):
        bpy.context.view_layer.update()
        self.bvh = BVHTree.FromObject(target, bpy.context.evaluated_depsgraph_get())
        self.vertices = []
        self.faces = []
        self.weights = []
        self.parts = []
        self.misses = []

    def ring(self, center, axis, sides, max_radius, fallback, part, ring_name):
        center = V(center)
        axis = V(axis).normalized()
        front = V((0, -1, 0))
        u = front - axis * front.dot(axis)
        if u.length < 0.1:
            u = V((1, 0, 0)) - axis * axis.x
        u.normalize()
        v = axis.cross(u).normalized()
        indices = []
        misses = 0
        for side in range(sides):
            angle = side * math.tau / sides
            radial = u * math.cos(angle) + v * math.sin(angle)
            origin = center + radial * max_radius
            point, normal, face_index, distance = self.bvh.ray_cast(origin, -radial, max_radius * 1.35)
            if point is None:
                point = center + radial * fallback
                misses += 1
            indices.append(len(self.vertices))
            self.vertices.append(tuple(point))
        self.misses.append({"part": part, "ring": ring_name, "rays": sides, "misses": misses})
        return indices

    def part(self, name, sections, weights, sides=16, close=True):
        """sections: (center, axis, max_radius, fallback, ring_name)."""
        rings = [self.ring(section[0], section[1], sides, section[2], section[3],
                           name, f"ring_{index:02d}_{section[4]}")
                 for index, section in enumerate(sections)]
        offset = len(self.weights)
        for ring_weights in weights:
            self.weights.extend([ring_weights] * sides)
        for row in range(len(rings) - 1):
            for side in range(sides):
                a, b = rings[row][side], rings[row][(side + 1) % sides]
                c, d = rings[row + 1][(side + 1) % sides], rings[row + 1][side]
                self.faces.append((a, b, c, d))
        if close:
            self.faces.append(tuple(reversed(rings[0])))
            self.faces.append(tuple(rings[-1]))
        self.parts.append({"name": name, "rings": len(rings), "sides": sides,
                           "first_weight_index": offset})
        return rings

    def finish(self, name, coll, materials):
        mesh = bpy.data.meshes.new(name + "_MESH")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        coll.objects.link(obj)
        for material in materials:
            mesh.materials.append(material)
        for poly in mesh.polygons:
            poly.use_smooth = True
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        mesh.uv_layers.new(name="UVMap")
        return obj


def blend_weights(a, b, t):
    result = {}
    for key in set(a) | set(b):
        value = a.get(key, 0) * (1 - t) + b.get(key, 0) * t
        if value > 0.0001:
            result[key] = value
    total = sum(result.values())
    return {key: value / total for key, value in result.items()}


def line_sections(points, radii, labels):
    sections = []
    for index, point in enumerate(points):
        before = V(points[max(0, index - 1)])
        after = V(points[min(len(points) - 1, index + 1)])
        axis = after - before
        sections.append((point, axis, radii[index][0], radii[index][1], labels[index]))
    return sections


def make_cage(target, coll):
    builder = RingBuilder(target)
    # Torso sections are isolated from the sleeves by a strict radial limit.
    torso_z = [0.64, 0.69, 0.74, 0.79, 0.84, 0.89, 0.94, 0.98, 1.015, 1.05, 1.085]
    torso_sections = [((0, 0.015, z), (0, 0, 1), 0.205 if z < 1.0 else 0.12,
                       0.13 if z < 0.9 else 0.10, f"torso_{z:.3f}") for z in torso_z]
    torso_weights = []
    for z in torso_z:
        if z < 0.79:
            w = {"pelvis": 1.0}
        elif z < 0.89:
            w = blend_weights({"pelvis": 1}, {"spine.01": 1}, (z - 0.79) / 0.10)
        elif z < 0.99:
            w = blend_weights({"spine.01": 1}, {"chest": 1}, (z - 0.89) / 0.10)
        else:
            w = blend_weights({"chest": 1}, {"neck": 1}, min(1, (z - 0.99) / 0.095))
        torso_weights.append(w)
    builder.part("Torso_pelvis_spine", torso_sections, torso_weights, sides=24)

    landmarks = {}
    for suffix, sign in (("L", -1), ("R", 1)):
        shoulder = V((sign * 0.150, 0.012, 0.970))
        elbow = V((sign * 0.218, 0.010, 0.885))
        wrist = V((sign * 0.263, -0.002, 0.825))
        palm = V((sign * 0.277, -0.008, 0.790))
        hip = V((sign * 0.083, 0.012, 0.735))
        knee = V((sign * 0.098, -0.018, 0.385))
        ankle = V((sign * 0.155, 0.018, 0.145))
        landmarks[suffix] = dict(shoulder=shoulder, elbow=elbow, wrist=wrist,
                                 palm=palm, hip=hip, knee=knee, ankle=ankle)
        arm_points = [shoulder, shoulder.lerp(elbow, 0.22), shoulder.lerp(elbow, 0.55),
                      shoulder.lerp(elbow, 0.82), elbow, elbow.lerp(wrist, 0.18),
                      elbow.lerp(wrist, 0.46), elbow.lerp(wrist, 0.74), wrist]
        arm_radii = [(0.095, 0.055)] * len(arm_points)
        arm_labels = [f"arm_{index}" for index in range(len(arm_points))]
        arm_weights = [
            {"chest": 0.35, f"clavicle.{suffix}": 0.25, f"upper_arm.{suffix}": 0.40},
            {f"clavicle.{suffix}": 0.15, f"upper_arm.{suffix}": 0.85},
            {f"upper_arm.{suffix}": 1},
            {f"upper_arm.{suffix}": 0.80, f"forearm.{suffix}": 0.20},
            {f"upper_arm.{suffix}": 0.50, f"forearm.{suffix}": 0.50},
            {f"upper_arm.{suffix}": 0.20, f"forearm.{suffix}": 0.80},
            {f"forearm.{suffix}": 1},
            {f"forearm.{suffix}": 0.85, f"hand.{suffix}": 0.15},
            {f"forearm.{suffix}": 0.45, f"hand.{suffix}": 0.55},
        ]
        builder.part(f"Arm_{suffix}_shoulder_elbow_wrist",
                     line_sections(arm_points, arm_radii, arm_labels), arm_weights, sides=16)
        hand_points = [wrist, wrist.lerp(palm, 0.25), wrist.lerp(palm, 0.55), palm]
        hand_weights = [{f"forearm.{suffix}": 0.35, f"hand.{suffix}": 0.65}] + [{f"hand.{suffix}": 1}] * 3
        builder.part(f"Palm_{suffix}", line_sections(hand_points, [(0.065, 0.034)] * 4,
                     [f"palm_{i}" for i in range(4)]), hand_weights, sides=12)

        # Four fingers plus thumb are independent closed ring meshes. Their
        # explicit phalanx rings remain editable even when a ray misses V03.
        finger_specs = []
        for finger, across, length in (("index", -0.030, 0.043), ("middle", -0.010, 0.050),
                                       ("ring", 0.010, 0.046), ("little", 0.030, 0.036)):
            base = palm + V((sign * across, -0.002, 0.002))
            axis = V((sign * 0.10, -0.05, -1)).normalized()
            joints = [base, base + axis * length * 0.40, base + axis * length * 0.73,
                      base + axis * length]
            finger_specs.append((finger, joints))
        thumb_base = wrist.lerp(palm, 0.65) + V((-sign * 0.032, -0.010, 0.005))
        thumb_axis = V((-sign * 0.65, -0.20, -0.73)).normalized()
        finger_specs.append(("thumb", [thumb_base, thumb_base + thumb_axis * 0.020,
                                      thumb_base + thumb_axis * 0.039]))
        landmarks[suffix]["fingers"] = {}
        for finger, joints in finger_specs:
            radii = [(0.018, 0.0075)] * len(joints)
            labels = [f"{finger}_{i}" for i in range(len(joints))]
            weights = []
            for index in range(len(joints)):
                bone = f"{finger}.{min(index + 1, len(joints) - 1):02d}.{suffix}"
                if index == 0:
                    weights.append({f"hand.{suffix}": 0.35, bone: 0.65})
                elif index == len(joints) - 1:
                    weights.append({bone: 1})
                else:
                    previous = f"{finger}.{index:02d}.{suffix}"
                    weights.append({previous: 0.35, bone: 0.65})
            builder.part(f"Finger_{finger}_{suffix}", line_sections(joints, radii, labels), weights, sides=8)
            landmarks[suffix]["fingers"][finger] = joints

        leg_points = [hip, hip.lerp(knee, 0.18), hip.lerp(knee, 0.43), hip.lerp(knee, 0.70),
                      hip.lerp(knee, 0.88), knee, knee.lerp(ankle, 0.18), knee.lerp(ankle, 0.43),
                      knee.lerp(ankle, 0.70), knee.lerp(ankle, 0.88), ankle]
        leg_weights = [
            {"pelvis": 0.55, f"thigh.{suffix}": 0.45},
            {"pelvis": 0.15, f"thigh.{suffix}": 0.85},
            {f"thigh.{suffix}": 1}, {f"thigh.{suffix}": 1},
            {f"thigh.{suffix}": 0.78, f"shin.{suffix}": 0.22},
            {f"thigh.{suffix}": 0.50, f"shin.{suffix}": 0.50},
            {f"thigh.{suffix}": 0.22, f"shin.{suffix}": 0.78},
            {f"shin.{suffix}": 1}, {f"shin.{suffix}": 1},
            {f"shin.{suffix}": 0.82, f"foot.{suffix}": 0.18},
            {f"shin.{suffix}": 0.45, f"foot.{suffix}": 0.55},
        ]
        builder.part(f"Leg_{suffix}_hip_knee_ankle",
                     line_sections(leg_points, [(0.115, 0.065)] * len(leg_points),
                     [f"leg_{i}" for i in range(len(leg_points))]), leg_weights, sides=16)
        boot_points = [V((sign * 0.155, 0.105, 0.070)), V((sign * 0.155, 0.045, 0.065)),
                       V((sign * 0.155, -0.025, 0.060)), V((sign * 0.155, -0.095, 0.055)),
                       V((sign * 0.155, -0.170, 0.050))]
        boot_weights = [{f"foot.{suffix}": 1}, {f"foot.{suffix}": 1},
                        {f"foot.{suffix}": 0.85, f"toe.{suffix}": 0.15},
                        {f"foot.{suffix}": 0.35, f"toe.{suffix}": 0.65}, {f"toe.{suffix}": 1}]
        builder.part(f"Boot_{suffix}_heel_ball_toe",
                     line_sections(boot_points, [(0.115, 0.075)] * 5,
                     ["heel", "arch", "ball", "toe", "tip"]), boot_weights, sides=16)

    head_z = [1.075, 1.115, 1.155, 1.195, 1.235, 1.275, 1.315, 1.355,
              1.395, 1.435, 1.475, 1.510, 1.535]
    head_sections = [((0, 0.015, z), (0, 0, 1), 0.245, 0.10 if z < 1.35 else 0.06,
                      f"head_{z:.3f}") for z in head_z]
    head_weights = [{"neck": 0.70, "head": 0.30}, {"neck": 0.20, "head": 0.80}] + [{"head": 1}] * 11
    builder.part("Head_hair_closed_sections", head_sections, head_weights, sides=32)
    return builder, landmarks


def make_rig(coll, landmarks):
    armature = bpy.data.armatures.new("GON_STANDARD_SKELETON")
    rig = bpy.data.objects.new("GON_RIG__FK_IK_SOCKETS", armature)
    coll.objects.link(rig)
    rig.show_in_front = True
    rig["production_asset"] = False
    rig["height_m_working"] = HEIGHT
    rig["front_axis"] = "-Y"
    rig["up_axis"] = "+Z"
    rig["root_motion_policy"] = "idle/walk/run are in-place; locomotion speed is metadata, not Root translation"
    activate(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    specs = {
        "Root": ((0, 0, 0), (0, 0, 0.20), None, True),
        "pelvis": ((0, 0.012, 0.70), (0, 0.012, 0.82), "Root", True),
        "spine.01": ((0, 0.012, 0.82), (0, 0.012, 0.94), "pelvis", True),
        "chest": ((0, 0.012, 0.94), (0, 0.012, 1.07), "spine.01", True),
        "neck": ((0, 0.012, 1.07), (0, 0.012, 1.13), "chest", True),
        "head": ((0, 0.012, 1.13), (0, 0.012, 1.38), "neck", True),
        "CTRL_root": ((0, 0, 0), (0, 0, 0.32), None, False),
    }
    for suffix, sign in (("L", -1), ("R", 1)):
        lm = landmarks[suffix]
        shoulder, elbow, wrist = lm["shoulder"], lm["elbow"], lm["wrist"]
        palm, hip, knee, ankle = lm["palm"], lm["hip"], lm["knee"], lm["ankle"]
        specs.update({
            f"clavicle.{suffix}": ((0, 0.012, 1.00), shoulder, "chest", True),
            f"upper_arm.{suffix}": (shoulder, elbow, f"clavicle.{suffix}", True),
            f"forearm.{suffix}": (elbow, wrist, f"upper_arm.{suffix}", True),
            f"hand.{suffix}": (wrist, palm, f"forearm.{suffix}", True),
            f"thigh.{suffix}": (hip, knee, "pelvis", True),
            f"shin.{suffix}": (knee, ankle, f"thigh.{suffix}", True),
            f"foot.{suffix}": (ankle, (sign * 0.155, -0.10, 0.065), f"shin.{suffix}", True),
            f"toe.{suffix}": ((sign * 0.155, -0.10, 0.065), (sign * 0.155, -0.18, 0.045), f"foot.{suffix}", True),
            f"CTRL_foot_ik.{suffix}": (ankle, (sign * 0.155, -0.10, 0.065), "CTRL_root", False),
            f"CTRL_knee_pole.{suffix}": ((sign * 0.14, -0.42, 0.40), (sign * 0.14, -0.42, 0.50), "CTRL_root", False),
            f"CTRL_hand_ik.{suffix}": (wrist, palm, "CTRL_root", False),
            f"CTRL_elbow_pole.{suffix}": ((sign * 0.34, 0.22, 0.88), (sign * 0.34, 0.22, 0.96), "CTRL_root", False),
        })
        for finger, joints in lm["fingers"].items():
            parent = f"hand.{suffix}"
            for index in range(len(joints) - 1):
                name = f"{finger}.{index + 1:02d}.{suffix}"
                specs[name] = (joints[index], joints[index + 1], parent, True)
                parent = name
        sockets = {
            f"SOCKET_hand.{suffix}": (palm, f"hand.{suffix}"),
            f"SOCKET_foot.{suffix}": ((sign * 0.155, 0.0, 0.005), f"foot.{suffix}"),
            f"SOCKET_fx.hand.{suffix}": (palm + V((0, -0.025, 0)), f"hand.{suffix}"),
        }
        if suffix == "R":
            sockets.update({
                "SOCKET_weapon.R": (palm + V((0, -0.035, 0)), "hand.R"),
                "SOCKET_fishing_rod.R": (palm + V((0.015, -0.030, 0.015)), "hand.R"),
                "SOCKET_attack_hit.R": (palm + V((0, -0.055, 0)), "hand.R"),
            })
        for name, (point, parent) in sockets.items():
            specs[name] = (point, V(point) + V((0, 0, 0.025)), parent, False)
    specs.update({
        "SOCKET_backpack": ((0, 0.135, 0.96), (0, 0.135, 1.00), "chest", False),
        "SOCKET_hit.chest": ((0, -0.125, 0.96), (0, -0.125, 1.00), "chest", False),
        "SOCKET_hit.head": ((0, -0.10, 1.25), (0, -0.10, 1.29), "head", False),
        "SOCKET_overhead": ((0, 0, 1.63), (0, 0, 1.68), "head", False),
        "SOCKET_dialogue": ((0, 0, 1.59), (0, 0, 1.63), "head", False),
        "SOCKET_quest": ((0, 0, 1.68), (0, 0, 1.72), "head", False),
    })
    for name, (head, tail, parent, deform) in specs.items():
        bone = armature.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        bone.use_deform = deform
        if parent:
            bone.parent = armature.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    for bone in rig.pose.bones:
        bone.rotation_mode = "XYZ"
        if bone.name.startswith("SOCKET_"):
            bone.bone["socket"] = True
    for suffix in ("L", "R"):
        for kind in ("foot", "hand"):
            prop = f"ik_{kind}.{suffix}"
            rig[prop] = 1.0
            rig.id_properties_ui(prop).update(min=0.0, max=1.0, description=f"0=FK, 1=IK for {kind}.{suffix}")
        foot_control = rig.pose.bones[f"CTRL_foot_ik.{suffix}"]
        foot_control["roll"] = 0.0
        foot_control.id_properties_ui("roll").update(min=-1.0, max=1.0,
            description="Heel-to-ball-to-toe roll; positive values flex the toe joint")
        ik = rig.pose.bones[f"shin.{suffix}"].constraints.new("IK")
        ik.name = f"Foot IK {suffix} | thigh+shin"
        ik.target, ik.subtarget = rig, f"CTRL_foot_ik.{suffix}"
        ik.pole_target, ik.pole_subtarget = rig, f"CTRL_knee_pole.{suffix}"
        ik.chain_count, ik.use_stretch = 2, False
        copy = rig.pose.bones[f"foot.{suffix}"].constraints.new("COPY_ROTATION")
        copy.name = f"Foot orientation {suffix}"
        copy.target, copy.subtarget = rig, f"CTRL_foot_ik.{suffix}"
        copy.target_space = copy.owner_space = "POSE"
        copy.mix_mode = "REPLACE"
        for constraint in (ik, copy):
            driver = constraint.driver_add("influence").driver
            variable = driver.variables.new()
            variable.name, variable.type = "weight", "SINGLE_PROP"
            variable.targets[0].id = rig
            variable.targets[0].data_path = f'["ik_foot.{suffix}"]'
            driver.expression = "weight"
        driver = rig.pose.bones[f"toe.{suffix}"].driver_add("rotation_euler", 0).driver
        variable = driver.variables.new()
        variable.name, variable.type = "roll", "SINGLE_PROP"
        variable.targets[0].id = rig
        variable.targets[0].data_path = f'pose.bones["CTRL_foot_ik.{suffix}"]["roll"]'
        driver.expression = "max(0.0, roll) * 0.85"
        ik = rig.pose.bones[f"forearm.{suffix}"].constraints.new("IK")
        ik.name = f"Hand IK {suffix} | upper_arm+forearm"
        ik.target, ik.subtarget = rig, f"CTRL_hand_ik.{suffix}"
        ik.pole_target, ik.pole_subtarget = rig, f"CTRL_elbow_pole.{suffix}"
        ik.chain_count, ik.use_stretch = 2, False
        copy = rig.pose.bones[f"hand.{suffix}"].constraints.new("COPY_ROTATION")
        copy.name = f"Hand orientation {suffix}"
        copy.target, copy.subtarget = rig, f"CTRL_hand_ik.{suffix}"
        copy.target_space = copy.owner_space = "POSE"
        copy.mix_mode = "REPLACE"
        for constraint in (ik, copy):
            driver = constraint.driver_add("influence").driver
            variable = driver.variables.new()
            variable.name, variable.type = "weight", "SINGLE_PROP"
            variable.targets[0].id = rig
            variable.targets[0].data_path = f'["ik_hand.{suffix}"]'
            driver.expression = "weight"
    return rig


def bind_weights(obj, rig, weights):
    assert len(weights) == len(obj.data.vertices), (len(weights), len(obj.data.vertices))
    groups = {}
    for vertex, ring_weights in zip(obj.data.vertices, weights):
        total = sum(ring_weights.values())
        assert total > 0.999 and total < 1.001, (vertex.index, total)
        for name, weight in ring_weights.items():
            if name not in groups:
                groups[name] = obj.vertex_groups.new(name=name)
            groups[name].add([vertex.index], weight, "REPLACE")
    obj.parent = rig
    modifier = obj.modifiers.new("PRODUCTION_SKIN__PRESERVE_VOLUME", "ARMATURE")
    modifier.object = rig
    modifier.use_deform_preserve_volume = True
    obj["skin_method"] = "Authored per-ring normalized weights; no automatic heat weighting"


def transfer_uv(cage, source):
    activate(cage)
    smooth = cage.modifiers.new("Section fairing | keep support rings", "SMOOTH")
    smooth.factor, smooth.iterations = 0.28, 2
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    transfer = cage.modifiers.new("V03 UV projection", "DATA_TRANSFER")
    transfer.object = source
    transfer.use_loop_data = True
    transfer.data_types_loops = {"UV"}
    transfer.loop_mapping = "POLYINTERP_NEAREST"
    transfer.layers_uv_select_src = "ALL"
    transfer.layers_uv_select_dst = "NAME"
    bpy.ops.object.modifier_apply(modifier=transfer.name)
    cage["uv_method"] = "UVMap transferred from cleaned V03 by nearest-surface interpolation; requires seam review"


def make_bake_mesh(cage, rig, coll):
    bake = cage.copy()
    bake.data = cage.data.copy()
    bake.name = "GON_BAKE_OPTIMIZED_CANDIDATE"
    bake.data.name = "GON_BAKE_OPTIMIZED_MESH"
    coll.objects.link(bake)
    for modifier in list(bake.modifiers):
        bake.modifiers.remove(modifier)
    activate(bake)
    decimate = bake.modifiers.new("2D silhouette optimization", "DECIMATE")
    decimate.ratio = 0.68
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    triangulate = bake.modifiers.new("Stable bake triangulation", "TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=triangulate.name)
    skin = bake.modifiers.new("Bake skin", "ARMATURE")
    skin.object = rig
    skin.use_deform_preserve_volume = True
    bake.parent = rig
    bake["purpose"] = "2D bake candidate only; no atlas or runtime integration in this art-only delivery"
    return bake


def reset_pose(rig):
    for bone in rig.pose.bones:
        bone.location = (0, 0, 0)
        bone.rotation_euler = (0, 0, 0)
        bone.scale = (1, 1, 1)
    for suffix in ("L", "R"):
        rig.pose.bones[f"CTRL_foot_ik.{suffix}"]["roll"] = 0.0


def set_world_offset(rig, name, offset):
    """Translate a root-parented bone by a world-space delta.

    PoseBone.location is expressed in rest-bone axes. In particular, the
    pelvis points along world +Z, so its local Y—not local Z—is vertical.
    """
    bone = rig.pose.bones[name]
    bone.location = bone.bone.matrix_local.to_3x3().inverted() @ V(offset)


def control(rig, name, position, rotation=(0, 0, 0), roll=None, world_yaw=None):
    bone = rig.pose.bones[name]
    matrix = Matrix.Translation(V(position))
    if world_yaw is None:
        bone.matrix = matrix
        bone.rotation_euler = rotation
    else:
        # A pose matrix needs the rest ORIENTATION, not the full rest matrix.
        # Multiplying by matrix_local would add the rest head translation a
        # second time (the old turn moved wrists to Z=1.65 and ankles to Z=.29).
        rest_orientation = bone.bone.matrix_local.to_quaternion().to_matrix().to_4x4()
        bone.matrix = matrix @ Matrix.Rotation(world_yaw, 4, "Z") @ rest_orientation
    if roll is not None:
        bone["roll"] = roll


def key_pose(rig, frame):
    keyed = ["pelvis", "spine.01", "chest", "neck", "head"]
    for suffix in ("L", "R"):
        keyed.extend([f"CTRL_foot_ik.{suffix}", f"CTRL_knee_pole.{suffix}",
                      f"CTRL_hand_ik.{suffix}", f"CTRL_elbow_pole.{suffix}"])
        rig.pose.bones[f"CTRL_foot_ik.{suffix}"].keyframe_insert(data_path='["roll"]', frame=frame,
                                                                 group=f"CTRL_foot_ik.{suffix}")
    for name in keyed:
        bone = rig.pose.bones[name]
        bone.keyframe_insert(data_path="location", frame=frame, group=name)
        bone.keyframe_insert(data_path="rotation_euler", frame=frame, group=name)


def gait_pose(rig, landmarks, phase, running=False):
    reset_pose(rig)
    # Keep both IK chains inside their measured reach. A small base pelvis
    # drop preserves a bent-knee stance instead of asking a straight leg to
    # cover the full stride; hand targets stay within the short arm chain.
    stride = 0.38 if running else 0.32
    stance = 0.45 if running else 0.60
    duration = 0.8 if running else 32 / 30
    lift = 0.090 if running else 0.060
    angular = phase * math.tau
    pelvis = rig.pose.bones["pelvis"]
    set_world_offset(rig, "pelvis", (0, 0, -(0.050 if running else 0.028)
                       + (0.012 if running else 0.007) * math.cos(2 * angular)))
    pelvis.rotation_euler[1] = (0.08 if running else 0.050) * math.sin(angular)
    rig.pose.bones["spine.01"].rotation_euler[0] = 0.09 if running else 0.025
    rig.pose.bones["chest"].rotation_euler[1] = -pelvis.rotation_euler[1] * 1.25
    rig.pose.bones["head"].rotation_euler[1] = pelvis.rotation_euler[1] * 0.35
    for suffix, sign, offset in (("L", -1, 0.0), ("R", 1, 0.5)):
        lm = landmarks[suffix]
        p = (phase + offset) % 1.0
        if p < stance:
            u = p / stance
            y = -stride / 2 + stride * u
            z = lm["ankle"].z
            roll = -0.12 * max(0, 1 - u / 0.15) + 0.38 * max(0, (u - 0.78) / 0.22)
        else:
            u = (p - stance) / (1 - stance)
            smooth = u * u * (3 - 2 * u)
            y = stride / 2 - stride * smooth
            z = lm["ankle"].z + lift * math.sin(PI * u)
            roll = 0.38 * (1 - u) - 0.10 * math.sin(PI * u)
        ankle = V((sign * 0.155, y + 0.018, z + abs(roll) * 0.018))
        control(rig, f"CTRL_foot_ik.{suffix}", ankle, (roll * 0.45, 0, 0), roll)
        control(rig, f"CTRL_knee_pole.{suffix}", (sign * 0.14, -0.42, 0.40))
        hand = lm["wrist"] + V((-sign * (0.045 if running else 0),
                                -sign * (0.075 if running else 0.060) * math.cos(angular),
                                (0.065 if running else 0.020) + 0.010 * math.sin(angular)))
        control(rig, f"CTRL_hand_ik.{suffix}", hand, (0.16 if running else 0, 0, sign * 0.06))
        control(rig, f"CTRL_elbow_pole.{suffix}", (sign * 0.34, 0.22, 0.88))
    return stride / (stance * duration)


def make_actions(rig, landmarks):
    specs = []
    rig.animation_data_create()

    def create(name, samples, looping, pose_function):
        action = bpy.data.actions.new(name)
        action.use_fake_user = True
        action["production_asset"] = False
        action["loop"] = looping
        rig.animation_data.action = action
        last = samples if looping else samples - 1
        for index in range(last + 1):
            t = index / samples if looping else index / (samples - 1)
            extra = pose_function(t)
            key_pose(rig, 1 + index)
        action["fps"] = FPS
        action["frame_count_bake"] = samples
        action["root_motion"] = "IN_PLACE"
        if extra is not None:
            action["suggested_root_speed_m_s"] = extra
            action["root_forward_axis"] = "-Y"
        specs.append({"name": name, "samples": samples, "loop": looping,
                      "frame_start": 1, "frame_end": 1 + last,
                      "suggested_root_speed_m_s": extra})
        return action

    def idle(t):
        reset_pose(rig)
        angle = t * math.tau
        set_world_offset(rig, "pelvis", (0, 0, 0.004 * math.sin(angle)))
        rig.pose.bones["chest"].rotation_euler[0] = 0.018 * math.sin(angle)
        rig.pose.bones["head"].rotation_euler[1] = 0.035 * math.sin(angle)
        for suffix, sign in (("L", -1), ("R", 1)):
            lm = landmarks[suffix]
            control(rig, f"CTRL_foot_ik.{suffix}", lm["ankle"])
            control(rig, f"CTRL_knee_pole.{suffix}", (sign * 0.14, -0.42, 0.40))
            control(rig, f"CTRL_hand_ik.{suffix}", lm["wrist"] + V((0, 0, 0.006 * math.sin(angle + sign))))
            control(rig, f"CTRL_elbow_pole.{suffix}", (sign * 0.34, 0.22, 0.88))
        return None

    create("IDLE__in_place__loop", 32, True, idle)
    create("WALK__in_place__loop", 32, True, lambda t: gait_pose(rig, landmarks, t, False))
    create("RUN__in_place__loop", 24, True, lambda t: gait_pose(rig, landmarks, t, True))

    def turn(t):
        reset_pose(rig)
        yaw = PI * (t * t * (3 - 2 * t))
        rig.pose.bones["pelvis"].rotation_euler[1] = yaw
        rig.pose.bones["chest"].rotation_euler[1] = 0.16 * math.sin(PI * t)
        for suffix, sign, phase in (("L", -1, 0), ("R", 1, PI)):
            lm = landmarks[suffix]
            point = V((sign * 0.155, 0.018, lm["ankle"].z + 0.045 * max(0, math.sin(2 * PI * t + phase))))
            rotated = Matrix.Rotation(yaw, 3, "Z") @ point
            control(rig, f"CTRL_foot_ik.{suffix}", rotated, world_yaw=yaw)
            control(rig, f"CTRL_knee_pole.{suffix}", Matrix.Rotation(yaw, 3, "Z") @ V((sign * 0.14, -0.42, 0.40)))
            hand = lm["wrist"] + V((-sign * 0.010, 0, 0.020))
            control(rig, f"CTRL_hand_ik.{suffix}", Matrix.Rotation(yaw, 3, "Z") @ hand, world_yaw=yaw)
            control(rig, f"CTRL_elbow_pole.{suffix}", Matrix.Rotation(yaw, 3, "Z") @ V((sign * 0.34, 0.22, 0.88)))
        return None

    create("TURN_180__in_place", 24, False, turn)

    def interact(t):
        reset_pose(rig)
        reach = math.sin(PI * t) ** 1.4
        rig.pose.bones["spine.01"].rotation_euler[0] = 0.13 * reach
        rig.pose.bones["head"].rotation_euler[0] = -0.07 * reach
        for suffix, sign in (("L", -1), ("R", 1)):
            lm = landmarks[suffix]
            control(rig, f"CTRL_foot_ik.{suffix}", lm["ankle"])
            control(rig, f"CTRL_knee_pole.{suffix}", (sign * 0.14, -0.42, 0.40))
            hand = lm["wrist"]
            if suffix == "R":
                hand = hand.lerp(V((0.08, -0.16, 0.91)), reach)
            control(rig, f"CTRL_hand_ik.{suffix}", hand, (0.35 * reach, 0, 0))
            control(rig, f"CTRL_elbow_pole.{suffix}", (sign * 0.34, 0.22, 0.88))
        return None

    create("INTERACT__right_hand", 48, False, interact)

    def hurt(t):
        reset_pose(rig)
        recoil = math.sin(PI * min(1, t * 1.15))
        set_world_offset(rig, "pelvis", (0, 0.035 * recoil, 0))
        rig.pose.bones["spine.01"].rotation_euler[0] = -0.20 * recoil
        rig.pose.bones["chest"].rotation_euler[1] = 0.13 * recoil
        rig.pose.bones["head"].rotation_euler[0] = 0.18 * recoil
        for suffix, sign in (("L", -1), ("R", 1)):
            lm = landmarks[suffix]
            control(rig, f"CTRL_foot_ik.{suffix}", lm["ankle"] + V((0, 0.025 * recoil * sign, 0)))
            control(rig, f"CTRL_knee_pole.{suffix}", (sign * 0.14, -0.42, 0.40))
            control(rig, f"CTRL_hand_ik.{suffix}", lm["wrist"] + V((-sign * 0.04, 0.08, 0.14 * recoil)))
            control(rig, f"CTRL_elbow_pole.{suffix}", (sign * 0.34, 0.22, 0.88))
        return None

    create("HURT__recoil_recover", 24, False, hurt)
    rig.animation_data.action = bpy.data.actions["IDLE__in_place__loop"]
    bpy.context.scene.frame_start, bpy.context.scene.frame_end = 1, 32
    bpy.context.scene.frame_set(1)
    return specs


def studio_setup():
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.fps = FPS
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.render.resolution_x = scene.render.resolution_y = 800
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    world = bpy.data.worlds.new("Gon review world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.32, 0.35, 0.38, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.45
    scene.world = world
    coll = collection("90_REVIEW_STUDIO")
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.002))
    floor = bpy.context.object
    floor.name = "Review ground | sole zero reference"
    move_to(floor, coll)
    material = bpy.data.materials.new("Review ground matte")
    material.diffuse_color = (0.18, 0.20, 0.21, 1)
    floor.data.materials.append(material)
    for name, position, energy, size in (("Key", (-3, -4, 5), 500, 4),
                                       ("Fill", (4, -1, 3), 280, 3),
                                       ("Rim", (1, 4, 4), 420, 3)):
        data = bpy.data.lights.new(name, "AREA")
        data.energy, data.shape, data.size = energy, "DISK", size
        obj = bpy.data.objects.new(name, data)
        coll.objects.link(obj)
        obj.location = position
        obj.rotation_euler = (V((0, 0, 0.85)) - obj.location).to_track_quat("-Z", "Y").to_euler()
    data = bpy.data.cameras.new("Review camera 46deg")
    camera = bpy.data.objects.new("Review camera 46deg", data)
    coll.objects.link(camera)
    camera.location = (2.5, -4.0, 3.5)
    target = V((0, 0, 0.78))
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = 1.90
    data.clip_start, data.clip_end = 0.01, 100
    scene.camera = camera
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_distance = 2.5
                area.spaces.active.region_3d.view_location = target
                area.spaces.active.region_3d.view_rotation = camera.rotation_euler.to_quaternion()
                area.spaces.active.shading.color_type = "MATERIAL"


def main():
    BASE.mkdir(parents=True, exist_ok=True)
    source, cleaned, cleanup = prepare_source()
    source_coll = bpy.data.collections["00_V03_HIGH_DETAIL__READONLY_AND_CLEANED"]
    deform_coll = collection("10_DEFORM_MESH__QUAD_RING_CANDIDATE")
    bake_coll = collection("20_BAKE_MESH__OPTIMIZED_CANDIDATE")
    rig_coll = collection("30_STANDARD_RIG__ACTIONS_AND_SOCKETS")
    builder, landmarks = make_cage(cleaned, deform_coll)
    cage = builder.finish("GON_DEFORM__QUAD_RING_SKIN", deform_coll, cleaned.data.materials)
    transfer_uv(cage, cleaned)
    rig = make_rig(rig_coll, landmarks)
    bind_weights(cage, rig, builder.weights)
    bake = make_bake_mesh(cage, rig, bake_coll)
    actions = make_actions(rig, landmarks)
    studio_setup()
    source.hide_render = True
    cleaned.hide_render = True
    bake.hide_render = True
    source.hide_set(True)
    cleaned.hide_set(True)
    bake.hide_set(True)
    source_coll.hide_render = True
    bake_coll.hide_render = True
    cage["production_asset"] = False
    cage["topology_method"] = "Closed quad-ring sections with explicit shoulder/elbow/wrist/hip/knee/ankle/finger support loops"
    cage["known_limits"] = "Disconnected closed clothing/body sections; no production seam approval; extreme poses require artist review"
    bpy.context.scene["production_asset"] = False
    bpy.context.scene["asset_status"] = "ART_CANDIDATE_UNAPPROVED"
    bpy.context.scene["scope"] = "Art resources only; no game code, atlas, runtime integration or device performance acceptance"
    bpy.context.scene.frame_set(1)
    activate(cage)
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    blend_path = BASE / "gon-production-candidate.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
    bpy.ops.object.select_all(action="DESELECT")
    cage.select_set(True)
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
        "working_scale": {"height_m": HEIGHT, "sole_z_m": 0, "front": "-Y", "up": "+Z"},
        "topology": {"source": mesh_stats(source), "cleaned_high_detail": mesh_stats(cleaned),
                     "deform": mesh_stats(cage), "bake_optimized": mesh_stats(bake),
                     "ring_parts": builder.parts, "ray_misses": builder.misses},
        "rig": {"bones": len(rig.data.bones), "deform_bones": sum(bone.use_deform for bone in rig.data.bones),
                "socket_bones": [bone.name for bone in rig.data.bones if bone.name.startswith("SOCKET_")],
                "actions": actions},
        "files": {"blend": blend_path.name, "glb": glb_path.name},
        "not_accepted": ["Production seam/topology approval", "Extreme-pose art approval",
                         "Atlas bake and runtime integration", "Real-device performance"],
    }
    (BASE / "validation/build-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("BUILD_COMPLETE", json.dumps({"deform": report["topology"]["deform"],
          "bake": report["topology"]["bake_optimized"], "rig": report["rig"]}, indent=2))


if __name__ == "__main__":
    main()
