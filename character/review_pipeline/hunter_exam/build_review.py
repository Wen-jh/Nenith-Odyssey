"""Build one reusable static exam character candidate. Requires Blender 4.3."""
from pathlib import Path
import math,sys
from math import pi,sin,cos
import bpy,numpy as np
from mathutils import Vector

ROOT=Path(__file__).resolve().parent
REPO=ROOT.parents[2]
source=ROOT.parent/'model-work'/'build.py'
helpers={'__file__':str(source)}
exec(source.read_text().split('profile=[')[0],helpers)
for key in ('mat','mesh','loops_mesh','loft','path_loft','tube','uv','unite','link','orient'):
    globals()[key]=helpers[key]
args=sys.argv[sys.argv.index('--')+1:]
role=args[0]
quick='quick' in args
OUT=REPO/'character/review_assets'/role
CACHE=ROOT/'working'/role
OUT.mkdir(parents=True,exist_ok=True)
SCENE=bpy.context.scene
groups=[helpers[k] for k in ('head_group','hair_group','upper_group','lower_group','boot_group')]
work=helpers['stud']
profiles={
 'killua':{'chin':1.186,'skin':'EAB491','main':'C9C2D7','dark':'48405F','pant':'353149','trim':'C8C1D2','shoe':'4D455F',
  'shoulder':.146,'ear':(51.,11.5,35.,9.1,17.4),'hair':'C1B7CD','sole':'9F95AD','waist':.843},
 'kurapika':{'chin':1.406,'skin':'E6AD87','main':'263E6D','dark':'D8CEB5','pant':'D8CEB5','trim':'D7A746','shoe':'26344F',
  'shoulder':.156,'ear':(36.,11.,31.,7.8,13.5),'hair':'AA8439','sole':'313542','waist':.990},
 'leorio':{'chin':1.568,'skin':'DDA77D','main':'2B3148','dark':'292F45','pant':'30384D','trim':'4D5269','shoe':'282525',
  'shoulder':.179,'ear':(30.5,13,42.,6.4,14.5),'hair':'2C2624','sole':'242229','waist':1.060},
}
P=profiles[role]
chin=P['chin']
def detail_mod(o,name,kind,props):
    bpy.context.view_layer.objects.active=o
    m=o.modifiers.new(name,kind)
    for k,v in props.items():setattr(m,k,v)
    bpy.ops.object.modifier_apply(modifier=m.name)

def position(points,factor):return np.asarray(points,dtype=float)*factor+[0,0,chin]

def colors(o,name,rgb,m):
    rgb=np.asarray(rgb,np.float32)/255
    rgb=np.where(rgb<.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    c=o.data.color_attributes.new(name=name,type='FLOAT_COLOR',domain='POINT')
    c.data.foreach_set('color',np.column_stack((rgb,np.ones(len(rgb)))).ravel())
    o.data.color_attributes.active_color=c
    node=m.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name=name
    m.node_tree.links.new(node.outputs['Color'],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])

def setgroup(i):helpers['working']=groups[i]
f=np.load(CACHE/'face.npz')
factor=float(f['factor'])
setgroup(0)
skin=mat('Skin • warm midtone',P['skin'],.76)
face=mat('Face • painted eyes and expression',P['skin'],.73)
image=bpy.data.images.load(str(CACHE/'face.png'));image.name=f'{role} face albedo';image.pack()
img=face.node_tree.nodes.new('ShaderNodeTexImage');img.image=image;img.extension='EXTEND'
face.node_tree.links.new(img.outputs['Color'],face.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
n=int(f['segments']);m=int(f['stacks'])
fa=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]
fa += [tuple(range(n-1,-1,-1)),tuple(range((m-1)*n,m*n))]
head=mesh('Continuous head • reference profiles',position(f['vertices'],factor).tolist(),fa,face,fix=True)
uv_layer=head.data.uv_layers.new(name='Face UV')
for p in head.data.polygons:
    cols={i%n for i in p.vertices}
    wrap=0 in cols and n-1 in cols and p.loop_total==4
    for k in p.loop_indices:
        v=head.data.loops[k].vertex_index
        uv_layer.data[k].uv=(1. if wrap and v%n==0 else (v%n)/n,(v//n)/(m-1))
n0=chin-.093;n1=chin-.013
loft('Neck',[(n0,0,.023,.051,.044),(n0+.035,0,.023,.044,.044),(n1,0,.019,.039,.043),
             (chin+.023,0,.015,.046,.058),(chin+.071,0,.012,.056,.063)],skin,n=48)
for sign in [-1,1]:
    rings=[];pal=[]
    ear=mat('Ear cartilage '+str(sign),P['skin'],.77)
    x,y,z,w,h=P['ear']
    for r,depth in [(0.04,.02),(.21,-1.1),(.39,-.35),(.57,1.1),(.74,2.6),(.89,3.4),(1,2.3),(.93,-.2),(.67,-2.6),(.04,-3.5)]:
        line=[]
        for a in np.arange(48)/48*2*pi:
            u=w*r*cos(a)
            v=h*r*sin(a)
            line.append((sign*(x+u+.25*v),y+.70*u+.13*v-depth,z+v))
            t=(1-r)**2
            base=[int(P['skin'][i:i+2],16) for i in (0,2,4)]
            pal.append(np.array(base)-np.array([35,60,51])*t)
        rings.append(position(line,factor))
    e=loops_mesh('Sculpted ear '+str(sign),rings,ear,fix=True)
    colors(e,'Ear color',pal,ear)

if role=='leorio':
    frame=mat('Eyeglass • antique gold frame','78663B',.44,.52)
    lens=mat('Eyeglass • translucent smoke','796955',.28)
    sh=lens.node_tree.nodes.get('Principled BSDF')
    sh.inputs['Alpha'].default_value=.10
    for s in [-1,1]:
        ring=[]
        center=chin+.100
        for a in np.arange(96)/95*2*pi:
            xx=s*(.023+.021*cos(a))
            ring.append((xx,-.068+.016*abs(xx)/.055,center+.0175*sin(a)+s*.0012))
        tube('Round spectacle rims',ring,.0018,frame)
        mesh('Tinted lens',ring[:-1],[tuple(range(len(ring)-1))],lens)
        tube('Spectacle temple',[(s*.046,-.056,center+.004),(s*.056,-.026,center+.011),(s*.064,.021,center+.016),
              (s*.065,.043,center+.012)],.0015,frame)
    tube('Spectacle bridge',[(-.007,-.068,chin+.103),(0,-.074,chin+.111),(.007,-.068,chin+.103)],.0016,frame)

setgroup(1)
gr=np.load(CACHE/'hair.npz')
hair=mat('Hair • calibrated concept palette',P['hair'],.65)
hair_obj=mesh('Crown and swept locks',position(gr['vertices'],factor).tolist(),gr['faces'].tolist(),hair,fix=True)
colors(hair_obj,'Hair colour',gr['rgb'],hair)
detail_mod(hair_obj,'Review mesh reduction','DECIMATE',{'ratio':.175})

def lock_blade(name,start,control,tip,wide,depth,tone):
    a,b,c=map(Vector,(start,control,tip))
    loops=[]
    for j in range(18):
        t=j/17
        loc=(1-t)**2*a+2*t*(1-t)*b+t*t*c
        d=((1-t)*(b-a)+t*(c-b)).normalized()
        u=Vector((0,-1,0)).cross(d).normalized()
        v=d.cross(u).normalized()
        taper=max(.002,(1-t)**.89*(.64+.66*t))
        row=[]
        for k in range(15):
            theta=k/15*2*pi
            verts=loc+u*(wide*taper*cos(theta))+v*(depth*taper*math.copysign(abs(sin(theta))**.74,sin(theta)))
            row.append(tuple(verts))
        loops.append(position(row,factor))
    return loops_mesh(name,loops,tone,fix=True)

if role=='killua':
    ivory=mat('White fringe • satin ash','E0D9E7',.64)
    cloud=mat('White fringe • heather edge','B9AEC8',.72)
    for i,(a,b,c,w0,d0) in enumerate([
        ((-5,-22,146),(-37,-53,161),(-49,-57,148),22,12),
        ((-10,-32,137),(-49,-60,142),(-66,-68,128),24,13),
        ((2,-33,133),(-30,-69,124),(-56,-69,103),23,13),
        ((2,-38,133),(-4,-72,105),(-22,-63,57),21,12),
        ((13,-33,136),(29,-68,102),(17,-66,56),23,13),
        ((19,-29,129),(50,-48,109),(42,-57,64),21,11),
        ((-36,-14,109),(-66,-42,121),(-89,-46,113),26,13),
        ((30,9,133),(73,-18,130),(94,-26,111),22,11),
        ((22,21,139),(63,27,148),(89,41,141),21,12),
        ((-41,14,119),(-75,10,132),(-92,14,120),20,11),
        ((37,39,128),(68,68,124),(84,86,116),21,12)
    ]):lock_blade('Feathered silver lock '+str(i),a,b,c,w0,d0,ivory if i not in (4,5,9) else cloud)
elif role=='kurapika':
    blond=mat('Blond fringe • warm gold','D0A654',.69)
    umber=mat('Blond fringe • shaded gold','B18A45',.72)
    for i,(a,b,c,w0,d0) in enumerate([
        ((-15,-22,115),(-42,-58,105),(-59,-44,35),17,10),
        ((-9,-27,120),(-32,-65,98),(-45,-47,29),16,9),
        ((1,-25,119),(-18,-63,97),(-22,-54,51),15,9),
        ((3,-27,118),(3,-61,95),(7,-51,41),16,8.8),
        ((10,-18,121),(21,-56,106),(24,-52,58),17,9.1),
        ((21,-16,117),(38,-57,94),(36,-44,42),17,10),
        ((29,-9,109),(53,-41,84),(51,-28,17),18,10)
    ]):lock_blade('Layered gold lock '+str(i),a,b,c,w0,d0,blond if i%3 else umber)
setgroup(2)
shell=mat('Outer cloth',P['main'],.86)
under=mat('Sleeves and inner cloth',P['dark'],.87)
pant=mat('Lower garments',P['pant'],.88)
trim=mat('Turned piping and trim',P['trim'],.79)
wear=mat('Leather panels',P['shoe'],.68)
sole=mat('Outsole',P['sole'],.88)
cream=mat('Cotton sock / shirt','E4DDC9',.84)
warm=mat('Tailoring shadow','292639',.87)
metal=mat('Fasteners','918674',.52,.43)

should=chin-(.077 if role=='leorio' else .095)
waist=P['waist']
w=P['shoulder']
w0=w*.77
torso_rows=[
(waist-.090,0,.020,w0,.071),(waist-.075,0,.021,w0+.006,.078),(waist-.032,0,.020,w0-.005,.081),
(waist+.023,0,.021,w0-.009,.083),(waist+.088,0,.020,w0-.001,.091),
(should-.089,0,.024,w*.91,.104),(should-.040,0,.024,w,.102),
(should+.003,0,.025,w*.87,.083),(should+.034,0,.024,w*.70,.066),
(should+.057,0,.024,.054,.052)]
torso=loft('Shaped torso and shoulder',torso_rows,shell if role!='kurapika' else under,n=60,power=.84,ripple=.052)
detail_mod(torso,'Tailored torso','SUBSURF',{'levels':2})
arm_tip=[]
if role=='killua':cuff=waist-.093
elif role=='kurapika':cuff=waist-.181
else:cuff=waist-.229
arm_rows=[
(w*.78,.023,should-.026,.058,.053),(w*.99,.022,should-.071,.062,.061),
(w+.039,.015,should-.149,.053,.051),(w+.075,.006,should-.225,.046,.046),
(w+.110,-.006,cuff+.110,.037,.040),(w+.126,-.013,cuff+.058,.033,.036),
(w+.144,-.019,cuff+.006,.032,.034),(w+.146,-.020,cuff-.006,.030,.033)]
sleeves=[];outer_sleeves=[]
def mirror(s,rows):return [(s*x,y,z,a,b) for x,y,z,a,b in rows]
for s in [-1,1]:
    sleeve=path_loft('Long sleeve',mirror(s,arm_rows),under,n=40)
    sleeves.append(sleeve)
    arm_tip.append((s,w+.143,cuff))
    if role=='killua':
        short=[
            (w*.82,.022,should-.025,.058,.052),(w*.99,.026,should-.060,.073,.067),
            (w+.025,.019,should-.112,.069,.061),(w+.046,.016,should-.164,.062,.055)]
        outer_sleeves.append(path_loft('Short outer sleeve',mirror(s,short),shell,n=44))
        path_loft('Folded wrist cuff',mirror(s,[(w+.124,-.016,cuff+.040,.030,.035),
               (w+.132,-.019,cuff+.026,.039,.041),(w+.145,-.023,cuff-.010,.037,.037)]),under,n=30)
    elif role=='kurapika':
        path_loft('Indigo folded cuff',mirror(s,[(w+.132,-.017,cuff+.045,.039,.039),
               (w+.140,-.019,cuff+.029,.040,.041),(w+.148,-.024,cuff-.010,.039,.038)]),shell,n=34)
        path_loft('Golden cuff line',mirror(s,[(w+.139,-.02,cuff+.029,.041,.043),(w+.142,-.02,cuff+.019,.041,.042)]),trim,n=30)
    else:
        path_loft('White shirt at sleeve end',mirror(s,[(w+.145,-.019,cuff+.006,.031,.031),
             (w+.149,-.024,cuff-.015,.032,.034)]),cream,n=30)
        for j in range(3):
            uv('Tailored cuff buttons',(s*(w+.158),.006,cuff+.016+j*.014),(.005,.0038,.0055),warm,segments=18,rings=10)
if role=='killua':
    torso=unite('Continuous tee with inner sleeves underneath',[torso,*outer_sleeves],shell,.0039,5)
if role in {'kurapika','leorio'}:
    torso=unite('Integral fitted shoulders and sleeves',[torso,*sleeves],under,.0043,6)

# Dress overlays lie outside the fitted cloth on the surface of the torso.
def garment_grid(name, function,z_values,range_around,material):
    seq=np.linspace(range_around[0],range_around[1],55)
    loops=[[function(z,a) for a in seq] for z in z_values]
    n=len(seq)
    faces=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(len(loops)-1) for j in range(n-1)]
    o=mesh(name,[v for row in loops for v in row],faces,material)
    detail_mod(o,'Garment thickness','SOLIDIFY',{'thickness':.0024,'offset':0.})
    return loops

def exact_torso(x,z,front=True,natural=.10):
    sign=-1 if front else 1
    inv=torso.matrix_world.inverted()
    ok,p,_,_=torso.ray_cast(inv@Vector((x,sign*.45,z)),inv.to_3x3()@Vector((0,-sign,0)),distance=.7)
    return (torso.matrix_world@p).y+sign*.005 if ok else sign*natural+.022

if role=='killua':
    scarf=[(should-.011,0,.023,.064,.057),(should+.008,0,.023,.070,.061),
           (should+.034,0,.023,.056,.057),(should+.065,0,.022,.052,.049),(should+.089,0,.022,.051,.047)]
    loft('Layered purple neck warmer',scarf,under,n=66,power=.85,ripple=.036)
    for z in [should+.011,should+.046,should+.069]:
        tube('Neck fabric fold',[(.054*cos(a),.021-.055*sin(a),z+.007*cos(2*a)) for a in np.linspace(.25,2.95,41)],.0018,warm)
elif role=='kurapika':
    for front in [True,False]:
        def surface(z,a):
            spread=np.interp(z,[waist-.011,waist+.09,should-.03,should+.031],[.105,.119,.137,.122])
            x=spread*sin(a)
            return (x,exact_torso(x,z,front),z)
        bib=garment_grid('Blue outer tabard bodice',surface,np.linspace(waist-.011,should+.029,39),(-1.32,1.32),shell)
        for edge in [[r[0] for r in bib],[r[-1] for r in bib]]:
            tube('Gold shoulder edging',edge[:-3],.0037,trim)
    for s in [-1,1]:
        strip=[]
        at=[(-.077,should+.009),(-.057,should+.033),(-.010,should+.048),(.030,should+.043),(.072,should+.014)]
        for y,z in at:
            strip.append([(s*.118+u,y,z-.018*((abs(u)/.033)**2)) for u in np.linspace(-.030,.030,9)])
        n=9
        fs=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(4) for j in range(n-1)]
        shoulder_panel=mesh('Connected tabard shoulder panel',[p for row in strip for p in row],fs,shell)
        detail_mod(shoulder_panel,'Tabard shoulder thickness','SOLIDIFY',{'thickness':.003,'offset':0})
        tube('Gold over-shoulder edging',[r[-1 if s>0 else 0] for r in strip],.0034,trim)
    loft('High blue collar',[(should+.015,0,.021,.069,.053),(should+.043,0,.020,.060,.057),
          (should+.078,0,.019,.052,.050),(should+.099,0,.018,.051,.047)],shell,n=62)
    for z,r in [(should+.043,.061),(should+.094,.053)]:
        tube('Gold neck band',[(r*cos(a),.02+r*.88*sin(a),z-.005*max(0,-sin(a))) for a in np.linspace(0,2*pi,90)],.0034,trim)
    def fixed(x,z):return(x,exact_torso(x,z,True)-.006,z)
    points=[fixed(0,z) for z in np.linspace(waist-.008,should+.025,43)]
    points.extend([(0,np.interp(z,[should+.025,should+.056,should+.094],[points[-1][1],-.041,-.031]),z)
       for z in np.linspace(should+.028,should+.094,22)])
    tube('Central gold stripe',points,.0046,trim)
    for s in [-1,1]:
        pts=[(0,should-.098),(.036,should-.068),(.068,should-.103),(.056,waist+.065),(.023,waist+.053),(.013,waist+.114)]
        tube('Gold chest emblem',[fixed(s*x,z) for (x,z) in pts],.0049,trim)
    loft('Tabard belt',[(waist-.045,0,.021,.110,.092),(waist-.033,0,.022,.120,.095),(waist,0,.022,.115,.093)],warm,n=64)
    for z in [waist-.040,waist+.005]:
        tube('Belt gold cord',[(.117*cos(a),.022+.095*sin(a),z) for a in np.linspace(0,2*pi,78)],.0036,trim)
else:
    white=mat('Collar and shirtfront','E1DACC',.84)
    tie=mat('Tie • deep teal','304E52',.79)
    lapel=mat('Suit lapels','363D53',.83)
    def chest(x,z,delta=.007):return (x,exact_torso(x,z,True)-delta,z)
    v=[chest(x,z) for x,z in [(-.066,should+.025),(.062,should+.025),(.041,should-.094),(.008,waist+.120),(-.030,should-.148)]]
    mesh('White shirtfront',v,[tuple(range(len(v)))],white)
    loft('Turned white collar',[(should+.018,0,.023,.071,.053),(should+.050,0,.023,.057,.050),
      (should+.084,0,.022,.051,.045)],white,n=52)
    for s in [-1,1]:
        points=[(s*.052,should+.016),(s*.075,should-.036),(s*.056,should-.059),
                (s*.075,should-.088),(s*.007,waist+.122),(s*.019,should-.115),(s*.029,should-.006)]
        a=[chest(x,z,.0093) for x,z in points]
        m=mesh('Folded notch lapel',a,[tuple(range(len(a)))],lapel)
        detail_mod(m,'Turned lapel thickness','SOLIDIFY',{'thickness':.0032,'offset':0})
        tube('Lapel seam',[*a,a[0]],.0019,trim)
        p=[chest(s*.050,waist+.058),chest(s*.095,waist+.073),chest(s*.128,waist+.073)]
        tube('Suit flap pocket',p,.0058,lapel)
    a=[chest(x,z,.010) for x,z in [(-.010,should-.033),(.010,should-.033),(.019,should-.075),(.007,waist+.150),(-.002,waist+.139),(-.014,should-.093)]]
    mesh('Teal necktie',a,[tuple(range(len(a)))],tie)
    uv('Tie knot',chest(0,should-.034,.012),(.013,.0059,.013),tie,segments=22,rings=15)
    for z in [waist+.067,waist+.133]:
        uv('Suit button',chest(.003,z,.007),(.006,.0036,.006),warm,segments=23,rings=14)

setgroup(3)
def hand(s,x,z):
    wrist=path_loft('Wrist',mirror(s,[(x,-.019,z+.005,.026,.022),(x+.005,-.027,z-.035,.019,.019),
                (x+.012,-.033,z-.067,.021,.016)]),skin,n=32)
    palm=uv('Palm', (s*(x+.019),-.037,z-.071),(.024,.016,.033),skin,segments=30,rings=18,angle=-s*.24)
    parts=[wrist,palm]
    for j,(a,b,d) in enumerate([(.005,.073,.045),(.017,.082,.052),(.030,.085,.047),(.041,.080,.037)]):
        r=.0069 if j<3 else .006
        pts=[(x+a,-.038,z-b+.010,r,r),(x+a+.012,-.045,z-b-.012,r*.9,r*.86),
             (x+a+.016,-.054,z-b-d*.62,r*.81,r*.78),(x+a+.014,-.065,z-b-d,r*.32,r*.35)]
        parts.append(path_loft('Bent digit',mirror(s,pts),skin,n=16))
    parts.append(path_loft('Thumb',mirror(s,[(x+.001,-.035,z-.051,.012,.010),
         (x-.011,-.044,z-.067,.010,.009),(x-.009,-.054,z-.089,.005,.006)]),skin,n=18))
    unite('Relaxed wrist and hand '+str(s),parts,skin,.0020,4)
for s,x,z in arm_tip:hand(s,x,z)

hip=loft('Fitted trouser waistband',[(waist-.174,0,.024,w*.66,.072),(waist-.121,0,.023,w*.80,.090),
          (waist-.065,0,.021,w*.78,.085),(waist+.001,0,.021,w*.71,.074)],pant,power=.89,n=56)
legs=[]
step_width=.091 if role!='leorio' else .104
for s in [-1,1]:
    def side(rows):return [(z,s*x,y,a,b) for z,x,y,a,b in rows]
    if role=='killua':
        rows=[(.568,step_width,.018,.068,.069),(.592,step_width,.018,.071,.071),
            (.663,.077,.020,.068,.075),(.728,.071,.024,.071,.081),(waist-.050,.049,.022,.080,.084)]
        legs.append(loft('Loose short leg',side(rows),pant,power=.89,n=55,ripple=.051))
        stripe=[(s*(x+width+.001),y+.010,z+.005) for z,x,y,width,_ in rows]
        tube('Pale shorts side piping',stripe,.0028,trim)
        legrows=[(.169,step_width+.010,.016,.028,.034),(.217,step_width+.013,.018,.031,.035),
           (.293,step_width+.004,.024,.040,.041),(.365,step_width+.002,.018,.045,.044),
           (.454,step_width,-.010,.040,.041),(.508,step_width,-.003,.043,.044),
           (.579,step_width-.003,.010,.048,.051),(.62,step_width-.01,.013,.051,.055)]
        loft('Calf and knee',side(legrows),skin,n=52)
    else:
        lower=.184 if role=='kurapika' else .075
        t=waist-lower
        slim=.053 if role=='kurapika' else .060
        rows=[
            (lower,step_width+.006,.014,.041 if role=='kurapika' else .053,.052),
            (lower+.045,step_width+.009,.021,slim,.057),(lower+t*.217,step_width+.012,.027,slim,.057),
            (lower+t*.377,step_width+.009,.023,slim+.003,.061),(lower+t*.503,step_width+.005,-.004,slim+.005,.063),
            (lower+t*.570,step_width+.002,-.007,slim+.008,.066),(lower+t*.693,step_width-.013,.009,slim+.008,.068),
            (waist-.145,.067,.018,slim+.010,.078),(waist-.076,.054,.020,.075,.085),(waist-.030,.043,.021,.076,.086)]
        legs.append(loft('Shaped trouser leg',side(rows),pant,n=55,power=.89,ripple=.067))
        if role=='leorio':
            tube('Pressed trouser crease',[(s*x,-.005-y-a*.35,z) for z,x,y,a,b in rows[1:-1:2]],.0013,trim)
pants=unite('Continuous gusset and hems',[hip,*legs],pant,.0048,6)

if role=='kurapika':
    lower=.459
    def split(z,a):
        t=(waist-z)/(waist-lower)
        w=.136+.062*t
        d=.116+.046*t
        f=.005*sin(a*11+t*5)+.003*sin(a*5-t*4)
        return ((w+f)*sin(a),.019-(d+f)*cos(a),z+.004*t*sin(a*3))
    for a0,a1 in [(-1.24,1.24),(1.57,4.71)]:
        a=garment_grid('Split blue tabard skirt',split,np.linspace(lower,waist,54),(a0,a1),shell)
        for edge in [a[0],[r[0] for r in a],[r[-1] for r in a]]:
            tube('Golden skirt edging',edge,.0061,trim)
    arc=[]
    for t in np.linspace(0,2*pi,121):
        x=.074*sin(t)
        z=.575+.044*sin(t)*cos(t)
        w=.136+.062*(waist-z)/(waist-lower)
        a=math.asin(x/w)
        _,y,_=split(z,a)
        arc.append((x,y-.007,z))
    tube('Golden loop embroidery',arc,.0045,trim)

setgroup(4)
for s in [-1,1]:
    x=s*(step_width+.006)
    boot_h=.223 if role=='killua' else (.219 if role=='kurapika' else .102)
    loft('Shaped heel and tread',[(0,x,-.033,.044,.090),(.004,x,-.037,.053,.103),
        (.019,x,-.038,.056,.110),(.036,x,-.036,.052,.103)],sole,n=56,power=.81)
    loft('Boot or oxford upper',[(.030,x,-.035,.051,.106),(.049,x,-.040,.054,.109),(.069,x,-.034,.051,.100),
       (boot_h*.51,x,-.015,.045,.084),(boot_h*.71,x,.003,.040,.057),(boot_h*.88,x,.011,.039,.050),
       (boot_h,x,.013,.043,.050)],wear,n=56,power=.85,ripple=.061)
    if role=='killua':
        loft('Rolled pale boot cuff',[(.179,x,.012,.041,.047),(.198,x,.013,.051,.054),(.221,x,.013,.048,.053),
             (.241,x,.014,.046,.051)],cream,n=49,ripple=.063)
        toe=[(.037,x,-.104,.044,.046),(.053,x,-.108,.045,.047),(.070,x,-.107,.041,.044),(.083,x,-.103,.035,.037)]
        loft('Pale molded toe cap',toe,trim,n=39,power=.8)
        xx=x+s*.040
        tube('Circular ankle inlay',[(xx,.024+.013*cos(a),.136+.013*sin(a)) for a in np.linspace(0,2*pi,44)],.0024,trim)
        for z,y in [(.080,-.130),(.109,-.084),(.142,-.056)]:
            tube('Boot fastening strap',[(x-.030,y+.004,z),(x,y-.005,z+.002),(x+.031,y+.004,z)],.0034,trim)
    elif role=='kurapika':
        for z in [.161,.206]:
            tube('Folded boot welt',[(x+.041*cos(a),.012+.050*sin(a),z+.0025*cos(a*4)) for a in np.linspace(0,2*pi,68)],.0020,trim if z<.18 else warm)
    else:
        for i in range(5):
            z=.060+i*.005;y=-.107+i*.009
            tube('Oxford crossing',[(x-.020,y,z),(x,y-.002,z+.001),(x+.020,y+.006,z+.003)],.0013,trim)

bpy.ops.object.select_all(action='DESELECT')
for g in groups:
    for ob in g.objects:ob.select_set(True)
bpy.context.view_layer.objects.active=head
bpy.ops.object.convert(target='MESH')
if not quick:
    bpy.ops.export_scene.gltf(filepath=str(OUT/(role+'-exam-review.glb')),export_format='GLB',
       use_selection=True,export_materials='EXPORT',export_vertex_color='MATERIAL')
bpy.ops.object.select_all(action='DESELECT')
helpers['working']=work
world=bpy.data.worlds.new('Neutral olive bounce')
SCENE.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.50,.57,.49,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.34
def aim(obj,at):obj.rotation_euler=(Vector(at)-obj.location).to_track_quat('-Z','Y').to_euler()
for name,pos,power,sz,col in [
    ('Large north key',(-2.7,-4.2,4.5),420,3.1,(1,.91,.80)),
    ('Soft face fill',(2.8,-4.4,2.9),220,3.4,(.79,.89,1)),
    ('Warm shoulder rim',(1.4,1.5,3.6),410,2.3,(1,.93,.71))]:
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=sz;d.color=col;d.shape='DISK'
    obj=link(bpy.data.objects.new(name,d));obj.location=pos;aim(obj,(0,0,1.1))
cam=link(bpy.data.objects.new('Review camera',bpy.data.cameras.new('Review camera')))
cam.data.type='ORTHO';SCENE.camera=cam
def pose(angle,z,scale,elev):
    a=math.radians(angle);t=(0,.02,z)
    cam.location=(3.3*sin(a),.02-3.3*cos(a),z+elev);aim(cam,t);cam.data.ortho_scale=scale
pose(32,.87,2.09,.15)
SCENE.render.engine='CYCLES';SCENE.cycles.use_denoising=False
SCENE.cycles.samples=20 if quick else 74
SCENE.render.threads_mode='FIXED';SCENE.render.threads=8
SCENE.render.image_settings.file_format='PNG';SCENE.render.image_settings.color_mode='RGBA'
SCENE.render.film_transparent=True;SCENE.render.resolution_percentage=58 if quick else 100
SCENE.view_settings.view_transform='AgX'
SCENE.view_settings.look='AgX - Medium High Contrast'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active;sp.shading.type='SOLID';sp.shading.color_type='MATERIAL'
            sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            sp.region_3d.view_distance=2.3;sp.region_3d.view_location=(0,.02,.89);sp.region_3d.view_perspective='ORTHO'
            sp.overlay.show_overlays=False
if not quick:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(role+'-exam-review.blend')),compress=True)
center=chin+(.150 if role=='killua' else .129)
views=[('full',32,.87,2.09,.11,514,780),('front',0,center,.48,.03,485,560),
       ('profile',88,center,.48,.035,490,560),('game',35,.99,1.93,3.30,535,660)]
for key,a,z,size,elev,w,h in views:
    pose(a,z,size,elev)
    SCENE.render.resolution_x=w;SCENE.render.resolution_y=h
    SCENE.render.filepath=str(CACHE/(key+('.quick' if quick else '')+'.png'))
    bpy.ops.render.render(write_still=True)
