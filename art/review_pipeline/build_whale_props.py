"""Independent Whale Island hard-surface review models, in metres."""
from pathlib import Path
import bpy, math, json, sys
import numpy as np
from math import pi,sin,cos
from mathutils import Vector,Matrix

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUT=ROOT/'art/review_assets/whale_island'
WORK=HERE/'working'
OUT.mkdir(parents=True,exist_ok=True);WORK.mkdir(exist_ok=True)
share=ROOT/'character/review_pipeline/model-work/build.py'
ns={'__file__':str(share)}
exec(share.read_text(),ns)
for n in ('mat','mesh','loft','path_loft','tube','uv','link','relocate','loops_mesh','collection'):
    globals()[n]=ns[n]
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
for k in ('head_group','hair_group','upper_group','lower_group','boot_group'):
    bpy.data.collections.remove(ns[k])
stud=ns['stud']
review={}
colors={
 'pine':('916448',.83),'end':('6D4C39',.86),'honey':('B1835D',.83),'oak':('84614C',.84),
 'accent':('BC9066',.87),'dark':('554237',.88),'iron':('4E4D46',.64),'steel':('737875',.52),
 'brass':('A38356',.53),'charcoal':('44483D',.89),'chalk':('DDD0AE',.92),
 'cream':('E4D7BB',.85),'plaster':('D8C5A3',.98),'slate':('887E6A',.96),'stone':('A69C85',.96),
 'roof':('A66C56',.91),'roof_shadow':('895B4B',.89),'terracotta':('AB6954',.87),
 'green':('657D55',.95),'sage':('8F9B67',.96),'dark_leaf':('4A644B',.96),
 'bluemilk':('8AABA1',.79),'paper':('DAD2AC',.83),'linen':('B4A27E',.94),
 'canvas':('879375',.89),'leather':('785C49',.84),'tea':('A16142',.7),'rope':('A99370',.91)
}
M={key:mat(key.replace('_',' ').title(),hex,r) for key,(hex,r) in colors.items()}

def cube(name,at,dim,ma,bevel=.01,rotation=None):
    x,y,z=[d/2 for d in dim]
    verts=[(-x,-y,-z),(x,-y,-z),(-x,y,-z),(x,y,-z),
        (-x,-y,z),(x,-y,z),(-x,y,z),(x,y,z)]
    o=mesh(name,verts,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],M[ma],smooth=False)
    o.location=at
    if rotation:o.rotation_euler=rotation
    if bevel:
        bpy.context.view_layer.objects.active=o
        mod=o.modifiers.new('Edge bevel','BEVEL');mod.width=bevel;mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=o.modifiers.new('Corner normals','WEIGHTED_NORMAL');mod.keep_sharp=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return o

def beam(name,a,b,w,d,ma,bevel=.009):
    a,b=Vector(a),Vector(b)
    v=b-a
    return cube(name,(a+b)/2,(w,d,v.length),ma,bevel,v.to_track_quat('Z','Y').to_euler())
def barrow(name,base,w,d,h,ma):
    x,y,z=base
    return cube(name,(x,y,z+h/2),(w,d,h),ma,min(h*.28,.018))
def lathe(name,x,y,rows,ma,n=56):
    return loft(name,[(z,x,y,r,r) for z,r in rows],M[ma],n=n)
def cylinder(name,at,r,h,ma,axis=None):
    z=at[2]
    o=loft(name,[(z-h/2,at[0],at[1],r*.94,r*.94),(z-h*.42,at[0],at[1],r,r),
                (z+h*.42,at[0],at[1],r,r),(z+h/2,at[0],at[1],r*.94,r*.94)],M[ma],n=28)
    if axis is not None:
        m=Matrix.Translation(Vector(at)) @ Vector(axis).to_track_quat('Z','Y').to_matrix().to_4x4() @ Matrix.Translation(-Vector(at))
        o.data.transform(m)
    return o

def begin(id):
    col=collection(id);ns['working']=col
    review[id]=col
    return col
def wood_planks(prefix,rect,axis,n,depth,z0):
    x,y,w,l=rect
    for i in range(n):
        t=(i+.5)/n
        if axis=='x':
            barrow(prefix,(x+(t-.5)*w,y,z0),w/n-.008,l,depth,('pine','honey','oak')[i%3])
        else:
            barrow(prefix,(x,y+(t-.5)*l,z0),w,l/n-.008,depth,('pine','honey','oak')[i%3])

def door_frame(x=0,y=0,z=0,hardware=True,swing=0):
    # Inner width and height at x=±0.47 and z=2.16. Local +Z is up.
    h=2.16
    for s in [-1,1]:
        barrow('Timber jamb',(x+s*.525,y,z),.11,.22,h+.12,'end')
    barrow('Timber lintel',(x,y,z+h),1.16,.24,.15,'end')
    if not hardware:return
    bend=math.radians(swing)
    # The leaf pivots around the left inner jamb. The open review state
    # retains the metric opening and outside interaction line.
    transform=Matrix.Translation((x-.456,y,z)) @ Matrix.Rotation(bend,4,'Z')
    before=set(ns['working'].objects)
    for i in range(6):
        slab=.900/6
        barrow('Door leaf plank',((i+.5)*slab,0,.025),slab-.005,.061,2.102,('oak','pine','honey')[i%3])
    for h0 in [.46,1.62]:
        barrow('Leaf cross rail',(.449,-.035,h0),.85,.054,.111,'end')
    beam('Door diagonal brace',(.074,-.053,.54),(.822,-.053,1.61),.092,.063,'end')
    op=HERE/'door-hardware.glb'
    if op.is_file():
        used=set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(op))
        o=next(o for o in set(bpy.data.objects)-used if o.type=='MESH')
        o.name='Sculta | pierced handle plate'
        relocate(o)
        bpy.context.view_layer.update()
        world=o.matrix_world.copy()
        ps=[world@Vector(v) for v in o.bound_box]
        c=sum(ps,Vector())/len(ps)
        swap=Matrix.Rotation(pi/2,4,'X') if max(p.y for p in ps)-min(p.y for p in ps)>max(p.z for p in ps)-min(p.z for p in ps) else Matrix.Identity(4)
        o.data.transform(Matrix.Translation((.747,-.064,1.07))@swap@Matrix.Translation(-c)@world)
        o.parent=None;o.matrix_world=Matrix.Identity(4)
        o.data.materials.clear();o.data.materials.append(M['brass'])
    cylinder('Turned door handle',(.747,-.104,1.07),.025,.054,'brass',(0,1,0))
    for sx in [-1,1]:
        for sz in [-1,1]:cylinder('Recessed screw',(.747+sx*.023,-.068,1.07+sz*.051),.0042,.006,'iron',(0,1,0))
    for o in set(ns['working'].objects)-before:o.matrix_world=transform@o.matrix_world
    bpy.context.view_layer.update()

def window(x,y,z,w=.83,h=.86):
    barrow('Window sill',(x,y-.017,z),w+.16,.28,.089,'chalk')
    for s in [-1,1]:
        barrow('Window outer stiles',(x+s*w*.5,y,z+.08),.062,.16,h,'end')
        barrow('Shutter',(x+s*(w*.5+.142),y+.016,z+.13),.235,.086,h-.09,'sage')
    barrow('Window head',(x,y,z+h+.075),w+.084,.16,.075,'end')
    barrow('Tightly fit glass backing',(x,y+.034,z+.103),w-.024,.022,h-.035,'bluemilk')
    barrow('Window central muntin',(x,y-.052,z+.08),.043,.065,h,'chalk')
    barrow('Window cross muntin',(x,y-.052,z+h*.57),w,.066,.038,'chalk')

def gabled_roof(w,d,h,rise,style):
    sl=w/2+.24;sd=d/2+.20
    x0, y0=-sl,-sd
    v=[(-sl,-sd,h),(-sl,sd,h),(0,sd,h+rise),(0,-sd,h+rise),
        (sl,-sd,h),(sl,sd,h)]
    o=mesh('Pitched roof shell',v,[(0,3,2,1),(3,4,5,2)],M[style],smooth=False)
    bpy.context.view_layer.objects.active=o
    m=o.modifiers.new('Roof sheathing','SOLIDIFY');m.thickness=.092
    bpy.ops.object.modifier_apply(modifier=m.name)
    theta=math.atan2(rise,sl)
    r=math.hypot(sl,rise)
    for s in [-1,1]:
        for row in range(8):
            t=(row+.43)/8
            for col in range(9):
                sy=-sd+(col+.5+.27*(row%2))*(2*sd/9)
                if sy>sd+.016:continue
                x=s*t*sl;z=h+rise*(1-t)+.036
                cube('Staggered roof shingle',(x,sy,z),(r/8+.055,2*sd/9-.010,.031),
                    style if (row+col)%5 else 'roof_shadow',.012,(0,s*theta,0))
    beam('Ridge cap',(0,-sd-.012,h+rise+.041),(0,sd+.006,h+rise+.041),.114,.119,'end')

def wall_house(id,w,d,h,roof,flavor):
    begin(id)
    fx=-.51 if flavor=='home' else -.22
    gap=1.16
    front=-d/2
    edges=[(-w/2,fx-gap/2),(fx+gap/2,w/2)]
    for a,b in edges:
        m=(a+b)*.5
        barrow('Sill pedestal',(m,front+.08,0),b-a,.32,.24,'stone')
        for j in range(round((b-a)/.246)):
            n=round((b-a)/.246)
            x=a+(j+.5)*(b-a)/n
            barrow('Vertical split larch siding',(x,front+.103,.23),(b-a)/n-.010,.17,h-.23,('pine','honey','oak')[j%3])
    barrow('Door wall header',(fx,front+.102,2.16),gap,.18,h-2.16,'pine')
    for s in [-1,1]:
        barrow('Long side wall',(s*(w/2-.08),0,.23),.17,d,h-.23,'plaster' if flavor=='home' else 'pine')
        for j in range(8):
            y=-d/2+(j+.5)*d/8
            barrow('Side wall footing',(s*(w/2-.05),y,0),.22,d/8-.007,.23,('slate','stone')[j%2])
        corner=s*(w/2-.08)
        for yy in [-d/2+.08,d/2-.07]:
            barrow('Structural corner timber',(corner,yy,.21),.155,.15,h-.19,'end')
    barrow('Rear wall',(0,d/2-.05,.19),w,.19,h-.19,'plaster' if flavor=='home' else 'oak')
    # True triangles fill the two roof gables.
    for y in [-d/2+.075,d/2-.075]:
        mesh('Tiled gable',[(-w/2,y,h),(w/2,y,h),(0,y,h+roof)],[(0,1,2)],M['pine'],smooth=False)
    door_frame(fx,front-.015,.0,hardware=False)
    if flavor in ['home','store']:window(w*.28,front-.016,.93,.73,.77)
    if flavor=='home':
        barrow('Threshold slate',(fx,front-.40,0),1.43,.69,.12,'stone')
        barrow('Upper doorstep',(fx,front-.23,.12),1.28,.38,.09,'stone')
        barrow('Chimney',(w*.31,d*.20,h-.20),.51,.46,1.08,'stone')
        barrow('Chimney cap',(w*.31,d*.20,h+.84),.63,.56,.11,'slate')
    elif flavor=='store':
        beam('Braced service canopy support',(w*.41,front-.02,.28),(w*.43,front-.49,1.84),.11,.12,'end')
        o=cube('Fish-store awning',(w*.22,front-.42,1.91),(w*.61,.83,.09),'honey',.016,(-.18,0,0))
        barrow('Awning sign rail',(w*.23,front-.70,1.83),w*.58,.086,.113,'end')
    gabled_roof(w,d,h,roof,'roof' if flavor!='hut' else 'end')

def crate():
    begin('crate')
    w,d=.70,.58
    for x in [-.29,.29]:
        for y in [-.24,.24]:barrow('Raised corner footing',(x,y,0),.14,.10,.092,'end')
    for j in range(5):
        h=.482/5
        z=.07+j*h
        for s in [-1,1]:
            barrow('Box side grain board',(0,s*(d*.50-.023),z),w,.046,h-.006,('pine','honey','oak')[j%3])
            barrow('Box end grain board',(s*(w*.50-.022),0,z),.044,d-.073,h-.006,('honey','oak','pine')[j%3])
    for s in [-1,1]:
        for q in [-.265,.265]:barrow('Box batten',(q,s*.295,.07),.079,.056,.478,'end')
    beam('Diagonal shipping brace',(-.250,-.316,.110),(.254,-.316,.495),.070,.048,'honey',.005)
    wood_planks('Fitted lid',(0,0,w-.025,d-.015),'x',5,.047,.541)
    for x in [-.288,.292]:
        for z in [.135,.290,.462]:cylinder('Square-drive nail',(x,-.324,z),.009,.008,'iron',(0,1,0))

def barrel():
    begin('barrel')
    N=21
    profile=[(.028,.304),(.078,.317),(.17,.343),(.32,.366),(.48,.363),(.62,.340),(.743,.308)]
    for i in range(N):
        a0=i*2*pi/N+.008;a1=(i+1)*2*pi/N-.008
        sides=[(r*cos(a),r*sin(a),z) for z,r in profile for a in [a0,a1]]
        faces=[(j*2,j*2+1,(j+1)*2+1,(j+1)*2) for j in range(len(profile)-1)]
        ox=mesh('Steam-bent stave',sides,faces,M[('oak','honey','pine','honey')[i%4]],smooth=True)
        bpy.context.view_layer.objects.active=ox
        m=ox.modifiers.new('Stave inner face','SOLIDIFY');m.thickness=.021
        bpy.ops.object.modifier_apply(modifier=m.name)
    for z,r in [(.069,.322),(.197,.357),(.554,.359),(.71,.322)]:
        lathe('Hoop iron',0,0,[(z-.021,r-.004),(z-.017,r),(z+.023,r),(z+.025,r-.004)],'steel',n=58)
        for a in np.linspace(0,2*pi,14,endpoint=False):
            cylinder('Hoop rivet',(r*cos(a),r*sin(a),z),.008,.007,'iron',(cos(a),sin(a),0))
    lathe('Lower base board',0,0,[(0,.263),(.039,.302),(.068,.294)],'end')
    lathe('Seated top lid',0,0,[(.71,.288),(.73,.293),(.746,.281)],'pine')
    for y in [-.173,-.087,0,.087,.173]:
        s=math.sqrt(max(.01,.276**2-y*y))
        tube('Lid plank seam',[(-s,y,.746),(s,y,.746)],.0024,M['end'])

def dock():
    begin('pier')
    W,L=2.35,5.24
    for x in [-.98,.98]:
        for j,y in enumerate([-2.37,-.74,.86,2.41]):
            p=x+(-.015 if j%2 else .02)
            barrow('Bearing pile',(p,y,0),.162,.17,.78 if j==3 else .69,'end')
            if j<3:
                beam('Tenoned underbeam',(p,y,.44),(p,y+1.58,.44),.12,.17,'oak')
                beam('Pile crossbrace',(p,y,.15),(p,y+1.5,.57),.099,.090,'end')
        barrow('Continuous foot support',(x,0,.46),.17,L,.14,'end')
    wood_planks('Weathered deck',(0,0,W,L),'y',23,.068,.597)
    for y in [-2.35,-.75,.85,2.38]:
        for x in [-.90,.90]:cylinder('Deck bolt',(x,y,.667),.014,.008,'steel')
    for x in [-.95,.95]:
        barrow('Mooring bollard',(x,2.15,.664),.12,.12,.42,'end')
        tube('Bollard rope wrap',[(x+.085*cos(a),2.15+.085*sin(a),.96+.023*a/(2*pi)) for a in np.linspace(0,4*pi,120)],.015,M['rope'])

def table():
    begin('dining_table')
    for x in [-.58,.58]:
        for y in [-.30,.30]:
            beam('Splayed table leg',(x*1.09,y*1.07,0),(x,y,.69),.077,.073,'end')
    for y in [-.32,.32]:
        barrow('Tenoned apron',(0,y,.56),1.22,.068,.129,'oak')
    for x in [-.59,.59]:
        barrow('End apron',(x,0,.56),.064,.66,.13,'oak')
    wood_planks('Jointed tabletop',(0,0,1.49,.82),'y',5,.059,.69)
    for y in [-.188,.19]:
        tube('Tabletop bowtie joint',[(-.11,y,.750),(0,y+.017,.750),(.111,y,.750)],.0026,M['end'])

def bench(id,length,back):
    begin(id)
    for s in [-1,1]:
        for y in [-.159,.159]:
            beam('Bench leg',(s*(length*.355+.039),y*1.05,0),(s*length*.355,y,.385),.075,.077,'end')
        if back:
            beam('Slanted back post',(s*length*.355,.168,.07),(s*length*.355,.199,.861),.075,.082,'end')
    for y in [-.17,.17]:
        barrow('Seat frame',(0,y,.279),length*.84,.066,.105,'oak')
    wood_planks('Sawn bench seat',(0,0,length,.442),'y',4,.066,.383)
    if back:
        for z in [.62,.758]:
            barrow('Bench back slat',(0,.194,z),length-.065,.067,.114,'honey')
        cube('Folded cushion',(length*.27,.01,.512),(.456,.42,.128),'linen',.055)
        beam('Cushion binding',(length*.08,-.19,.511),(length*.51,-.19,.511),.012,.011,'chalk',.004)

def counter():
    begin('kitchen_counter')
    barrow('Counter carcass',(0,0,.046),1.73,.595,.74,'oak')
    barrow('Inset toe kick',(0,0,0),1.62,.49,.12,'end')
    for s in [-1,1]:
        barrow('Inset cabinet door',(s*.418,-.305,.133),.795,.061,.521,'pine')
        barrow('Cabinet raised panel',(s*.418,-.345,.19),.657,.040,.425,'honey')
        cylinder('Furniture knob',(s*.101,-.382,.509),.022,.048,'brass',(0,1,0))
        barrow('Single dovetailed drawer',(s*.423,-.307,.671),.795,.057,.121,'end')
    barrow('Stone counter',(0,0,.788),1.83,.674,.065,'stone')
    barrow('Stone backsplash',(0,.290,.840),1.82,.067,.167,'slate')

def tea():
    begin('tea')
    lathe('Footed serving saucer',-.12,.018,[(0,.072),(.009,.079),(.014,.123),(.021,.134),(.024,.126),(.021,.102)],'cream',n=64)
    lathe('Loop-handle teapot',-.122,0,[(.020,.063),(.045,.079),(.071,.105),(.109,.108),(.143,.088),(.165,.068),(.171,.069)],'bluemilk',n=64)
    lathe('Fitted lid and finial',-.122,0,[(.165,.072),(.175,.075),(.188,.049),(.194,.026),(.202,.018),(.212,.008)],'cream')
    path=[(-.033,0,.070,.025,.024),(.009,0,.090,.020,.020),(.034,0,.117,.016,.016),(.056,0,.149,.017,.016)]
    path_loft('Curved pouring spout',path,M['bluemilk'])
    tube('Teapot handle',[(-.223-.047*sin(a),0,.108+.057*cos(a)) for a in np.linspace(0,pi,35)],.012,M['bluemilk'])
    for x in [.166,.355]:
        lathe('Tea saucer',x,.036,[(0,.054),(.007,.057),(.019,.086),(.021,.081),(.018,.062)],'cream')
        lathe('Porcelain cup',x,.036,[(.019,.039),(.03,.044),(.06,.050),(.099,.058),(.109,.061),(.111,.055),(.103,.050),(.068,.038)],'cream')
        lathe('Tea surface',x,.036,[(.083,.044),(.088,.048)],'tea')
        tube('Cup handle',[(x+.05+.035*sin(a),.034,.067+.030*cos(a)) for a in np.linspace(0,pi,35)],.007,M['cream'])

def satchel():
    begin('satchel')
    cube('Rounded canvas body',(0,.002,.194),(.30,.162,.353),'canvas',.060)
    cube('Folded canvas lid',(0,-.055,.329),(.319,.148,.104),'sage',.045)
    cube('Front slip pocket',(0,-.102,.164),(.205,.067,.170),'sage',.035)
    for x in [-.096,.097]:
        cube('Leather closing tab',(x,-.139,.229),(.033,.024,.140),'leather',.011)
        barrow('Brass buckle',(x,-.156,.192),.038,.020,.027,'brass')
        tube('Adjustable shoulder strap',[(x,.082,.305),(x*1.06,.152,.358),(x*1.13,.178,.245),(x*1.12,.146,.097)],.012,M['leather'])
    tube('Rolled carry loop',[(-.059,.017,.368),(-.048,.018,.414),(.046,.016,.414),(.059,.014,.372)],.009,M['leather'])

def photo():
    begin('family_photo')
    barrow('Photo backing',(0,.014,0),.262,.038,.296,'oak')
    for x in [-.124,.124]:barrow('Frame side moulding',(x,-.014,.001),.026,.042,.303,'end')
    for z in [.004,.280]:barrow('Frame end moulding',(0,-.014,z),.262,.042,.024,'end')
    barrow('Photo paper',(0,-.045,.032),.218,.008,.240,'paper')
    # In-world placeholder photo, a generalized painted shoreline.
    barrow('Printed coast',(0,-.050,.067),.179,.001,.071,'bluemilk')
    for i,(x,z,h) in enumerate([(-.052,.116,.11),(.026,.112,.128),(.074,.105,.093)]):
        cube('Printed figure '+str(i),(x,-.0503,z+h*.30),(.021,.003,h*.61),'sage',.007)
        uv('Printed face '+str(i),(x,-.051,z+h*.77),(.014,.0026,.018),M['linen'],segments=18,rings=10)
    beam('Fold-out support',(0,.020,.18),(0,.083,0),.051,.029,'end')

def rod():
    begin('fishing_rod')
    a=Vector((-.19,-.075,.042));b=Vector((.175,.031,1.70))
    for i in range(14):
        t=i/14;u=(i+1)/14
        p=a.lerp(b,t);q=a.lerp(b,u)
        p.x+=sin(pi*t)*.037;q.x+=sin(pi*u)*.037
        beam('Tapered bamboo rod',p,q,.023*(1-t)+.004,.020*(1-t)+.003,'honey',.002)
    beam('Cork hand grip',a,a.lerp(b,.197),.036,.038,'leather',.006)
    cylinder('Turned reel housing',(-.093,-.086,.34),.040,.034,'steel',(0,1,0))
    for t in [.27,.48,.68,.84,1.0]:
        x,y,z=a.lerp(b,t)
        x+=sin(pi*t)*.037
        tube('Fishing line guide',[(x+.012+.016*cos(k),y-.012,z+.015*sin(k)) for k in np.linspace(0,2*pi,28)],.0024,M['iron'])

def plant_models():
    begin('tree')
    rows=[(0,0,0,.38,.30),(.15,0,0,.27,.26),(.67,-.02,.013,.18,.18),
       (1.35,-.04,.04,.135,.13),(2.10,.02,.12,.11,.13),(2.73,.13,.15,.059,.071),(3.12,.25,.19,.028,.035)]
    loft('Tapered tree trunk',rows,M['end'],n=19,ripple=.166)
    for i in range(8):
        a=i*pi/4
        beam('Surface root',(cos(a)*.48,sin(a)*.42,.019),(cos(a)*.12,sin(a)*.12,.32),.070,.112,'end')
    p=[(-.58,.16,2.52),(.71,.37,2.91),(.13,.85,3.3),(.22,-.50,3.39),(.08,.17,3.68)]
    for j,(x,y,z) in enumerate(p):
        beam('Branch fork',(.02,.07,1.51+j*.26),(x,y,z-.21),.058,.071,'end')
        for k,(dx,dy,dz) in enumerate([[0,0,.22],[-.20,.08,.005],[.23,-.13,.13]]):
            uv('Folded canopy mass',(x+dx,y+dy,z+dz),(.55-.035*k,.49-.012*j,.51+.06*(j%2)),
               M[('green','sage','dark_leaf')[(j+k)%3]],segments=17,rings=12,angle=j*.42)
    begin('grass')
    for i in range(35):
        theta=i*2.399963;n=.035+(i%5)*.029
        x,y=n*cos(theta),n*sin(theta)
        h=.13+.15*((i*7)%11)/10; w=.024+(i%4)*.002
        v=[(x-w*.5,y,0),(x+w*.5,y,0),(x+w,y+.047,h*.53),(x,y+.086,h),(x-w*.38,y+.042,h*.53)]
        mesh('Bent meadow blade',v,[(0,1,2,4),(4,2,3)],M[('sage','green','dark_leaf')[i%3]],smooth=False)
    begin('rock')
    for j,(x,y,z,scale) in enumerate([(0,0,.29,(.56,.45,.39)),(-.36,-.18,.131,(.31,.29,.19)),(.39,.14,.12,(.23,.24,.17))]):
        o=uv('Weathered shale outcrop',(x,y,z),scale,M['slate' if j%2 else 'stone'],segments=18,rings=12,angle=.2-j*.17)
        for v in o.data.vertices:
            f=1+.1*cos(v.co.y*11+v.co.x*4)+.097*sin(v.co.z*14+v.co.y*4)
            v.co*=f
            if v.co.z*scale[2]+z<0:v.co.z=-z/scale[2]

def make():
    begin('door')
    door_frame(hardware=True,swing=95)
    window(1.14,.009,.90,.70,.79)
    crate();barrel();dock();table();counter()
    bench('sleeping_bench',1.79,True);bench('satchel_bench',.90,False)
    tea();satchel();photo();rod();plant_models()
    wall_house('mito_home',5.24,3.70,2.87,1.20,'home')
    wall_house('fisher_store',3.59,2.68,2.61,.78,'store')
    wall_house('hill_hut',3.03,2.63,2.44,.72,'hut')

def stats(col):
    bpy.context.view_layer.update()
    vv=[tuple(o.matrix_world@Vector(p)) for o in col.objects for p in o.bound_box]
    return [[min(p[k] for p in vv) for k in range(3)],[max(p[k] for p in vv) for k in range(3)]]

make()
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
no_render='no-render' in args
quick='quick' in args
only=next((a.split(':',1)[1] for a in args if a.startswith('render:')),None)


props={}
if not quick:
    for id,col in review.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in col.objects:o.select_set(True)
        bpy.context.view_layer.objects.active=col.objects[0]
        bpy.ops.object.convert(target='MESH')
        file=OUT/(id+'.glb')
        bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',use_selection=True,export_materials='EXPORT')
        props[id]={'file':file.name,'status':'M2_ART_REVIEW_CANDIDATE','bounds_m':[[round(v,5) for v in row] for row in stats(col)]}
    props['door']['clearance_m']={'width':.94,'height':2.16}
    props['pier']['walk_surface_m']={'width':2.35,'depth':5.24}
    (OUT/'dimensions.json').write_text(json.dumps(props,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
bpy.ops.object.select_all(action='DESELECT')

ns['working']=stud
world=bpy.data.worlds.new('Harbour midsummer bounce')
scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.59,.64,.56,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.40
def aim(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
light_offsets={}
for name,pos,power,size,col in [
    ('Warm key',(-3.7,-5.0,7.5),1000,4.5,(1,.91,.76)),('Sky bounce',(4.8,-2.6,6.3),620,5.0,(.76,.88,1)),
    ('Limestone rim',(3.4,5.5,7.2),800,4.4,(1,.94,.81))]:
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=col
    o=link(bpy.data.objects.new(name,d));o.location=pos;aim(o,(0,0,1));light_offsets[o.name]=Vector(pos)
cam=link(bpy.data.objects.new('Asset review camera',bpy.data.cameras.new('Asset review camera')))
cam.data.type='ORTHO';scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.use_denoising=False
scene.cycles.samples=50;scene.render.film_transparent=True
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_x=480;scene.render.resolution_y=440
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
anchors={}
for i,(id,col) in enumerate(review.items()):
    center=Vector((i%5*8,i//5*9,0))
    anchors[id]=center
    for o in col.objects:o.location+=center
target=Vector((14,13,0))
cam.location=target+Vector((17,-20,23));aim(cam,target);cam.data.ortho_scale=43
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_location=target
            area.spaces.active.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            area.spaces.active.region_3d.view_distance=34
            area.spaces.active.region_3d.view_perspective='ORTHO'
            area.spaces.active.overlay.show_overlays=False
            area.spaces.active.shading.color_type='MATERIAL'
if not quick:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'whale-island-props.blend'),compress=True)
if not no_render:
    for id in ([only] if only else review):
        for key,col in review.items():col.hide_render=key!=id
        bpy.context.view_layer.update();a,b=stats(review[id])
        focus=Vector([(x+y)*.5 for x,y in zip(a,b)])
        size=max(y-x for x,y in zip(a,b))
        for o in stud.objects:
            if o.type=='LIGHT':o.location=focus+light_offsets[o.name];aim(o,focus)
        cam.location=focus+Vector((6,-8,8))
        aim(cam,focus)
        cam.data.ortho_scale=max(.22,size*1.52)
        scene.render.filepath=str(WORK/(id+'.png'))
        bpy.ops.render.render(write_still=True)
