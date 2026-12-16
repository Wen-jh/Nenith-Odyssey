"""Build the independently reviewable Gon head-and-shoulders asset."""
from pathlib import Path
import bpy, math, sys, numpy as np
from math import pi,sin,cos,sqrt
from mathutils import Vector
work=Path(__file__).resolve().parent
base=work.parents[1]/'model-work'/'build.py'
ns={'__file__':str(base)}
exec(base.read_text().split('profile=[')[0],ns)
for name in ('mat','mesh','loops_mesh','loft','path_loft','tube','uv','unite','relocate','link','collection','orient','srgb'):
    globals()[name]=ns[name]
scene=bpy.context.scene
out=work.parents[1]/'delivery'
head_group=ns['head_group'];hair_group=ns['hair_group'];upper_group=ns['upper_group']
stud=ns['stud']
for key in ('04 · Shorts and hands','05 · Boots'):
    bpy.data.collections.remove(bpy.data.collections[key])
factor=.00328
chin=1.334

def scale(vertices):
    a=np.array(vertices,dtype=np.float32,copy=True)*factor
    a[:,2]+=chin
    return a

def color_attribute(obj,tag,colors,material):
    c=obj.data.color_attributes.new(name=tag, type='FLOAT_COLOR',domain='POINT')
    vals=np.array(colors,dtype=np.float32)/255.
    vals=np.where(vals<.04045,vals/12.92,((vals+.055)/1.055)**2.4)
    c.data.foreach_set('color',np.column_stack((vals,np.ones(len(vals)))).ravel())
    obj.data.color_attributes.active_color=c
    o=material.node_tree.nodes.new('ShaderNodeVertexColor')
    o.layer_name=tag
    material.node_tree.links.new(o.outputs['Color'],material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])

ns['working']=hair_group
hair=mat('Hair • reference colour, green-black','252F20',.76)
h=np.load(work/'hair.npz')
verts=scale(h['vertices'])
o=mesh('Hair · sculpted silhouette hull',verts.tolist(),h['faces'].tolist(),hair)
# Correct winding before export. Test one material-covered surface from the
# exterior through Blender normals, which also handles small detached tips.
orient(o)
color_attribute(o,'Hair color',h['rgb'],hair)
bpy.context.view_layer.objects.active=o
deci=o.modifiers.new('Compact review geometry','DECIMATE')
deci.ratio=.19
bpy.ops.object.modifier_apply(modifier=deci.name)
bpy.ops.object.select_all(action='DESELECT')

ns['working']=head_group
face=mat('Face • baked concept albedo','F1B286',.75)
shader=face.node_tree.nodes.get('Principled BSDF')
image=bpy.data.images.load(str(work/'face-albedo.png'))
image.name='Face · painted albedo';image.pack()
tex=face.node_tree.nodes.new('ShaderNodeTexImage');tex.image=image
tex.extension='EXTEND'
face.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
f=np.load(work/'face.npz')
n=int(f['segments']);m=int(f['stacks'])
verts=scale(f['vertices'])
faces=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]
faces += [tuple(range(n-1,-1,-1)),tuple(range((m-1)*n,m*n))]
head=mesh('Face and cranium · shaped from both profiles',verts.tolist(),faces,face,fix=True)
uv_layer=head.data.uv_layers.new(name='Face UV')
for p in head.data.polygons:
    wrap=(0 in [v%n for v in p.vertices] and n-1 in [v%n for v in p.vertices] and p.loop_total==4)
    for li in p.loop_indices:
        v=head.data.loops[li].vertex_index
        col=v%n
        uv_layer.data[li].uv=(1 if wrap and col==0 else col/n,(v//n)/(m-1))
skin=mat('Neck • warm skin shade','E6A279',.8)
loft('Neck',[(1.22,0,.043,.047,.043),(1.26,0,.041,.050,.044),(1.328,0,.034,.053,.052),(1.37,0,.031,.060,.059),(1.408,0,.035,.072,.067)],skin,n=52)

# Art-directed cartilage, with compressed concha and tapered helix.
for s in [-1,1]:
    name='L' if s<0 else 'R'
    ma=mat('Ear '+name+' • helix and concha','EBA97B',.78)
    loops=[]
    values=[]
    n=68
    for rad,depth in [(0.045,-.25),(.14,-.7),(.27,-.3),(.39,-.05),(.53,1.05),(.66,1.95),
            (.78,3.24),(.87,4.15),(.94,3.8),(1,2.55),(.96,.0),(.83,-2.6),(.54,-4.4),(.075,-5.)]:
        row=[]
        for i in range(n):
            a=i*2*pi/n
            x0=rad*(8.9+.8*sin(a))*cos(a)
            z0=rad*13.7*sin(a)
            x=s*(42.4+x0+.34*z0)
            y=-3.2+x0*.63+z0*.13-depth-1.23*sin(2*a)*rad*(1-rad)
            z=28+z0
            row.append((x*factor,y*factor,chin+z*factor))
            t=max(0,1-rad*1.27)
            warm=np.array([238,166,121])-np.array([47,75,57])*t
            rim=np.exp(-((rad-.86)/.115)**2)
            warm=warm+np.array([5,9,10])*rim
            values.append(np.uint8(np.clip(warm,0,255)))
        loops.append(row)
    ear=loops_mesh('Ear '+name+' · sculpted cartilage',loops,ma,fix=True)
    color_attribute(ear,'Ear color',values,ma)

ns['working']=upper_group
cloth=mat('Jacket • olive cloth','455E28',.88)
collar_base=mat('Collar • deep green','293F22',.84)
trim=mat('Binding • vermilion','D75130',.79)
shadow=mat('Zip opening','382B20',.86)
metal=mat('Zip hardware','AE9B74',.62,.38)
rows=[(.99,0,.018,.147,.096),(1.03,0,.018,.155,.099),(1.08,0,.018,.161,.100),(1.13,0,.019,.168,.100),
(1.18,0,.023,.167,.099),(1.225,0,.019,.153,.090),(1.26,0,.024,.128,.079),(1.284,0,.027,.096,.066),(1.301,0,.035,.059,.051)]
jacket=loft('Jacket shoulder block',rows,cloth,n=68,power=.87,ripple=.022)
bpy.context.view_layer.objects.active=jacket
s=jacket.modifiers.new('Shoulder smoothing','SUBSURF');s.levels=2
bpy.ops.object.modifier_apply(modifier=s.name)
sleeves=[]
for s in [-1,1]:
    sleeves.append(path_loft('Sleeve cap',[(s*x,y,z,a,b) for x,y,z,a,b in [
        (.113,.017,1.239,.051,.050),(.146,.015,1.216,.060,.059),(.182,.012,1.176,.057,.058),
        (.208,.009,1.125,.050,.052),(.235,.003,1.068,.047,.049),(.251,0,1.031,.043,.044),(.258,-.004,1.012,.041,.042)]],cloth,n=56))
unite('Continuous jacket shoulder and upper sleeve',[jacket,*sleeves],cloth,.0045,6)
# Collar binding follows the collar profile and turns down to the placket.
def collar_loop(z,w,d):
    return [(w*cos(a),.030+d*sin(a),z-.013*max(0,-sin(a))**4)
        for a in [-pi/2+.18+j*(2*pi-.36)/89 for j in range(90)]]
rings=[collar_loop(z,w,d) for z,w,d in [(1.259,.062,.052),(1.284,.062,.058),(1.318,.059,.056),(1.336,.057,.054)]]
collar=loops_mesh('Standing collar',rings,collar_base,closed=False)
bpy.context.view_layer.objects.active=collar
mod=collar.modifiers.new('Collar cloth thickness','SOLIDIFY');mod.thickness=.006;mod.offset=0
bpy.ops.object.modifier_apply(modifier=mod.name)
tube('Turned collar binding',rings[-1],.0044,trim)
front=[(1.054,-.085),(1.130,-.084),(1.204,-.076),(1.245,-.061),(1.279,-.035),(1.314,-.027)]
tube('Placket inset',[(0,y,z) for z,y in front],.0065,shadow)
for s in [-1,1]:
    tube('Twin front bindings',[(s*.0065,y-.003,z) for z,y in front],.0048,trim)
tube('Zipper tab',[(0,-.033,1.28),(-.002,-.047,1.268),(.002,-.051,1.258)],.0022,metal)

bpy.ops.object.select_all(action='DESELECT')
char=[o for col in (head_group,hair_group,upper_group) for o in col.objects]
for o in char:o.select_set(True)
bpy.context.view_layer.objects.active=head
bpy.ops.object.convert(target='MESH')
quick='quick' in sys.argv
if not quick:
    bpy.ops.export_scene.gltf(filepath=str(out/'gon-head-refined.glb'),export_format='GLB',use_selection=True,export_materials='EXPORT',export_vertex_color='MATERIAL')
bpy.ops.object.select_all(action='DESELECT')
ns['working']=stud
world=bpy.data.worlds.new('Neutral olive bounce')
scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.50,.57,.49,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.34

def aim(o, target): o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,position,power,size,color,target):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
    o=link(bpy.data.objects.new(name,d));o.location=position;aim(o,target)
area('Large north key',(-2.7,-4.2,4.5),420,3.1,(1,.91,.80),(0,0,1))
area('Soft face fill',(2.8,-4.4,2.9),220,3.4,(.79,.89,1),(0,0,1.1))
area('Warm shoulder rim',(1.4,1.5,3.6),410,2.3,(1,.93,.71),(0,0,1.1))
cam=link(bpy.data.objects.new('Review camera',bpy.data.cameras.new('Review camera')))
cam.location=(2,-3,1.70);cam.data.type='ORTHO';cam.data.ortho_scale=.72
aim(cam,(0,.026,1.56))
scene.camera=cam
scene.render.engine='CYCLES'
scene.cycles.use_denoising=False
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
for screen in bpy.data.screens:
    for ar in screen.areas:
        if ar.type=='VIEW_3D':
            sp=ar.spaces.active;sp.shading.type='SOLID';sp.shading.color_type='MATERIAL'
            sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            sp.region_3d.view_distance=.91
            sp.region_3d.view_location=(0,.026,1.55);sp.region_3d.view_perspective='ORTHO'
            sp.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
if not quick:
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'gon-head-refined.blend'))
if 'models-only' not in sys.argv:
    render=work/'render_views.py'
    exec(compile(render.read_text(),str(render),'exec'),{'__file__':str(render)})
