"""Render fixed multi-view evidence for the ten static world-map studies.

Run with:
  /usr/local/bin/3dpy art/review_pipeline/render_world_map_studies.py
  /usr/local/bin/3dpy art/review_pipeline/render_world_map_studies.py -- --only ngl --resume
"""
from pathlib import Path
import argparse
import hashlib
import json
import math
import sys

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"art"/"review_assets"/"world_maps"
MAP_IDS=["exam_site","kukuroo_mountain","heavens_arena","yorknew_city","meteor_city",
         "greed_island","ngl","east_gorteau","black_whale","dark_continent"]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def mesh_objects():
    return [o for o in bpy.context.scene.objects if o.type=="MESH" and not o.hide_render]


def scene_bounds():
    points=[o.matrix_world@Vector(corner) for o in mesh_objects() for corner in o.bound_box]
    if not points:
        raise RuntimeError("Cannot render an empty map")
    lo=Vector([min(p[i] for p in points) for i in range(3)])
    hi=Vector([max(p[i] for p in points) for i in range(3)])
    return lo,hi,points


def point_camera(camera,target,azimuth=0.0,elevation=35.0,distance=160.0,top=False):
    target=Vector(target)
    if top:
        camera.location=target+Vector((0,0,distance))
        camera.rotation_euler=(0,0,0)
    else:
        a=math.radians(azimuth); e=math.radians(elevation)
        direction=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))
        camera.location=target+direction*distance
        camera.rotation_euler=(target-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.type="ORTHO"
    camera.data.clip_start=0.05
    camera.data.clip_end=max(500.0,distance*4.0)
    bpy.context.view_layer.update()


def fit_orthographic(camera,points,target,padding=1.12):
    inverse=camera.matrix_world.inverted()
    local=[inverse@p for p in points]
    width=max(p.x for p in local)-min(p.x for p in local)
    height=max(p.y for p in local)-min(p.y for p in local)
    camera.data.ortho_scale=max(width,height,1.0)*padding
    camera["review_target_m"]=list(target)
    camera["review_ortho_scale_m"]=camera.data.ortho_scale


def render_shot(scene,path):
    path.parent.mkdir(parents=True,exist_ok=True)
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    if not path.is_file() or path.stat().st_size<1000:
        raise RuntimeError(f"Render did not produce a usable PNG: {path}")


def label_font(size):
    for candidate in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf","/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf"):
        if Path(candidate).is_file():
            return ImageFont.truetype(candidate,size)
    return ImageFont.load_default()


def contact_sheet(entries,path,columns,thumb=320):
    entries=[(shot,label) for shot,label in entries if Path(shot).is_file()]
    if not entries:
        return
    font=label_font(17)
    bar=30; rows=math.ceil(len(entries)/columns)
    sheet=Image.new("RGB",(columns*thumb,rows*(thumb+bar)),(232,235,228))
    draw=ImageDraw.Draw(sheet)
    for i,(shot,label) in enumerate(entries):
        image=Image.open(shot).convert("RGB")
        image.thumbnail((thumb,thumb),Image.Resampling.LANCZOS)
        x=(i%columns)*thumb; y=(i//columns)*(thumb+bar)
        sheet.paste(image,(x+(thumb-image.width)//2,y+(thumb-image.height)//2))
        draw.text((x+8,y+thumb+5),label,fill=(28,49,55),font=font)
    sheet.save(path,optimize=True)


def valid_existing(path):
    return path.is_file() and path.stat().st_size>1000


def render_map(map_id,resume=False):
    folder=OUT/map_id
    blend=folder/(map_id+"-study.blend")
    metrics_path=folder/(map_id+"-metrics.json")
    metrics=json.loads(metrics_path.read_text())
    bpy.ops.wm.open_mainfile(filepath=str(blend))
    scene=bpy.context.scene
    scene.render.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.samples=32
    scene.render.resolution_x=800
    scene.render.resolution_y=800
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.film_transparent=False
    camera=scene.camera
    if camera is None:
        raise RuntimeError(f"Missing review camera in {blend}")
    review=folder/"review"
    orbit=review/"orbit"
    close=review/"closeups"
    lo,hi,points=scene_bounds()
    center=(lo+hi)/2
    orbit_entries=[]; shot_records=[]
    labels=["front","front_right45","right","back_right45","back","back_left45","left","front_left45"]
    for index,label in enumerate(labels):
        azimuth=-90+index*45
        point_camera(camera,center,azimuth,35,180)
        fit_orthographic(camera,points,center)
        path=orbit/(f"{index+1:02d}_{label}.png")
        if not (resume and valid_existing(path)):
            render_shot(scene,path)
        orbit_entries.append((path,label))
        shot_records.append({"kind":"orbit","view":label,"path":str(path.relative_to(ROOT)),"azimuth_deg":azimuth,"elevation_deg":35,"ortho_scale_m":camera.data.ortho_scale})
    point_camera(camera,center,top=True,distance=180)
    fit_orthographic(camera,points,center)
    top_path=orbit/"09_top.png"
    if not (resume and valid_existing(top_path)):
        render_shot(scene,top_path)
    orbit_entries.append((top_path,"top"))
    shot_records.append({"kind":"top","view":"top","path":str(top_path.relative_to(ROOT)),"ortho_scale_m":camera.data.ortho_scale})
    close_entries=[]
    majors=metrics.get("major_review_objects",[])[:3]
    for major_index,major in enumerate(majors,1):
        target=Vector(major["center"]); radius=float(major["radius"])
        for shot_index in range(5):
            azimuth=-90+shot_index*72
            point_camera(camera,target,azimuth,27,max(60,radius*4.5))
            camera.data.ortho_scale=radius*2.12
            filename=f"{major_index:02d}_{major['name']}_{shot_index+1}_{azimuth%360:03.0f}.png"
            path=close/filename
            if not (resume and valid_existing(path)):
                render_shot(scene,path)
            close_entries.append((path,f"{major['name']} / {shot_index+1}"))
            shot_records.append({"kind":"closeup","major":major["name"],"path":str(path.relative_to(ROOT)),"azimuth_deg":azimuth,"elevation_deg":27,"ortho_scale_m":radius*2.12})
    contact_sheet(orbit_entries,review/(map_id+"-nine-view.png"),3,320)
    contact_sheet(close_entries,review/(map_id+"-major-closeups.png"),5,300)
    point_camera(camera,center,-45,35,180)
    fit_orthographic(camera,points,center)
    scene["asset_status"]="RENDERED_CANDIDATE_NOT_APPROVED"
    scene["review_shot_count"]=len(shot_records)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend))
    metrics["status"]="RENDERED_CANDIDATE_NOT_APPROVED"
    metrics["review"]={
        "shot_count":len(shot_records),"orbit_views":8,"top_views":1,"major_objects":len(majors),"closeups_per_major":5,
        "resolution_px":[800,800],"engine":"Cycles CPU","samples":32,
        "nine_view":str((review/(map_id+"-nine-view.png")).relative_to(ROOT)),
        "major_closeups":str((review/(map_id+"-major-closeups.png")).relative_to(ROOT)),
        "bounds_m":{"min":list(lo),"max":list(hi)},
        "animated_objects":[o.name for o in scene.objects if o.animation_data and o.animation_data.action],
        "shots":shot_records,
    }
    metrics["files"]["blend"]["bytes"]=blend.stat().st_size
    metrics["files"]["blend"]["sha256"]=sha(blend)
    metrics_path.write_text(json.dumps(metrics,ensure_ascii=False,indent=2)+"\n")
    (review/"render-manifest.json").write_text(json.dumps(metrics["review"],ensure_ascii=False,indent=2)+"\n")
    print(f"RENDERED {map_id}: {len(shot_records)} shots",flush=True)


def main():
    argv=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only",help="Comma-separated map ids")
    parser.add_argument("--resume",action="store_true")
    args=parser.parse_args(argv)
    selected=args.only.split(",") if args.only else MAP_IDS
    unknown=[m for m in selected if m not in MAP_IDS]
    if unknown:
        parser.error("Unknown map ids: "+", ".join(unknown))
    for map_id in selected:
        render_map(map_id,args.resume)
    print("MAP_REVIEWS_COMPLETE "+",".join(selected),flush=True)


if __name__=="__main__":
    main()
