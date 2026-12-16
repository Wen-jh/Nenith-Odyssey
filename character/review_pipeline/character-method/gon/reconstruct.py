"""Calibrate the supplied three views, then reconstruct a stylized head on CPU.

The illustration is not a calibrated scan. Manually placed contour and landmark
guides constrain an approximate visual hull and a separately sculpted face.
"""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'gon-sculpt/vendor'))
import numpy as np
from scipy import ndimage as ndi
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
from PIL import Image, ImageDraw, ImageFilter

work=Path(__file__).resolve().parent
ref=Image.open(work.parents[1]/'model-work/references/gon-final-master-visual-v03.png').convert('RGB')
crops={'front':(145,64,300,246),'side':(369,64,522,246),
    'three':(774,64,934,246),'close':(949,96,1229,292)}
src={key:np.array(ref.crop(box)) for key,box in crops.items()}

def poly(size, coords):
    im=Image.new('L',size)
    ImageDraw.Draw(im).polygon(coords,fill=255)
    return np.asarray(im)>0

def hair_matte(view, limits, ceiling):
    im=src[view]
    g=im[:,:,0]*.3+im[:,:,1]*.57+im[:,:,2]*.13
    rough=(g<145) & poly(im.shape[1::-1], limits) & (np.indices(im.shape[:2])[0]<ceiling)
    lab,nn=ndi.label(rough)
    sizes=np.bincount(lab.ravel());sizes[0]=0
    assert nn and sizes.max()>1000
    return ndi.binary_fill_holes(lab==sizes.argmax())

front_hair=hair_matte('front',[(0,0),(155,0),(154,114),(119,128),(107,116),(108,104),(102,99),(79,99),(59,98),(49,104),(49,119),(35,124),(14,103),(0,85)],125)
side_hair=hair_matte('side',[(0,0),(153,0),(153,118),(69,156),(63,147),(60,141),(62,129),(58,123),(56,117),(53,107),(40,101),(25,96),(10,99),(9,101),(0,77)],156)
three_hair=hair_matte('three',[(0,0),(160,0),(160,112),(90,152),(76,155),(87,133),(88,115),(82,103),(80,96),(65,88),(45,95),(26,103),(18,113),(0,84)],152)
front_outer=front_hair | poly(src['front'].shape[1::-1],[(38,97),(40,87),(80,89),(115,95),(126,117),(131,129),(120,143),(113,151),(97,154),(97,168),(56,168),(55,153),(47,149),(37,144),(30,128)])
three_outer=three_hair | poly(src['three'].shape[1::-1],[(22,81),(52,81),(84,83),(100,112),(109,137),(92,154),(89,164),(48,169),(23,151),(14,127),(10,105)])

def dist(mask):
    return (ndi.distance_transform_edt(mask)-ndi.distance_transform_edt(~mask)).astype(np.float32)

masks={'front':front_hair,'side':side_hair,'three':three_hair,'front_outer':front_outer,'three_outer':three_outer}
dists={k:dist(m) for k,m in masks.items()}
for name, m in masks.items():
    im=Image.fromarray(np.uint8(m)*255)
    im.resize((im.width*2,im.height*2)).save(work/'refs'/('mask-'+name+'.png'))

def sample(a,u,v,c=-150):
    u,v=np.broadcast_arrays(u,v)
    return ndi.map_coordinates(a,np.array([v,u],dtype=np.float32),order=1,mode='constant',cval=c,prefilter=False)
def smooth_intersection(a,b,k):
    h=np.maximum(k-abs(a-b),0)/k
    return np.minimum(a,b)-h*h*k*.25
def smooth_union(a,b,k):
    return -smooth_intersection(-a,-b,k)
def project(view,x,y,z):
    if view in ('front','front_outer'):return 78+x,162-z
    if view=='side':return 54+1.12*y,163-z/1.067
    return 64+.94*(.75*x+.66*y),161-z

step=.87
origin=np.array([-78.,-65.,-4.],dtype=np.float32)
x=np.arange(origin[0],79,step,dtype=np.float32)[:,None,None]
y=np.arange(origin[1],99,step,dtype=np.float32)[None,:,None]
z=np.arange(origin[2],166,step,dtype=np.float32)[None,None,:]
front=sample(dists['front_outer'],*project('front',x,y,z))+1.15
side=sample(dists['side'],*project('side',x,y,z))+.5
raw=sample(dists['front'],*project('front',x,y,z))
third=sample(dists['three_outer'],*project('three',x,y,z))+10.5
other=sample(dists['three_outer'],*project('three',-x,y,z))+12.
hairline=smooth_union(raw+1.4,(y+15)*.9,2.4)
# Place the alternating tip and recess of the frontal fringe from the
# reference. Keep the root protected farther back in the scalp.
fringe_guides=[(-46,45),(-41,51),(-38,60),(-35,62),(-36,68),(-27,69),
    (-30,75),(-18,72),(-23,82),(-12,78),(0,66),(11,77),(18,83),
    (15,75),(26,79),(23,72),(33,73),(30,68),(37,64),(39,57),(43,48),(47,45)]
fringe=np.interp(x,*np.asarray(fringe_guides).T)
root_depth=-30+(np.minimum(abs(x)/44,1.2)**1.9)*19
groom=smooth_union(z-fringe,y-root_depth,2.3)
groom=np.where(z>98,23,groom)

reference_hull=smooth_intersection(front+3.4,side+3.8,3.7)
reference_hull=smooth_intersection(reference_hull,third+12,5)
reference_hull=smooth_intersection(reference_hull,other+13,5)

# Sculpter guides match crests and root flow from the paired drawings.
# Each tuft uses a flattened, asymmetric ridge section and sweeps back
# over its neighbours. The photographed restriction applies outside the
# hand-shaped volume, while the strands define the interior relief.
cap=(1.-(x/48.)**2-((y-11.)/48.)**2-((z-69.)/46.)**2)*27.
cap=np.maximum(cap,(1.-(x/37.)**2-((y-24.)/43.)**2-((z-45.)/34.)**2)*22.)
hull=cap.astype(np.float32)
flow=[]
for rootp,tipp,width,depth,roll,curve,incline in [
    ((-2,-18,76),(-8,4,161),24,14,-.24,-4,1.),
    ((2,0,78),(-6,39,153),26,15,.25,4,-1.),
    ((-13,-16,66),(-44,18,135),24,12,.18,-3,1.),
    ((17,-18,71),(44,29,137),24,12,-.32,2,-1.),
    ((-22,-9,65),(-65,28,117),23,13,.38,-2,1.),
    ((23,-1,65),(63,38,116),23,12,-.38,3,-1.),
    ((-24,4,56),(-72,34,87),18,11,.52,-2,1.),
    ((29,3,56),(70,45,91),18,10,-.38,2,-1.),
    ((6,12,74),(14,78,127),22,15,.05,2,-1.),
    ((-15,11,63),(-27,81,95),23,14,.24,-2,1.),
    ((12,22,58),(19,80,95),22,13,-.26,2,-1.),
    ((1,26,38),(3,76,65),20,13,.12,-2,-1.),
    ((-30,18,48),(-48,54,69),17,10,.20,3,1.),
    ((27,16,48),(45,60,69),18,11,-.22,-3,-1.),
    ((-17,-20,75),(-26,-33,108),12,6,.16,-2,1.),
    ((15,-20,78),(20,-29,111),14,6,-.17,2,-1.)
]:
    root=np.array(rootp,dtype=np.float32);tip=np.array(tipp,dtype=np.float32)
    axis=tip-root; length=np.linalg.norm(axis); axis/=length
    u=np.cross([0.,-1.,0.],axis);u/=np.linalg.norm(u)
    v=np.cross(axis,u)
    u,v=u*np.cos(roll)+v*np.sin(roll),v*np.cos(roll)-u*np.sin(roll)
    flow.append((root,axis,u,v,length,width,depth,curve,incline))
    px,py,pz=x-root[0],y-root[1],z-root[2]
    def dot(w):return px*w[0]+py*w[1]+pz*w[2]
    d=dot(axis)
    t=np.clip(d/length,0,1)
    bow=np.sin(t*np.pi)
    taper=np.maximum(.007,(1-t)**.95*(1+.42*t))
    ru=(dot(u)-bow*curve)/(width*taper)
    rv=dot(v)/(depth*taper)
    rv=np.where(rv>0,rv,rv*1.22)
    aug=np.sqrt(ru**2+rv**2)*.48+.52*(.88*abs(ru)+abs(rv))
    edge=(1-aug)*(np.minimum(width,depth)*taper)
    shape=np.minimum(edge,np.minimum(d+6,length-d+.10))
    hull=smooth_union(hull,shape,3.15)
hull=smooth_intersection(hull,reference_hull,5.2)
hull=smooth_intersection(hull,hairline+1.5,2.3)
hull=smooth_intersection(hull,groom,2.0)
hull=ndi.gaussian_filter(hull,.66)
vs,fs,n,_=marching_cubes(hull,0,spacing=(step,)*3,allow_degenerate=False)
vs+=origin
n=np.asarray(n)
# Keep the green accents on the swept ridges. The reference palette is
# sampled locally, with a small contribution to retain the intended hue
# without embossing each 2D shade boundary onto the 3D surface.
def sampled_hair(key, p):
    mask=masks[key]
    valid=ndi.binary_erosion(mask,iterations=1)
    inds=ndi.distance_transform_edt(~valid,return_distances=False,return_indices=True)
    colors=src[key][inds[0],inds[1]].astype(np.float32)
    u,v=project(key,*p.T)
    return np.stack([sample(colors[:,:,i],u,v,30) for i in range(3)],axis=1)
front_ref=sampled_hair('front',vs); side_ref=sampled_hair('side',vs)
w=np.clip(abs(n[:,1]),.05,.9)[:,None]
reference=.17*(w*front_ref+(1-w)*side_ref)
score=np.full(len(vs),-500,dtype=np.float32)
shade=np.zeros(len(vs),dtype=np.float32)
stripe=np.zeros(len(vs),dtype=np.float32)
for root,axis,u,v,length,width,depth,curve,incline in flow:
    local=vs-root
    d=local@axis
    t=np.clip(d/length,0,1)
    taper=np.maximum(.007,(1-t)**.95*(1+.42*t))
    ru=(local@u-np.sin(t*np.pi)*curve)/(width*taper)
    rv=(local@v)/(depth*taper)
    aug=.48*np.sqrt(ru**2+rv**2)+.52*(.88*abs(ru)+abs(rv))
    val=np.minimum((1-aug)*(depth*taper),np.minimum(d+6,length-d+.1))
    good=val>score
    ridge=np.where(rv<0,-rv,rv*.72)
    band=np.exp(-((ru-.28*incline)/.33)**2)*np.clip((ridge-.09)*2.4,0,1)
    shade[good]=(t*.28+np.maximum(0,ridge)*.66)[good]
    stripe[good]=(band*np.clip((t-.15)*1.6,0,1))[good]
    score=np.maximum(score,val)
shade*=np.clip((score+7)*.14,0,1)
stripe*=np.clip((score+4)*.21,0,1)
rgb=np.array([23,27,17])+(np.array([15,24,5])*shade[:,None])+(np.array([16,25,10])*stripe[:,None])+reference
rgb=np.clip(rgb,0,255)
np.savez_compressed(work/'hair.npz',vertices=vs,faces=fs,norm=n,rgb=rgb.astype(np.uint8))
print('Hair from the guide views:',len(vs),'vertices',len(fs),'triangles')

# Face envelope from front width and the side profile. The first and last
# rows are small poles. Breathing room at the temples goes behind the hairline.
rows=np.array([
    [0,.55,-24,-25,-23],[2,10.8,-21,-27,-9],[6,20.5,-13,-29,12],[12,28.2,-5,-31,29],
    [19,36.0,1,-34.6,39],[26,40.0,4,-34.2,47],[33,42.5,6,-32.7,54],[42,43.1,6,-31.8,55],
    [51,43.1,6,-33.,56],[61,42.5,7,-34,56],[71,41.2,8,-32.7,55],[80,38,8.4,-28,51],
    [88,31,9.3,-20,44],[94,21,11,-9,34],[98,11,12,1,22],[100,.6,12,11.3,12.8]],dtype=float)
fit=PchipInterpolator(rows[:,0],rows[:,1:],axis=0)
segments=176
stacks=162
uu=np.arange(segments)/segments
vv=np.linspace(0,1,stacks)
a=(uu-.5)*2*np.pi
zp=vv[:,None]*100
w,yc,yf,yb=fit(zp[:,:,None].squeeze(-1)).transpose(2,0,1)
X=w*np.sin(a)[None,:]
c=np.cos(a)[None,:]
Y=yc-np.maximum(0,c)**.62*(yc-yf)+np.maximum(0,-c)**.82*(yb-yc)
Z=np.broadcast_to(zp,X.shape)
# Soft cheeks, orbital saddle, nasal bridge and a touched-in lip plane.
def g(x,z,cx,cz,wx,wz):return np.exp(-((x-cx)/wx)**2-((z-cz)/wz)**2)
bridge=4.6*g(X,Z,0,39,7.8,12.0)
tip=8.4*g(X,Z,0,29.7,6.4,5.4)
ala=2.3*g(abs(X),Z,4.1,28.2,3.3,3.1)
orbital=-1.72*g(abs(X),Z,21,44,12,9.5)
cheek=2.5*g(abs(X),Z,25,29,12,9)
lip=.95*g(X,Z,0,17.7,12,5)
Y-=(bridge+tip+ala+orbital+cheek+lip)*np.maximum(0,c)**.8

V=np.stack([X,Y,Z],axis=-1).reshape(-1,3)
np.savez_compressed(work/'face.npz', vertices=V,segments=segments,stacks=stacks)
# Map the reference eye and brow graphics continuously across the head,
# with a flatter base tone replacing the reference's baked face shading.
N=1024
A=((np.arange(N)+.5)/N-.5)*2*np.pi
ZZ=(1-(np.arange(768)+.5)/768.)[:,None]*100
W=fit(ZZ[:,:,None].squeeze(-1))[:,:,0]
XX=W*np.sin(A)[None,:]
CC=np.cos(A)[None,:]
pX=141.5+1.90*XX
pY=194.5-2.04*ZZ
features=Image.new('L',(280,196))
draw=ImageDraw.Draw(features)
# Eyebrows and eyes are extracted from separate regions. Preserve their
# printed shapes, but leave the cheek, forehead and temple as 3D material.
for box in [(73,64,131,91),(158,63,215,91)]:
    draw.rounded_rectangle(box, radius=6, fill=230)
for box in [(74,83,126,131),(160,83,210,130)]:
    draw.rounded_rectangle(box, radius=12, fill=255)
draw.rounded_rectangle((115,154,174,168),radius=6,fill=242)
# Blend the small blush transition into the face albedo, preserving the jaw.
mask=np.asarray(features.filter(ImageFilter.GaussianBlur(3.0))).astype(float)/255.
asset=src['close'].astype(np.float32)
data=np.stack([sample(asset[:,:,i],pX,pY,0) for i in range(3)],axis=-1)
mix=sample(mask,pX,pY,0.)*np.clip((CC-.34)*3.5,0,1)
base=np.zeros_like(data)+np.array([242.,164.,111.])
base+=g(abs(XX),ZZ,27,27,10,7)[:,:,None]*np.array([7,-3,-7])
base+=((1+np.cos(A))/2)[None,:,None]*np.array([8,17,19])
base+=g(XX,ZZ,0,34,13,12)[:,:,None]*np.array([2,5,7])
# Reduce paper influence on the eye perimeter while retaining white sclera.
remapped=np.clip(data*np.array([1.,.984,.966])-np.array([3.,10.,9.]),0,255)
face_color=base*(1-mix[:,:,None])+remapped*mix[:,:,None]
Image.fromarray(np.uint8(np.clip(face_color,0,255))).save(work/'face-albedo.png')
print('Face:',segments*stacks,'verts; baked 1024 × 768 reference albedo')
