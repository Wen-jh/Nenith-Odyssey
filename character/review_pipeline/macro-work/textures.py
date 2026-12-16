"""Paint crisp model-space eyes, brows and material maps on the existing UVs."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.interpolate import PchipInterpolator

work=Path(__file__).resolve().parent
base=work.parent/'character-method'
size=(2304,1728)

DESIGN={
    "gon":{
        "center":[(-21.2,42.3),(21.2,42.3)], "rx":12.25, "top":12.1, "bottom":9.75,
        "iris_w":6.55, "iris_h":9.45, "brow_inner":[10.2,56.5], "brow_peak":[28.2,67.6],
        "brow_out":[38.2,63.2], "nose_z":28.8, "mouth_z":17.8, "mouth_half":13.0,
        "skin":[242,165,113], "photo":base/'gon/face-albedo.png', "grid":base/'gon/face.npz',
        "iris_tint":[155,83,27],
    },
    "mito":{
        "center":[(-20.5,54.7),(21.2,55.2)], "rx":10.15, "top":13.15, "bottom":10.80,
        "iris_w":5.6,"iris_h":10.3, "brow_inner":[12,70.], "brow_peak":[23.0,78.6],
        "brow_out":[33.9,75.5], "nose_z":35.6,"mouth_z":20.5, "mouth_half":11.7,
        "skin":[238,165,119], "photo":base/'mito-face-albedo.png', "grid":base/'mito-face.npz',
        "iris_tint":[121,68,33],
    },
}

# Coordinates of the top and bottom lids. Referenced to the original
# drawing's face landmarks, with slightly sloped outer corners.
def eye_bounds(dx,sgn,d):
    u=np.asarray(dx)/d["rx"]
    warp=np.maximum(0,1-u*u)**.78
    baseline=.75*sgn*u
    return baseline+d["top"]*warp,baseline-d["bottom"]*warp

def coordinates(d,w,h):
    grid=np.load(d["grid"])
    p=grid["vertices"].reshape(int(grid["stacks"]),int(grid["segments"]),3)
    old_w=np.max(abs(p[:,:,0]),axis=1)
    z=np.linspace(p[-1,0,2],p[0,0,2],h,dtype=np.float32)[:,None]
    wv=PchipInterpolator(p[:,0,2],old_w)(z).astype(np.float32)
    ang=((np.arange(w,dtype=np.float32)+.5)/w-.5)*2*np.pi
    X=wv*np.sin(ang)[None,:]
    return X,z,np.cos(ang).astype(np.float32)[None,:]

def antialias(s,blur=.21):return np.clip((s+blur)/(2*blur),0,1).astype(np.float32)
def gauss(x,z,cx,cz,sx,sz):return np.exp(-((x-cx)/sx)**2-((z-cz)/sz)**2)
def dot(x,z,cx,cz,sx,sz,color,paint):
    cover=(1-np.sqrt(((x-cx)/sx)**2+((z-cz)/sz)**2))*min(sx,sz)
    paint(color,antialias(cover,.13))

def face_maps(key,d):
    w,h=size
    x,z,c=coordinates(d,w,h)
    out=np.array(Image.open(d["photo"]).convert('RGB').resize((w,h),Image.Resampling.BICUBIC),dtype=np.float32)
    fresh=np.zeros_like(out)+np.asarray(d["skin"],dtype=np.float32)
    fresh+=((1+c)/2)[...,None]*np.array([8,18,18],dtype=np.float32)
    fresh+=gauss(abs(x),z,27, d["mouth_z"]+10.0,11,10)[...,None]*np.array([5,-4,-7],dtype=np.float32)
    mask=np.zeros(x.shape,np.float32)
    for cx,cz in d["center"]:
        mask=np.maximum(mask,np.clip((1.-((x-cx)/(d["rx"]+7))**4-((z-(cz+5))/(d["top"]+16))**6)*4,0,1))
    mouth_clear=np.clip((1-((abs(x)/(d["mouth_half"]+7))**6)-((z-d["mouth_z"]+1.5)/10.)**6)*3.6,0,1)
    mask=np.maximum(mask,mouth_clear)
    mask*=np.clip((c-.28)*4,0,1)
    out=out*(1-mask[...,None])+fresh*mask[...,None]
    skin=np.zeros(x.shape,np.float32)+.74
    visibility=np.clip((c-.23)*5,0,1)
    def paint(col,a):
        a=np.clip(a*visibility,0,1)[...,None]
        out[:]=out*(1-a)+np.asarray(col)*a
    for s,(cx,cz) in zip([-1,1],d["center"]):
        dx=x-cx; dz=z-cz
        up,lo=eye_bounds(dx,s,d)
        side=d["rx"]-abs(dx)
        cover=antialias(np.minimum(side,np.minimum(up-dz,dz-lo)),.24)
        # Warm crease above the lid and a slight lower lash at the outer corner.
        crease=gauss(dx,dz-up,0,2.2,d["rx"]*.84,1.35)*np.clip(side,0,1)*.26
        paint([160,92,65],crease)
        scalar=np.clip(.68+(up-dz)/11,.62,1)
        white=np.stack([253*scalar,244*scalar,226*scalar],axis=-1)
        paint(white,cover)
        iris_x=cx-s*.38
        iris_z=cz+.12
        qx=(x-iris_x)/d["iris_w"];qz=(z-iris_z)/d["iris_h"]
        rr=np.sqrt(qx*qx+qz*qz)
        ang=np.arctan2(qz,qx)
        ring=antialias((1-rr)*min(d["iris_w"],d["iris_h"]),.28)*cover
        paint([57,32,20],ring)
        amount=np.clip(.54-qz*.43,.12,1)
        fibers=.060*np.sin(ang*37+rr*6)+.025*np.sin(ang*63-rr*10)+.035*np.cos(ang*18+rr*9)
        crisp=np.clip((1-rr)*7,0,1)*ring
        tint=np.empty_like(out)
        for i,(a,b) in enumerate(zip(d["iris_tint"],[86,67,25])):
            tint[...,i]=np.clip((a+b*amount)*(1+fibers),0,255)
        paint(tint,crisp)
        pupil=(1-np.sqrt(((x-iris_x)/(.51*d["iris_w"]))**2+((z-iris_z-.85)/(.71*d["iris_h"]))**2))*d["iris_w"]*.51
        paint([33,24,20],antialias(pupil,.22)*ring)
        dot(x,z,iris_x-2.1,iris_z+4.08,1.63,2.24,[255,246,218],paint)
        dot(x,z,iris_x+2.5,iris_z-3.6,.53,.66,[246,221,167],paint)
        # The eye outline is a measured pigment edge, with thicker upper lash.
        span=np.clip(1-(dx/d["rx"])**2,0.,1.)
        thickness=.38+.97*span**.65
        lt=.21+.25*span
        paint([55,36,28],antialias(np.minimum(side+.1,thickness-abs(dz-up)),.20))
        paint([120,69,51],antialias(np.minimum(side-.35,lt-abs(dz-lo)),.23)*(.42+.43*np.clip(s*dx/d["rx"],0,1)))
        corner=gauss(x,z,cx-s*d["rx"]+.35*s,cz,.98,1.14)*.30
        paint([227,155,119],corner)
        if key=="mito":
            # Two tapered lashes extend from actual upper-lid points.
            for k,pos in enumerate((.70,.88)):
                start_x=s*d["rx"]*pos
                start_z=float(eye_bounds(start_x,s,d)[0])+.11
                vx=s*(1.87+.23*k); vz=1.65-.48*k
                t=((dx-start_x)*vx+(dz-start_z)*vz)/(vx*vx+vz*vz)
                t0=np.clip(t,0,1)
                delta=np.hypot(dx-start_x-vx*t0,dz-start_z-vz*t0)
                width=.52*(1-t0)+.083
                paint([65,43,34],antialias(width-delta,.16))
        skin=skin*(1-cover*visibility)+(.31+.20*np.clip(-qz,0,1))*cover*visibility
        inner,peak,outer=(np.asarray(d[a]) for a in ["brow_inner","brow_peak","brow_out"])
        absx=np.maximum(0,x*s)
        arc=PchipInterpolator([inner[0],peak[0],outer[0]],[inner[1],peak[1],outer[1]],extrapolate=True)(absx)
        t=np.clip((absx-inner[0])/(outer[0]-inner[0]),0,1)
        thickness=.12+(1.42 if key=="gon" else 1.17)*(np.sin(np.pi*t)**.65)*(1.12-.52*t)
        brow=antialias(np.minimum.reduce([absx-inner[0],outer[0]-absx,thickness-abs(z-arc)]),.22)
        paint([61,36,22] if key=="mito" else [42,35,24],brow)
    mz=d["mouth_z"]-1.30; mw=d["mouth_half"]*.91
    curve=mz+2.18*(x/mw)**2
    lipsoft=gauss(x,z,0,mz-.7,mw*.87,2.56)
    paint([206,128,98],lipsoft*.25)
    line=antialias(np.minimum(mw-abs(x),(.20+.29*np.clip(1-(x/mw)**2,0,1))-abs(z-curve)),.18)
    paint([114,66,45],line*.84)
    paint([255,192,152],gauss(x,z,0,mz-1.7,mw*.59,1)*.18)
    for s in [-1,1]:
        paint([133,75,55],gauss(x,z,s*2.67,d["nose_z"]-1.88,1.09,.69)*.39)
        paint([240,158,114],gauss(x,z,s*24.4,d["nose_z"]-1.0,8.5,4.7)*.22)
    skin-=gauss(x,z,0,mz-.5,mw*.75,2.3)*.08
    Image.fromarray(np.uint8(np.clip(out,0,255))).save(work/f'{key}-face-detail.png',optimize=True)
    Image.fromarray(np.uint8(np.clip(skin*255,0,255))).save(work/f'{key}-face-rough.png',optimize=True)

def weave(tag,scale):
    n=768
    i,j=np.mgrid[0:n,0:n].astype(np.float32)/n
    twill=np.sin(2*np.pi*(scale*(i+j*.49)+.09*np.sin(2*np.pi*scale*.49*j)))
    stitch=np.sin(2*np.pi*(j*scale*.98+.11*np.sin(i*2*np.pi*scale)))
    h=.26*twill+.26*stitch+.10*twill*stitch
    hx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.36
    hy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.36
    amp=np.sqrt(1+hx*hx+hy*hy)
    img=np.stack([.5-.5*hx/amp,.5+.5*hy/amp,.5+.5/amp],axis=-1)
    Image.fromarray(np.uint8(np.clip(img*255,0,255))).save(work/f'{tag}-normal.png',optimize=True)
    noise=gaussian_filter(np.random.default_rng(408).random((n,n),dtype=np.float32)-.5,1.45)
    Image.fromarray(np.uint8(np.clip((.75+.055*h+.10*noise)*255,0,255))).save(work/f'{tag}-rough.png',optimize=True)

if __name__=="__main__":
    for name,design in DESIGN.items():face_maps(name,design)
    weave("woven",54)
    weave("canvas",42)
    n=768
    v,u=np.mgrid[0:n,0:n].astype(np.float32)/n
    fibers=np.sin(np.pi*2*(u*77+.24*np.sin(2*np.pi*v)+.13*np.sin(4*np.pi*v)))
    slope=(np.roll(fibers,-1,axis=1)-np.roll(fibers,1,axis=1))*.22
    d=(1+slope*slope)**.5
    hair=np.stack([.5+.5*slope/d,np.zeros_like(u)+.5,.5+.5/d],axis=-1)
    Image.fromarray(np.uint8(hair*255)).save(work/'groom-normal.png',optimize=True)
    rough=.69+.017*fibers+.019*np.sin(u*2*np.pi*13+v*2*np.pi)
    Image.fromarray(np.uint8(rough*255)).save(work/'groom-rough.png',optimize=True)
    print("Two 2304×1728 albedo and roughness sets, two seamless woven normal sets")
