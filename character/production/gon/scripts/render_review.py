"""Render real Cycles review evidence for the editable Gon candidate.

--smoke: three full-body views only; does not save the blend.
--full: fixed orbit/closeups, editable extreme-pose QA action, and action video.
"""
from pathlib import Path
import argparse
import json
import math
import shutil
import subprocess
import sys
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[4]
BASE = ROOT / "character/production/gon"
BLEND = BASE / "gon-production-candidate.blend"
OUT = BASE / "renders"
V = Vector


def font(size):
    for path in ("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
                 "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def aim(camera, target):
    camera.rotation_euler = (V(target) - camera.location).to_track_quat("-Z", "Y").to_euler()


def shot(name, target, scale, azimuth=0, elevation=24, resolution=800):
    scene = bpy.context.scene
    camera = scene.camera
    angle = math.radians(azimuth)
    elev = math.radians(elevation)
    distance = 5
    direction = V((math.sin(angle) * math.cos(elev), -math.cos(angle) * math.cos(elev), math.sin(elev)))
    camera.location = V(target) + direction * distance
    aim(camera, target)
    camera.data.ortho_scale = scale
    scene.render.resolution_x = resolution
    scene.render.resolution_y = resolution
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 20 if resolution >= 700 else 10
    scene.cycles.seed = 0
    scene.cycles.use_animated_seed = False
    scene.render.filepath = str(OUT / name)
    bpy.ops.render.render(write_still=True)


def select_action(name, frame):
    rig = bpy.data.objects["GON_RIG__FK_IK_SOCKETS"]
    # Actions intentionally key only the channels they use. Clear all other
    # channels before switching so QA/finger poses cannot leak into Idle.
    reset_pose(rig)
    rig.animation_data.action = bpy.data.actions[name]
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    return rig


def reset_pose(rig):
    for bone in rig.pose.bones:
        bone.location = (0, 0, 0)
        bone.rotation_euler = (0, 0, 0)
        bone.scale = (1, 1, 1)
    for suffix in ("L", "R"):
        rig.pose.bones[f"CTRL_foot_ik.{suffix}"]["roll"] = 0.0


def set_world_offset(rig, name, offset):
    bone = rig.pose.bones[name]
    bone.location = bone.bone.matrix_local.to_3x3().inverted() @ V(offset)


def control(rig, name, position, rotation=(0, 0, 0), roll=None):
    bone = rig.pose.bones[name]
    bone.matrix = Matrix.Translation(V(position))
    bone.rotation_euler = rotation
    if roll is not None:
        bone["roll"] = roll


def extreme_pose(rig, pose):
    reset_pose(rig)
    ankles = {"L": V((-0.155, 0.018, 0.145)), "R": V((0.155, 0.018, 0.145))}
    wrists = {"L": V((-0.263, -0.002, 0.825)), "R": V((0.263, -0.002, 0.825))}
    for suffix, sign in (("L", -1), ("R", 1)):
        control(rig, f"CTRL_foot_ik.{suffix}", ankles[suffix])
        control(rig, f"CTRL_knee_pole.{suffix}", (sign * 0.14, -0.42, 0.40))
        control(rig, f"CTRL_hand_ik.{suffix}", wrists[suffix])
        control(rig, f"CTRL_elbow_pole.{suffix}", (sign * 0.34, 0.22, 0.88))
    if pose == 1:  # shoulder elevation, elbow flexion and wrist orientation
        for suffix, sign in (("L", -1), ("R", 1)):
            control(rig, f"CTRL_hand_ik.{suffix}", (sign * 0.19, -0.09, 1.075), (0.5, 0, sign * 0.6))
        rig.pose.bones["head"].rotation_euler[0] = -0.18
    elif pose == 2:  # deep squat and forward reach
        set_world_offset(rig, "pelvis", (0, 0, -0.27))
        rig.pose.bones["spine.01"].rotation_euler[0] = 0.32
        for suffix in ("L", "R"):
            control(rig, f"CTRL_hand_ik.{suffix}", (0.10 if suffix == "R" else -0.10, -0.23, 0.74))
    elif pose == 3:  # long lunge and planted feet
        set_world_offset(rig, "pelvis", (0, 0, -0.13))
        rig.pose.bones["pelvis"].rotation_euler[1] = 0.30
        control(rig, "CTRL_foot_ik.L", (-0.155, -0.30, 0.145), (-0.12, 0, 0), -0.12)
        control(rig, "CTRL_foot_ik.R", (0.155, 0.26, 0.145), (0.16, 0, 0), 0.16)
        for suffix, sign in (("L", -1), ("R", 1)):
            control(rig, f"CTRL_hand_ik.{suffix}", (sign * 0.20, -0.16, 0.87))
    elif pose == 4:  # counter-twist and crossed arms
        rig.pose.bones["pelvis"].rotation_euler[1] = 0.65
        rig.pose.bones["chest"].rotation_euler[1] = -0.85
        rig.pose.bones["spine.01"].rotation_euler[0] = 0.18
        control(rig, "CTRL_hand_ik.L", (-0.035, -0.10, 0.98), (0.4, 0.3, -0.4))
        control(rig, "CTRL_hand_ik.R", (0.035, -0.11, 0.92), (-0.2, -0.4, 0.5))
    elif pose == 5:  # toe roll, wrist deviation and all finger chains
        for suffix, sign in (("L", -1), ("R", 1)):
            control(rig, f"CTRL_foot_ik.{suffix}", ankles[suffix] + V((0, 0, 0.035)), (0.35, 0, 0), 0.65)
            control(rig, f"CTRL_hand_ik.{suffix}", (sign * 0.19, -0.13, 1.03), (0.8, 0.4, sign * 0.7))
            for bone in rig.pose.bones:
                if bone.name.endswith("." + suffix) and bone.name.split(".")[0] in {"thumb", "index", "middle", "ring", "little"}:
                    bone.rotation_euler[0] = 1.15
    if pose:
        # Extreme QA must test deformation, not unreachable IK targets. Clamp
        # each desired wrist to 92% of the measured upper-arm+forearm length
        # after the torso pose has moved the shoulder, preserving orientation.
        bpy.context.view_layer.update()
        for suffix in ("L", "R"):
            control_bone = rig.pose.bones[f"CTRL_hand_ik.{suffix}"]
            shoulder = rig.pose.bones[f"upper_arm.{suffix}"].head.copy()
            reach = (rig.data.bones[f"upper_arm.{suffix}"].length
                     + rig.data.bones[f"forearm.{suffix}"].length) * 0.92
            delta = control_bone.head - shoulder
            if delta.length > reach:
                matrix = control_bone.matrix.copy()
                matrix.translation = shoulder + delta.normalized() * reach
                control_bone.matrix = matrix
        bpy.context.view_layer.update()
    for bone in rig.pose.bones:
        bone.keyframe_insert(data_path="location", frame=1 + pose * 8, group=bone.name)
        bone.keyframe_insert(data_path="rotation_euler", frame=1 + pose * 8, group=bone.name)
    for suffix in ("L", "R"):
        rig.pose.bones[f"CTRL_foot_ik.{suffix}"].keyframe_insert(data_path='["roll"]', frame=1 + pose * 8)


def ensure_extreme_action():
    rig = bpy.data.objects["GON_RIG__FK_IK_SOCKETS"]
    previous = bpy.data.actions.get("QA_JOINT_LIMITS__NOT_GAMEPLAY")
    if previous is not None:
        bpy.data.actions.remove(previous)
    action = bpy.data.actions.new("QA_JOINT_LIMITS__NOT_GAMEPLAY")
    action.use_fake_user = True
    action["purpose"] = "Art review only; extreme poses are not gameplay animation"
    rig.animation_data.action = action
    for pose in range(6):
        extreme_pose(rig, pose)
    rig.animation_data.action = bpy.data.actions["IDLE__in_place__loop"]
    reset_pose(rig)
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=True)


def labeled(image, title, subtitle=""):
    canvas = Image.new("RGB", (image.width, image.height + 62), "#f3f1eb")
    canvas.paste(image, (0, 62))
    draw = ImageDraw.Draw(canvas)
    draw.text((16, 10), title, font=font(22), fill="#17251e")
    if subtitle:
        draw.text((16, 36), subtitle, font=font(14), fill="#526058")
    return canvas


def contact_sheet(items, columns, path, title):
    assert items
    width = max(item.width for item in items)
    height = max(item.height for item in items)
    rows = (len(items) + columns - 1) // columns
    sheet = Image.new("RGB", (columns * width, rows * height + 72), "#e6e4de")
    draw = ImageDraw.Draw(sheet)
    draw.text((18, 16), title, font=font(30), fill="#14251c")
    for index, item in enumerate(items):
        x, y = (index % columns) * width, 72 + (index // columns) * height
        sheet.paste(item, (x, y))
    sheet.save(path)


def full_review():
    ensure_extreme_action()
    # Creating and keying the QA action can leave unkeyed pose channels with
    # stale evaluated values in the same Blender session. Reopen the just-saved
    # file so every review view starts from the delivered Idle action state.
    bpy.ops.wm.open_mainfile(filepath=str(BLEND))
    orbit = []
    select_action("IDLE__in_place__loop", 1)
    for index in range(8):
        name = f"orbit-{index:02d}.png"
        shot(name, (0, 0, 0.79), 1.88, index * 45)
        orbit.append(labeled(Image.open(OUT / name).convert("RGB"), f"Orbit {index * 45} deg"))
    shot("top.png", (0, 0, 0.75), 1.88, 0, 89.9)
    orbit.append(labeled(Image.open(OUT / "top.png").convert("RGB"), "Top"))
    contact_sheet(orbit, 3, OUT / "gon-production-nine-view.png", "Gon production candidate | nine-view Cycles review")
    regions = [("head", (0, 0, 1.28), 0.72), ("costume-hands", (0, 0, 0.88), 0.84),
               ("boots", (0, -0.01, 0.20), 0.58)]
    closeups = []
    for label, target, scale in regions:
        for angle in (0, 72, 144, 216, 288):
            name = f"close-{label}-{angle:03d}.png"
            shot(name, target, scale, angle)
            closeups.append(labeled(Image.open(OUT / name).convert("RGB"), f"{label} | {angle} deg"))
    contact_sheet(closeups, 5, OUT / "gon-production-closeups.png", "Gon production candidate | head, costume/hands, boots")
    extreme = []
    for pose, title in enumerate(("Rest", "Shoulder / elbow / wrist", "Deep squat", "Long lunge",
                                  "Counter twist", "Toe roll / fingers")):
        select_action("QA_JOINT_LIMITS__NOT_GAMEPLAY", 1 + pose * 8)
        for view, angle in (("front", 0), ("side", 90)):
            name = f"extreme-{pose}-{view}.png"
            shot(name, (0, 0, 0.80), 1.88, angle, 18, 640)
            extreme.append(labeled(Image.open(OUT / name).convert("RGB"), f"{title} | {view}"))
    contact_sheet(extreme, 4, OUT / "gon-joint-extremes.png", "Editable QA_JOINT_LIMITS action | unapproved art review")
    render_limb_attachment_review()
    render_action_video()
    select_action("IDLE__in_place__loop", 1)


def render_limb_attachment_review():
    """Posed wrist/ankle close-ups for the reported limb-separation defect."""
    items = []
    for action_name, frame in (("RUN__in_place__loop", 10), ("TURN_180__in_place", 4)):
        rig = select_action(action_name, frame)
        for kind in ("hand", "foot"):
            for suffix in ("L", "R"):
                pose = rig.pose.bones[f"{kind}.{suffix}"]
                if kind == "hand":
                    target = pose.head.lerp(pose.tail, 0.45)
                    scale = 0.30
                else:
                    target = pose.head + V((0, 0, 0.025))
                    scale = 0.40
                name = f"attachment-{action_name.split('__')[0]}-{kind}-{suffix}.png"
                shot(name, target, scale, 25, 18, 640)
                title = f"{action_name.split('__')[0]} | {kind}.{suffix} | frame {frame}"
                items.append(labeled(Image.open(OUT / name).convert("RGB"), title))
                (OUT / name).unlink()
    contact_sheet(items, 4, OUT / "gon-limb-attachment-review.png",
                  "Wrist and ankle attachment | posed Cycles close-ups")


def render_action_video():
    temp = Path("/tmp/gon-action-preview")
    if temp.exists():
        shutil.rmtree(temp)
    temp.mkdir(parents=True)
    actions = [("IDLE__in_place__loop", 32), ("WALK__in_place__loop", 32),
               ("RUN__in_place__loop", 24), ("TURN_180__in_place", 24),
               ("INTERACT__right_hand", 48), ("HURT__recoil_recover", 24)]
    output_index = 0
    loop_checks = []
    for action_name, samples in actions:
        first_pixels = None
        for index in range(16):
            sample = round(index * samples / 16)
            frame = 1 + sample
            select_action(action_name, frame)
            name = f"action-{output_index:04d}.png"
            shot(name, (0, 0, 0.78), 1.82, 25, 20, 480)
            image = Image.open(OUT / name).convert("RGB")
            if index == 0:
                first_pixels = image.tobytes()
            image = labeled(image, action_name.replace("__", " | "), f"frame {frame} / {samples} | 30 fps source")
            image.save(temp / f"{output_index:04d}.png")
            output_index += 1
        if action_name in {"IDLE__in_place__loop", "WALK__in_place__loop", "RUN__in_place__loop"}:
            select_action(action_name, samples + 1)
            name = f"seam-{action_name}.png"
            shot(name, (0, 0, 0.78), 1.82, 25, 20, 480)
            seam = Image.open(OUT / name).convert("RGB")
            first = np.frombuffer(first_pixels, dtype=np.uint8).astype(np.int16)
            last = np.frombuffer(seam.tobytes(), dtype=np.uint8).astype(np.int16)
            delta = np.abs(first - last)
            changed_values = int(np.count_nonzero(delta))
            max_delta = int(delta.max())
            loop_checks.append({"action": action_name, "pixel_identical": changed_values == 0,
                                "changed_channel_values": changed_values,
                                "max_channel_delta_8bit": max_delta,
                                "mean_absolute_channel_delta_8bit": float(delta.mean()),
                                "equivalent_within_1lsb": max_delta <= 1})
            (OUT / name).unlink()
        for index in range(16):
            (OUT / f"action-{output_index - 16 + index:04d}.png").unlink()
    subprocess.run(["ffmpeg", "-y", "-framerate", "12", "-i", str(temp / "%04d.png"),
                    "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                    str(OUT / "gon-action-preview.mp4")], check=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    shutil.rmtree(temp)
    (BASE / "validation/loop-render-check.json").write_text(json.dumps(loop_checks, indent=2), encoding="utf-8")
    if not all(item["equivalent_within_1lsb"] for item in loop_checks):
        raise RuntimeError(f"Loop render mismatch beyond 8-bit rounding: {loop_checks}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--full", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if not args.smoke and not args.full:
        args.smoke = True
    OUT.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(BLEND))
    select_action("IDLE__in_place__loop", 1)
    if args.smoke:
        for label, angle in (("front", 0), ("side", 90), ("back", 180)):
            shot(f"smoke-{label}.png", (0, 0, 0.79), 1.88, angle, 24, 640)
        images = [labeled(Image.open(OUT / f"smoke-{label}.png").convert("RGB"), label)
                  for label in ("front", "side", "back")]
        contact_sheet(images, 3, OUT / "gon-production-smoke.png", "Gon production candidate | smoke review")
    else:
        full_review()


if __name__ == "__main__":
    main()
