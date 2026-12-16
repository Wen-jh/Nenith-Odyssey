"""Pack deterministic transparent WebP sheets from the Blender review renders."""
import argparse
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "art/whale_visuals"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def png(path):
    with Image.open(path) as image:
        return image.convert("RGBA")


def pack(source, output):
    camera = read_json(source / "camera.json")
    width, height = camera["width"], camera["height"]
    rows = 1 + camera["frames"] * len(camera["strides"])
    gon = Image.new("RGBA", (width * 8, height * rows))
    feet = []
    for direction in range(8):
        feet.append(read_json(source / f"gon-{direction}.json"))
        if len(feet[-1]) != rows:
            raise ValueError(f"Missing contact frames for direction {direction}")
        for row in range(rows):
            frame = png(source / f"gon-{direction}-{row:02}.png")
            bbox = frame.getbbox()
            if not bbox or bbox[0] < 1 or bbox[1] < 1 or bbox[2] >= width or bbox[3] >= height:
                raise ValueError(f"Empty or clipped actor frame {direction}:{row}: {bbox}")
            gon.paste(frame, (direction * width, row * height))

    sprites, depths = [], {}
    for filename in sorted(source.glob("*.json")):
        key = filename.stem
        if key == "camera" or key.startswith("gon-"):
            continue
        image = png(filename.with_suffix(".png"))
        bbox = image.getbbox()
        if not bbox:
            raise ValueError(f"Empty scenery sprite {key}")
        metadata = read_json(filename)
        ax, ay = metadata["anchor"]
        if "depth" in metadata:
            depths[key] = metadata["depth"]
        sprites.append((key, image.crop(bbox), ax - bbox[0], ay - bbox[1]))

    atlas_width = 1536
    x = y = shelf = 0
    layout = {}
    for key, image, ax, ay in sorted(sprites, key=lambda sprite: -sprite[1].height):
        if image.width > atlas_width:
            raise ValueError(f"{key} exceeds scenery atlas width")
        if x + image.width > atlas_width:
            y += shelf + 2
            x = shelf = 0
        layout[key] = [x, y, image.width, image.height, ax, ay]
        x += image.width + 2
        shelf = max(shelf, image.height)
    scenery = Image.new("RGBA", (atlas_width, y + shelf))
    for key, image, _, _ in sprites:
        scenery.paste(image, tuple(layout[key][:2]))

    output.mkdir(parents=True, exist_ok=True)
    gon.save(output / "gon.webp", quality=91, method=6)
    scenery.save(output / "scenery.webp", quality=90, method=6)
    metadata = {"camera": camera, "feet": feet, "rects": layout, "depths": depths}
    (output / "frames.json").write_text(json.dumps(metadata, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frames", type=Path)
    parser.add_argument("--output", type=Path, default=OUT)
    args = parser.parse_args()
    pack(args.frames, args.output)
