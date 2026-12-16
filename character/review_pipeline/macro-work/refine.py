"""Apply a reproducible close-up detail pass to a saved Blender character."""
from pathlib import Path
import sys, math
from mathutils import Vector
import bpy
import numpy as np

work=Path(__file__).resolve().parent
root=work.parent
stage=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['gon']
character=stage[0]
preview='quick' in stage
baseline='baseline' in stage
deliver=root/'delivery'
scene=bpy.context.scene
cam=scene.camera
settings={
    'gon':{'factor':.00328,'chin':1.334,'eyes':[(-21.2,42.3),(21.2,42.3)],'width':12.25,'up':12.1,'low':9.75,
        'face_center':1.477,'cloth_center':1.241,'hair_center':1.65,'face_depth':-.082,'face_scale':.39},
    'mito':{'factor':.00204,'chin':1.381,'eyes':[(-20.5,54.7),(21.2,55.2)],'width':10.15,'up':13.15,'low':10.80,
        'face_center':1.502,'cloth_center':1.201,'hair_center':1.609,'face_depth':-.047,'face_scale':.33},
}
d=settings[character]
def first(prefix):
    return next(o for o in scene.objects if o.type=='MESH' and o.name.startswith(prefix))

def image_node(material,file,noncolor=False):
    name=Path(file).name
    data=bpy.data.images.get(name)
    if data is None:
        data=bpy.data.images.load(str(work/file))
        data.name=name
        if noncolor:data.colorspace_settings.name='Non-Color'
        data.pack()
    nd=material.node_tree.nodes.new('ShaderNodeTexImage')
    nd.label=name;nd.image=data
    nd.extension='REPEAT'
    return nd

def principled(material):
    return next(n for n in material.node_tree.nodes if n.type=='BSDF_PRINCIPLED')

def connect_roughness(mat,texture):
    nd=mat.node_tree.nodes.new('ShaderNodeSeparateColor')
    mat.node_tree.links.new(texture.outputs['Color'],nd.inputs['Color'])
    mat.node_tree.links.new(nd.outputs['Green'],principled(mat).inputs['Roughness'])

def surface_uv(obj,ratio=1):
    if obj.data.uv_layers.get('Detail UV'): return
    uv=obj.data.uv_layers.new(name='Detail UV')
    local=np.array([tuple(obj.matrix_world@v.co) for v in obj.data.vertices],dtype=np.float32)
    x,y,z=local.T
    around=np.arctan2(x,-(y-.016))/(2*np.pi)
    clamp=float(np.median(np.sqrt(x*x+(y-.016)**2)))
    repeat=max(.45,min(8.,clamp*2*np.pi/.265))*ratio
    for polygon in obj.data.polygons:
        a=around[list(polygon.vertices)]
        seam=np.ptp(a)>.52
        for loop in polygon.loop_indices:
            i=obj.data.loops[loop].vertex_index
            u=around[i]
            if seam and u<0:u+=1
            uv.data[loop].uv=(u*repeat,float(z[i])/.265*ratio)
    obj.data.uv_layers.active=uv
    uv.active_render=True

def physical_material(material,style,normal_strength):
    rough=image_node(material,style+'-rough.png',True)
    connect_roughness(material,rough)
    img=image_node(material,style+'-normal.png',True)
    norm=material.node_tree.nodes.new('ShaderNodeNormalMap')
    norm.uv_map='Detail UV'
    norm.inputs['Strength'].default_value=normal_strength
    material.node_tree.links.new(img.outputs['Color'],norm.inputs['Color'])
    material.node_tree.links.new(norm.outputs['Normal'],principled(material).inputs['Normal'])

def refine_face():
    head=first('Face and cranium' if character=='gon' else 'Mito | face and cranium')
    material=head.data.materials[0]
    material.name='Face • crisp albedo and eye/skin roughness'
    color=image_node(material,character+'-face-detail.png')
    color.extension='EXTEND'
    rough=image_node(material,character+'-face-rough.png',True)
    rough.extension='EXTEND'
    shader=principled(material)
    material.node_tree.links.new(color.outputs['Color'],shader.inputs['Base Color'])
    shader.inputs['Specular IOR Level'].default_value=.36
    connect_roughness(material,rough)
    for v in head.data.vertices:
        x=v.co.x/d['factor']
        y=v.co.y
        z=(v.co.z-d['chin'])/d['factor']
        if y>-.007:continue
        lock=min(1,max(0,(-.009-y)*34))
        for side,(cx,cz) in zip([-1,1],d['eyes']):
            u=(x-cx)/d['width']
            if abs(u)>1.11:continue
            k=max(0,1-u*u)
            base=.75*side*u
            up=cz+base+d['up']*k**.78
            down=cz+base-d['low']*k**.78
            lift=(.66*math.exp(-((z-up)/1.14)**2)+.31*math.exp(-((z-down)/1.08)**2))*k**.43
            under=.17*math.exp(-((z-up-2.3)/1.65)**2)*k
            v.co.y-=(lift-under)*d['factor']*lock
    head.data.update()

def refine_surface():
    cloth_keys=('Cloth','Binding','Collar','Blouse','Apron','Skirt','Ribbon','Waist','Jacket')
    targets={}
    for o in scene.objects:
        if o.type!='MESH':continue
        materials=[m for m in o.data.materials if m and m.name.split(' •')[0] in cloth_keys]
        for m in materials:
            targets[m]='canvas' if m.name.startswith(('Apron','Skirt','Ribbon')) else 'woven'
        if materials:surface_uv(o)
        if o.name.startswith(('Hair · sculpted','Mito | swept')):
            surface_uv(o,1.1)
            material=o.data.materials[0]
            physical_material(material,'groom',.068)
            color=o.data.color_attributes.active_color
            if color is not None and character=='mito':
                # Shorten the range of the baked streaks without flattening the part.
                means=np.array([.081,.039,.024])
                for p in color.data:
                    rgb=.74*np.asarray(p.color[:3])+.26*means
                    p.color=(*rgb,1.)
    for material,style in targets.items():physical_material(material,style,.34 if style=='woven' else .30)

def stitches():
    if character=='gon':
        lines=[('Twin front bindings',[(-.0065,z) for z in np.linspace(1.168,1.302,34)]),
               ('Twin front bindings.001',[(.0065,z) for z in np.linspace(1.168,1.302,34)])]
        thread=(.51,.135,.074,1)
        width=.00039
    else:
        lines=[('Front apron bib',[(x,1.192) for x in np.linspace(-.105,.105,46)]),
           ('Apron folded pocket 1',[(x,.690) for x in np.linspace(.054,.153,22)]),
           ('Apron folded pocket -1',[(x,.690) for x in np.linspace(-.153,-.054,22)])]
        thread=(.42,.174,.115,1)
        width=.00043
    t=bpy.data.materials.new('Visible running stitch');t.diffuse_color=thread;t.use_nodes=True
    principled(t).inputs['Base Color'].default_value=thread
    principled(t).inputs['Roughness'].default_value=.83
    verts=[];indices=[]
    def hit(o,x,z):
        m=o.matrix_world
        w=m.inverted()
        found,p,n,_=o.ray_cast(w@Vector((x,-.55,z)),(w.to_3x3()@Vector((0,1,0))).normalized(),distance=.90)
        return m@p if found else None
    for name,stations in lines:
        obj=bpy.data.objects.get(name)
        if obj is None:continue
        pts=[hit(obj,x,z) for x,z in stations]
        for a,b in zip(pts[:-1],pts[1:]):
            if a is None or b is None:continue
            v=b-a
            if v.length<.001 or v.length>.012:continue
            offset=Vector((0,-.00031,0))
            p0=a+.18*v+offset;p1=a+.72*v+offset
            axis=v.normalized()
            u=axis.cross(Vector((0,-1,0))).normalized()
            if u.length<1e-5:continue
            w=axis.cross(u)
            start=len(verts)
            for p in [p0,p1]:
                for n in range(6):
                    f=n*math.tau/6
                    verts.append(tuple(p+width*(u*math.cos(f)+w*math.sin(f))))
            indices.extend((start+i,start+(i+1)%6,start+6+(i+1)%6,start+6+i) for i in range(6))
            indices.extend([tuple(range(start+5,start-1,-1)),tuple(range(start+6,start+12))])
    if verts:
        m=bpy.data.meshes.new('Running stitch mesh');m.from_pydata(verts,[],indices);m.update()
        o=bpy.data.objects.new('Fine running stitches',m)
        mesh_col=next(c for c in scene.collection.children if c.name.startswith('03'))
        mesh_col.objects.link(o);m.materials.append(t)
        for p in m.polygons:p.use_smooth=True

def aim(angle,point,scale,lift):
    az=math.radians(angle)
    target=Vector(point)
    cam.location=target+Vector((3.35*math.sin(az),-3.35*math.cos(az),lift))
    cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO';cam.data.ortho_scale=scale

def zipper():
    if character!='gon':return
    material=bpy.data.materials.get('Zip hardware')
    placket=first('Placket inset')
    bpy.context.view_layer.update()
    world=placket.matrix_world
    inv=world.inverted()
    teeth=[]; quads=[]
    def stud(x,y,z,w,d,h):
        i=len(teeth)
        teeth.extend((x+w*s,y+d*t,z+h*r) for r in [-1,1] for t in [-1,1] for s in [-1,1])
        quads.extend([tuple(i+v for v in p) for p in [(0,2,3,1),(4,5,7,6),(0,1,5,4),
            (2,6,7,3),(0,4,6,2),(1,3,7,5)]])
    for idx,z in enumerate(np.linspace(1.07,1.269,56)):
        hit,q,_,_=placket.ray_cast(inv@Vector((0,-.52,z)),(inv.to_3x3()@Vector((0,1,0))).normalized(),distance=.60)
        if hit:
            pole=world@q
            stud(.00062*(-1)**idx,pole.y-.00023,z,.00164,.00072,.00065)
    if teeth:
        m=bpy.data.meshes.new('Interlocking zipper teeth');m.from_pydata(teeth,[],quads);m.update()
        o=bpy.data.objects.new('Interlocking zipper teeth',m)
        next(c for c in scene.collection.children if c.name.startswith('03')).objects.link(o)
        o.data.materials.append(material)
if not baseline:
    refine_face()
    refine_surface()
    stitches()
    zipper()
    for image in list(bpy.data.images):
        if not image.users and not image.name.startswith('Render'):bpy.data.images.remove(image)
    bpy.ops.object.select_all(action='DESELECT')
    for o in scene.objects:
        if o.type=='MESH':o.select_set(True)
    if not preview:
        prefix=deliver/(character+'-close-study')
        bpy.ops.export_scene.gltf(filepath=str(prefix)+'.glb',export_format='GLB',use_selection=True,
            export_materials='EXPORT',export_vertex_color='MATERIAL')
        aim(24,(0,-.045,d['face_center']+.065),d['face_scale']+.12,.047)
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type!='VIEW_3D':continue
                sp=area.spaces.active
                sp.shading.type='MATERIAL'
                sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
                sp.region_3d.view_distance=.62
                sp.region_3d.view_location=(0,-.045,d['face_center']+.035)
                sp.region_3d.view_perspective='ORTHO'
                sp.overlay.show_overlays=False
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(prefix)+'.blend')
if 'norender' in stage:sys.exit(0)

scene.render.engine='CYCLES';scene.cycles.use_denoising=False
scene.cycles.samples=28 if preview else 96
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.resolution_percentage=60 if preview else 100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
size=d['face_scale'];z=d['face_center'];depth=d['face_depth'];cl=d['cloth_center']
views=[('face',27,(0,depth,z+.004),size,.013,810,750),
       ('front',0,(0,depth,z+.000),size*.87,.015,790,746),
       ('collar',28,(0,-.041,cl),.246,.24,740,690)]
if preview:views=views[:2]
if 'face-only' in stage:views=views[:1]
if 'collar-only' in stage:views=[view for view in views if view[0]=='collar']
for name,angle,target,scale,lift,w,h in views:
    aim(angle,target,scale,lift)
    scene.render.resolution_x=w;scene.render.resolution_y=h
    scene.render.filepath=str(work/('-'.join([character,'base' if baseline else 'new',name])+('.quick' if preview else '')+'.png'))
    bpy.ops.render.render(write_still=True)
