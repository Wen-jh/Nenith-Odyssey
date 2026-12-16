"""Whale Island environment scale studies. Builds static Blender and GLB samples."""
from pathlib import Path
import math,sys,json
import numpy as np
import bpy
from mathutils import Vector,Matrix

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
RUN=HERE/'build_whale_props.py'
shared={'__file__':str(RUN)}
exec(RUN.read_text().split('\nmake()\n')[0],shared)
for name in ('scene','ns','stud','M','review','link','mat','mesh','loft','tube','uv','cube','beam',
             'barrow','cylinder','wood_planks','begin','stats'):
    globals()[name]=shared[name]
OUT=ROOT/'art/review_assets/whale_island'
WORK=HERE/'working'
for k,h in [('sea','73AAA2'),('deep','487C75'),('sand','C8AA7C'),('foam','D7E2C6'),('mud','777458'),
            ('moss','7C8455'),('sail','E2CF9E'),('waterline','4F6757'),('fish','627D79'),('scale','84A098')]:
    M[k]=mat(k.title(),h,.86)

def grid(name,w,d,zfn,ma,n=42,shade=None):
    x=np.linspace(-w/2,w/2,n);y=np.linspace(-d/2,d/2,n)
    points=[(i,j,float(zfn(i,j))) for j in y for i in x]
    faces=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for i in range(n-1) for j in range(n-1)]
    o=mesh(name,points,faces,M[ma])
    if shade:
        for material in shade[0]:o.data.materials.append(M[material])
        for p in o.data.polygons:
            a,b,c=np.array([points[i] for i in p.vertices]).mean(axis=0)
            p.material_index=shade[1](a,b,c)
    return o

def leaf(x,y,z,angle,h,width,ma):
    a=Vector((math.cos(angle),math.sin(angle),0));b=Vector((-a.y,a.x,0))
    p=Vector((x,y,z));mid=p+a*.12+Vector((0,0,h*.55));end=p+a*.27+Vector((0,0,h))
    return mesh('Curved blade',[tuple(p+b*width*.35),tuple(p-b*width*.35),tuple(mid-b*width*.51),tuple(end),tuple(mid+b*width*.51)],
                [(0,1,2,4),(4,2,3)],M[ma],False)

def coast():
    begin('coast')
    def hw(x):return .22*math.sin(x*.77)+.21*math.cos(x*.44)
    def terrain(x,y):
        d=y-hw(x)
        return max(-.04,min(.85,.10+.28*d))+.047*math.sin(1.55*x+y)*max(0,d/2)
    grid('Coastal sand terrace',11.4,7.1,terrain,'sand',63,(['moss'],lambda x,y,z:int(y-hw(x)>2.55)))
    grid('Shallow harbour water',11.41,7.11,lambda x,y:.134+.008*math.sin(2*x+1.9*y),'sea',54)
    tube('Narrow shore foam band',[(x,hw(x)+.22,.151+math.sin(x*2.1)*.008) for x in np.linspace(-5.69,5.69,95)],.028,M['foam'])
    for i in range(8):
        x=-4.8+i*1.39;y=1.17+.32*math.sin(i*2.9)
        uv('Shore cobble',(x,y,terrain(x,y)+.081),(.24,.21,.17),M['stone' if i%2 else 'slate'],segments=15,rings=11)

def swamp():
    begin('swamp')
    def terrain(x,y):
        r=math.hypot(x/3.45,y/2.16)
        return max(0,min(.62,(r-.57)*.73))+.035*max(0,r-.70)*math.sin(x*2.3-y*2.9)
    grid('Swamp bank',9,6.25,terrain,'mud',66,(['moss','green'],lambda x,y,z:2 if z>.30 else int(z>.18)))
    p=[]
    for i in range(90):
        a=i*math.tau/90;q=1+.04*math.sin(5*a)+.058*math.cos(7*a)
        p.append((2.83*q*math.cos(a),1.77*q*math.sin(a),.183))
    mesh('Shallow pond surface',p,[tuple(range(90))],M['deep'])
    for i in range(40):
        a=i*2.399963;s=.93+(.08*((i*3)%11)/10)
        x,y=2.97*math.cos(a)*s,1.79*math.sin(a)*s
        for j in range(3):
            d=a+j*.81
            leaf(x+.10*math.cos(d),y+.13*math.sin(d),terrain(x,y),d,.31+.28*((i+j)%5)/4,.09,('sage','green','rope')[j])
    for i in range(9):
        cylinder('Pond lily leaf',(-2.43+i*.51,.12+.55*math.sin(i*2.2),.195),.125+(i%4)*.02,.012,'sage')

def paths():
    begin('paths')
    grid('Meadow base and verge',8.4,5.1,lambda x,y:.034+.024*math.cos(y*2+x),'moss',40)
    for label,xoff,bend in [('Straight socket',-2.45,0.),('Curve socket',.55,.96)]:
        def center(t):return xoff+bend*math.sin(t*math.pi/2)**2
        rows=[]
        for t in np.linspace(0,1,41):
            y=-2.52+t*5.04
            rows.append([(center(t)+a,y,.092-.040*(abs(a)/.84)**4+.006*math.sin(7*y+a*5)) for a in np.linspace(-.84,.84,19)])
        n=len(rows[0])
        faces=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(len(rows)-1) for i in range(n-1)]
        mesh(label,[p for row in rows for p in row],faces,M['sand'])
        for j in range(22):
            t=(j+.36)/22;y=-2.51+t*5.02
            x=center(t)+(-1)**j*(.87+.13*math.sin(j*3))
            leaf(x,y,.06,j*2.4,.15+(j%5)*.039,.049,'green')

def add_layer(name,at=(0,0,0),scale=1,angle=0):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(OUT/(name+'.glb')))
    bpy.context.view_layer.update()
    t=Matrix.Translation(Vector(at))@Matrix.Rotation(angle,4,'Z')@Matrix.Scale(scale,4)
    loaded=[o for o in set(bpy.data.objects)-before if o.type=='MESH']
    matrices=[o.matrix_world.copy() for o in loaded]
    for o,m in zip(loaded,matrices):
        o.parent=None;o.matrix_world=t@m
        for col in list(o.users_collection):col.objects.unlink(o)
        ns['working'].objects.link(o)
    for o in set(bpy.data.objects)-before:
        if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)

def forest():
    begin('forest')
    def h(x,y):return .14+.13*math.cos(x*.64)*math.cos(y*.86)
    grid('Raised forest floor',10,8,h,'moss',57,(['green','dark_leaf'],lambda x,y,z:2 if z>.24 else int(z>.16)))
    for i,(x,y,s) in enumerate([(-2.8,-1.5,.62),(2.2,-1.7,.85),(-2.9,1.44,.90),(2.73,1.43,.68),(-.48,2.93,.96),(3.85,3,.64)]):
        add_layer('tree',(x,y,h(x,y)),s,i*.59)
    for i in range(39):
        a=i*2.399963;x=math.sin(a)*(1.22+i*.057);y=math.cos(a)*(1.37+i*.045)
        if abs(x)>1.35:leaf(x,y,h(x,y),a,.23+(i%6)*.045,.071,'sage' if i%2 else 'dark_leaf')

def ridge():
    begin('ridge')
    def fn(x,y):
        edge=.46*math.sin(x*.69)+.20*math.cos(x*1.2)
        r=max(0,min(1,(y-edge+.85)*.52))
        return .11+1.92*r**1.27+max(0,r-.51)*.76*math.sin(x*.78)+.08*math.sin(x*4.5+y*5.3)*r
    grid('Layered weathered hillside',10,7.5,fn,'slate',67,
     (['stone','moss'],lambda x,y,z:2 if y>1.76 and z>1.2 else int(((z*.93+.15*math.sin(x*1.35))%.41)<.19)))
    for i in range(14):
        x=-4.45+i*.68;y=-.4+.72*math.sin(i*.71)
        o=uv('Ridge outcrop',(x,y,fn(x,y)),(.44,.37,.31+.14*(i%4)),M['stone' if i%2 else 'slate'],segments=14,rings=10,angle=i*.28)
        for v in o.data.vertices:v.co*=1+.145*math.sin(v.co.z*9+v.co.x*5)

def ship():
    begin('ship')
    xs=np.linspace(-5.6,5.9,44)
    def hull(x):
        t=(x-xs[0])/(xs[-1]-xs[0]);q=math.sin(math.pi*t)
        return q**.71*1.70+.090,.70+.56*q**.78,1.36+.47*(abs(t-.5)*2)**1.8+.48*t**8
    n=42
    rings=[]
    for x in xs:
        width,depth,z=hull(x)
        rings.append([(x,width*math.cos(a), z-depth*max(0,-math.sin(a))**.70-.095*max(0,math.sin(a)))
                      for a in np.arange(n)*math.tau/n])
    shared['loops_mesh']('Carvel plank hull',rings,M['pine'],fix=True)
    for ratio,material in [(.95,'end'),(.78,'chalk'),(.57,'waterline'),(.42,'end'),(.18,'oak')]:
        for s in [-1,1]:
            p=[]
            for x in xs:
                w,d,z=hull(x)
                p.append((x,s*(w*ratio+.016),z-d*math.sin(math.acos(ratio))**.70))
            tube('Painted hull strake',p,.021,M[material])
    for i,x in enumerate(np.linspace(-5.02,5.22,44)):
        w,d,z=hull(x)
        cube('Deck plank',(x,0,z-.065),(.226,2*w-.075,.05),('pine','honey','oak')[i%3],.008)
        if i%3==0:
            for s in [-1,1]:barrow('Bulwark stanchion',(x,s*(w-.085),z),.072,.068,.36,'end')
    for s in [-1,1]:
        tube('Steam-bent rail',[(x,s*(hull(x)[0]-.085),hull(x)[2]+.34) for x in xs],.044,M['end'])
    for name,a,b,width in [
      ('Main mast',(.60,0,1.21),(.92,0,6.96),.163),('Mizzen',(-3.28,0,1.22),(-3.41,0,5.09),.114),
      ('Bowsprit',(4.82,0,1.86),(6.97,0,2.91),.134),('Main gaff',(.79,0,5.71),(-2.13,0,6.32),.11),
      ('Main boom',(.72,0,2.39),(-3.28,0,2.62),.104)]:
        beam(name,a,b,width,width,'honey')
    sail=[]
    for v in np.linspace(0,1,41):
        left=-3.27*(1-v)-2.12*v;right=.72+.08*v
        z=2.42+(6.27-.56*v-2.42)*v
        sail.append([(left+(right-left)*u,-.61*math.sin(u*math.pi)*math.sin(v*math.pi),z+.096*math.sin(u*math.pi)*math.sin(v*math.pi))
                     for u in np.linspace(0,1,35)])
    n=35;f=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(40) for j in range(n-1)]
    mesh('Billowed gaff sail',[pt for row in sail for pt in row],f,M['sail'])
    for j in range(0,35,8):tube('Sail cloth seam',[r[j] for r in sail],.009,M['linen'])
    fore=[(.84+(6.1-.84)*t,-.24*math.sin(math.pi*t),6.54+(2.65-6.54)*t) for t in np.linspace(0,1,34)]
    mesh('Fore sail',[(.8,0,2.66)]+fore,[(0,i,i+1) for i in range(1,len(fore))],M['cream'])
    for s in [-1,1]:tube('Taut shroud',[(.92,0,6.77),(.84,s*.66,4.71),(.70,s*1.54,1.52)],.018,M['rope'])

def interior():
    begin('interior')
    wood_planks('Tongue and groove floor',(0,0,6.8,5.47),'x',29,.111,0)
    barrow('North cutaway wall',(0,2.66,.10),6.8,.18,2.72,'plaster')
    barrow('West cutaway wall',(-3.31,.42,.10),.18,4.43,2.34,'plaster')
    for x in [-3.17,0,3.16]:barrow('Wall post',(x,2.55,.103),.127,.129,2.711,'end')
    for name,x,y,a,z in [('kitchen_counter',-1.89,2.13,math.pi,.111),('dining_table',1.20,1.29,-.12,.111),
        ('sleeping_bench',2.70,.06,-math.pi/2,.111),('satchel_bench',-1.86,-.44,.08,.111),('satchel',-1.89,-.44,.01,.561),
        ('tea',1.19,1.27,-.10,.86),('family_photo',-2.25,2.08,math.pi,.964)]:
        add_layer(name,(x,y,z),1,a)

def fish():
    begin('master_pond_fish')
    n=52;rows=[]
    for t in np.linspace(0,1,52):
        a=max(.008,math.sin(math.pi*t)**.88)
        x=-1.2+2.29*t;ys=a*(.30+.17*math.sin(math.pi*t)**2);zc=.63+.055*math.sin(math.pi*t)+.043*t;rad=a*(.42+.06*math.cos(t*2.3))
        rows.append([(x,ys*math.cos(k*math.tau/n),zc+rad*math.sin(k*math.tau/n)) for k in range(n)])
    body=shared['loops_mesh']('Spindle body and peduncle',rows,M['fish'],fix=True)
    body.data.materials.append(M['scale']);body.data.materials.append(M['sage'])
    for p in body.data.polygons:
        k=p.index%n
        p.material_index=2 if 29<=k<=48 else int(8<=k<=19)
    mesh('Forked caudal fin',[(.84,0,.63),(1.31,0,.93),(1.74,0,1.07),(1.61,0,.77), (1.45,0,.65),
          (1.62,0,.48),(1.71,0,.23),(1.27,0,.36)],[(0,1,2,3,4),(0,4,5,6,7)],M['scale'])
    mesh('Folded dorsal fin',[(-.42,0,1.02),(-.08,0,1.49),(.20,0,1.41),(.50,0,1.18),(.66,0,1.06),(.31,0,1.02)],
         [(0,1,2,3,4,5)],M['scale'])
    for s in [-1,1]:
        mesh('Pectoral fin',[(-.55,s*.302,.56),(-.17,s*.59,.30),(.23,s*.59,.32),(-.05,s*.34,.59)],[(0,1,2,3)],M['scale'])
        uv('Amber orbital rim',(-.808,s*.295,.78),(.079,.034,.080),M['brass'],segments=28,rings=20)
        uv('Fish pupil',(-.823,s*.321,.785),(.047,.018,.055),M['charcoal'],segments=24,rings=18)
        tube('Operculum seam',[(-.64+.135*math.sin(a),s*(.326+.029*math.sin(a)),.70+.244*math.cos(a))
                               for a in np.linspace(.1,3.06,50)],.011,M['deep'])
        tube('Whisker filament',[(-1.06,s*.093,.59),(-1.18,s*.142,.505),(-1.21,s*.235,.431)],.010,M['sage'])

for fn in [coast,swamp,paths,forest,ridge,ship,interior,fish]:fn()
manifest={}
for id,col in review.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in col.objects:o.select_set(True)
    bpy.context.view_layer.objects.active=col.objects[0]
    bpy.ops.object.convert(target='MESH')
    dest=OUT/(id+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,export_materials='EXPORT')
    manifest[id]={'file':dest.name,'status':'M2_LAYOUT_SCALE_STUDY','bounds_m':[[round(a,5) for a in v] for v in stats(col)]}
(OUT/'extension-dimensions.json').write_text(json.dumps(manifest,indent=2)+'\n')
bpy.ops.object.select_all(action='DESELECT')
ns['working']=stud
world=bpy.data.worlds.new('Warm kit lighting');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.61,.67,.58,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.54
def aim(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
offsets={'Key':(-9,-10,13),'Bounce':(7,-1,9),'Rim':(4,8,10)}
for name,e,col in [('Key',3000,(1,.94,.81)),('Bounce',2100,(.79,.90,1)),('Rim',2100,(1,.92,.71))]:
    d=bpy.data.lights.new(name,'AREA');d.energy=e;d.size=7.2;d.color=col
    o=link(bpy.data.objects.new(name,d));o.location=offsets[name];aim(o,(0,0,1))
cam=link(bpy.data.objects.new('Shared orthographic review',bpy.data.cameras.new('Shared orthographic review')))
scene.camera=cam;cam.data.type='ORTHO'
scene.render.engine='CYCLES';scene.cycles.use_denoising=False;scene.cycles.samples=47
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.render.resolution_x=570;scene.render.resolution_y=468
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
for i,(id,col) in enumerate(review.items()):
    offset=Vector((i%4*16,i//4*18,0))
    for o in col.objects:o.location+=offset
cam.location=(38,-35,45);aim(cam,(22,9,.3));cam.data.ortho_scale=75
for scr in bpy.data.screens:
    for area in scr.areas:
        if area.type=='VIEW_3D':
            s=area.spaces.active;s.shading.color_type='MATERIAL';s.overlay.show_overlays=False
            s.region_3d.view_distance=57;s.region_3d.view_location=(22,9,.3)
            s.region_3d.view_rotation=cam.rotation_euler.to_quaternion();s.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'whale-island-environment-studies.blend'),compress=True)
if 'no-render' not in sys.argv:
    for id,col in review.items():
        for key,c in review.items():c.hide_render=key!=id
        bpy.context.view_layer.update();a,b=stats(col)
        focus=Vector([(u+v)/2 for u,v in zip(a,b)])
        cam.location=focus+Vector((7,-10,10));aim(cam,focus)
        cam.data.ortho_scale=max(v-u for u,v in zip(a,b))*1.50
        for o in stud.objects:
            if o.type=='LIGHT':
                o.location=focus+Vector(offsets[o.name]);aim(o,focus)
        scene.render.filepath=str(WORK/(id+'.png'))
        bpy.ops.render.render(write_still=True)
