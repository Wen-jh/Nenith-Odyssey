"""Render five-angle head, costume and boot close-ups of a full-body review source.

Example:
  blender --background --python-exit-code 1 --python render_full_body_closeups.py -- \
    ../review_assets/gon/gon-tripo-v03-full-review.blend /tmp/gon-full-closeups

Regions are height fractions for this static candidate workflow. Review the output
visually; rendering does not establish anatomical or production approval.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(args) != 2:
        raise SystemExit("Usage: render_full_body_closeups.py -- SOURCE.blend OUTPUT_DIR")
    source = Path(args[0]).resolve()
    output = Path(args[1]).resolve()
    output.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene = bpy.context.scene
    meshes = [obj for obj in scene.objects if obj.type == "MESH"]
    if not meshes or scene.camera is None:
        raise RuntimeError("A non-empty mesh scene and review camera are required")
    coords = [obj.matrix_world @ Vector(corner) for obj in meshes for corner in obj.bound_box]
    low = Vector([min(v[i] for v in coords) for i in range(3)])
    high = Vector([max(v[i] for v in coords) for i in range(3)])
    height = high.z - low.z
    if not math.isfinite(height) or height <= 1e-7:
        raise RuntimeError("Invalid model height")

    camera = scene.camera
    camera.data.type = "ORTHO"
    camera.data.clip_start = height * 0.0001
    camera.data.clip_end = height * 100
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.render.resolution_x = 800
    scene.render.resolution_y = 800
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    regions = {"head": (0.83, 0.38), "costume": (0.55, 0.42), "boots": (0.12, 0.30)}
    for region, (z_fraction, scale_fraction) in regions.items():
        center = Vector((
            (low.x + high.x) * 0.5,
            (low.y + high.y) * 0.5,
            low.z + height * z_fraction,
        ))
        camera.data.ortho_scale = height * scale_fraction
        for index, degrees in enumerate((0, 72, 144, 216, 288)):
            angle = math.radians(degrees)
            elevation = math.radians(12)
            direction = Vector((
                math.cos(angle) * math.cos(elevation),
                math.sin(angle) * math.cos(elevation),
                math.sin(elevation),
            ))
            camera.location = center + direction * height * 4
            camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
            scene.render.filepath = str(output / f"{region}_{index + 1}_{degrees:03d}.png")
            bpy.ops.render.render(write_still=True)
    print(f"Rendered 15 regional close-ups to {output}")


if __name__ == "__main__":
    main()
