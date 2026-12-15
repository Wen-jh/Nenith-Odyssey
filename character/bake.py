"""Author the editable Blender sample and bake a fixed-camera Canvas atlas.

Run from the tide-isle directory with:
    blender -b -t 4 --python-exit-code 1 --python character/bake.py
To bake after editing the Blender actions, load the scene and use --from-blend:
    blender -b character/gon.blend -t 4 --python-exit-code 1 --python character/bake.py -- --from-blend
Use --jabs-only or --dodge-only to update one atlas.
Requires Blender's NumPy, Pillow with WebP support, and a C++ compiler.
"""
import ctypes as ct
import json
from math import cos, pi, sin, tau
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from model import COLORS, build_character
from motion import (RUN_FRAMES, STOP_FRAMES, STOP_PHASES, STRIDE, TURN_FRAMES,
                    ROCK_END_FRAMES, ROCK_WIND_FRAMES, PAPER_WIND_FRAMES, PAPER_END_FRAMES,
                    SCISSORS_END_FRAMES, SCISSORS_SWITCH_FRAMES, JAB_WIND_FRAMES,
                    JAB_END_FRAMES, DODGE_STEPS, DODGE_ENTRY_STEPS, clips, jab_clips,
                    dodge_clips, pose_character)

VIEWS = 24
UNITS = 52
ELEVATION = pi/6
DENSITY = 1.28
AA = 2
WIDTH, HEIGHT = 174, 189
DODGE_MARGIN = 28
ORIGIN = np.array([WIDTH//2, HEIGHT-21])
SCALE = UNITS*DENSITY*AA
NAMES = ['hand','head','footL','footR','index','middle']


def cached_meshes(objects):
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    triangles, positions, normals, colors = [],[],[],[]
    offset = 0
    for obj in objects:
        evaluated = obj.evaluated_get(depsgraph)
        data = evaluated.to_mesh()
        data.calc_loop_triangles()
        count = len(data.vertices)
        coords = np.empty((count,3),dtype='f')
        normal = np.empty_like(coords)
        data.vertices.foreach_get('co',coords.ravel())
        data.vertices.foreach_get('normal',normal.ravel())
        tris = np.empty((len(data.loop_triangles),3),dtype='i')
        indices = np.empty(len(tris),dtype='i')
        data.loop_triangles.foreach_get('vertices',tris.ravel())
        data.loop_triangles.foreach_get('material_index',indices)
        palette = [COLORS[m.name] for m in data.materials]
        palette = np.array([[int(color[i:i+2],16) for i in (0,2,4)] for color in palette],dtype='B')
        positions.append(coords)
        normals.append(normal)
        colors.append(palette[indices])
        triangles.append(tris+offset)
        offset += count
        evaluated.to_mesh_clear()
    return tuple(np.concatenate(data) for data in (positions,normals,triangles,colors))


def projection(index, directions=VIEWS):
    angle = index*tau/directions
    sa, ca = sin(angle), cos(angle)
    sv, cv = sin(ELEVATION), cos(ELEVATION)
    return np.array([[ca,sa,0],[-sv*sa,sv*ca,-cv],[-cv*sa,cv*ca,sv]],dtype='f')


def bake_sprite(raster, mesh, sockets, index, directions, extra_bottom=0):
    height = HEIGHT+extra_bottom
    positions, normals, triangles, colors = mesh
    matrix = projection(index,directions)
    points = np.ascontiguousarray(positions @ matrix.T)
    points[:,:2] = points[:,:2]*SCALE+ORIGIN*AA
    light = np.ascontiguousarray(normals @ np.array([matrix[0], [matrix[2,0]/cos(ELEVATION),
                                      matrix[2,1]/cos(ELEVATION),0], [0,0,1]],dtype='f').T)
    rgba = np.zeros((height*AA,WIDTH*AA,4),dtype='B')
    raster(WIDTH*AA,height*AA,points,light,triangles,colors,len(triangles),rgba)
    img = Image.fromarray(rgba)
    bbox = img.getbbox()
    if not bbox or min(bbox[:2]) < 3 or bbox[2] > WIDTH*AA-3 or bbox[3] > height*AA-3:
        raise ValueError(f'Character cropped in direction {index}: {bbox}')
    # Soft ink edge at the silhouette, then downsample in premultiplied alpha.
    ink = Image.new('RGBA',img.size,'#1c3540')
    ink.putalpha(img.getchannel('A').filter(ImageFilter.MaxFilter(7)).point(lambda x:round(x*.91)))
    img = Image.alpha_composite(ink,img).resize((WIDTH,height),Image.Resampling.LANCZOS)
    bbox = img.getbbox()
    img = img.crop(bbox)
    coords = np.array([sockets[key] for key in NAMES],dtype='f') @ matrix.T
    anchors = [round(float(n)*UNITS,3) for n in coords[:,:2].ravel()]
    return img, [bbox[0]-int(ORIGIN[0]),bbox[1]-int(ORIGIN[1]),*anchors]


def rig_actions(rig, actions):
    anim = rig.animation_data_create()
    scene = bpy.context.scene
    scene.render.fps = 30
    tracks = []
    for name, poses in actions:
        action = bpy.data.actions.new(name)
        action.use_fake_user = True
        anim.action = action
        contact_frames = {'Rock':('Impact',ROCK_WIND_FRAMES),
                          'Paper':('Release',PAPER_WIND_FRAMES),
                          'Scissors':('Impact',0)}
        if name.startswith('Jab '):
            contact_frames[name]=('Impact',JAB_WIND_FRAMES)
        if name == 'Dodge':
            contact_frames[name]=('Land',8)
        if name in contact_frames or name.startswith('Scissors from Rock'):
            label,index = contact_frames.get(name,('Impact',SCISSORS_SWITCH_FRAMES))
            action.pose_markers.new(label).frame = 1+index*2
        for i, pose in enumerate(poses):
            frame = 1+2*i
            pose_character(rig,pose)
            for bone in rig.pose.bones:
                bone.keyframe_insert(data_path='location',frame=frame,group=bone.name)
                bone.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=bone.name)
        tracks.append(action)
    anim.action = tracks[0]
    scene.frame_start,scene.frame_end = 1,43
    scene.frame_set(1)
    return tracks


def configure_view(rig):
    from mathutils import Vector
    scene = bpy.context.scene
    dist = 6
    center = Vector((0,0,1.23))
    location = center+Vector((.44,cos(ELEVATION),sin(ELEVATION))).normalized()*dist
    bpy.ops.object.camera_add(location=location)
    camera = bpy.context.object
    camera.name = 'Atlas camera reference'
    camera.rotation_euler = (center-location).to_track_quat('-Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 3.23
    scene.camera = camera
    scene.render.resolution_x = scene.render.resolution_y = 800
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.color_type = 'MATERIAL'
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                area.spaces.active.region_3d.view_distance = 4.6
                area.spaces.active.region_3d.view_location = center
                area.spaces.active.region_3d.view_rotation = camera.rotation_euler.to_quaternion()
                area.spaces.active.shading.color_type = 'MATERIAL'
    bpy.context.preferences.filepaths.save_version = 0


def pack(frames, output, quality=86):
    width, gap = 1024, 4
    x = y = height = gap
    entries = []
    for image, info in frames:
        if x+image.width+gap > width:
            x,y,height = gap,y+height+gap,0
        entries.append([x,y,*image.size,*info])
        x += image.width+gap
        height = max(height,image.height)
    sheet = Image.new('RGBA',(width,y+height+gap))
    for (image,_), position in zip(frames,entries):
        sheet.paste(image,tuple(position[:2]))
    sheet.save(output,format='WEBP',quality=quality,method=4)
    return entries


def action_sockets(rig, name):
    from mathutils import Vector
    def position(name, delta):
        bone = rig.pose.bones[name]
        return bone.matrix @ bone.bone.matrix_local.inverted() @ (bone.bone.head_local+Vector(delta))
    fist = rig.pose.bones['hand.R']
    fingertips = [rig.pose.bones[digit+'.3.R'].tail for digit in ('index','middle')]
    if name == 'Paper':
        from model import HAND_CURL
        palm = position('hand.R',HAND_CURL*.025)
        hand = palm+(fist.tail-fist.head)*.66
    elif name.startswith('Scissors'):
        hand = fingertips[0].lerp(fingertips[1],.5)
    else:
        if name in ('Jab 1','Jab 3'):
            fist = rig.pose.bones['hand.L']
        hand = fist.head.lerp(fist.tail,.83)
    return {'hand':hand,'index':fingertips[0],'middle':fingertips[1],
            'head':position('head',(0,.141,.155)),
            'footL':position('foot.L',(0,0,-.188)), 'footR':position('foot.R',(0,0,-.188))}


def write_atlas(directory, frames, meta, quality=86):
    out = HERE/directory
    out.mkdir(exist_ok=True)
    meta['frames'] = [pack(row,out/f'{index:02}.webp',quality) for index,row in enumerate(frames)]
    (out/'frames.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')


def main():
    preview = '--preview' in sys.argv
    use_scene = '--from-blend' in sys.argv
    rig = bpy.data.objects['Gon · character rig'] if use_scene else build_character()
    objects = [o for o in rig.children if o.type=='MESH']
    groups = {'atlas':list(clips()), 'atlas-jabs':list(jab_clips()), 'atlas-dodge':list(dodge_clips())}
    if not use_scene:
        rig_actions(rig,[action for actions in groups.values() for action in actions])
        if not preview:
            configure_view(rig)
            bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'gon.blend'),compress=True)
    if '--jabs-only' in sys.argv:
        groups = {'atlas-jabs':groups['atlas-jabs']}
    elif '--dodge-only' in sys.argv:
        groups = {'atlas-dodge':groups['atlas-dodge']}
    directions = 8 if preview else VIEWS
    atlases = {group:[[] for _ in range(directions)] for group in groups}
    with TemporaryDirectory(dir=HERE) as temp:
        binary = str(Path(temp)/'raster.so')
        subprocess.run(['c++','-std=c++17','-O3','-shared','-fPIC',str(HERE/'raster.cc'),'-o',binary],check=True)
        raster = ct.CDLL(binary).raster
        types = [np.ctypeslib.ndpointer(t,flags='C_CONTIGUOUS') for t in ('f','i','B')]
        f,i,b = types
        raster.argtypes = [ct.c_int,ct.c_int,f,f,i,b,ct.c_int,b]
        raster.restype = None
        for group,actions in groups.items():
            frames = atlases[group]
            extra_bottom = DODGE_MARGIN if group=='atlas-dodge' else 0
            for name, poses in actions:
                if preview and group=='atlas' and name not in ('Idle','Rock','Paper','Scissors','Scissors from Rock 6'):
                    continue
                rig.animation_data.action = bpy.data.actions[name]
                for index in range(len(poses)):
                    if preview and index not in (0,2,4,5,6,8,12,15):
                        continue
                    bpy.context.scene.frame_set(1+2*index)
                    if name.startswith(('Scissors from Rock','Dodge from Run')) and index in (0,len(poses)-1):
                        continue
                    sockets = action_sockets(rig,name)
                    skin = cached_meshes(objects)
                    for d in range(directions):
                        frames[d].append(bake_sprite(raster,skin,sockets,d,directions,extra_bottom))
                print('Baked',name,flush=True)
    if preview:
        frames = next(iter(atlases.values()))
        cell_height = HEIGHT+(DODGE_MARGIN if 'atlas' not in atlases and 'atlas-dodge' in atlases else 0)
        image = Image.new('RGB',(WIDTH*len(frames[0]),cell_height*directions),'#ede3cc')
        for d,row in enumerate(frames):
            for j,(sprite,coords) in enumerate(row):
                x = j*WIDTH+int(ORIGIN[0])+coords[0]
                y = d*cell_height+int(ORIGIN[1])+coords[1]
                image.paste(sprite,(x,y),sprite)
        image.save(HERE/'gon-preview.png')
        return
    if 'atlas-jabs' in atlases:
        write_atlas('atlas-jabs',atlases['atlas-jabs'],dict(wind=JAB_WIND_FRAMES,recover=JAB_END_FRAMES),84)
    if 'atlas-dodge' in atlases:
        write_atlas('atlas-dodge',atlases['atlas-dodge'],dict(steps=DODGE_STEPS,entry=DODGE_ENTRY_STEPS),84)
    if 'atlas' in atlases:
        meta = dict(density=DENSITY, stride=STRIDE*UNITS, elevation=sin(ELEVATION),
                    run=RUN_FRAMES, brakePhases=STOP_PHASES, brake=STOP_FRAMES, turn=TURN_FRAMES,
                    wind=ROCK_WIND_FRAMES, recover=ROCK_END_FRAMES,
                    paperWind=PAPER_WIND_FRAMES, paperRecover=PAPER_END_FRAMES,
                    scissorsRecover=SCISSORS_END_FRAMES, scissorsSwitch=SCISSORS_SWITCH_FRAMES,
                    scissorsStarts=sum(name.startswith('Scissors from Rock') for name,_ in groups['atlas']))
        write_atlas('atlas',atlases['atlas'],meta)

if __name__=='__main__':
    main()
