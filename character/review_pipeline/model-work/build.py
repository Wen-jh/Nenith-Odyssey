"""Gon | Whale Island. Front is -Y, ground is Z=0, shoulder-height preview.
Build an independent static candidate from the supplied V03 character sheet."""
import bpy, math, os, sys
from bisect import bisect
from math import sin, cos, pi, sqrt, exp
from mathutils import Matrix, Vector
from pathlib import Path
root = Path(__file__).resolve().parent
out = root.parent / 'delivery'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 120
scene.cycles.use_denoising = False
scene.render.threads_mode = 'FIXED'
scene.render.threads = 8

def srgb(x):
    return x/12.92 if x < 0.04045 else ((x+0.055)/1.055)**2.4

def mat(name, color, rough=.66, metal=0):
    v = tuple(srgb(int(color[i:i+2],16)/255) for i in (0,2,4)) + (1,)
    m = bpy.data.materials.new(name)
    m.diffuse_color = v
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = v
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metal
    return m

skin=mat('Skin • warm peach','F0AB7B',.56)
earshade=mat('Skin • ear and lip shade','BC7257')
mouth=mat('Skin • mouth line','783D33')
hair=mat('Hair • forest ink','192820',.62)
hair_root=mat('Hair • shadow','132018',.72)
hair_mid=mat('Hair • olive reflection','30442A',.61)
hair_tip=mat('Hair • sage edge','416034',.64)
ink=mat('Eye • lash and pupil','201A17',.46)
brow=mat('Eye • brow','241E18')
sclera=mat('Eye • warm white','FFF2D9',.37)
irisrim=mat('Eye • umber rim','4A2515',.37)
iris=mat('Eye • honey','A55B20',.38)
irislight=mat('Eye • amber crescent','D99236',.35)
catch=mat('Eye • reflection','FFF9E9',.28)
jacket=mat('Cloth • moss gabardine','45652C',.82)
sleeve_high=mat('Cloth • seam thread','718442',.85)
facing=mat('Cloth • deep forest facing','253D24',.83)
shorts=mat('Cloth • fern twill','597637',.83)
hem=mat('Cloth • turned twill','687D3E',.81)
trim=mat('Cloth • vermilion piping','E45636',.66)
trimshade=mat('Cloth • russet seam','A83E2A',.74)
leather=mat('Leather • deep olive','36452B',.76)
toe=mat('Leather • waxed toe','2A3026',.62)
sole=mat('Rubber • dark sage','242A22',.9)
welt=mat('Rubber • welt','3B4233',.86)
buckle=mat('Hardware • satin nickel','B9B7A3',.46,.64)
lace=mat('Laces • flax','C2AF84',.81)
beltmat=mat('Leather • belt','302D25',.75)

def collection(name):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

head_group=collection('01 · Head')
hair_group=collection('02 · Hair')
upper_group=collection('03 · Jacket')
lower_group=collection('04 · Shorts and hands')
boot_group=collection('05 · Boots')
stud=collection('Studio · rendering only')
working=head_group

def link(obj, group=None):
    (group or working).objects.link(obj)
    return obj

def relocate(obj):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    link(obj)

def orient(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)

def mesh(name, verts, faces, material, smooth=True, fix=False):
    m=bpy.data.meshes.new(name)
    m.from_pydata(verts, [], faces)
    m.update()
    o=link(bpy.data.objects.new(name,m))
    if material:
        m.materials.append(material)
    for p in m.polygons:
        p.use_smooth=smooth
    if fix: orient(o)
    return o

def uv(name, at, radii, material, segments=32, rings=20, angle=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=at)
    o=bpy.context.object
    o.name=name
    o.scale=radii
    o.rotation_euler[1]=angle
    o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth=True
    relocate(o)
    o.select_set(False)
    return o

def tube(name, coords, radius, material):
    c=bpy.data.curves.new(name,'CURVE')
    c.dimensions='3D'
    c.resolution_u=5
    c.bevel_depth=radius
    c.bevel_resolution=3
    c.use_fill_caps=True
    s=c.splines.new('POLY')
    s.points.add(len(coords)-1)
    for k,(p,point) in enumerate(zip(s.points,coords)):
        p.co=(*point[:3],1)
        p.radius=point[3] if len(point)>3 else 1
    o=link(bpy.data.objects.new(name,c))
    c.materials.append(material)
    return o

def loops_mesh(name, loops, material, closed=True, smooth=True, fix=False):
    n=len(loops[0])
    vertices=[p for row in loops for p in row]
    faces=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(loops)-1) for j in range(n)]
    if closed:
        faces += [tuple(range(n-1,-1,-1)), tuple(range((len(loops)-1)*n,len(loops)*n))]
    return mesh(name,vertices,faces,material,smooth,fix)

def loft(name, rows, material, n=48, power=1, ripple=0):
    loops=[]
    for z,x,y,w,d in rows:
        row=[]
        for j in range(n):
            a=2*pi*j/n
            c,s=cos(a),sin(a)
            wr=1+ripple*(.6*cos(5*a+z*32)+.4*sin(9*a-z*20))
            row.append((x+math.copysign(abs(c)**power,c)*w*wr,y+math.copysign(abs(s)**power,s)*d*wr,z))
        loops.append(row)
    return loops_mesh(name,loops,material,fix=rows[0][0]>rows[-1][0])

def path_loft(name, rows, material,n=28):
    loops=[]
    for i,(x,y,z,a,b) in enumerate(rows):
        p=Vector((x,y,z))
        tangent=Vector(rows[min(i+1,len(rows)-1)][:3])-Vector(rows[max(i-1,0)][:3])
        axis=Vector((0,1,0))
        u=axis.cross(tangent).normalized()
        v=tangent.normalized().cross(u)
        loops.append([p+u*(a*cos(2*pi*j/n))+v*(b*sin(2*pi*j/n)) for j in range(n)])
    return loops_mesh(name,loops,material)

def unite(name, parts, material, voxel, smooth):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if len(parts)>1: bpy.ops.object.join()
    o=bpy.context.object; o.name=name
    rem=o.modifiers.new('Union shell','REMESH')
    rem.mode='VOXEL'; rem.voxel_size=voxel; rem.use_smooth_shade=True
    bpy.ops.object.modifier_apply(modifier=rem.name)
    sm=o.modifiers.new('Preserve broad forms','SMOOTH');sm.factor=.75;sm.iterations=smooth
    bpy.ops.object.modifier_apply(modifier=sm.name)
    dec=o.modifiers.new('Reduce review mesh','DECIMATE');dec.ratio=.58
    bpy.ops.object.modifier_apply(modifier=dec.name)
    o.data.materials.clear();o.data.materials.append(material)
    o.select_set(False)
    return o
