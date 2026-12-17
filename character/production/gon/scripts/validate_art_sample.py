"""Reopen the delivered blend/GLB and record concrete art-source QA."""
from pathlib import Path
import hashlib
import json
import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[4]
BASE = ROOT / "character/production/gon"
SOURCE = ROOT / "character/review_assets/gon/gon-tripo-v03-full-review.blend"
EXPECTED = "4222ec8cadda4f0fa92be926546d0ab9a2ebb00a307c9679519fb3180b2b91e3"
ACTIONS = ["IDLE__in_place__loop", "WALK__in_place__loop", "RUN__in_place__loop",
           "TURN_180__in_place", "INTERACT__right_hand", "HURT__recoil_recover"]


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def matrix_delta(a, b):
    return max(abs(a[row][col] - b[row][col]) for row in range(4) for col in range(4))


def main():
    report = {"status": "ART_CANDIDATE_UNAPPROVED", "production_asset": False,
              "source_sha256_actual": sha256(SOURCE), "source_sha256_expected": EXPECTED,
              "source_unchanged": sha256(SOURCE) == EXPECTED}
    assert report["source_unchanged"]
    bpy.ops.wm.open_mainfile(filepath=str(BASE / "gon-production-candidate.blend"))
    rig = bpy.data.objects["GON_RIG__FK_IK_SOCKETS"]
    deform = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH" and obj.name.startswith("GON_DEFORM__"))
    required = ["Root", "pelvis", "spine.01", "chest", "neck", "head",
                "clavicle.L", "clavicle.R", "upper_arm.L", "upper_arm.R", "forearm.L", "forearm.R",
                "hand.L", "hand.R", "thigh.L", "thigh.R", "shin.L", "shin.R", "foot.L", "foot.R",
                "toe.L", "toe.R", "SOCKET_hand.L", "SOCKET_hand.R", "SOCKET_foot.L", "SOCKET_foot.R",
                "SOCKET_fishing_rod.R"]
    report["required_bones_present"] = all(name in rig.data.bones for name in required)
    report["bone_count"] = len(rig.data.bones)
    report["deform_bone_count"] = sum(bone.use_deform for bone in rig.data.bones)
    report["actions_in_blend"] = [action.name for action in bpy.data.actions]
    report["six_required_actions"] = all(name in bpy.data.actions for name in ACTIONS)
    report["extreme_action_present"] = "QA_JOINT_LIMITS__NOT_GAMEPLAY" in bpy.data.actions
    report["ik_switches"] = {name: rig[name] for name in ("ik_foot.L", "ik_foot.R", "ik_hand.L", "ik_hand.R")}
    report["mesh"] = {"vertices": len(deform.data.vertices), "polygons": len(deform.data.polygons),
                      "unweighted_vertices": sum(not vert.groups for vert in deform.data.vertices),
                      "max_influences": max(len([item for item in vert.groups if item.weight > 1e-7])
                                            for vert in deform.data.vertices),
                      "max_weight_sum_error": max(abs(sum(item.weight for item in vert.groups) - 1.0)
                                                  for vert in deform.data.vertices)}
    coords = np.array([deform.matrix_world @ vert.co for vert in deform.data.vertices])
    report["mesh"]["bounds_m"] = {"min": coords.min(axis=0).tolist(), "max": coords.max(axis=0).tolist()}
    report["mesh"]["uv_layers"] = [layer.name for layer in deform.data.uv_layers]
    report["packed_images"] = {image.name: bool(image.packed_file) for image in bpy.data.images
                               if image.source == "FILE" and image.users}
    report["all_used_images_packed"] = all(report["packed_images"].values())
    group_names = {group.index: group.name for group in deform.vertex_groups}
    report["anatomical_guards"] = {
        "head_vertices_with_non_head_weights": sum(
            any(group_names[item.group] != "head" and item.weight > 1e-7 for item in vert.groups)
            for vert in deform.data.vertices if vert.co.z >= 1.12),
        "heel_fin_vertices_remaining": sum(vert.co.z < 0.050 and vert.co.y > 0.088
                                           for vert in deform.data.vertices),
        "sleeve_vertices_with_finger_weights": sum(
            any(group_names[item.group].split(".")[0] in {"thumb", "index", "middle", "ring", "little"}
                and item.weight > 1e-7 for item in vert.groups)
            for vert in deform.data.vertices
            if abs(vert.co.x) >= 0.140 and 0.825 <= vert.co.z < 1.080),
    }
    loops = []
    for name, samples in (("IDLE__in_place__loop", 32), ("WALK__in_place__loop", 32), ("RUN__in_place__loop", 24)):
        rig.animation_data.action = bpy.data.actions[name]
        bpy.context.scene.frame_set(1)
        bpy.context.view_layer.update()
        first = {bone.name: bone.matrix.copy() for bone in rig.pose.bones}
        bpy.context.scene.frame_set(samples + 1)
        bpy.context.view_layer.update()
        delta = max(matrix_delta(first[bone.name], bone.matrix) for bone in rig.pose.bones)
        root_positions = []
        for frame in (1, 1 + samples // 2, samples + 1):
            bpy.context.scene.frame_set(frame)
            bpy.context.view_layer.update()
            root_positions.append(rig.pose.bones["Root"].head.copy())
        root_translation = max((point - root_positions[0]).length for point in root_positions[1:])
        loops.append({"action": name, "max_pose_matrix_delta": delta, "seam_exact": delta < 1e-6,
                      "root_translation_max_m": root_translation, "root_stays_in_place": root_translation < 1e-6})
    report["loop_pose_checks"] = loops
    rig.animation_data.action = bpy.data.actions["INTERACT__right_hand"]
    positions = []
    for frame in (1, 24, 48):
        bpy.context.scene.frame_set(frame)
        bpy.context.view_layer.update()
        positions.append(list(rig.pose.bones["SOCKET_fishing_rod.R"].head))
    report["fishing_socket_interact_positions_m"] = positions
    report["fishing_socket_follows_action"] = bool(np.abs(np.array(positions[0]) - np.array(positions[1])).max() > 0.05)
    attachment_checks = []
    action_frames = {
        "IDLE__in_place__loop": range(1, 34), "WALK__in_place__loop": range(1, 34),
        "RUN__in_place__loop": range(1, 26), "TURN_180__in_place": range(1, 25),
        "INTERACT__right_hand": range(1, 49), "HURT__recoil_recover": range(1, 25),
        "QA_JOINT_LIMITS__NOT_GAMEPLAY": (1, 9, 17, 25, 33, 41),
    }
    for action_name, frames in action_frames.items():
        rig.animation_data.action = bpy.data.actions[action_name]
        errors = {f"{kind}.{side}": 0.0 for kind in ("hand", "foot") for side in ("L", "R")}
        worst_frame = {name: 1 for name in errors}
        for frame in frames:
            bpy.context.scene.frame_set(frame)
            bpy.context.view_layer.update()
            for side in ("L", "R"):
                for kind in ("hand", "foot"):
                    key = f"{kind}.{side}"
                    error = (rig.pose.bones[key].head - rig.pose.bones[f"CTRL_{kind}_ik.{side}"].head).length
                    if error > errors[key]:
                        errors[key] = float(error)
                        worst_frame[key] = frame
        attachment_checks.append({"action": action_name, "max_target_error_m": errors,
                                  "worst_frames": worst_frame,
                                  "within_8mm": all(value <= 0.008 for value in errors.values())})
    report["ik_attachment_checks"] = attachment_checks
    report["blend_reopen_ok"] = True
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(BASE / "gon-production-candidate.glb"))
    report["glb"] = {
        "mesh_objects": sum(obj.type == "MESH" for obj in bpy.context.scene.objects),
        "armatures": sum(obj.type == "ARMATURE" for obj in bpy.context.scene.objects),
        "actions": [action.name for action in bpy.data.actions],
        "six_required_actions": bool(all(any(action.name == name or action.name.startswith(name) for action in bpy.data.actions)
                                         for name in ACTIONS)),
        "vertices": sum(len(obj.data.vertices) for obj in bpy.context.scene.objects if obj.type == "MESH"),
    }
    report["glb_reopen_ok"] = report["glb"]["mesh_objects"] > 0 and report["glb"]["armatures"] == 1
    checks = [report["source_unchanged"], report["required_bones_present"], report["six_required_actions"],
              report["extreme_action_present"], report["mesh"]["unweighted_vertices"] == 0,
              report["mesh"]["max_influences"] <= 4, report["mesh"]["max_weight_sum_error"] < 1e-4,
              report["all_used_images_packed"], all(item["seam_exact"] for item in loops),
              all(item["root_stays_in_place"] for item in loops),
              report["anatomical_guards"]["head_vertices_with_non_head_weights"] == 0,
              report["anatomical_guards"]["heel_fin_vertices_remaining"] == 0,
              report["anatomical_guards"]["sleeve_vertices_with_finger_weights"] == 0,
              all(item["within_8mm"] for item in attachment_checks),
              report["fishing_socket_follows_action"], report["blend_reopen_ok"], report["glb_reopen_ok"],
              report["glb"]["six_required_actions"]]
    report["technical_checks_passed"] = all(checks)
    report["art_approval"] = False
    report["scope_exclusions"] = ["game code", "WebP atlas", "runtime integration", "real-device performance"]
    (BASE / "validation/final-qa.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    if not report["technical_checks_passed"]:
        raise RuntimeError("One or more concrete art-source checks failed; see final-qa.json")


if __name__ == "__main__":
    main()
