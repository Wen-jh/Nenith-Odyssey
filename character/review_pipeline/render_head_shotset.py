"""Render a saved head-review Blender file as eight orbit views plus one top view.

Example:
  blender --background --python-exit-code 1 --python render_head_shotset.py -- \
    ../review_assets/gon/gon-tripo-v03-head-review.blend /tmp/gon-head-shotset

This script does not modify the saved source file. It produces static candidate
review evidence, not art approval or production certification.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(args) != 2:
        raise SystemExit("Usage: render_head_shotset.py -- SOURCE.blend OUTPUT_DIR")

    source = Path(args[0]).resolve()
    output = Path(args[1]).resolve()
    output.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene = bpy.context.scene
    meshes = [obj for obj in scene.objects if obj.type == "MESH"]
    if not meshes:
        raise RuntimeError("Empty model scene")
    if scene.camera is None:
        raise RuntimeError("The review source has no camera")

    coords = [
        obj.matrix_world @ Vector(corner)
        for obj in meshes
        for corner in obj.bound_box
    ]
    low = Vector([min(v[i] for v in coords) for i in range(3)])
    high = Vector([max(v[i] for v in coords) for i in range(3)])
    center = (low + high) * 0.5
    span = max(high - low)
    if not math.isfinite(span) or span <= 1e-7:
        raise RuntimeError("Invalid model bounds")

    camera = scene.camera
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = span * 1.22
    camera.data.clip_start = span * 0.0001
    camera.data.clip_end = span * 100
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.render.resolution_x = 800
    scene.render.resolution_y = 800
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    labels = [
        "front", "front_left45", "left", "back_left45",
        "back", "back_right45", "right", "front_right45",
    ]
    for index, label in enumerate(labels):
        angle = math.radians(index * 45)
        elevation = math.radians(16)
        direction = Vector((
            math.cos(angle) * math.cos(elevation),
            math.sin(angle) * math.cos(elevation),
            math.sin(elevation),
        ))
        camera.location = center + direction * span * 4
        camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(output / f"{label}.png")
        bpy.ops.render.render(write_still=True)

    camera.location = center + Vector((0, 0, span * 4))
    camera.rotation_euler = (0, 0, 0)
    camera.data.ortho_scale = span * 1.15
    scene.render.filepath = str(output / "top.png")
    bpy.ops.render.render(write_still=True)
    print(f"Rendered 8 orbit views and top view to {output}")


if __name__ == "__main__":
    main()
