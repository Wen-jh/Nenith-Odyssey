"""Build ten static, non-canonical world-map art studies in Blender.

Run with:
  /usr/local/bin/3dpy art/review_pipeline/build_world_map_studies.py
  /usr/local/bin/3dpy art/review_pipeline/build_world_map_studies.py -- --only ngl,black_whale

These are editable environment candidates, not official layouts, navigation meshes,
M3 production approvals, or assertions about unshown canon geography.
"""
from pathlib import Path
import argparse
import hashlib
import json
import math
import random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "art" / "review_assets" / "world_maps"
ASSETS = ROOT / "art" / "review_assets" / "whale_island"
SEED = 2601216
RNG = random.Random(SEED)
MAT = {}
PROTO = {}
SOURCES = set()
MAJORS = []
PATH_SERIAL = 0

META = {
    "exam_site": ("猎人考试会场", "可变考点的入口与登记区美术研究", "考点每届可变；本布局不是唯一或永久官方地址。"),
    "kukuroo_mountain": ("枯枯戮山", "宅邸外围、巨大门扉与登山路径研究", "只构建外围候选，不推断可无条件进入的宅邸内部。"),
    "heavens_arena": ("天空竞技场", "城市中的竞技塔与入口广场研究", "外部体量为游戏化候选；楼层晋级和内部房间没有完整建模。"),
    "yorknew_city": ("友克鑫市", "拍卖建筑、街区与市场道路研究", "街区为原创组合，不声称还原原作城市坐标或角色时间线。"),
    "meteor_city": ("流星街", "原作未详尽描绘区域的聚落美术研究", "废墟、水塔和街巷均属非官方视觉推演。"),
    "greed_island": ("贪婪之岛", "特殊游戏规则下的海岸与到达广场研究", "进入方式属于游戏规则；本场景不是公共航线岛屿或完整官方地图。"),
    "ngl": ("NGL 自治国", "自然保护地、简易边境与步行桥研究", "不加入现代工业设施；实际边境与道路布局未作官方断言。"),
    "east_gorteau": ("东果陀共和国", "宫殿外围、庭园与仪式性道路研究", "未锁定危机前后时间状态，建筑与道路为原创构图。"),
    "black_whale": ("黑鲸号", "远洋大型多层船舶外观与甲板分区研究", "这是航行载具，不是陆地城市；内部层级与精确甲板数未作官方还原。"),
    "dark_continent": ("黑暗大陆", "未知海岸与远征尺度的非官方美术研究", "未知区必须保持未知；本场景不是官方全图，不命名未知生物或地理事实。"),
}


def linear(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def color(hex_value):
    h = hex_value.lstrip("#")
    return tuple(linear(int(h[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)


def material(key, hex_value, roughness=0.75, metallic=0.0, emission=0.0):
    m = bpy.data.materials.new(key)
    m.diffuse_color = color(hex_value)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color(hex_value)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission:
        bsdf.inputs["Emission Color"].default_value = color(hex_value)
        bsdf.inputs["Emission Strength"].default_value = emission
    MAT[key] = m
    return m


def palette():
    material("deep", "#24434B")
    material("sea", "#3D8C86", 0.28)
    material("water", "#397F91", 0.22, 0.08)
    material("grass", "#84A989")
    material("grass_dark", "#52765E")
    material("sand", "#E8C993")
    material("ivory", "#F6F0E1")
    material("coral", "#DA8365")
    material("rust", "#BA7051")
    material("plum", "#4A526C")
    material("stone", "#8A9690")
    material("stone_light", "#B8C0B4")
    material("stone_dark", "#596862")
    material("wood", "#795944")
    material("wood_light", "#AC865E")
    material("roof", "#415867")
    material("glass", "#6D9FA8", 0.22, 0.15)
    material("metal", "#58646B", 0.42, 0.55)
    material("gold", "#D5AE58", 0.38, 0.35)
    material("dust", "#AA8E69")
    material("scrap", "#74766E", 0.8, 0.2)
    material("leaf", "#4F8062")
    material("leaf_light", "#81A96C")
    material("unknown", "#53636B")
    material("lamp", "#F2C773", 0.5, 0.0, 0.35)


def finish(obj, name, mat=None, bevel=0):
    obj.name = name
    if mat:
        obj.data.materials.append(MAT[mat] if isinstance(mat, str) else mat)
    if bevel:
        mod = obj.modifiers.new("Small crafted edge", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    return obj


def box(name, loc, size, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, name, mat, bevel)


def cyl(name, loc, radius, depth, mat, vertices=20, radius2=None):
    if radius2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius, radius2=radius2, depth=depth, location=loc)
    return finish(bpy.context.object, name, mat)


def sphere(name, loc, scale, mat, segments=16, rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=loc)
    o = bpy.context.object
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, name, mat)


def mesh(name, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return finish(obj, name, mat)


def beam(name, a, b, radius, mat, vertices=10):
    a, b = Vector(a), Vector(b)
    o = cyl(name, (a + b) / 2, radius, (b - a).length, mat, vertices)
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return o


def path(name, points, width=3.0, mat="sand", z=0.035):
    global PATH_SERIAL
    for i, (a, b) in enumerate(zip(points, points[1:])):
        ax, ay = a[:2]
        bx, by = b[:2]
        length = math.hypot(bx - ax, by - ay)
        lift = z + PATH_SERIAL * 0.0007
        PATH_SERIAL += 1
        o = box(f"{name} segment {i+1}", ((ax + bx) / 2, (ay + by) / 2, lift), (width, length, 0.07), mat)
        o.rotation_euler.z = -math.atan2(bx - ax, by - ay)


def stairs(name, start, count, width, tread, rise, mat="stone_light", direction=1):
    x, y, z = start
    for i in range(count):
        box(f"{name} step {i+1}", (x, y + direction * i * tread, z + (i + 1) * rise / 2),
            (width, tread + 0.03, (i + 1) * rise), mat)


def gable_roof(name, center, width, depth, rise, mat="roof"):
    x, y, z = center
    v = [(x-width/2,y-depth/2,z),(x+width/2,y-depth/2,z),(x,y-depth/2,z+rise),
         (x-width/2,y+depth/2,z),(x+width/2,y+depth/2,z),(x,y+depth/2,z+rise)]
    return mesh(name, v, [(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)], mat)


def building(name, xy, size, floors=1, body="ivory", roof="roof", awning=False):
    x, y = xy
    w, d, floor_h = size
    h = floors * floor_h
    box(f"{name} foundation", (x,y,0.18), (w+0.5,d+0.5,0.36), "stone_dark", 0.06)
    box(f"{name} walls", (x,y,h/2+0.3), (w,d,h), body, 0.08)
    if roof == "flat":
        box(f"{name} parapet", (x,y,h+0.48), (w+0.5,d+0.5,0.35), "stone_dark", 0.04)
    else:
        gable_roof(f"{name} roof", (x,y,h+0.3), w+0.8,d+0.8,min(w*0.28,2.8),roof)
    door_w, door_h = min(1.25,w*0.22), min(2.35,floor_h*0.8)
    box(f"{name} pedestrian door {door_w:.2f}x{door_h:.2f}m", (x,y-d/2-0.035,0.3+door_h/2), (door_w,0.12,door_h), "deep")
    for floor in range(floors):
        z = 0.3 + floor*floor_h + floor_h*0.62
        count = max(2, int(w/3))
        for j in range(count):
            wx = x + (j-(count-1)/2)*min(3.0,w/(count+0.3))
            if floor == 0 and abs(wx-x) < door_w:
                continue
            box(f"{name} front window {floor+1}-{j+1}", (wx,y-d/2-0.06,z), (1.25,0.10,1.25), "glass", 0.02)
        for side in (-1,1):
            box(f"{name} side window {floor+1}-{side}", (x+side*(w/2+0.055),y,z), (0.10,1.25,1.25), "glass", 0.02)
    if awning:
        o = box(f"{name} awning", (x,y-d/2-1.0,2.55), (w*0.72,2.0,0.14), "coral")
        o.rotation_euler.x = math.radians(8)
        for side in (-1,1):
            beam(f"{name} awning support {side}", (x+side*w*0.31,y-d/2-1.8,0), (x+side*w*0.31,y-d/2-1.8,2.5), 0.06,"wood")
    return h


def tower_windows(name, x, y, radius, z, count=20):
    for i in range(count):
        a = i*math.tau/count
        o = box(f"{name} glazing {i+1}", (x+math.cos(a)*(radius+0.05),y+math.sin(a)*(radius+0.05),z),
                (0.85,0.13,1.35), "glass")
        o.rotation_euler.z = a + math.pi/2


def lamp_post(x, y, height=3.4):
    cyl("Path light post", (x,y,height/2), 0.075, height, "metal", 10)
    box("Path light head", (x,y,height), (0.42,0.42,0.48), "lamp", 0.04)
    box("Path light cap", (x,y,height+0.3), (0.60,0.60,0.12), "deep")


def fence(name, a, b, height=1.0, spacing=2.0, mat="wood"):
    ax,ay=a; bx,by=b
    length=math.hypot(bx-ax,by-ay)
    count=max(1,math.ceil(length/spacing))
    for i in range(count+1):
        t=i/count; x=ax+(bx-ax)*t; y=ay+(by-ay)*t
        box(f"{name} post {i}",(x,y,height/2),(0.12,0.12,height),mat)
    for z in (height*0.42,height*0.86):
        beam(f"{name} rail {z:.2f}",(ax,ay,z),(bx,by,z),0.055,mat,8)


def major(name, center, radius):
    obj=bpy.data.objects.new("MAJOR_"+name,None)
    bpy.context.collection.objects.link(obj)
    obj.location=center
    obj["review_radius_m"]=radius
    MAJORS.append({"name":name,"center":list(center),"radius":radius})


def import_proto(kind):
    if kind in PROTO:
        return PROTO[kind]
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(ASSETS/(kind+".glb")))
    imported=[o for o in bpy.context.scene.objects if o not in before and o.type=="MESH"]
    if not imported:
        raise RuntimeError(f"No mesh in reusable asset {kind}")
    bpy.ops.object.select_all(action="DESELECT")
    for o in imported:
        o.select_set(True)
    bpy.context.view_layer.objects.active=imported[0]
    bpy.ops.object.join()
    obj=bpy.context.object
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    coords=[v.co for v in obj.data.vertices]
    lo=Vector([min(v[i] for v in coords) for i in range(3)])
    hi=Vector([max(v[i] for v in coords) for i in range(3)])
    offset=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
    for v in obj.data.vertices:
        v.co-=offset
    obj.name="REUSED_"+kind
    obj["source_asset"]=f"art/review_assets/whale_island/{kind}.glb"
    PROTO[kind]=obj
    SOURCES.add(f"art/review_assets/whale_island/{kind}.glb")
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    return obj


def place(kind, xy, scale=1.0, yaw=0.0, z=0.0):
    proto=import_proto(kind)
    obj=proto.copy()
    obj.data=proto.data
    bpy.context.collection.objects.link(obj)
    obj.name=f"Reused {kind} at {xy[0]:.1f},{xy[1]:.1f}"
    obj.location=(xy[0],xy[1],z)
    obj.scale=(scale,)*3
    obj.rotation_euler.z=yaw
    return obj


def scatter(kind, count, bounds, scale_range=(0.8,1.2), exclude=18, z=0.0):
    xmin,xmax,ymin,ymax=bounds
    placed=0
    for _ in range(count*12):
        if placed>=count:
            break
        x=RNG.uniform(xmin,xmax); y=RNG.uniform(ymin,ymax)
        if abs(x)<exclude and abs(y)<exclude:
            continue
        place(kind,(x,y),RNG.uniform(*scale_range),RNG.uniform(0,math.tau),z)
        placed+=1


def base(ground="grass", water=False, size=72):
    box("Diorama thickness", (0,0,-1.12),(size,size,2.0),"deep",0.20)
    box("Walkable ground",(0,0,-0.06),(size-0.5,size-0.5,0.12),ground)
    if water:
        box("Surrounding water",(0,0,0.035),(size-0.4,size-0.4,0.07),"water")
    for x in (-size/2+1,size/2-1):
        box("Diorama edge band",(x,0,-0.04),(0.20,size,0.16),"gold")


def hill(name, xy, radius, height, mat="grass_dark"):
    x,y=xy
    segments=20
    profile=((1.00,0.00),(0.93,0.13),(0.70,0.45),(0.43,0.76),(0.18,0.97))
    vertices=[]
    for ring,(r,z) in enumerate(profile):
        for i in range(segments):
            a=i*math.tau/segments
            irregular=1.0+0.075*math.sin(i*1.71+ring*0.63)+0.035*math.sin(i*3.17-ring)
            vertices.append((x+math.cos(a)*radius*r*irregular,
                             y+math.sin(a)*radius*r*irregular,
                             z*height+0.025*height*math.sin(i*1.37+ring)))
    faces=[tuple(reversed(range(segments)))]
    for ring in range(len(profile)-1):
        for i in range(segments):
            faces.append((ring*segments+i,ring*segments+(i+1)%segments,
                          (ring+1)*segments+(i+1)%segments,(ring+1)*segments+i))
    faces.append(tuple(range((len(profile)-1)*segments,len(profile)*segments)))
    return mesh(name,vertices,faces,mat)


def add_studio(meta_id):
    scene=bpy.context.scene
    scene.unit_settings.system="METRIC"
    scene.unit_settings.scale_length=1.0
    scene.render.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.samples=32
    scene.render.resolution_x=800
    scene.render.resolution_y=800
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    world=bpy.data.worlds.new("Shared horizon")
    world.use_nodes=True
    world.node_tree.nodes["Background"].inputs[0].default_value=color("#D8E2DD")
    world.node_tree.nodes["Background"].inputs[1].default_value=0.65
    scene.world=world
    sun=bpy.data.lights.new("Upper-left sun","SUN")
    sun.energy=2.2
    sun.angle=math.radians(18)
    obj=bpy.data.objects.new("Upper-left sun",sun)
    scene.collection.objects.link(obj)
    obj.location=(-35,-45,65)
    obj.rotation_euler=(Vector((0,0,0))-obj.location).to_track_quat("-Z","Y").to_euler()
    data=bpy.data.cameras.new("Review camera")
    cam=bpy.data.objects.new("Review camera",data)
    scene.collection.objects.link(cam)
    cam.location=(58,-72,60)
    cam.rotation_euler=(Vector((0,0,4))-cam.location).to_track_quat("-Z","Y").to_euler()
    data.type="ORTHO"
    data.ortho_scale=91
    data.clip_start=0.05
    data.clip_end=500
    scene.camera=cam
    scene["asset_status"]="STATIC_CANDIDATE_NOT_APPROVED"
    scene["canonical_boundary"]=META[meta_id][2]
    scene["seed"]=SEED
    for image in bpy.data.images:
        if image.source=="FILE" and not image.packed_file:
            try:
                image.pack()
            except RuntimeError:
                pass


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def finish_map(meta_id, zones, routes):
    add_studio(meta_id)
    title,scope,boundary=META[meta_id]
    folder=OUT/meta_id
    folder.mkdir(parents=True,exist_ok=True)
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    if not meshes:
        raise RuntimeError(f"Empty map {meta_id}")
    points=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
    lo=[min(v[i] for v in points) for i in range(3)]
    hi=[max(v[i] for v in points) for i in range(3)]
    triangles=0
    for o in meshes:
        o.data.calc_loop_triangles()
        triangles+=len(o.data.loop_triangles)
    blend=folder/(meta_id+"-study.blend")
    glb=folder/(meta_id+"-study.glb")
    bpy.ops.wm.save_as_mainfile(filepath=str(blend))
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format="GLB",export_cameras=False,export_lights=False,export_animations=False)
    manifest={
        "schema_version":1,"asset_id":meta_id+"-study","name":title,"date":"2026-12-16",
        "status":"STATIC_CANDIDATE_NOT_APPROVED","art_approval":False,"production_asset":False,
        "scope":scope,"canonical_boundary":boundary,"units":{"system":"metric","meters_per_unit":1.0,"approval":False},
        "design_zones":zones,"route_studies":routes,"major_review_objects":MAJORS.copy(),
        "reused_assets":sorted(SOURCES),"seed":SEED,
        "mesh":{"objects":len(meshes),"unique_meshes":len({o.data for o in meshes}),"triangles_with_instances":triangles,
                "materials":len(bpy.data.materials),"bounds_m":{"min":lo,"max":hi}},
        "files":{"blend":{"path":str(blend.relative_to(ROOT)),"bytes":blend.stat().st_size,"sha256":sha(blend)},
                 "glb":{"path":str(glb.relative_to(ROOT)),"bytes":glb.stat().st_size,"sha256":sha(glb)}},
        "limitations":["Static art-study scene only; no official map or canon-coordinate claim.","No production navigation mesh, collision, gameplay integration, camera approval or device-performance approval.","No claim that unexplained canon geography or interior layouts have been recovered."]
    }
    (folder/(meta_id+"-metrics.json")).write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
    print(f"BUILT {meta_id}: {len(meshes)} mesh objects, {triangles} triangles")


def build_exam_site():
    base("grass")
    path("Candidate processional route",[(0,-34),(0,-10),(0,5)],5.0,"sand")
    building("Registration and exam hall",(0,13),(20,12,4.0),2,"ivory","roof")
    for x in (-8,-4,0,4,8):
        cyl("Hall colonnade",(x,5.6,2.8),0.32,5.6,"stone_light",16)
        box("Column capital",(x,5.6,5.65),(0.9,0.9,0.25),"gold",0.03)
    box("Colonnade entablature",(0,5.6,5.95),(19,1.3,0.65),"stone_light",0.05)
    stairs("Hall broad stair",(0,2.2,0),6,12,0.65,0.11)
    major("exam_hall",(0,10,4.5),17)
    box("Subterranean candidate portal",(-18,-1,1.8),(5.2,1.0,3.6),"deep",0.10)
    for x in (-21,-15):
        box("Tunnel retaining pier",(x,-1,2.2),(1.0,2.0,4.4),"stone_dark",0.08)
    box("Tunnel stone lintel",(-18,-1,4.3),(7.0,2.0,0.8),"stone_dark",0.08)
    path("Tunnel approach",[(-18,-24),(-18,-4)],3.2,"stone")
    for i in range(7):
        box("Descending tunnel tread",(-18,-4.0-i*0.65,0.12-i*0.025),(3.0,0.62,0.12),"stone_light")
    major("candidate_tunnel",(-18,-5,2),11)
    for i,y in enumerate((-14,-6,2)):
        x=17
        for sx in (-2.4,2.4):
            for sy in (-1.8,1.8):
                beam("Registration canopy pole",(x+sx,y+sy,0),(x+sx,y+sy,2.8),0.07,"wood")
        gable_roof("Registration canvas canopy",(x,y,2.75),6,4.5,1.0,"coral" if i%2==0 else "sand")
        box("Registration table",(x,y,0.85),(4.2,1.2,0.18),"wood_light",0.04)
    for x in (11,23):
        fence("Registration queue",(x,-21),(x,7),1.0,2.2,"metal")
    for x in (-8,8):
        for y in (-24,-14,-4):
            lamp_post(x,y)
    scatter("tree",12,(-32,32,-30,31),(0.8,1.35),25)
    for _ in range(8):
        place("crate",(RNG.uniform(12,22),RNG.uniform(-17,3)),RNG.uniform(0.65,1.0),RNG.uniform(0,math.tau))
    finish_map("exam_site",["主考场门厅与列柱","地下候选入口","登记棚与队列","外部环路"],
                 [{"id":"candidate_arrival","waypoints":["南侧入口","登记棚","列柱门厅","地下候选入口"],"navigation_approved":False}])


def build_kukuroo_mountain():
    base("grass_dark")
    hill("North mountain mass",(0,25),10.0,15,"stone_dark")
    hill("West forest ridge",(-25,23),9.0,9,"grass_dark")
    hill("East forest ridge",(25,24),9.0,11,"stone")
    path("Mountain approach",[(0,-34),(0,-22),(-8,-14),(-8,-6),(0,1)],4.0,"stone")
    stairs("Testing gate approach",(0,-0.5,0),9,8.0,0.75,0.10,"stone_light")
    box("Testing gate left stone pier",(-8.8,8,6.0),(4.0,4.0,12.0),"stone_dark",0.12)
    box("Testing gate right stone pier",(8.8,8,6.0),(4.0,4.0,12.0),"stone_dark",0.12)
    box("Testing gate lintel",(0,8,11.1),(14.0,4.0,2.0),"stone_dark",0.12)
    for side in (-1,1):
        box("Massive gate leaf",(side*3.35,7.75,5.25),(6.55,0.75,10.5),"deep",0.08)
        for z in (1.3,3.9,6.5,9.1):
            box("Gate horizontal reinforcement",(side*3.35,7.32,z),(6.2,0.22,0.28),"gold",0.03)
        for xoff in (-2.2,0,2.2):
            box("Gate vertical reinforcement",(side*3.35+xoff,7.30,5.25),(0.22,0.24,10.1),"metal")
    for x in (-18,-13,13,18):
        box("Estate perimeter wall",(x,9,3.2),(5.0,2.0,6.4),"stone",0.08)
    major("testing_gate",(0,7,6),18)
    building("Gate guard house",(-17,-3),(8,7,3.4),1,"stone_light","roof")
    box("Guard house porch",(-17,-7.2,0.45),(9,2.2,0.45),"stone")
    major("guard_house",(-17,-3,2.5),10)
    for i in range(18):
        a=i*math.tau/18
        x=math.cos(a)*RNG.uniform(24,32); y=math.sin(a)*RNG.uniform(22,31)
        place("tree",(x,y),RNG.uniform(1.0,1.7),a)
    for _ in range(14):
        x=RNG.choice((-1,1))*RNG.uniform(11,29); y=RNG.uniform(-25,25)
        place("rock",(x,y),RNG.uniform(0.8,2.4),RNG.uniform(0,math.tau))
    for y in (-24,-15,-6):
        lamp_post(-4,y,3.0); lamp_post(4,y,3.0)
    major("mountain_path",(0,-13,1),16)
    finish_map("kukuroo_mountain",["巨大门扉与围墙","门卫小屋","登山石阶","外围森林与山脊"],
                 [{"id":"outer_mountain_route","waypoints":["山脚","折返石阶","门卫小屋","巨大门扉"],"navigation_approved":False}])


def build_heavens_arena():
    base("stone")
    path("Arena boulevard",[(0,-35),(0,-13)],8.0,"sand")
    cyl("Arena podium",(0,10,2.0),15.5,4.0,"stone_dark",48)
    cyl("Arena main tower",(0,10,21.5),10.0,35.0,"ivory",48)
    for level,z in enumerate((5.5,9.5,13.5,17.5,21.5,25.5,29.5,33.5,37.5)):
        cyl("Arena wrapping floor band",(0,10,z),10.55,0.45,"coral" if level%3==0 else "stone_dark",48)
        if level<8:
            tower_windows("Arena level "+str(level+1),0,10,10.05,z+1.6,24)
    cyl("Arena crown",(0,10,40.0),8.0,2.0,"roof",40,radius2=6.5)
    cyl("Arena crown beacon",(0,10,41.6),1.1,1.4,"gold",20)
    box("Arena entrance recess",(0,-5.55,2.3),(7.0,0.35,4.6),"deep")
    box("Arena entrance canopy",(0,-8.0,4.7),(12.0,6.0,0.5),"gold",0.08)
    for x in (-5,5):
        cyl("Arena canopy support",(x,-9.5,2.25),0.28,4.5,"metal",14)
    stairs("Arena podium steps",(0,-13.0,0),8,14,0.65,0.16,"stone_light")
    major("arena_tower",(0,10,20),23)
    major("arena_entrance",(0,-8,3),12)
    for i,(x,y,w,d,h) in enumerate(((-25,18,10,11,12),(24,19,11,10,16),(-25,-8,9,12,8),(25,-5,10,12,10))):
        building("City block "+str(i+1),(x,y),(w,d,3.6),max(1,round(h/3.6)),"stone_light" if i%2 else "ivory","flat")
    for x in (-11,11):
        for y in (-26,-18,-10):
            lamp_post(x,y,4.0)
    for x in (-8,-4,0,4,8):
        fence("Arena queue rail",(x,-27),(x,-17),0.9,2.0,"metal")
    for x in (-18,18):
        building("Ticket kiosk",(x,-18),(4.5,4,2.8),1,"coral","flat")
    major("ticket_plaza",(0,-22,1),16)
    finish_map("heavens_arena",["竞技塔主体","入口雨棚与台阶","票务广场","周边城市街区"],
                 [{"id":"arena_arrival","waypoints":["城市大道","票务广场","入口雨棚","竞技塔门厅"],"navigation_approved":False}])


def build_yorknew_city():
    base("stone")
    for x in (-12,12):
        path("City north-south street",[(x,-35),(x,34)],5.0,"deep")
    for y in (-14,3,24):
        path("City cross street",[(-35,y),(35,y)],5.0,"deep")
    building("Auction hall",(0,14),(20,13,4.2),2,"ivory","flat")
    box("Auction marquee",(0,6.9,4.0),(15.5,1.4,1.0),"gold",0.06)
    for x in (-7.5,-2.5,2.5,7.5):
        box("Auction vertical banner",(x,7.25,7.1),(1.3,0.16,3.0),"coral")
    major("auction_hall",(0,13,5),16)
    blocks=[(-25,15,9,12,4),(-25,-3,9,9,3),(25,16,10,12,5),(25,-3,9,10,3),(-25,-25,10,9,2),(25,-25,10,9,3),(0,31,13,6,3)]
    for i,(x,y,w,d,floors) in enumerate(blocks):
        building("Urban mixed-use block "+str(i+1),(x,y),(w,d,3.4),floors,
                 "stone_light" if i%3==0 else "ivory","flat" if i%2 else "roof",i%3==1)
    major("urban_block",(24,9,7),18)
    for i,x in enumerate((-8,-4,0,4,8)):
        y=-7
        box("Market stall counter",(x,y,0.8),(3.0,1.4,0.20),"wood_light",0.04)
        gable_roof("Market stall canopy",(x,y,2.4),3.5,3.0,0.6,"coral" if i%2 else "sand")
        for sx in (-1.35,1.35):
            beam("Market canopy pole",(x+sx,y-1.1,0),(x+sx,y-1.1,2.4),0.045,"wood")
        place("crate",(x+1.4,y+2.0),0.75,i*0.4)
    major("market_street",(0,-7,1.5),12)
    for x,y,angle in [(-12,-22,0),(12,12,math.pi),(-20,-14,math.pi/2),(20,24,-math.pi/2)]:
        car=box("City vehicle body",(x,y,0.75),(1.8,4.0,1.1),"plum",0.16)
        car.rotation_euler.z=angle
        box("City vehicle cabin",(x,y+0.15,1.45),(1.55,1.9,0.65),"glass",0.12).rotation_euler.z=angle
    for x in (-16,16):
        for y in (-29,-9,9,29):
            lamp_post(x,y,4.0)
    finish_map("yorknew_city",["拍卖建筑","市场街巷","城市混合街区","车行道路与后巷"],
                 [{"id":"auction_market_route","waypoints":["南侧路口","市场街巷","拍卖建筑","北侧街区"],"navigation_approved":False}])


def build_meteor_city():
    base("dust")
    path("Settlement main track",[(-4,-34),(-4,-15),(2,-4),(2,19)],3.0,"sand")
    path("Settlement cross track",[(-29,-8),(2,-8),(28,4)],2.4,"sand")
    shacks=[(-17,-17,7,6),(-8,-20,6,5),(9,-18,7,6),(18,-12,8,6),(-16,-3,7,6),(-8,5,6,5),(10,2,7,5),(19,9,8,6),(-14,16,8,6),(3,19,7,5)]
    for i,(x,y,w,d) in enumerate(shacks):
        h=RNG.uniform(2.4,4.0)
        box("Patched dwelling walls",(x,y,h/2),(w,d,h),"scrap" if i%3 else "wood",0.04)
        roof=box("Corrugated patched roof",(x,y,h+0.15),(w+0.6,d+0.6,0.22),"rust" if i%2 else "metal")
        roof.rotation_euler.y=RNG.uniform(-0.08,0.08)
        box("Dwelling pedestrian opening",(x,y-d/2-0.04,1.1),(1.1,0.10,2.2),"deep")
        for j in range(3):
            box("Wall repair plate",(x-w/2+1.0+j*1.7,y-d/2-0.07,h*0.65),(1.2,0.08,0.9),"stone_dark" if j%2 else "coral")
    major("scrap_settlement",(0,-3,2.5),24)
    x,y=-23,18
    for dx,dy in ((-2,-2),(2,-2),(-2,2),(2,2)):
        beam("Water tower braced leg",(x+dx,y+dy,0),(x+dx*0.65,y+dy*0.65,9.0),0.16,"metal")
    for z in (2.5,5.0,7.5):
        beam("Water tower cross brace",(x-1.7,y-1.7,z),(x+1.4,y-1.4,z+1.4),0.07,"metal")
        beam("Water tower cross brace",(x+1.7,y-1.7,z),(x-1.4,y-1.4,z+1.4),0.07,"metal")
    cyl("Elevated water reservoir",(x,y,10.5),3.2,4.0,"stone_light",28)
    cyl("Reservoir cap",(x,y,12.7),3.35,0.55,"rust",28,radius2=2.7)
    beam("Water tower riser",(x,y,0),(x,y,9),0.20,"metal")
    major("water_tower",(-23,18,7),12)
    for i,(hx,hy,r,h) in enumerate(((23,22,9,5),(25,-25,8,4),(-25,-26,7,3))):
        hill("Landfill mound "+str(i+1),(hx,hy),r,h,"scrap")
        for _ in range(14):
            px=hx+RNG.uniform(-r*0.7,r*0.7); py=hy+RNG.uniform(-r*0.7,r*0.7)
            o=box("Landfill scrap fragment",(px,py,RNG.uniform(0.2,h*0.6)),(RNG.uniform(0.3,1.4),RNG.uniform(0.2,1.2),0.16),RNG.choice(["metal","rust","deep"]))
            o.rotation_euler=(RNG.random(),RNG.random(),RNG.random()*math.tau)
    major("landfill_edge",(23,22,3),13)
    for _ in range(14):
        place(RNG.choice(["crate","barrel"]),(RNG.uniform(-23,23),RNG.uniform(-25,15)),RNG.uniform(0.55,1.0),RNG.uniform(0,math.tau))
    for x,y in ((-29,-4),(27,-7),(-4,29)):
        beam("Dead tree trunk",(x,y,0),(x,y,4.0),0.18,"wood")
        beam("Dead tree branch",(x,y,2.5),(x+1.4,y+0.6,4.3),0.10,"wood")
    finish_map("meteor_city",["拼补聚落","高架水塔","填埋场边缘","非铺装步行巷"],
                 [{"id":"settlement_track","waypoints":["南侧步行巷","拼补聚落","水塔","填埋场边缘"],"navigation_approved":False}])



def build_greed_island():
    base("sand",water=True)
    def coast(name,radius,z,depth,mat,phase=0.0):
        count=48
        radii=[radius*(1.0+0.055*math.sin(i*0.73+phase)+0.025*math.sin(i*1.91)) for i in range(count)]
        vertices=[]
        for zz in (z-depth,z):
            vertices.extend([(math.cos(i*math.tau/count)*radii[i],math.sin(i*math.tau/count)*radii[i],zz) for i in range(count)])
        faces=[tuple(reversed(range(count))),tuple(range(count,2*count))]
        faces.extend([(i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count)])
        return mesh(name,vertices,faces,mat)
    coast("Island beach shelf",28.0,0.15,0.65,"sand",0.4)
    coast("Island vegetated interior",23.8,0.24,0.30,"grass",1.1)
    hill("Coastal highland",(-20,15),8.0,8.0,"grass_dark")
    hill("Highland rock crown",(-21,16),4.8,10.0,"stone")
    for i in range(19):
        a=i*math.tau/19
        x=math.cos(a)*RNG.uniform(19,23); y=math.sin(a)*RNG.uniform(18,23)
        if y < -12 and abs(x)<9:
            continue
        place("tree",(x,y),RNG.uniform(0.8,1.3),a,0.24)
    for _ in range(13):
        a=RNG.uniform(0,math.tau)
        place("rock",(math.cos(a)*RNG.uniform(21,26),math.sin(a)*RNG.uniform(21,26)),RNG.uniform(0.6,1.5),a,0.12)
    cyl("Game arrival plaza",(0,-10,0.34),8.0,0.20,"stone_light",48)
    cyl("Arrival plaza inset",(0,-10,0.455),5.8,0.04,"deep",48)
    cyl("Arrival plaza center",(0,-10,0.485),4.9,0.03,"sand",48)
    for i in range(8):
        a=i*math.tau/8
        x=math.cos(a)*6.7; y=-10+math.sin(a)*6.7
        cyl("Arrival ring marker",(x,y,0.95),0.22,1.1,"gold",12)
    for x,y,mat in ((-2.0,-10,"coral"),(2.0,-10,"deep"),(0,-12,"gold"),(0,-8,"grass_dark")):
        o=box("Card-suit plaza inlay",(x,y,0.515),(1.15,1.15,0.025),mat)
        o.rotation_euler.z=math.pi/4
    path("Arrival to town walk",[(0,-4),(0,3),(0,12)],3.0,"sand",0.27)
    major("arrival_plaza",(0,-10,1.0),13)
    for i,(x,y,w,d,floors) in enumerate(((-10,7,8,7,1),(8,9,9,7,2),(-8,18,7,6,1),(8,21,8,6,1))):
        building("Island town building "+str(i+1),(x,y),(w,d,3.2),floors,"ivory" if i%2 else "wood_light","roof",i==0)
    building("Town registry-like hall",(0,12),(10,7,3.4),1,"ivory","roof")
    major("island_town",(0,12,3.0),19)
    major("coastal_highland",(-19,16,5.0),15)
    for x,y in ((-4,-3),(4,-3),(-4,5),(4,5)):
        lamp_post(x,y,3.1)
    for _ in range(7):
        place("crate",(RNG.uniform(-13,12),RNG.uniform(3,16)),RNG.uniform(0.55,0.85),RNG.uniform(0,math.tau),0.24)
    finish_map("greed_island",["游戏规则到达广场","海岸与植被带","岛内小镇候选","高地与步行路线"],
                 [{"id":"game_arrival_walk","waypoints":["规则进入点","到达广场","岛内小镇","高地步行路线"],"navigation_approved":False,"public_shipping_route":False}])


def build_ngl():
    base("grass")
    path("NGL unpaved approach",[(0,-34),(0,-22),(-2,-11),(0,-2)],3.0,"sand")
    river=[(-35,10),(-24,8),(-12,7),(0,4),(13,2),(25,-1),(35,-2)]
    path("Natural river",river,7.0,"water",0.045)
    path("North bank footpath",[(-29,15),(-14,13),(0,11),(13,9),(29,6)],1.7,"sand")
    for i in range(15):
        y=-0.6+i*0.72
        box("Footbridge plank",(0,y,0.58),(3.8,0.64,0.20),"wood_light",0.025)
    for x in (-1.75,1.75):
        beam("Footbridge underbeam",(x,-1.0,0.36),(x,10.0,0.36),0.13,"wood")
        for y in (-0.6,2.2,5.0,7.8,9.5):
            beam("Footbridge rail post",(x,y,0.45),(x,y,1.65),0.075,"wood")
        beam("Footbridge handrail",(x,-0.7,1.58),(x,9.6,1.58),0.08,"wood")
    major("timber_footbridge",(0,4.5,0.9),12)
    for x in (-4.2,4.2):
        beam("Simple border upright",(x,-20,0),(x,-20,3.6),0.18,"wood")
    beam("Simple border lintel",(-4.4,-20,3.45),(4.4,-20,3.45),0.20,"wood")
    box("Border hand-painted blank board",(0,-20.05,2.85),(3.6,0.16,0.85),"wood_light",0.03)
    fence("Low border fence west",(-31,-20),(-4.5,-20),1.05,2.8,"wood")
    fence("Low border fence east",(4.5,-20),(31,-20),1.05,2.8,"wood")
    building("Border ranger shelter",(-10,-23),(6,5,2.8),1,"wood_light","roof")
    major("border_checkpoint",(-2,-21,1.8),15)
    building("Forest stewardship hut",(15,18),(6,5,2.7),1,"wood","roof")
    path("Stewardship trail",[(0,11),(8,14),(15,18)],1.5,"sand")
    major("forest_sanctuary",(10,19,3.0),19)
    scatter("tree",42,(-33,33,-31,31),(0.85,1.55),13)
    for _ in range(17):
        place("rock",(RNG.uniform(-31,31),RNG.uniform(-30,30)),RNG.uniform(0.65,1.5),RNG.uniform(0,math.tau))
    for x,y in ((-8,-7),(9,-9),(-17,20),(25,20)):
        place("crate",(x,y),0.65,RNG.uniform(0,math.tau))
    finish_map("ngl",["自然河流与森林","木步行桥","简易边境与护林棚","非铺装步道"],
                 [{"id":"low_technology_border_walk","waypoints":["南侧土路","简易边境","木步行桥","森林护林棚"],"navigation_approved":False,"industrial_assets":False}])


def build_east_gorteau():
    base("grass")
    path("Ceremonial processional avenue",[(0,-34),(0,8)],8.0,"sand")
    path("Palace forecourt",[(-25,7),(25,7)],5.0,"stone_light")
    building("Central palace",(0,20),(24,12,4.4),2,"ivory","flat")
    building("West palace wing",(-19,19),(12,15,3.8),1,"stone_light","flat")
    building("East palace wing",(19,19),(12,15,3.8),1,"stone_light","flat")
    box("Palace central portico",(0,12.7,4.0),(11.0,3.0,7.4),"ivory",0.08)
    for x in (-4,-2,0,2,4):
        cyl("Palace portico column",(x,10.9,3.7),0.28,7.4,"stone_light",16)
    box("Palace portico pediment",(0,10.9,7.55),(11.8,2.0,0.65),"gold",0.06)
    cyl("Palace central drum",(0,20,10.0),4.2,2.0,"stone_light",32)
    sphere("Palace low dome",(0,20,11.1),(4.4,4.4,2.2),"roof",32,16)
    cyl("Palace dome finial",(0,20,13.7),0.28,1.4,"gold",16)
    for x in (-25,25):
        cyl("Palace corner tower",(x,20,5.0),2.4,10.0,"ivory",24)
        cyl("Palace tower roof",(x,20,11.0),2.9,2.2,"roof",24,radius2=0.2)
    stairs("Palace ceremonial stair",(0,7.9,0),8,14,0.58,0.13,"stone_light")
    major("royal_palace",(0,18,7),26)
    for x in (-14,14):
        box("Formal reflecting pool border",(x,-1,0.16),(8.0,12.0,0.32),"stone_light",0.08)
        box("Formal reflecting pool water",(x,-1,0.335),(7.2,11.2,0.05),"water")
        for y in (-8,6):
            box("Clipped garden hedge",(x,y,0.65),(10.0,1.2,1.3),"grass_dark",0.12)
        for y in (-5,3):
            for dx in (-5.2,5.2):
                cyl("Formal garden topiary trunk",(x+dx,y,0.75),0.13,1.5,"wood",10)
                sphere("Formal garden topiary",(x+dx,y,1.8),(0.9,0.9,1.1),"leaf",12,8)
    for x in (-25,25):
        fence("Palace forecourt boundary",(x,-11),(x,7),1.2,2.5,"stone_dark")
    major("ceremonial_garden",(0,-1,1.0),19)
    for x in (-6,6):
        box("Outer palace gate pier",(x,-15,2.8),(1.8,1.8,5.6),"stone_dark",0.08)
        cyl("Gate pier cap",(x,-15,5.9),1.25,0.8,"gold",16,radius2=0.4)
    box("Outer palace gate lintel",(0,-15,5.1),(10.5,1.2,1.0),"stone_dark",0.06)
    for x in (-4.5,-3,-1.5,0,1.5,3,4.5):
        beam("Gate metal upright",(x,-15,0),(x,-15,4.6),0.055,"metal")
    major("palace_gate",(0,-15,3),12)
    for x in (-5,5):
        for y in (-29,-21,-10):
            lamp_post(x,y,3.6)
    for x,y in ((-31,-22),(31,-22),(-31,3),(31,3),(-31,29),(31,29)):
        place("tree",(x,y),1.15,RNG.uniform(0,math.tau))
    finish_map("east_gorteau",["宫殿主体与侧翼","仪式性大道","对称庭园与水池","外围门扉"],
                 [{"id":"ceremonial_outer_route","waypoints":["南侧大道","外围门扉","庭园","宫殿台阶"],"navigation_approved":False,"interior_modeled":False}])



def build_black_whale():
    base("water",water=True)
    stations=[(-31,0.45),(-27,4.8),(-19,8.8),(-12,10.0),(13,10.0),(24,8.6),(29,5.8)]
    vertices=[]
    for y,w in stations:
        vertices.extend([(-w,y,4.65),(w,y,4.65),(w*0.90,y,0.15),(w*0.43,y,-2.2),(-w*0.43,y,-2.2),(-w*0.90,y,0.15)])
    faces=[tuple(reversed(range(6)))]
    for s in range(len(stations)-1):
        for j in range(6):
            faces.append((s*6+j,s*6+(j+1)%6,(s+1)*6+(j+1)%6,(s+1)*6+j))
    faces.append(tuple(range((len(stations)-1)*6,len(stations)*6)))
    mesh("Black Whale closed ocean hull",vertices,faces,"deep")
    outline=[(-w,y,4.68) for y,w in stations]+[(w,y,4.68) for y,w in reversed(stations)]
    mesh("Continuous weather deck",outline,[tuple(range(len(outline)))],"wood_light")
    box("Lower passenger deck",(0,4,6.65),(15.2,34.0,3.8),"ivory",0.16)
    box("Middle passenger deck",(0,5,9.85),(12.6,27.0,2.8),"stone_light",0.14)
    box("Upper passenger deck",(0,6,12.25),(9.8,19.0,2.1),"ivory",0.12)
    box("Navigation bridge",(0,-5.0,14.05),(10.8,6.0,1.8),"ivory",0.12)
    box("Bridge front glazing",(0,-8.04,14.2),(9.4,0.12,0.9),"glass",0.03)
    for x in (-5.46,5.46):
        for y in (-6.8,-5.0,-3.2):
            box("Bridge side glazing",(x,y,14.2),(0.12,1.25,0.9),"glass",0.02)
    for side in (-1,1):
        for y in range(-10,20,4):
            box("Passenger deck side window",(side*7.64,y,7.0),(0.12,1.5,1.15),"glass",0.02)
        for y in range(-6,18,4):
            box("Middle deck side window",(side*6.34,y,10.0),(0.12,1.4,0.95),"glass",0.02)
        for y in range(-12,24,4):
            o=cyl("Hull porthole",(side*9.05,y,2.45),0.27,0.14,"gold",16)
            o.rotation_euler.y=math.pi/2
        for y in (-7,2,11):
            sphere("Covered lifeboat",(side*8.7,y,6.0),(1.0,2.5,0.65),"coral",20,10)
            beam("Lifeboat davit",(side*7.3,y,4.7),(side*9.0,y,7.3),0.075,"metal")
            beam("Lifeboat davit arm",(side*9.0,y,7.3),(side*8.7,y,6.5),0.055,"metal")
    for y in (6,15):
        cyl("Ocean vessel funnel",(0,y,15.0),1.65,4.0,"coral",24,radius2=1.4)
        cyl("Funnel dark cap",(0,y,17.1),1.55,0.55,"deep",24)
        box("Funnel identifying band",(0,y-1.48,15.4),(2.0,0.12,0.55),"gold",0.02)
    beam("Forward mast",(0,-20,4.7),(0,-20,13.2),0.15,"metal")
    beam("Forward mast yard",(-3.2,-20,10.8),(3.2,-20,10.8),0.09,"metal")
    for side in (-1,1):
        x=side*9.65
        for y in range(-14,23,3):
            beam("Weather deck railing post",(x,y,4.68),(x,y,5.72),0.04,"metal",8)
        beam("Weather deck top rail",(x,-14,5.68),(x,22,5.68),0.045,"metal",8)
        beam("Weather deck middle rail",(x,-14,5.22),(x,22,5.22),0.035,"metal",8)
    for y in (-23,-18):
        box("Forward deck hatch",(0,y,4.95),(4.0,3.0,0.45),"roof",0.08)
    cyl("Forward mooring capstan",(0,-26,5.15),0.75,0.9,"metal",20)
    major("black_whale_hull",(0,0,4.0),35)
    major("upper_decks",(0,5,11.0),24)
    major("forward_deck",(0,-20,6.0),15)
    finish_map("black_whale",["封闭远洋船体与连续甲板","多层客舱与舰桥","救生艇与烟囱","船首系泊设备"],
                 [{"id":"exterior_deck_walk","waypoints":["船首甲板","舷侧通道","客舱外廊","船尾甲板"],"navigation_approved":False,"land_city":False,"interior_modeled":False}])


def build_dark_continent():
    base("unknown",water=True)
    coast=[(-35,8),(-28,4),(-21,7),(-13,2),(-5,5),(4,0),(13,3),(23,-1),(35,2),(35,35),(-35,35)]
    vertices=[(x,y,z) for z in (-1.4,0.36) for x,y in coast]
    n=len(coast)
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces.extend([(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
    mesh("Unmapped coastal landmass",vertices,faces,"unknown")
    place("ship",(-18,-15),0.82,-0.42,0.08)
    major("expedition_vessel",(-18,-15,3.0),13)
    for x,y,a in ((14,5,0.1),(19,6,-0.25),(16,10,0.35)):
        gable_roof("Small expedition tent",(x,y,0.40),3.2,4.0,1.8,"sand")
        box("Tent dark entrance",(x,y-2.03,1.0),(0.9,0.08,1.2),"deep")
    for _ in range(6):
        place("crate",(RNG.uniform(12,20),RNG.uniform(4,11)),0.55,RNG.uniform(0,math.tau),0.36)
    major("survey_camp",(16,7,1.0),11)
    path("Last surveyed footpath",[(16,7),(10,12),(5,17),(1,21)],1.2,"sand",0.40)
    for x,y in ((-1,20),(1,21),(3,20)):
        beam("Survey endpoint marker",(x,y,0.36),(x,y,1.65),0.045,"wood")
    for x,y,r,h,mat in ((-25,26,8,20,"stone_dark"),(-5,28,7,26,"unknown"),(25,26,8,19,"stone_dark")):
        hill("Anonymous distant landmass",(x,y),r,h,mat)
    for x,y,r,h in ((-31,16,2.2,16),(-15,25,2.8,23),(7,28,2.0,25),(29,18,2.4,19)):
        cyl("Unclassified distant silhouette",(x,y,h/2+0.36),r,h,"deep",9,radius2=r*0.18)
    for _ in range(11):
        place("rock",(RNG.uniform(-31,30),RNG.uniform(3,15)),RNG.uniform(1.0,2.8),RNG.uniform(0,math.tau),0.36)
    major("unknown_shore",(1,20,9.0),30)
    finish_map("dark_continent",["远征船与海岸尺度对照","小型调查营地","最后调查步道与终点","未命名远方地貌剪影"],
                 [{"id":"survey_limit","waypoints":["远征船","小型营地","最后调查步道","未知区前停止点"],"navigation_approved":False,"complete_continent_map":False,"named_unknown_species_or_geography":False}])


BUILDERS={
    "exam_site":build_exam_site,
    "kukuroo_mountain":build_kukuroo_mountain,
    "heavens_arena":build_heavens_arena,
    "yorknew_city":build_yorknew_city,
    "meteor_city":build_meteor_city,
    "greed_island":build_greed_island,
    "ngl":build_ngl,
    "east_gorteau":build_east_gorteau,
    "black_whale":build_black_whale,
    "dark_continent":build_dark_continent,
}


def main():
    global PATH_SERIAL
    argv=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only",help="Comma-separated map ids; default builds all ten")
    args=parser.parse_args(argv)
    selected=list(BUILDERS)
    if args.only:
        selected=[part.strip() for part in args.only.split(",") if part.strip()]
        unknown=[part for part in selected if part not in BUILDERS]
        if unknown:
            parser.error("Unknown map ids: "+", ".join(unknown))
    for meta_id in selected:
        print(f"BUILDING {meta_id}",flush=True)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        MAT.clear(); PROTO.clear(); SOURCES.clear(); MAJORS.clear()
        PATH_SERIAL=0
        RNG.seed(SEED)
        palette()
        BUILDERS[meta_id]()
    print("MAP_STUDIES_COMPLETE "+",".join(selected),flush=True)


if __name__=="__main__":
    main()
