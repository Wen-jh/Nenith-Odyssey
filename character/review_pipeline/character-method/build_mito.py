"""Mito ordinary-NPC review model. Source imagery is the supplied turnaround."""
from pathlib import Path
import math,sys
from math import sin,cos,pi,sqrt,exp
from mathutils import Vector
import bpy,numpy as np
root=Path(__file__).resolve().parent
out=root.parent/'delivery'
support=root.parent/'model-work'/'build.py'
base={'__file__':str(support)}
exec(support.read_text().split('profile=[')[0],base)
for key in ('mat','mesh','loops_mesh','loft','path_loft','tube','uv','unite','link','orient','srgb'):
    globals()[key]=base[key]
scene=bpy.context.scene
character=[base[i] for i in ('head_group','hair_group','upper_group','lower_group','boot_group')]
studio=base['stud']
factor=.00204
chin=1.381
assets={}

def metric(v):
    v=np.asarray(v).copy()*factor
    v[...,2]+=chin
    return v

def color_attribute(obj,name,colors,mat):
    attr=obj.data.color_attributes.new(name=name,type='FLOAT_COLOR',domain='POINT')
    rgb=np.asarray(colors,dtype=np.float32)/255
    rgb=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    attr.data.foreach_set('color',np.column_stack((rgb,np.ones(len(rgb)))).ravel())
    obj.data.color_attributes.active_color=attr
    nd=mat.node_tree.nodes.new('ShaderNodeVertexColor')
    nd.layer_name=name
    mat.node_tree.links.new(nd.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])

def modifier(o,type,name,settings):
    bpy.context.view_layer.objects.active=o
    m=o.modifiers.new(name,type)
    for k,v in settings.items():setattr(m,k,v)
    bpy.ops.object.modifier_apply(modifier=m.name)

base['working']=character[0]
skin=mat('Skin • warm base','E6AC82',.77)
face=mat('Face • painted albedo from turnaround','F0BA8F',.74)
image=bpy.data.images.load(str(root/'mito-face-albedo.png'))
image.name='Mito · face albedo';image.pack()
nd=face.node_tree.nodes.new('ShaderNodeTexImage');nd.image=image;nd.extension='EXTEND'
face.node_tree.links.new(nd.outputs['Color'],face.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
geo=np.load(root/'mito-face.npz')
n=int(geo['segments']);m=int(geo['stacks'])
faces=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]
faces += [tuple(range(n-1,-1,-1)),tuple(range((m-1)*n,m*n))]
face_obj=mesh('Mito | face and cranium',metric(geo['vertices']).tolist(),faces,face,fix=True)
uv_layer=face_obj.data.uv_layers.new(name='Face UV')
for poly in face_obj.data.polygons:
    cols={v%n for v in poly.vertices}
    wrap=0 in cols and n-1 in cols and poly.loop_total==4
    for li in poly.loop_indices:
        v=face_obj.data.loops[li].vertex_index
        uv_layer.data[li].uv=(1. if wrap and v%n==0 else (v%n)/n,(v//n)/(m-1))
loft('Neck',[(1.263,0,.041,.052,.046),(1.298,0,.034,.047,.046),(1.365,0,.027,.041,.047),
    (1.414,0,.026,.052,.052),(1.452,0,.026,.058,.058)],skin,n=44)

for sign in [-1,1]:
    e=mat('Ear • warm rim '+str(sign),'E7AD85',.8)
    rings=[];colors=[]
    for r,dep in [(.04,-.4),(.16,0),(.32,.45),(.47,1.2),(.62,2.8),(.77,4.2),
         (.89,4.7),(1,2.5),(.96,0),(.83,-2.6),(.40,-3.2),(.045,-3.8)]:
        lp=[]
        for i in range(52):
            a=2*pi*i/52
            u=8.8*r*cos(a)*(1+.12*sin(a))
            z=14.5*r*sin(a)
            x=sign*(43.5+u+.17*z)
            lp.append((x,5.8+u*.84+z*.15-dep,35+z))
            inner=(1-r)**2
            colors.append((237-48*inner,166-64*inner,120-52*inner))
        rings.append(metric(lp))
    ear=loops_mesh('Ear cartilage '+str(sign),rings,e,fix=True)
    color_attribute(ear,'Ear colour',colors,e)

base['working']=character[1]
hair=mat('Hair • soft warm walnut','40281C',.74)
g=np.load(root/'mito-hair.npz')
main=mesh('Mito | swept hair and high bun',metric(g['vertices']).tolist(),g['faces'].tolist(),hair,fix=True)
color_attribute(main,'Hair colour',g['rgb'],hair)
modifier(main,'DECIMATE','Review mesh density',{'ratio':.185})
strand=mat('Hair • temple locks','423024',.75)
glint=mat('Hair • lock reflections','654633',.79)
def bezier(points,t):
    a,b,c,d=[Vector(p) for p in points]
    u=1-t
    return a*u**3+3*b*u*u*t+3*c*u*t*t+d*t**3
def cranial_strand(name,points,width,deep):
    loops=[]
    for j in range(27):
        t=j/26
        p=bezier(points,t)
        derivative=bezier(points,min(1,t+.007))-bezier(points,max(0,t-.007))
        v=derivative.normalized()
        u=Vector((0,-1,0)).cross(v).normalized()
        b=v.cross(u)
        r=max(.012,(1-t)**.85*(.67+.76*t))
        loops.append(metric([tuple(p+u*(width*r*cos(a))+b*(deep*r*sin(a))) for a in [2*pi*i/14 for i in range(14)]]))
    o=loops_mesh(name,loops,strand,fix=True)
    o.data.materials.append(glint)
    for p in o.data.polygons:
        if p.index%14==4 and p.index//14>6:p.material_index=1

for name,pts,w,d in [
 ('Forward sweep',[(1,-20,121),(-36,-50,121),(-52,-58,109),(-51,-57,89)],9.3,5.4),
 ('Short loose strands',[(-20,-19,124),(-48,-39,111),(-57,-48,95),(-48,-44,76)],5.6,3.2),
 ('Wisp across left eyebrow',[(-8,-28,117),(-24,-44,102),(-26,-41,76),(-29,-36,63)],6.6,4.3),
 ('Left hanging lock',[(-34,-1,91),(-49,-19,62),(-39,-35,12),(-50,-17,-5)],6.0,4.0),
 ('Right hanging lock',[(37,5,82),(53,-2,67),(40,-21,23),(48,-4,-1)],5.4,3.4),
 ('Bun flyaway',[(12,73,133),(24,88,156),(35,104,153),(40,114,140)],4.3,3.2),
 ('Bun folded curl',[(-10,82,135),(-25,99,153),(-34,107,150),(-42,118,138)],4.8,3.7),
 ('Rear wisps',[(21,86,113),(41,110,110),(34,122,94),(36,124,86)],5.3,3.7)]:
    cranial_strand(name,pts,w,d)

ribbon=mat('Ribbon • muted terracotta','AB624F',.89)
ribbon_edge=mat('Ribbon • folded edge','7E443A',.86)
band=metric(np.load(root/'mito-band.npy'))
bn,bm=band.shape[:2]
bpy.context.view_layer.update()
band_center=Vector(metric([0,37,96]))
for i in range(bn):
    for j in range(bm):
        p=Vector(band[i,j])
        direction=(p-band_center).normalized()
        hit,loc,_,_=main.ray_cast(p+.030*direction,-direction,distance=.081)
        if hit:
            crown=exp(-((loc.z-1.634)/.022)**2-((loc.y-.037)/.030)**2)
            band[i,j]=loc+(.0028+.0049*crown*abs(direction.x))*direction
quads=[(i*bm+j,i*bm+j+1,((i+1)%bn)*bm+j+1,((i+1)%bn)*bm+j) for i in range(bn) for j in range(bm-1)]
band_mesh=mesh('Headband | cloth follows scalp',band.reshape(-1,3).tolist(),quads,ribbon)
modifier(band_mesh,'SOLIDIFY','Ribbon thickness',{'thickness':.0014,'offset':0.})
for j in [0,bm-1]:
    tube('Headband stitched edge',[tuple(p) for p in band[:,j]]+[tuple(band[0,j])],.00075,ribbon_edge)
knot_y=float(np.median(band[58:69,:,1]))
knot_z=float(np.median(band[58:69,:,2]))
uv('Ribbon knot',(0,knot_y+.005,knot_z),(.013,.007,.011),ribbon,segments=26,rings=14)
# A cloth strip with taper and cross-curvature.
def fabric_strip(name,anchors,widths,axis,material,thickness=.00145,amp=.003,project=None):
    loops=[];points=[]
    steps=25;across=11
    for i in range(steps):
        t=i/(steps-1)
        mid=bezier(anchors,t)
        direct=bezier(anchors,min(1,t+.005))-bezier(anchors,max(0,t-.005))
        orient=Vector(axis).cross(direct).normalized()
        norm=direct.normalized().cross(orient)
        w=float(np.interp(t,np.linspace(0,1,len(widths)),widths))
        row=[tuple(mid+orient*(w*a)+norm*(amp*(1-a*a)*sin(pi*t)+amp*.64*sin(t*pi*1.2+a*2)))
             for a in np.linspace(-1,1,across)]
        loops.append([project(*point) for point in row] if project else row)
    f=[(i*across+j,i*across+j+1,(i+1)*across+j+1,(i+1)*across+j) for i in range(steps-1) for j in range(across-1)]
    o=mesh(name,[p for line in loops for p in line],f,material)
    modifier(o,'SOLIDIFY','Woven face and reverse',{'thickness':thickness,'offset':0.})
    return o

for sign in [-1,1]:
    fabric_strip('Headband loose tail '+str(sign),[(0,knot_y,knot_z),(sign*.026,knot_y+.027,knot_z-.008),
        (sign*.041,knot_y+.021,knot_z-.062),(sign*.056,knot_y+.010,knot_z-.079-.014*(sign==1))],
        [.008,.015,.013,.002],(0,1,0),ribbon,amp=.0028)

# Clothing. The skirt and apron share a drape surface; the detached bow
# and stitched pockets follow that surface individually.
base['working']=character[2]
cream=mat('Blouse • unbleached cotton','D9C4A4',.89)
cream_edge=mat('Blouse • turned edges','B7A286',.86)
underskirt=mat('Skirt • olive cotton','877649',.92)
apron=mat('Apron • red earth twill','AB5E49',.88)
apron_edge=mat('Apron • dyed seam','86513E',.92)
apron_light=mat('Apron • turned facing','BB7359',.90)
brass=mat('Buttons • worn brass','B58A53',.6,.38)
dark=mat('Boot uppers • brown leather','4B3528',.76)
sole=mat('Boot soles • rubber','352B22',.91)
laces=mat('Boot laces • flax','BB9F75',.88)
lipper=mat('Waist • underfold shadow','91563F',.9)

body=loft('Blouse torso',[(.881,0,.022,.115,.075),(.936,0,.022,.106,.073),
  (.983,0,.022,.113,.082),(1.032,0,.025,.128,.090),(1.090,0,.021,.145,.104),(1.144,0,.024,.152,.104),
  (1.189,0,.028,.147,.095),(1.230,0,.026,.141,.081),(1.266,0,.028,.112,.068),
  (1.294,0,.031,.069,.054),(1.315,0,.032,.052,.048)],cream,n=64,power=.91,ripple=.026)
modifier(body,'SUBSURF','Smooth tailored blouse',{'levels':2})
sleeves=[]
for sign in [-1,1]:
    def side(rows):return [(sign*x,y,z,a,b) for x,y,z,a,b in rows]
    sleeves.append(path_loft('Puffed cotton sleeve',side([(.116,.022,1.221,.058,.055),(.153,.020,1.209,.062,.064),
        (.176,.018,1.174,.057,.056),(.185,.014,1.134,.052,.050),(.199,.012,1.102,.057,.047),
        (.209,.008,1.068,.050,.049),(.219,.003,1.038,.046,.041),(.235,-.005,1.007,.041,.036),
        (.243,-.008,.978,.035,.032)]),cream,n=48))
    path_loft('Rolled sleeve cuff',side([(.220,-.003,1.039,.041,.037),(.225,-.004,1.027,.049,.047),
        (.237,-.008,.990,.046,.044),(.244,-.011,.980,.036,.039)]),cream,n=32)
    tube('Cuff welt',[(sign*(.237+.044*cos(t)),-.012+.040*sin(t),.987+.013*cos(t)) for t in np.linspace(0,2*pi,44)],.00135,cream_edge)
blouse_shell=unite('Blouse | integral shoulders and gathered sleeves',[body,*sleeves],cream,.0046,6)
bpy.context.view_layer.update()
def follow_blouse(x,y,z,side=-1,clearance=.005):
    hit,p,_,_=blouse_shell.ray_cast((x,side*.47,z),(0,-side,0),distance=.66)
    if not hit:return (x,y,z)
    y=(min if side<0 else max)(y,p.y+side*clearance)
    return (x,y,z)

# Collar opening and double facing run around the neck without clipping the jaw.
def collar_ring(z,rx,ry):
    return [(rx*cos(a),.032+ry*sin(a),z-.022*max(0,-sin(a))**5) for a in np.linspace(-pi/2+.14,3*pi/2-.14,76)]
r=[collar_ring(z,rx,ry) for z,rx,ry in [(1.260,.072,.060),(1.292,.058,.054),(1.345,.052,.050)]]
o=loops_mesh('Tall split blouse collar',r,cream,closed=False)
modifier(o,'SOLIDIFY','Collar thickness',{'thickness':.0035,'offset':0.})
tube('Collar turned edge',r[-1],.0017,cream_edge)
tube('Blouse front seam',[(0,-.031,1.311),(-.002,-.048,1.284),(.001,-.066,1.246),(0,-.072,1.186)],.0017,cream_edge)

# The apron bib is represented as a curved sheet, with rounded upper
# corners and a stronger drape toward the waist.
def fabric_grid(name,zrows,twidth,shape,ma):
    n=63;nz=len(zrows)
    loops=[[shape(z,t*twidth(z)) for t in np.linspace(-1,1,n)] for z in zrows]
    f=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(nz-1) for j in range(n-1)]
    o=mesh(name,[v for l in loops for v in l],f,ma)
    modifier(o,'SOLIDIFY','Cloth shell',{'thickness':.0022,'offset':0.0})
    return loops

def bib(z,a):
    w=float(np.interp(z,[.939,.99,1.06,1.124,1.193],[.112,.128,.145,.147,.138]))
    ry=float(np.interp(z,[.939,.99,1.06,1.124,1.193],[.082,.097,.112,.109,.091]))
    b=.0038*sin(8*a+9*z)+.0034*sin(15*a-19*z)
    z+=.005*sin(a*2)*sin((z-.939)*pi/.254)
    return follow_blouse(sin(a)*w,.021-cos(a)*(ry+b),z,clearance=.0046+.002*sin(z*39+a*3)**2)
bib_loops=fabric_grid('Front apron bib',np.linspace(.939,1.197,36),lambda z:1.04 if z>1.184 else 1.12,bib,apron)
for rim in [bib_loops[-1],[row[0] for row in bib_loops],[row[-1] for row in bib_loops]]:
    tube('Bib edge stitch',rim,.00120,apron_edge)

for sign in [-1,1]:
    front=[follow_blouse(sign*x,y,z,clearance=.007) if z<1.284 else (sign*x,y,z) for x,y,z in [(.108,-.057,1.187),(.112,-.047,1.231),(.104,-.031,1.271),(.100,.012,1.292)]]
    rear=[(sign*.100,.012,1.292),follow_blouse(sign*.107,.063,1.277,1,.008),follow_blouse(sign*.115,.102,1.158,1,.008),(sign*.091,.113,.974)]
    fabric_strip('Apron front strap',front,[.013,.018,.015],(0,1,0),apron,amp=.0015,project=lambda x,y,z:follow_blouse(x,y,z,-1,.004) if z<1.281 else (x,y,z))
    fabric_strip('Apron rear strap',rear,[.015,.018,.013],(0,1,0),apron,amp=.0016,project=lambda x,y,z:follow_blouse(x,y,z,1,.005) if z<1.281 else (x,y,z))
    uv('Brass apron fastener',follow_blouse(sign*.108,-.059,1.191,clearance=.009),(.013,.0056,.0135),brass,segments=24,rings=16)

base['working']=character[3]
waist=.944
skirt_z=np.linspace(.249,waist,67)
def skirt(z,a,add=0):
    t=np.clip((waist-z)/(waist-.249),0,1)
    w=.112+.143*t**.80
    d=.073+.100*t**.85
    b=(.001+.016*t)*(.75*cos(9*a+.72*t)+.48*cos(13*a-1.04*t))+.0043*t*sin(3*a+t)
    b+=add
    q=.0095*t**3*cos(4*a)+.0034*t*sin(12*a)
    return ((w+b)*sin(a)+.009*t*t,.018-(d+b)*cos(a),z+q)
angles=np.linspace(-pi,pi,126,endpoint=False)
rings=[[skirt(z,a) for a in angles] for z in skirt_z]
sk=loops_mesh('Pleated olive skirt',rings,underskirt,closed=False)
modifier(sk,'SOLIDIFY','Turned fabric inner side',{'thickness':.0034,'offset':0.})
def apron_cover(z,angle):
    x,y,h=skirt(z,angle,.0103)
    za=.1*np.clip((waist-z)/.55,0,1)
    return (x,y-.0043*za*cos(3.5*angle),h+.008*sin(angle*2.)*(1-z))
az=np.linspace(.423,.942,57)
ar=fabric_grid('Apron skirt | shaped folds over underdress',az,lambda z:1.52 if z>.81 else 1.58,apron_cover,apron)
for rim in [ar[0],ar[-1],[row[0] for row in ar],[row[-1] for row in ar]]:
    tube('Apron hem seam',rim,.00135,apron_edge)
loft('Apron waist ties',[(.914,0,.019,.106,.077),(.924,0,.019,.114,.084),(.945,0,.019,.117,.088),(.969,0,.022,.119,.090),(.976,0,.022,.114,.085)],apron,n=64,power=.85)
loft('Upper waist folded tape',[(.952,0,.022,.112,.086),(.955,0,.022,.120,.090),(.961,0,.022,.120,.090),(.967,0,.024,.117,.089)],apron_light,n=60,power=.84)
for sign in [-1,1]:
    zl,zh=.562,.712
    side=sign*.61
    ah=.234
    def pocket_at(z,a):
        x,y,h=apron_cover(z,a+side)
        return (x+sign*.001,y-.0045-.004*sin(pi*(z-zl)/(zh-zl)),h)
    lines=fabric_grid('Apron folded pocket '+str(sign),np.linspace(zl,zh,20),lambda z:ah*(.94+.06*(z-zl)/(zh-zl)),pocket_at,apron_light)
    for rim in [lines[0],lines[-1],[l[0] for l in lines],[l[-1] for l in lines]]:
        tube('Pocket seam',rim,.0012,apron_edge)
    tube('Pocket lip',[pocket_at(.688,t) for t in np.linspace(-ah,ah,35)],.0015,apron_edge)
uv('Waist bow knot',(0,.118,.929),(.023,.015,.018),apron_light,segments=30,rings=20)
for sign in [-1,1]:
    fabric_strip('Loop of waist bow '+str(sign),[(sign*.006,.119,.932),(sign*.047,.159,.967),
        (sign*.098,.145,.940),(sign*.072,.125,.899)], [.012,.034,.027,.007],(0,1,0),apron,amp=.006)
    fabric_strip('Ribbon tail at waist '+str(sign),[(sign*.004,.119,.923),(sign*.034,.144,.878),
        (sign*.056,.146,.795),(sign*.075,.136,.758-.022*(sign>0))],[.011,.026,.029,.012],(0,1,0),apron,amp=.006)

# Exposed forearm and hand. Small silhouette details are kept sparse.
for sign in [-1,1]:
    def pt(x,y,z):return sign*x,y,z
    arm=path_loft('Forearm',[(*pt(x,y,z),a,b) for x,y,z,a,b in [
         (.234,-.009,1.003,.033,.032),(.249,-.012,.969,.035,.031),(.263,-.016,.925,.031,.029),
         (.272,-.021,.888,.028,.025),(.281,-.024,.848,.026,.022),(.290,-.030,.802,.020,.018),
         (.298,-.033,.777,.019,.017),(.302,-.038,.756,.021,.017)]],skin,n=38)
    palm=uv('Palm',pt(.306,-.039,.748),(.022,.017,.033),skin,segments=28,rings=18,angle=-sign*.29)
    parts=[arm,palm]
    for j,(x,z,l) in enumerate([(.293,.735,.048),(.305,.723,.052),(.317,.722,.047),(.327,.728,.035)]):
        r=.0067 if j<3 else .0058
        parts.append(path_loft('Relaxed finger',[(*pt(x,-.041,z+.014),r*1.2,r),(*pt(x+.012,-.048,z-.006),r,r),
          (*pt(x+.010,-.062,z-l*.68),r*.78,r*.75),(*pt(x+.006,-.067,z-l),r*.34,r*.37)],skin,n=18))
    parts.append(path_loft('Thumb',[(*pt(.292,-.040,.766),.012,.010),(*pt(.282,-.052,.744),.010,.009),
        (*pt(.280,-.061,.722),.008,.007),(*pt(.285,-.066,.713),.004,.005)],skin,n=18))
    unite('Continuous forearm and relaxed hand '+str(sign),parts,skin,.00195,5)

base['working']=character[4]
for sign in [-1,1]:
    x=sign*.106
    loft('Lower leg',[(.127,x,.015,.036,.039),(.181,x,.023,.036,.039),(.228,x*.99,.027,.040,.040),
        (.291,x*.96,.028,.044,.052),(.337,x*.92,.027,.048,.053)],skin,n=42)
    loft('Boot outsole',[(0,x,-.043,.051,.098),(.006,x,-.043,.059,.110),(.022,x,-.043,.062,.116),
        (.038,x,-.041,.058,.110)],sole,n=50,power=.77)
    loft('Leather boot',[(.034,x,-.044,.055,.108),(.055,x,-.046,.058,.113),(.076,x,-.046,.057,.106),
       (.099,x,-.027,.050,.091),(.119,x,-.005,.044,.070),(.141,x,.010,.039,.050),(.177,x,.014,.041,.047),
       (.195,x,.017,.043,.050)],dark,n=56,power=.82,ripple=.027)
    loft('Cotton boot cuff',[(.182,x,.016,.039,.049),(.191,x,.017,.047,.051),(.206,x,.016,.046,.051),
       (.215,x,.015,.043,.047)],cream,n=44,power=.85,ripple=.056)
    levels=[(.085,-.137),(.106,-.106),(.123,-.082),(.141,-.058),(.160,-.047),(.180,-.038)]
    for i,(z,y) in enumerate(levels[:-1]):
        zz,yy=levels[i+1]
        for s in [-1,1]:
            tube('Crossed ankle laces',[(x+s*.018,y,z),(x,.55*y+.45*yy-.003,(z+zz)/2),(x-s*.018,yy,zz)],.00163,laces)
    tube('Leather heel panel',[(x,.061,.05),(x,.062,.077),(x,.064,.107),(x,.064,.141),(x,.063,.176)],.00165,sole)

quick='quick' in sys.argv
bpy.ops.object.select_all(action='DESELECT')
for col in character:
    for o in col.objects:o.select_set(True)
bpy.context.view_layer.objects.active=face_obj
bpy.ops.object.convert(target='MESH')
if not quick:
    bpy.ops.export_scene.gltf(filepath=str(out/'mito-npc-study.glb'),export_format='GLB',use_selection=True,
        export_materials='EXPORT',export_vertex_color='MATERIAL')
bpy.ops.object.select_all(action='DESELECT')
base['working']=studio
world=bpy.data.worlds.new('Neutral olive bounce')
scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.50,.57,.49,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.34
def aim(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
for name,at,power,size,color,target in [
    ('Large north key',(-2.7,-4.2,4.5),420,3.1,(1,.91,.80),(0,0,1)),
    ('Soft face fill',(2.8,-4.4,2.9),220,3.4,(.79,.89,1),(0,0,1.1)),
    ('Warm shoulder rim',(1.4,1.5,3.6),410,2.3,(1,.93,.71),(0,0,1.1))]:
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;d.color=color;d.shape='DISK'
    o=link(bpy.data.objects.new(name,d));o.location=at;aim(o,target)
cam=link(bpy.data.objects.new('Review camera',bpy.data.cameras.new('Review camera')))
scene.camera=cam;cam.data.type='ORTHO'
scene.render.engine='CYCLES';scene.cycles.use_denoising=False;scene.cycles.samples=92 if not quick else 18
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.render.resolution_percentage=100 if not quick else 64
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
def place(angle,height,scale,elev):
    angle=math.radians(angle)
    target=(0,.03,height)
    cam.location=Vector(target)+Vector((3.3*sin(angle),-3.3*cos(angle),elev))
    aim(cam,target)
    cam.data.ortho_scale=scale
place(34,.859,1.93,.12)
for screen in bpy.data.screens:
    for ar in screen.areas:
        if ar.type=='VIEW_3D':
            sp=ar.spaces.active;sp.shading.type='SOLID';sp.shading.color_type='MATERIAL'
            sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion();sp.region_3d.view_distance=2.38
            sp.region_3d.view_location=(0,.025,.87);sp.region_3d.view_perspective='ORTHO'
            sp.overlay.show_overlays=False
if not quick:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'mito-npc-study.blend'))
views=[
    ('mito-full-front',0,.866,1.94,.11,540,796),('mito-full-quarter',35,.865,1.94,.14,596,796),
    ('mito-full-side',87,.865,1.94,.12,540,796),('mito-full-back',166,.862,1.94,.15,540,796),
    ('mito-head-front',0,1.53,.508,.01,510,560),('mito-head-quarter',37,1.533,.508,.04,510,560),
    ('mito-head-side',89,1.533,.508,.015,510,560),('mito-head-game',33,1.532,.508,2.77,510,560)]
if 'models-only' in sys.argv:views=[]
if quick:views=[views[j] for j in (1,4,5,6)]
for name,angle,center,scale,elev,w,h in views:
    place(angle,center,scale,elev)
    scene.render.resolution_x=w;scene.render.resolution_y=h
    scene.render.filepath=str(root/(name+('.quick' if quick else '')+'.png'))
    bpy.ops.render.render(write_still=True)
