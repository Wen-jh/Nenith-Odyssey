"""Reopen and validate all ten world-map studies, exports and review evidence.

A successful structural check is not art, navigation, canon-layout or production
approval. Any missing file, hash mismatch or invalid scene fails the command.
"""
from pathlib import Path
import hashlib
import json
import struct

import bpy
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"art"/"review_assets"/"world_maps"
MAP_IDS=["exam_site","kukuroo_mountain","heavens_arena","yorknew_city","meteor_city",
         "greed_island","ngl","east_gorteau","black_whale","dark_continent"]


def sha(path):
    digest=hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda:handle.read(1024*1024),b""):
            digest.update(chunk)
    return digest.hexdigest()


def read_glb(path):
    data=path.read_bytes()
    if len(data)<28:
        raise ValueError("GLB too short")
    magic,version,declared=struct.unpack_from("<4sII",data,0)
    if magic!=b"glTF" or version!=2 or declared!=len(data):
        raise ValueError("Invalid GLB header or declared byte length")
    chunk_length,chunk_type=struct.unpack_from("<I4s",data,12)
    if chunk_type!=b"JSON" or 20+chunk_length>len(data):
        raise ValueError("Missing GLB JSON chunk")
    document=json.loads(data[20:20+chunk_length].decode("utf-8").rstrip(" \t\r\n\0"))
    if not document.get("meshes"):
        raise ValueError("GLB has no mesh")
    if document.get("animations"):
        raise ValueError("Static study unexpectedly contains animation")
    if document.get("cameras"):
        raise ValueError("Review camera leaked into the GLB export")
    return document


def main():
    failures=[]; reports=[]; total_shots=0
    for map_id in MAP_IDS:
        folder=OUT/map_id
        metrics_path=folder/(map_id+"-metrics.json")
        blend=folder/(map_id+"-study.blend")
        glb=folder/(map_id+"-study.glb")
        try:
            metrics=json.loads(metrics_path.read_text())
            if metrics["status"]!="RENDERED_CANDIDATE_NOT_APPROVED":
                raise ValueError("Map has not completed the rendered review state")
            if metrics["production_asset"] is not False or metrics["art_approval"] is not False:
                raise ValueError("Static candidate was promoted without approval")
            if sha(blend)!=metrics["files"]["blend"]["sha256"]:
                raise ValueError("Blend SHA256 mismatch")
            if sha(glb)!=metrics["files"]["glb"]["sha256"]:
                raise ValueError("GLB SHA256 mismatch")
            glb_document=read_glb(glb)
            bpy.ops.wm.open_mainfile(filepath=str(blend))
            scene=bpy.context.scene
            meshes=[o for o in scene.objects if o.type=="MESH"]
            if not meshes or scene.camera is None:
                raise ValueError("Saved blend is empty or lacks its review camera")
            if scene.unit_settings.system!="METRIC" or scene.unit_settings.scale_length!=1.0:
                raise ValueError("Scene is not one Blender unit per meter")
            if scene.get("asset_status")!="RENDERED_CANDIDATE_NOT_APPROVED":
                raise ValueError("Saved scene status does not match rendered metrics")
            animated=[o.name for o in scene.objects if o.animation_data and o.animation_data.action]
            if animated:
                raise ValueError("Static blend contains animated objects: "+", ".join(animated))
            review=metrics["review"]
            inspection=review.get("visual_inspection",{})
            if inspection.get("inspected_contact_sheets") is not True or not inspection.get("notes"):
                raise ValueError("Missing actual contact-sheet inspection record")
            expected=9+5*min(3,len(metrics["major_review_objects"]))
            if review["shot_count"]!=expected or len(review["shots"])!=expected:
                raise ValueError(f"Expected {expected} review shots")
            for shot in review["shots"]:
                path=ROOT/shot["path"]
                if not path.is_file() or path.stat().st_size<1000:
                    raise ValueError("Missing or empty review PNG: "+str(path))
                with Image.open(path) as image:
                    if image.size!=(800,800):
                        raise ValueError("Wrong review resolution: "+str(path))
            for key in ("nine_view","major_closeups"):
                path=ROOT/review[key]
                if not path.is_file() or path.stat().st_size<1000:
                    raise ValueError("Missing contact sheet: "+str(path))
            routes=metrics["route_studies"]
            if not routes or any(route.get("navigation_approved") is not False for route in routes):
                raise ValueError("Route study lacks an explicit unapproved-navigation boundary")
            if map_id=="greed_island" and any(route.get("public_shipping_route") is not False for route in routes):
                raise ValueError("Greed Island was given a public shipping route")
            if map_id=="ngl" and any(route.get("industrial_assets") is not False for route in routes):
                raise ValueError("NGL industrial-asset boundary missing")
            if map_id=="black_whale" and any(route.get("land_city") is not False or route.get("interior_modeled") is not False for route in routes):
                raise ValueError("Black Whale vessel/interior boundary missing")
            if map_id=="dark_continent" and any(route.get("complete_continent_map") is not False or route.get("named_unknown_species_or_geography") is not False for route in routes):
                raise ValueError("Dark Continent unknown-world boundary missing")
            total_shots+=expected
            reports.append({"id":map_id,"passed":True,"mesh_objects":len(meshes),
                            "triangles_with_instances":metrics["mesh"]["triangles_with_instances"],
                            "review_shots":expected,"glb_meshes":len(glb_document["meshes"]),
                            "blend_sha256":metrics["files"]["blend"]["sha256"],"glb_sha256":metrics["files"]["glb"]["sha256"]})
            print(f"PASS {map_id}: {len(meshes)} mesh objects, {expected} review shots",flush=True)
        except Exception as exc:
            failures.append({"id":map_id,"error":str(exc)})
            reports.append({"id":map_id,"passed":False,"error":str(exc)})
            print(f"FAIL {map_id}: {exc}",flush=True)
    catalog=json.loads((ROOT/"art"/"review_assets"/"review-catalog.json").read_text())
    future=[r for r in catalog["records"] if r.get("type")=="future_map"]
    if len(future)!=10 or catalog.get("future_map_count")!=10 or catalog.get("model_count")!=37:
        failures.append({"id":"review-catalog","error":"Future-map or formal-model counts changed incorrectly"})
    for record in future:
        region=record["region"]
        expected=f"art/review_assets/world_maps/{region}/{region}-study.glb"
        if record.get("status")!="RENDERED_CANDIDATE_NOT_APPROVED" or record.get("file")!=expected or record.get("production_asset") is not False:
            failures.append({"id":"catalog:"+region,"error":"Catalog status, path or production flag mismatch"})
    result={"schema_version":1,"date":"2026-12-16","passed":not failures,"maps":reports,
            "total_maps":len(MAP_IDS),"total_review_shots":total_shots,"failures":failures,
            "approval_boundary":"Structural/render evidence only; no canon-layout, art, navigation, gameplay or production approval."}
    (OUT/"world-map-study-validation.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    if failures:
        raise SystemExit(f"World-map validation failed for {len(failures)} item(s)")
    print(f"PASS all {len(MAP_IDS)} world-map studies and {total_shots} review shots",flush=True)


if __name__=="__main__":
    main()
