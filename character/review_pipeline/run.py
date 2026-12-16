"""Build the two reference models and their close-study variants."""
from __future__ import annotations
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT=Path(__file__).resolve().parent

def run(cmd):
    print(">",*map(str,cmd),flush=True)
    subprocess.run([str(x) for x in cmd],cwd=ROOT,check=True,
        env=dict(os.environ,OPENBLAS_NUM_THREADS=os.environ.get('OPENBLAS_NUM_THREADS','4')))

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--blender",default="blender",help="Blender 4.3.x executable")
    parser.add_argument("--threads",type=int,default=8)
    parser.add_argument("--models-only",action="store_true",help="Skip close-study comparison renders")
    args=parser.parse_args()
    import PIL.Image
    blender=shutil.which(args.blender) or str(Path(args.blender).expanduser().resolve())
    if not Path(blender).exists():parser.error("Provide the path to the Blender executable using --blender.")
    dest=ROOT/'delivery';dest.mkdir(exist_ok=True)
    refs=ROOT/'character-method'/'refs';refs.mkdir(exist_ok=True)
    (ROOT/'character-method'/'gon'/'refs').mkdir(exist_ok=True)
    mito=ROOT/'references'/'mito-turnaround.png'
    with PIL.Image.open(mito) as image:
        for key,box in {'front':(166,98,333,278),'quarter':(501,97,707,277),
                        'side':(842,99,1069,280),'back':(1212,98,1365,281)}.items():
            image.crop(box).save(refs/f'{key}.png')
    run([sys.executable,'character-method/gon/reconstruct.py'])
    run([sys.executable,'character-method/reconstruct_mito.py'])
    b=[blender,'-b','-t',str(args.threads),'--python-exit-code','5','-P']
    run([*b,'character-method/gon/build.py','--','models-only'])
    run([*b,'character-method/build_mito.py','--','models-only'])
    run([sys.executable,'macro-work/textures.py'])
    for kind,source in [('gon','gon-head-refined.blend'),('mito','mito-npc-study.blend')]:
        flags=['norender'] if args.models_only else []
        run([blender,'-b',dest/source,'-t',str(args.threads),'--python-exit-code','5',
             '-P','macro-work/refine.py','--',kind,*flags])
    print("Blender projects and GLBs are in",dest)

if __name__=='__main__':main()
