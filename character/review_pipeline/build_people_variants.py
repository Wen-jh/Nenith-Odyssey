"""Static working clothes and scale variants for NPCs without approved look sheets."""
from pathlib import Path
from mathutils import Vector,Matrix
import bpy,math,json,sys
import numpy as np

HERE=Path(__file__).resolve().parent
OUT=HERE.parent/'review_assets'
SOURCE=HERE/'model-work/build.py'
ns={'__file__':str(SOURCE)}
exec(SOURCE.read_text(),ns)
for name in ('mat','mesh','loft','tube','uv','link','collection','loops_mesh'):
    globals()[name]=ns[name]
scene=bpy.context.scene
WORK=HERE/'working'
WORK.mkdir(exist_ok=True)
for key in ('head_group','hair_group','upper_group','lower_group','boot_group'):
    bpy.data.collections.remove(ns[key])
studio=ns['stud']
palette=[
    ('dock_worker','masc',1.72,'586B62','314E4B','AD8261','6A4D3B','oilskin','G_WHALE_ISLAND_VISUAL_STUDY'),
    ('villager','fem',1.65,'647556','B9B191','AB795B','665842','scarf','G_WHALE_ISLAND_VISUAL_STUDY'),
    ('resident','fem',1.67,'805C60','6B4D59','C59A71','8F694D','knit','G_LEGACY_SANDBOX_SCALE_VARIANT'),
    ('courier','masc',1.73,'716856','48594F','AE8C67','794F37','cap','G_LEGACY_SANDBOX_SCALE_VARIANT'),
    ('walker','fem',1.68,'596E70','83958B','B88D73','463A30','hood','G_LEGACY_SANDBOX_SCALE_VARIANT'),
    ('stretcher','masc',1.76,'7B735C','576358','B28E75','5D4940','tabard','G_LEGACY_SANDBOX_SCALE_VARIANT'),
]
def rgba(hex):
    vals=[int(hex[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals)+(1,)
def change(m,hex):
    m.diffuse_color=rgba(hex)
    p=m.node_tree.nodes.get('Principled BSDF')
    for link in list(p.inputs['Base Color'].links):m.node_tree.links.remove(link)
    p.inputs['Base Color'].default_value=m.diffuse_color

def bbox(objects):
    bpy.context.view_layer.update()
    bound=[o.matrix_world@Vector(v) for o in objects for v in o.bound_box]
    return [[min(v[i] for v in bound) for i in range(3)],[max(v[i] for v in bound) for i in range(3)]]

def imported(id,kind,height,color,light,skin_color,leather):
    file=OUT/('leorio/leorio-exam-review.glb' if kind=='masc' else 'mito/mito-decimation-trial.glb')
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(file))
    bpy.context.view_layer.update()
    objects=[]
    materials={}
    remove_prefix=('Round spectacle','Tinted lens','Spectacle bridge','Spectacle temple','Teal necktie','Tie knot',
        'Folded notch lapel','Lapel seam','Suit flap','Suit button','Tailored cuff buttons','White shirtfront') if kind=='masc' else (
        'Headband loose tail','Ribbon knot','Knot and short ends','Ribbon tail at waist','Loop of waist bow')
    for o in set(bpy.data.objects)-before:
        if o.type!='MESH' or o.name.startswith(remove_prefix):continue
        old=o.matrix_world.copy()
        o.parent=None;o.matrix_world=old
        for c in list(o.users_collection):c.objects.unlink(o)
        ns['working'].objects.link(o);objects.append(o)
        for i,m in enumerate(o.data.materials):
            if m is None:continue
            label=m.name
            if m not in materials:
                new=m.copy()
                new.name=id+' | '+label
                basekey=label.split(' • ')[0]
                if label.startswith('Face') or 'Ear' in label:
                    pass
                elif label.startswith('Skin') or label.startswith('Neck'):
                    change(new,skin_color)
                elif label.startswith('Hair'):
                    change(new,leather)
                elif basekey in ('Apron','Outer cloth','Sleeves and inner cloth','Turned piping and trim','Ribbon'):
                    change(new,color)
                elif basekey in ('Skirt','Lower garments','Placket','Boot uppers'):
                    change(new,light)
                elif basekey in ('Blouse','Collar and shirtfront','Cotton sock / shirt'):
                    change(new,'CABBA2')
                elif basekey in ('Outsole','Leather panels','Boot soles'):
                    change(new,leather)
                materials[m]=new
            o.data.materials[i]=materials[m]
    for o in set(bpy.data.objects)-before-set(objects):bpy.data.objects.remove(o,do_unlink=True)
    lo,hi=bbox(objects)
    ratio=height/(hi[2]-lo[2])
    scale=Matrix.Diagonal((ratio*(1.048 if kind=='masc' else .969),ratio,ratio,1.))
    offset=Matrix.Translation((0,0,-lo[2]*ratio))
    for o in objects:
        o.matrix_world=offset@scale@o.matrix_world
    return objects

def overlay(name,rows,half_range,m,d=0.,project=None):
    loops=[]
    for z,w,p,y in rows:
        loop=[]
        for a in np.linspace(-half_range,half_range,42):
            b=d*math.sin(a*7+z*19)
            pt=(w*math.sin(a),y-(p+b)*math.cos(a),z)
            loop.append(project(*pt) if project else pt)
        loops.append(loop)
    o=loops_mesh(name,loops,m,closed=False)
    bpy.context.view_layer.objects.active=o
    md=o.modifiers.new('Reversible garment layer','SOLIDIFY');md.thickness=.003
    bpy.ops.object.modifier_apply(modifier=md.name)
    return loops

def extras(id,kind,h,color,secondary,style):
    fabric=mat(id+' • workwear',color,.88)
    seam=mat(id+' • edge binding',secondary,.86)
    ink=mat(id+' • seam shade','59493C',.86)
    leather=mat(id+' • webbing','82624A',.80)
    brass=mat(id+' • button','AA8657',.61,.36)
    male=kind=='masc'
    candidates=[o for o in ns['working'].objects if o.name.startswith(('Integral fitted shoulders','Blouse |'))]
    torso=candidates[0] if candidates else None
    bpy.context.view_layer.update()
    def follow(x,y,z):
        if torso is None:return (x,y,z)
        inv=torso.matrix_world.inverted()
        ok,hit,_,_=torso.ray_cast(inv@Vector((x,-.48,z)),
            (inv.to_3x3()@Vector((0,1,0))).normalized(),distance=.75)
        return (x,min(y,(torso.matrix_world@hit).y-.007),z) if ok else (x,y,z)
    if style in ('oilskin','cap','knit'):
        y=.019
        radius=.110 if male else .101
        top=h+.010
        for obj in ns['working'].objects:
            if not obj.name.startswith(('Crown and swept locks','Mito | swept hair','Bun flyaway','Bun folded curl')):continue
            mw=obj.matrix_world.copy();inv=mw.inverted()
            for v in obj.data.vertices:
                w=mw@v.co
                cut=max(0,w.z-(h-.110))
                if cut:
                    w.z -=cut*.49
                    w.x *= 1.-min(.11,cut*.72)
                    v.co=inv@w
            obj.data.update()
        loft('Soft headwear crown',[(top-.090,0,y,radius*.76,radius*.79),
              (top-.075,0,y,radius*1.04,radius*1.04),(top-.048,0,y,radius*1.02,radius*1.0),
              (top-.020,0,y,radius*.82,radius*.84),(top,0,y,radius*.49,radius*.55),
              (top+.010,0,y,.015,.017)],fabric,n=56,ripple=.056)
        if style in ('oilskin','cap'):
            rows=[]
            for b in np.linspace(0,1,19):
                rows.append([(radius*(.63+.41*b)*math.sin(a),y-radius*(.66+.69*b)*math.cos(a),
                    top-.077-b*.013+.014*abs(a)**1.7) for a in np.linspace(-1.25,1.25,57)])
            o=loops_mesh('Shaped peak',rows,seam,closed=False)
            bpy.context.view_layer.objects.active=o
            v=o.modifiers.new('Felt edge','SOLIDIFY');v.thickness=.0018
            bpy.ops.object.modifier_apply(modifier=v.name)
            tube('Top-stitched peak',rows[-1],.0016,ink)
        else:
            loft('Knotted brim',[(top-.081,0,y,radius*1.015,radius*1.056),(top-.066,0,y,radius*1.055,radius*1.074)],seam,n=52,ripple=.037)
    if style in ('oilskin','tabard','courier'):
        q=h/1.74
        r=overlay('Canvas work vest',[(z*q,w*q,d*q,y*q) for z,w,d,y in [
            (.890,.13,.101,.019),(.96,.141,.103,.021),(1.071,.159,.117,.019),
            (1.192,.169,.119,.019),(1.293,.166,.107,.021),(1.364,.148,.092,.022)]],1.12,fabric,.006,follow)
        for edge in [r[0],r[-1],[l[0] for l in r],[l[-1] for l in r]]:tube('Bound work vest edge',edge,.0017,seam)
        tube('Vest centre binding',[(x,y-.003,z) for row in r for x,y,z in [row[len(row)//2]]],.0018,ink)
    if style in ('scarf','hood','tabard'):
        z=h*.782 if not male else h*.824
        r=.057 if not male else .066
        loft('Dropped triangular neck scarf',[(z-.047,0,.002,.043,.067),(z-.015,0,.018,r+.017,.056),
             (z+.015,0,.020,r,.055),(z+.039,0,.019,r*.92,.050)],seam,n=48,ripple=.073)
        for s in [-1,1]:
            points=[(s*.014,-.040,z-.007),(s*.046,-.056,z-.026),(s*.040,-.070,z-.083),(s*.012,-.072,z-.057)]
            mesh('Secured scarf end',points,[(0,1,2,3)],fabric,False)
    if id=='courier':
        pack=uv('Commuter shoulder case',(.124,.105,h*.56),(.111,.071,.103),leather,segments=29,rings=17)
        tube('Sewn cross-body strap',[(-.127,.013,h*.743),(-.065,-.090,h*.691),
             (0,-.105,h*.641),(.069,-.072,h*.574),(.129,.067,h*.544)],.009,seam)
        uv('Bag closure',(.132,.174,h*.550),(.017,.006,.013),brass,segments=16,rings=12)
    if id=='stretcher':
        for s in [-1,1]:
            tube('Apron harness',[(s*.103,.028,h*.768),(s*.112,-.086,h*.690),(s*.085,-.113,h*.605),
                   (s*.075,-.105,h*.545)],.0058,seam)

manifest={}
dirs=[]
for id,kind,height,color,light,skin,leather,style,provenance in palette:
    c=collection(id);ns['working']=c
    imported(id,kind,height,color,light,skin,leather)
    extras(id,kind,height,color,light,style)
    bpy.ops.object.select_all(action='DESELECT')
    for o in c.objects:o.select_set(True)
    bpy.context.view_layer.objects.active=c.objects[0]
    bpy.ops.object.convert(target='MESH')
    bbox0,bbox1=bbox(c.objects)
    assert abs(bbox0[2])<.012,(id,bbox0)
    path=OUT/id;path.mkdir(exist_ok=True)
    asset=path/(id+'-npc-review.glb')
    bpy.ops.export_scene.gltf(filepath=str(asset),export_format='GLB',use_selection=True,export_materials='EXPORT',
        export_vertex_color='MATERIAL')
    manifest[id]={'path':str(asset.relative_to(OUT)),'status':'M2_STATIC_COSTUME_AND_SCALE_VARIANT','visual_reference':provenance,
                  'standing_height_m':round(bbox1[2]-bbox0[2],4),'feet_m':round(bbox0[2],4),'meshes':len(c.objects)}
    dirs.append((id,c))
(OUT/'npc-variant-metrics.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
ns['working']=studio
world=bpy.data.worlds.new('Working clothes light');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.56,.61,.54,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.43
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
cam=link(bpy.data.objects.new('Comparison camera',bpy.data.cameras.new('Comparison camera')))
cam.data.type='ORTHO';scene.camera=cam
lights=[]
for name,pos,power,sz,col in [
 ('Key',(-3.6,-4.0,5.3),460,3.9,(1,.91,.80)),('Bounce',(3.4,-2.8,4.2),280,4.1,(.79,.88,1)),
 ('Rim',(2.8,4.7,5.0),515,3.7,(1,.95,.79))]:
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=sz;d.color=col
    lights.append((link(bpy.data.objects.new(name,d)),Vector(pos)))
for i,(id,c) in enumerate(dirs):
    for o in c.objects:o.location.x+=(i-2.5)*1.24
cam.location=(2,-8,3.2);aim(cam,(0,0,.96));cam.data.ortho_scale=7.85
for o,pos in lights:o.location=pos;aim(o,(0,0,1))
scene.render.engine='CYCLES';scene.cycles.use_denoising=False;scene.cycles.samples=42
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.resolution_x=424;scene.render.resolution_y=686
scene.render.film_transparent=True;scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
for scr in bpy.data.screens:
    for area in scr.areas:
        if area.type=='VIEW_3D':
            s=area.spaces.active;s.shading.color_type='MATERIAL';s.overlay.show_overlays=False
            s.region_3d.view_location=(0,0,.89);s.region_3d.view_distance=8.6
            s.region_3d.view_rotation=cam.rotation_euler.to_quaternion();s.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'npc-variants-review.blend'),compress=True)
if 'no-render' not in sys.argv:
    for i,(id,col) in enumerate(dirs):
        for key,c in dirs:c.hide_render=key!=id
        p=Vector(((i-2.5)*1.24,0,.872))
        cam.location=p+Vector((2.0,-4.0,.19));aim(cam,p);cam.data.ortho_scale=1.99
        for o,pos in lights:o.location=pos+Vector((p.x,0,0));aim(o,p)
        scene.render.filepath=str(WORK/(id+'.png'))
        bpy.ops.render.render(write_still=True)
