"""Build calibrated static head and hair geometry from the three concept boards."""
from pathlib import Path
from collections import Counter
import argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi, sparse
from scipy.interpolate import PchipInterpolator
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes

ROOT=Path(__file__).resolve().parent
CACHE=ROOT/'working'
DATA={
 'killua':{
  'front':(143,95,359,298),'side':(830,97,1062,301),'cx':112,'cy':190,'sy':189,'u':100,'sx':.98,'factor':.00172,'chin':1.186,
  'limit':[(0,0),(216,0),(216,158),(187,173),(169,175),(155,160),(154,135),(145,134),(120,146),(92,135),(66,124),(60,152),(60,165),(43,170),(0,154)],
  'sidelimit':[(0,0),(232,0),(232,149),(162,187),(130,188),(126,169),(116,155),(110,143),(97,141),(85,131),(65,134),(56,150),(21,154),(0,137)],
  'outline':[(51,127),(162,119),(178,152),(162,176),(125,195),(95,194),(58,180),(43,157)],
  'sidefill':[(42,119),(132,105),(159,106),(164,171),(126,192),(67,194),(43,156)],
  'profile':[(0,.6,-33,-34,-31),(5,14,-29,-35,-20),(14,28,-16,-39,14),(26,43,-5,-43,32),
             (40,50,4,-43,48),(54,51.5,4,-39,58),(69,53,7,-41,61),(84,56,8,-40,65),
             (103,54,8,-39,65),(124,49,9,-34,62),(141,38,10,-17,51),(152,24,12,-3,40),(164,1,12,11,14)],
  'cap':(0,9,113,75,82,72),'crest':[(0,10,139,66,82,46),(-37,12,106,58,67,49)],
  'locks':[((0,-18,113),(-38,-51,83),29,13),((-23,-12,135),(-91,-17,115),27,15),
           ((18,17,142),(73,59,144),27,17),((0,25,159),(-18,69,172),27,15),
           ((0,43,136),(33,109,112),35,21),((21,17,119),(92,56,102),31,18),
           ((-25,17,106),(-82,36,82),28,17),((29,50,107),(62,111,85),30,17),
           ((24,-14,106),(48,-46,69),24,12),((10,-27,112),(12,-45,52),22,12),
           ((-17,-25,108),(-35,-48,56),21,12),((-42,-5,91),(-64,-28,54),21,12),
           ((38,22,89),(56,17,37),21,12),((-32,28,83),(-67,27,43),22,13)],
  'hair_color':[216,207,225],'rgb_mix':.37,'eyes':[(66,120,103,153),(119,121,161,155)],'mouth':(103,164,124,181),'brow':[(68,120,102,134),(124,119,158,134)],'skin':[240,180,153],'detail':(48,9,7,6)
 },
 'kurapika':{
  'front':(329,103,473,267),'side':(811,102,985,271),'cx':78,'cy':145,'sy':146,'u':64,'sx':.98,'factor':.00193,'chin':1.406,
  'limit':[(0,0),(144,0),(144,146),(111,151),(99,147),(110,106),(113,96),(106,91),(94,91),(84,108),(70,98),(61,92),(48,93),(36,96),(43,127),(51,144),(34,151),(0,140)],
  'sidelimit':[(0,0),(174,0),(174,149),(118,155),(73,151),(67,148),(60,138),(65,105),(56,102),(47,91),(36,91),(26,114),(0,109)],
  'outline':[(36,90),(111,90),(120,121),(111,139),(85,149),(64,148),(45,136)],
  'sidefill':[(27,86),(86,82),(119,98),(121,146),(59,149),(39,145),(24,120)],
  'profile':[(0,.55,-24,-25,-23),(4,11,-22,-26,-13),(11,21,-12,-29,8),(19,30,-4,-33,24),
             (28,35,0,-33,37),(39,37,5,-31,43),(51,38,6,-33,45),(63,39,7,-34,48),
             (75,38,8,-30,48),(90,36,8,-25,48),(105,30,8,-16,41),(119,19,10,-4,32),(130,.7,11,10,13)],
  'cap':(0,11,75,64,73,67),'crest':[(11,26,87,56,67,58),(0,35,58,53,63,57)],
  'locks':[((-24,-23,112),(-57,-34,17),19,13),((-13,-29,119),(-33,-59,49),18,12),
           ((6,-23,120),(-7,-58,51),19,10),((20,-21,112),(7,-62,31),21,11),
           ((34,-14,103),(24,-55,50),20,12),((39,9,111),(43,-25,1),20,14),
           ((-41,8,101),(-45,-19,1),18,13),((34,40,107),(42,49,3),19,17),((-27,50,105),(-30,67,9),21,18)],
  'hair_color':[179,141,62],'rgb_mix':.56,'eyes':[(38,88,65,109),(91,87,112,109)],'mouth':(68,123,89,138),
  'brow':[(42,85,61,93),(89,85,109,94)],'skin':[233,173,139],'detail':(31,8,5,5)
 },
 'leorio':{
  'front':(208,95,310,230),'side':(869,97,993,229),'cx':45,'cy':122,'sy':119,'u':41,'sx':1.02,'factor':.00207,'chin':1.568,
  'limit':[(0,0),(102,0),(102,65),(88,78),(71,76),(69,51),(64,41),(55,41),(47,48),(37,43),(24,41),(20,50),(22,70),(13,76),(1,63)],
  'sidelimit':[(0,0),(124,0),(124,84),(92,100),(77,95),(70,84),(68,72),(55,66),(47,72),(45,64),(47,58),(38,46),(29,44),(12,49),(0,55)],
  'outline':[(18,50),(76,53),(82,89),(71,108),(52,128),(33,126),(18,104),(10,87)],
  'sidefill':[(16,41),(59,38),(87,46),(100,93),(83,112),(30,124),(17,119),(7,83)],
  'profile':[(0,.7,-15,-16,-14),(4,9,-13,-18,-3),(10,19,-9,-21,13),(19,26,-3,-25,26),
             (30,30,1,-28,34),(40,32,4,-27,40),(51,31,6,-28,44),(62,32,7,-30,46),
             (72,32,7,-28,44),(84,32,7,-27,43),(95,29,8,-21,41),(105,20,9,-9,31),(114,.5,10,9,11)],
  'cap':(0,8,73,38,53,34),'crest':[(0,26,75,34,48,35)],
  'locks':[((-14,-10,81),(-35,-27,101),13,9),((-18,-5,91),(-29,-23,112),13,8),
           ((-10,-7,92),(-15,-27,117),11,9),((3,-8,94),(0,-18,120),12,10),
           ((15,-4,91),(14,-24,115),11,8),((19,2,86),(25,-11,112),12,9),
           ((21,16,90),(36,23,105),14,10),((10,25,89),(20,50,106),16,11),
           ((6,30,83),(7,62,96),16,11),((12,32,69),(15,65,84),15,12)],
  'hair_color':[42,34,29],'rgb_mix':.32,'eyes':[(23,65,39,72),(54,64,68,72)],'mouth':(33,94,59,106),
  'brow':[(21,56,41,70),(53,56,70,69)],'skin':[229,164,118],'detail':(34,11,5.5,4)
 },
}

def poly(shape,points):
    im=Image.new('L',shape[::-1]);ImageDraw.Draw(im).polygon(points,fill=255)
    return np.array(im)>0

def silhouette(rgb,points,role):
    p=rgb.astype(np.float32)
    r,g,b=p.transpose(2,0,1)
    if role=='killua':m=(b>r-1.5)&((g-r)<6)
    elif role=='kurapika':m=(g>b+15)&(r>b+25)&(b<208)
    else:m=(.26*r+.62*g+.12*b)<145
    f=m&poly(m.shape,points)
    f=ndi.binary_closing(f,iterations=1)
    lab,_=ndi.label(f)
    sizes=np.bincount(lab.ravel())
    keep=np.flatnonzero(sizes>32)[1:]
    return ndi.binary_fill_holes(np.isin(lab,keep))

def distance(mask):
    return (ndi.distance_transform_edt(mask)-ndi.distance_transform_edt(~mask)).astype(np.float32)
def sample(a,u,v,cv=-120):
    u,v=np.broadcast_arrays(u,v)
    return ndi.map_coordinates(a,[v.astype(np.float32),u.astype(np.float32)],order=1,mode='constant',cval=cv,prefilter=False)
def merge(a,b,k,union=False):
    curve=np.maximum(k-abs(a-b),0)/k
    return (np.maximum(a,b)+.25*curve*curve*k) if union else (np.minimum(a,b)-.25*curve*curve*k)
def blob(c,x,y,z):
    cx,cy,cz,rx,ry,rz=c
    return (1-((x-cx)/rx)**2-((y-cy)/ry)**2-((z-cz)/rz)**2)*20

def largest(v,f):
    n=len(v)
    i,j=f.ravel(),np.roll(f,1,axis=1).ravel()
    num,labels=connected_components(sparse.csr_matrix((np.ones(len(i),np.uint8),(i,j)),shape=(n,n)),directed=False)
    counts=np.bincount(labels)
    keep=labels==counts.argmax()
    remap=np.cumsum(keep)-1
    return v[keep],remap[f[keep[f].all(axis=1)]],keep,int(num)

def build(role):
    cfg=DATA[role]
    target=CACHE/role;target.mkdir(exist_ok=True,parents=True)
    image=Image.open(ROOT/'references'/f'{role}.png').convert('RGB')
    front,side=[np.asarray(image.crop(cfg[k])) for k in ['front','side']]
    f=silhouette(front,cfg['limit'],role)
    s=silhouette(side,cfg['sidelimit'],role)
    if role=='killua':
        f=poly(f.shape,[(8,92),(18,85),(35,77),(18,73),(44,68),(31,58),(23,42),(49,50),(62,49),
            (53,20),(78,34),(77,16),(91,35),(91,6),(104,20),(116,34),(112,6),(134,19),(142,37),
            (153,18),(154,42),(182,29),(178,47),(171,54),(192,56),(201,64),(184,62),
            (204,78),(214,77),(208,91),(192,101),(208,111),(197,108),(205,128),(191,132),
            (183,129),(187,148),(176,147),(167,158),(158,157),(153,148),(146,143),(136,127),
            (119,146),(111,136),(104,137),(96,126),(86,122),(82,132),(74,131),(67,143),
            (63,154),(53,163),(48,143),(28,147),(41,132),(16,125),(32,112),(12,104)])
        s=poly(s.shape,[(10,106),(20,85),(40,74),(22,68),(43,67),(32,41),(36,27),(49,46),
            (60,49),(69,24),(88,8),(84,25),(104,13),(90,35),(118,19),(133,12),(120,27),
            (146,24),(159,14),(161,10),(157,24),(149,36),(177,35),(194,31),(193,42),
            (182,52),(210,62),(221,64),(218,73),(208,82),(225,89),(224,98),(216,108),
            (196,119),(212,139),(180,142),(193,154),(163,158),(170,170),(153,170),(151,181),
            (139,173),(140,188),(131,180),(125,163),(126,148),(131,125),(121,121),
            (109,129),(108,143),(98,139),(93,117),(84,121),(86,139),(77,134),(68,119),
            (59,146),(48,143),(45,135),(36,145),(35,120),(18,128),(25,111),(23,91)])

    assert np.count_nonzero(f)>700 and np.count_nonzero(s)>650
    of=f|poly(f.shape,cfg['outline'])
    os=s|poly(s.shape,cfg['sidefill'])
    # Local art coordinates are preserved until the Blender export in metres.
    origin=np.array([-119,-98,-20.],dtype=np.float32)
    step=1.15
    x=np.arange(-119,120,step,dtype=np.float32)[:,None,None]
    y=np.arange(-98,145,step,dtype=np.float32)[None,:,None]
    z=np.arange(-20,196,step,dtype=np.float32)[None,None,:]
    front_h=sample(distance(of),cfg['cx']+x,cfg['cy']-z)+4.0
    side_h=sample(distance(os),cfg['u']+cfg['sx']*y,cfg['sy']-z)+4.0
    outside=merge(front_h,side_h,5.1)
    fringe=sample(distance(f),cfg['cx']+x,cfg['cy']-z)
    face_depth={'killua':-28,'kurapika':-21,'leorio':-13}[role]
    front_allow=merge(fringe+1.9,(y-face_depth)*.95,4,True)
    sculpt=blob(cfg['cap'],x,y,z)
    for shape in cfg['crest']:sculpt=merge(sculpt,blob(shape,x,y,z),5.5,True)
    blend_locks=list(cfg['locks'])
    if role=='leorio':
        for i in range(12):
            x0=(i%6-2.5)*11.5
            back=i//6
            blend_locks.append(((x0*.77,-13+back*26,82),(x0*1.12,-10+back*43,123-abs(x0)*.28-(i%2)*4),11.7,9.6))
    for root,tip,width,thick in blend_locks:
        root=np.array(root);tip=np.array(tip);delta=tip-root
        length=np.linalg.norm(delta);axis=delta/length
        u=np.cross([0.,-1.,0.],axis);u/=np.linalg.norm(u);v=np.cross(axis,u)
        xx=x-root[0];yy=y-root[1];zz=z-root[2]
        def dot(v):return xx*v[0]+yy*v[1]+zz*v[2]
        ds=dot(axis);t=np.clip(ds/length,0,1)
        taper=np.maximum(.02,(1-t)**.76*(1+.44*t))
        q=(dot(u)-np.sin(np.pi*t)*.12*width)/(width*taper)
        w=dot(v)/(thick*taper)
        layer=(1-np.sqrt(q*q+w*w))*(thick*taper)
        lock=np.minimum(layer,np.minimum(ds+8,length-ds))
        sculpt=merge(sculpt,lock,5.1 if role=='leorio' else 3.6,True)
    if role=='leorio':outside+=np.clip((z-95)/26,0,1)*6
    field=merge(merge(sculpt,outside,5),front_allow,3.6)
    if role in {'killua','leorio'}:
        c=(0,12,105,61,71,61) if role=='killua' else (0,10,76,36,50,34)
        lining=blob(c,x,y,z)
        zline=np.interp(x,[-76,-52,-31,0,31,52,76],[32,54,67,65,67,54,32]) if role=='killua' else 77.-.40*abs(x)
        face_limit=merge(z-zline,y+13,3.3,True)
        field=merge(field,merge(lining,face_limit,3.2),4.7,True)
    elif role=='kurapika':
        for shift in [-46,-27,-8,12,30,49]:
            t=np.clip((125-z)/74,0,1)
            channel=x-(shift+.14*(z-92)+.0025*(z-101)**2)
            front_depth=np.clip(-(y+6)/34,0,1)
            field-=np.exp(-(channel/2.8)**2)*front_depth*t*3.8
    field=ndi.gaussian_filter(field,.83)

    vertices,faces,n,_=marching_cubes(field,0,spacing=(step,)*3,allow_degenerate=False)
    vertices+=origin
    vertices,faces,keep,parts=largest(vertices,faces);n=n[keep]
    def extract(rgb,mask,u,v):
        nearest=ndi.distance_transform_edt(~ndi.binary_erosion(mask,iterations=1),return_distances=False,return_indices=True)
        pix=rgb[nearest[0],nearest[1]]
        return np.stack([sample(ndi.gaussian_filter(pix[:,:,i].astype(np.float32),1.4),u,v,cfg['hair_color'][i]) for i in range(3)],axis=-1)
    p,q,h=vertices.T
    front_ink=extract(front,f,cfg['cx']+p,cfg['cy']-h)
    side_ink=extract(side,s,cfg['u']+cfg['sx']*q,cfg['sy']-h)
    alpha=np.clip(abs(n[:,1])*.70+.17,0,1)[:,None]
    rgb=alpha*front_ink+(1-alpha)*side_ink
    shade=np.cos(.20*p-.08*h+.061*q)*np.clip((h-9)/120,0,1)*1.9
    rgb=rgb*cfg['rgb_mix']+np.asarray(cfg['hair_color'])*(1-cfg['rgb_mix'])+shade[:,None]
    np.savez_compressed(target/'hair.npz',vertices=vertices,faces=faces,rgb=np.uint8(np.clip(rgb,0,255)))
    # Head volume follows the measured forehead, chin, and lateral profile.
    head=np.array(cfg['profile'],np.float32)
    field=PchipInterpolator(head[:,0],head[:,1:],axis=0)
    segments=150;stacks=140
    zz=np.linspace(0,head[-1,0],stacks,dtype=np.float32)[:,None]
    a=(np.arange(segments)/segments-.5)*2*np.pi
    w,cy,fy,by=field(zz).transpose(2,0,1)
    X=w*np.sin(a)[None,:]
    C=np.cos(a)[None,:]
    Y=cy-np.maximum(0,C)**.63*(cy-fy)+np.maximum(0,-C)**.80*(by-cy)
    Z=np.broadcast_to(zz,X.shape)
    BuildZ=np.where(Z>96,96+(Z-96)*(.83 if role=='killua' else (.56 if role=='leorio' else .91)),Z)
    ns,nh,nw,nd=cfg['detail']
    def g(x,z,atx,atz,sx,sz):return np.exp(-((x-atx)/sx)**2-((z-atz)/sz)**2)
    nose=nh*g(X,Z,0,ns,nw,nd)+nh*.48*g(X,Z,0,ns+9,nw*.88,13)
    cheek=2.6*g(abs(X),Z,np.max(head[:,1])*.62,ns+4,10,13)
    orbital=-2.1*g(abs(X),Z,np.max(head[:,1])*.51,ns+18,10,8)
    Y-=(nose+cheek+orbital)*np.maximum(0,C)**.82
    va=np.stack([X,Y,BuildZ],axis=-1).reshape(-1,3)
    np.savez_compressed(target/'face.npz',vertices=va,segments=segments,stacks=stacks,factor=cfg['factor'],chin=cfg['chin'])
    # Referenced color features blended over a stable independently lit face.
    N=1408;H=1024;up=4
    A=(np.arange(N)/N-.5)*2*np.pi
    Z=(1-(np.arange(H)+.5)/H)[:,None]*head[-1,0]
    X=field(Z)[:,:,0]*np.sin(A)[None,:]
    cosine=np.cos(A)[None,:]
    tex=Image.fromarray(front).resize(tuple(x*up for x in f.shape[::-1]),Image.Resampling.LANCZOS)
    img=Image.new('L',tex.size)
    draw=ImageDraw.Draw(img)
    for box in cfg['eyes']+cfg['brow']+[cfg['mouth']]:
        draw.rounded_rectangle(tuple(q*up for q in box),radius=5*up,fill=255)
    weight_img=np.asarray(img.filter(ImageFilter.GaussianBlur(1.8*up)),np.float32)/255.
    projected=(cfg['cx']+X)*up,(cfg['cy']-Z)*up
    paint=np.stack([sample(np.asarray(tex)[:,:,i].astype(np.float32),*projected,0) for i in range(3)],axis=-1)
    # Exclude the fringes as photo colors; those sit on actual hair geometry.
    nohair=sample(distance(~f),cfg['cx']+X,cfg['cy']-Z,0)
    mask=sample(weight_img,*projected,0.)*np.clip((cosine-.31)*4,0,1)*np.clip((nohair+.45)*.77,0,1)
    skin=np.asarray(cfg['skin'],dtype=np.float32)+((1+cosine)/2)[...,None]*np.array([9,16,14],np.float32)
    skin=skin+g(abs(X),Z,np.max(head[:,1])*.63,ns,12,12)[:,:,None]*[5,-3,-5]
    result=skin*(1-mask[:,:,None])+paint*np.array([.983,.973,.979])*mask[:,:,None]
    Image.fromarray(np.uint8(np.clip(result,0,255))).save(target/'face.png',optimize=True)
    print(role, 'hair triangles',len(faces),'face vertices',len(va),'source islands',parts)

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('roles',nargs='*')
    args=ap.parse_args()
    for role in args.roles or DATA:build(role)
