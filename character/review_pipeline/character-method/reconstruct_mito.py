"""Calibrate Mito's turnaround. Output hair geometry and UV albedo for Blender."""
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as ndi
from scipy.interpolate import PchipInterpolator
from PIL import Image,ImageDraw,ImageFilter

work=Path(__file__).resolve().parent
sys.path.insert(0,str(work.parent/'gon-sculpt/vendor'))
from skimage.measure import marching_cubes

src={key:np.asarray(Image.open(work/'refs'/f'{key}.png').convert('RGB'))
     for key in ('front','side','quarter','back')}

def poly(size, coords):
    m=Image.new('L',size)
    ImageDraw.Draw(m).polygon(coords,fill=255)
    return np.asarray(m)>0

def spot(image,polygon):
    c=src[image].astype(float)
    luma=c[:,:,0]*.26+c[:,:,1]*.62+c[:,:,2]*.12
    crop=poly(c.shape[1::-1],polygon)
    m=(luma<134)&crop
    lab,_=ndi.label(m)
    sizes=np.bincount(lab.ravel()); sizes[0]=0
    if not sizes.max(): raise RuntimeError(image)
    m=np.isin(lab,np.flatnonzero(sizes>11))
    return ndi.binary_fill_holes(ndi.binary_closing(m,iterations=1))

f=spot('front',[(1,0),(166,0),(166,108),(133,139),(123,144),(122,105),(111,81),(95,69),(65,68),
        (50,84),(46,100),(45,125),(47,145),(43,168),(31,177),(20,140),(13,112),(0,95)])
s=spot('side',[(1,0),(226,0),(226,112),(158,120),(153,134),(128,151),(94,157),(88,147),(88,133),
       (91,113),(89,97),(78,81),(62,71),(45,75),(38,124),(13,125),(4,98)])
q=spot('quarter',[(0,0),(205,0),(205,111),(159,117),(153,137),(126,154),(118,162),(112,138),
        (115,103),(106,83),(95,71),(60,68),(46,77),(43,86),(43,97),(44,122),(38,152),(28,151),(17,134),(10,111),(0,97)])
b=spot('back',[(0,0),(152,0),(152,127),(113,155),(92,159),(45,159),(25,147),(3,122)])
f_outer=f | poly(f.shape[::-1],[(48,72),(105,68),(128,100),(134,121),(120,146),(103,162),(65,164),(44,145),(36,122)])
s_outer=s | poly(s.shape[::-1],[(59,69),(126,65),(156,60),(180,72),(171,99),(159,131),(139,154),(110,160),(51,165),(36,128),(46,112)])
q_outer=q | poly(q.shape[::-1],[(49,71),(98,68),(134,86),(148,129),(124,148),(94,169),(78,164),(54,146),(44,121)])
# The band covers scalp in the drawing. Include the covered surface in
# the silhouette boundary before making a fabric shell over it.
s_outer |= poly(s.shape[::-1],[(93,37),(109,32),(126,31),(142,36),(154,54),(162,78),(164,102),(155,111),(146,100),(137,76),(124,55),(107,43)])
q_outer |= poly(q.shape[::-1],[(68,43),(86,35),(107,31),(129,33),(145,44),(155,61),(163,82),(162,106),(154,114),(146,102),(138,78),(127,54),(106,43)])
b_outer=b | poly(b.shape[::-1],[(20,92),(120,92),(131,140),(99,166),(48,166),(20,136)])

def sdf(m):
    return (ndi.distance_transform_edt(m)-ndi.distance_transform_edt(~m)).astype(np.float32)
def sample(a,u,v,c=-120):
    u,v=np.broadcast_arrays(u,v)
    return ndi.map_coordinates(a,np.array([v,u],dtype=np.float32),order=1,mode='constant',cval=c,prefilter=False)

def mix(a,b,k,greater=False):
    t=np.maximum(k-abs(a-b),0)/k
    if greater:return np.maximum(a,b)+.25*t*t*k
    return np.minimum(a,b)-.25*t*t*k

def project(k,x,y,z):
    if k=='front':return 83+x,167-z
    if k=='side':return 84+1.075*y,164-z*.984
    if k=='back':return 74-.93*x,164-z*.99
    return 83+.79*x+.64*y,165-z*.99
def projection(m,k):return sample(sdf(m),*project(k,x,y,z))

origin=np.array([-71.,-67.,-17.],dtype=np.float32)
step=.89
x=np.arange(-71,73,step,dtype=np.float32)[:,None,None]
y=np.arange(-67,142,step,dtype=np.float32)[None,:,None]
z=np.arange(-17,179,step,dtype=np.float32)[None,None,:]
# Scalp and ponytail root volume, corrected by the side depth and
# front width. Rounding the intersection avoids extruded view edges.
outer=mix(projection(s_outer,'side')+3.8,projection(f_outer,'front')+5.3,6)
outer=mix(outer,projection(q_outer,'quarter')+11.6,7)
outer=mix(outer,projection(b_outer,'back')+6.0,6)
raw=projection(f,'front')
front_allow=mix(raw+3.1,(y+15)*.83,4,True)
# Deliberate asymmetric part and low sideburn, from front landmarks.
line=np.interp(x,[-57,-46,-38,-31,-25,-18,-11,-4,1,10,17,23,30,34,39,44,48,58],
               [40,48,65,80,89,91,92,94,91,94,92,92,84,78,65,55,46,41])
front_depth=-34+(np.minimum(abs(x)/48,1.4)**1.77)*27.
hood_cut=mix(z-line,y-front_depth,3,True)

scalp=(1-(x/50)**2-((y-7)/54)**2-((z-92)/53)**2)*30
nape=(1-(x/42)**2-((y-17)/46)**2-((z-67)/40)**2)*25
cap=mix(scalp,nape,7,True)
# The bun projects backwards, and has a little weight below the tie.
bun=(1-((x-2)/40)**2-((y-81)/37)**2-((z-118)/41)**2)*26
tuck=(1-((x+8)/30)**2-((y-96)/27)**2-((z-111)/31)**2)*19
join=(1-(x/31)**2-((y-55)/37)**2-((z-109)/39)**2)*25
volume=mix(mix(cap,join,9,True),mix(bun,tuck,5,True),6,True)
# Short author-shaped locks redistribute the crown and bun. The
# photo constraints still govern the outer silhouette.
guides=[
    ((-18,-24,109),(-44,-44,94),17,8,8),((5,-19,120),(-26,-38,105),19,8,9),
    ((32,-5,109),(39,-16,70),15,9,7),((26,16,128),(43,3,83),19,9,8),
    ((-28,58,111),(-39,86,130),15,9,8),((18,61,122),(15,109,149),17,11,8),
    ((4,73,128),(30,108,151),18,10,-7),((-12,80,123),(-20,107,154),20,11,-6),
    ((27,82,107),(29,116,108),16,9,8),((-16,80,110),(-17,122,105),17,10,-8),
    ((12,86,98),(13,116,85),18,9,6)]
flows=[]
for a,b,wide,thick,curve in guides:
    start=np.array(a); end=np.array(b); v=end-start; length=np.linalg.norm(v); v=v/length
    u=np.cross(v,[0.,1.,0.]);u/=np.linalg.norm(u);w=np.cross(v,u)
    local=[x-a[0],y-a[1],z-a[2]]
    def dot(q):return q[0]*local[0]+q[1]*local[1]+q[2]*local[2]
    d=dot(v)
    t=np.clip(d/length,0,1)
    drop=np.maximum(.025,(1-t)**.83*(1+.45*t))
    ucoord=(dot(u)-curve*np.sin(np.pi*t))/(wide*drop)
    vcoord=dot(w)/(thick*drop)
    field=np.minimum((1-np.sqrt(ucoord*ucoord+vcoord*vcoord))*(thick*drop),np.minimum(d+6,length-d))
    volume=mix(volume,field,4.8,True)
    flows.append((start,v,u,w,length,wide,thick,curve))
volume=mix(volume,outer,4.0)
volume=mix(volume,front_allow+4.,3.6)
core=(1-((x-1)/30)**2-((y-58)/35)**2-((z-111)/33)**2)*18.
volume=mix(volume,core,4.2,True)
volume=mix(volume,outer+2.0,4.5)
volume=mix(volume,hood_cut+1.3,2.0)
volume=ndi.gaussian_filter(volume,1.13)
vertices,faces,normals,_=marching_cubes(volume,0,spacing=(step,)*3,allow_degenerate=False)
vertices+=origin
# Blend the reference palette with a coherent low-cost surface groom.
choice=ndi.binary_erosion(f,iterations=2)
ij=ndi.distance_transform_edt(~choice,return_distances=False,return_indices=True)
near=src['front'][ij[0],ij[1]]
u,v=project('front',*vertices.T)
tone=np.stack([sample(near[:,:,i].astype(np.float32),u,v,40) for i in range(3)],axis=-1)
px,py,pz=vertices.T
qpic=np.arctan2(px/48,(pz-91)/56)
bunzone=np.clip((py-48)/40,0,1)
part=qpic+.015*py-.035*pz
bands=.5+.5*np.cos(part*13+.004*pz+.11*np.sin(px*.09))
hills=(np.clip(normals[:,2]*.7+.55,0,1)**.75)
shade=(.32+.68*bands)*(.38+.62*hills)
colors=np.array([35,22,16])+(.11*tone)+(np.array([36,20,10])*shade[:,None])
colors+=np.array([12,5,2])*bunzone[:,None]*(.5+.5*np.cos(part*11+.091*py))[:,None]**2
np.savez_compressed(work/'mito-hair.npz',vertices=vertices,faces=faces,rgb=np.uint8(np.clip(colors,0,255)))
# Trace the band against the reconstructed volume, at each station.
band=[]
c=np.array([0.,37.,96.],dtype=np.float32)
n=np.array([0,.799,.602])
for t in np.arange(128)*2*np.pi/128:
    d=np.array([np.sin(t),-.602*np.cos(t),.799*np.cos(t)])
    row=[]
    for k in np.linspace(-1,1,17):
        points=c+n*(k*6.4)+np.linspace(17,103,1000)[:,None]*d
        indices=(points-origin)/step
        q=ndi.map_coordinates(volume,indices.T,order=1,mode='constant',cval=-100,prefilter=False)
        vis=np.flatnonzero(q>0)
        if len(vis)==0: raise RuntimeError(f'No band attachment at {t}, {k}')
        pt=points[vis[-1]]+d*(.83+max(0,1-k*k)*.67)
        row.append(pt)
    band.append(row)
np.save(work/'mito-band.npy',np.asarray(band,dtype=np.float32))

# Front widths and side depth in calibrated reference pixels.
head=np.array([
    [0,.55,-26,-27,-25],[2,9,-23,-27,-15],[6,19,-16,-30,3],[13,28,-8,-32,24],
    [21,35.,.1,-37,37],[30,39.7,3.5,-36,45],[39,42.,6.,-34,49],[48,43.,7,-32.5,52],
    [57,43.,7,-31.5,55],[68,42.6,7,-34.5,56],[78,42.8,7,-36.0,57],[88,42.1,8,-34.7,57],
    [99,39.0,9,-30,55],[108,33.2,12,-23,48],[116,23,13,-10,39],[122,13,13,0,31],
    [126,5,13,7,21],[128,.6,13,12.4,14]],dtype=float)
shape=PchipInterpolator(head[:,0],head[:,1:],axis=0)
segments=144;stacks=134
a=((np.arange(segments)/segments)-.5)*2*np.pi
zz=np.linspace(0,128,stacks)[:,None]
width,cent,front,back=shape(zz).transpose(2,0,1)
X=width*np.sin(a)[None,:]
cosine=np.cos(a)[None,:]
Y=cent-np.clip(cosine,0,1)**.65*(cent-front)+np.clip(-cosine,0,1)**.88*(back-cent)
Z=np.broadcast_to(zz,X.shape)
def painted(x,z,x0,z0,width,height):
    return np.exp(-((x-x0)/width)**2-((z-z0)/height)**2)
deform=5.2*painted(X,Z,0,46,7.2,14.5)+10.6*painted(X,Z,0,37,5.8,5.6)+2.4*painted(abs(X),Z,4.3,34,3.1,3.5)
deform+=1.8*painted(abs(X),Z,26,34,12,12)-2.4*painted(abs(X),Z,23,56,13,10)+1.9*painted(X,Z,0,21,13,6)
Y-=deform*np.clip(cosine,0,1)**.73
V=np.stack([X,Y,Z],axis=-1).reshape(-1,3)
np.savez_compressed(work/'mito-face.npz',vertices=V,segments=segments,stacks=stacks)
# Preserve lines and colour from the front drawing. Scale the texture
# before baking to make the source sampling continuous across UV seams.
factor=4
art=Image.fromarray(src['front']).resize((src['front'].shape[1]*factor,src['front'].shape[0]*factor),Image.Resampling.LANCZOS)
mask=Image.new('L',art.size)
d=ImageDraw.Draw(mask)
for box,r,i in [((47,91,73,104),4,235),((91,90,120,101),4,235),((49,101,73,130),6,255),
    ((93,100,116,130),6,255),((72,141,98,152),4,255)]:
    d.rounded_rectangle(tuple(p*factor for p in box),radius=r*factor,fill=i)
mask=np.array(mask.filter(ImageFilter.GaussianBlur(2.1*factor))).astype(np.float32)/255
aa=((np.arange(1024)+.5)/1024-.5)*2*np.pi
Z=(1-(np.arange(768)+.5)/768.)[:,None]*128
w=shape(Z)[:,:,0]
X=w*np.sin(aa)[None,:]
u=(83+X)*factor; v=(168-Z)*factor
albedo=np.array(art,dtype=np.float32)
col=np.stack([sample(albedo[:,:,i],u,v,0) for i in range(3)],axis=-1)
weight=sample(mask,u,v,0.)*np.clip((np.cos(aa)-.27)*3.6,0,1)
skin=np.zeros_like(col)+np.array([236.,164.,119.])
skin+=((1+np.cos(aa))/2)[None,:,None]*np.array([11,19,15])
skin+=painted(abs(X),Z,32,36,10.5,9)[:,:,None]*np.array([4,-7,-6])
c=np.clip(col*np.array([.992,.981,.974])-[0.,7.,5.],0,255)
final=skin*(1-weight[:,:,None])+c*weight[:,:,None]
Image.fromarray(np.uint8(np.clip(final,0,255))).save(work/'mito-face-albedo.png')
print('Mito hair',len(vertices),len(faces),'face',len(V),'band',np.shape(band))
