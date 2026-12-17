"""Measure the immutable V03 source without modifying it.

Run from the repository root:
  /usr/local/bin/3dpy character/production/gon/scripts/analyze_source.py
"""
from pathlib import Path
import hashlib
import json
import bpy
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / "character/production/gon/validation"
SOURCE = ROOT / "character/review_assets/gon/gon-tripo-v03-full-review.blend"
EXPECTED = "4222ec8cadda4f0fa92be926546d0ab9a2ebb00a307c9679519fb3180b2b91e3"


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def array_bounds(coords):
    return {"min": coords.min(axis=0).tolist(), "max": coords.max(axis=0).tolist()}


def main():
    assert sha256(SOURCE) == EXPECTED, "V03 source hash changed; refusing to continue"
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    report = {
        "schema_version": 1,
        "source": str(SOURCE.relative_to(ROOT)),
        "sha256": EXPECTED,
        "blender": bpy.app.version_string,
        "production_asset": False,
        "source_modified": False,
        "objects": [],
        "images": [],
    }
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    assert len(meshes) == 1, f"Expected one V03 mesh, found {len(meshes)}"
    for obj in bpy.context.scene.objects:
        report["objects"].append({
            "name": obj.name,
            "type": obj.type,
            "location": list(obj.location),
            "rotation_euler": list(obj.rotation_euler),
            "scale": list(obj.scale),
            "world_matrix": [list(row) for row in obj.matrix_world],
        })
    for image in bpy.data.images:
        report["images"].append({
            "name": image.name,
            "size": list(image.size),
            "packed": bool(image.packed_file),
            "filepath": image.filepath,
            "colorspace": image.colorspace_settings.name,
        })
    obj = meshes[0]
    mesh = obj.data
    coords = np.empty(len(mesh.vertices) * 3, dtype=np.float64)
    mesh.vertices.foreach_get("co", coords)
    coords = coords.reshape(-1, 3)
    world = np.array(obj.matrix_world, dtype=np.float64)
    world_coords = coords @ world[:3, :3].T + world[:3, 3]
    report["mesh"] = {
        "vertices": len(mesh.vertices),
        "edges": len(mesh.edges),
        "polygons": len(mesh.polygons),
        "uv_layers": [layer.name for layer in mesh.uv_layers],
        "materials": [mat.name if mat else None for mat in mesh.materials],
        "local_bounds": array_bounds(coords),
        "world_bounds": array_bounds(world_coords),
        "has_custom_normals": mesh.has_custom_normals,
    }
    edges = np.empty(len(mesh.edges) * 2, dtype=np.int32)
    mesh.edges.foreach_get("vertices", edges)
    edges = edges.reshape(-1, 2)
    rows = np.concatenate((edges[:, 0], edges[:, 1]))
    cols = np.concatenate((edges[:, 1], edges[:, 0]))
    graph = coo_matrix((np.ones(len(rows), dtype=np.uint8), (rows, cols)),
                       shape=(len(mesh.vertices), len(mesh.vertices))).tocsr()
    count, labels = connected_components(graph, directed=False)
    sizes = np.bincount(labels)
    components = []
    for index in range(count):
        selected = labels == index
        points = coords[selected]
        lo, hi = points.min(axis=0), points.max(axis=0)
        span = hi - lo
        components.append({
            "index": index,
            "vertices": int(sizes[index]),
            "bounds": array_bounds(points),
            "span": span.tolist(),
            "thickness_ratio": float(span.min() / max(span.max(), 1e-12)),
            "near_sole": bool(hi[2] < -0.43),
        })
    components.sort(key=lambda item: item["vertices"], reverse=True)
    report["components"] = {
        "count": count,
        "largest": components[:30],
        "near_sole_candidates": [item for item in components if item["near_sole"]],
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "source-analysis.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({
        "mesh": report["mesh"],
        "images": report["images"],
        "components": report["components"],
    }, indent=2))


if __name__ == "__main__":
    main()
