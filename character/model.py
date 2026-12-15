"""Build the editable Gon prototype from the project's costume palette."""
from math import cos, sin, tau
import bpy
from mathutils import Vector

V = Vector
COLORS = {
    'jacket': '319957', 'seam': '174e3d', 'cuff': '53ad61', 'trim': 'e9784a',
    'shorts': '376948', 'panel': '43815a', 'skin': 'f6ba86', 'lip': '92503d',
    'ear': 'db8b66', 'boot': '285447', 'sole': '163b3d', 'leather': '3e7963',
    'hair': '172f32', 'hair light': '275047', 'hair tips': '244039',
    'white': 'fff4e2', 'iris': '935936', 'ink': '222b33', 'glint': 'fffff5',
    'zip': 'f4bd75', 'undershirt': 'ebdabb',
}
MATERIALS = {}
for name, value in COLORS.items():
    mat = bpy.data.materials.new(name)
    rgb = [int(value[i:i+2], 16) / 255 for i in (0, 2, 4)]
    mat.diffuse_color = (*rgb, 1)
    MATERIALS[name] = mat

BONES = {
    'pelvis': ((0, 0, 1.08), (0, 0, 1.31), None),
    'chest': ((0, 0, 1.31), (0, 0, 1.66), 'pelvis'),
    'neck': ((0, 0, 1.66), (0, 0, 1.86), 'chest'),
    'head': ((0, 0, 1.86), (0, 0, 2.23), 'neck'),
}
for side, x in [('L', -.151), ('R', .151)]:
    sign = -1 if x < 0 else 1
    hip, knee, ankle = (x, 0, 1.10), (x * .97, .033, .645), (x, 0, .192)
    shoulder = (sign * .227, 0, 1.568)
    elbow = (sign * .478, .006, 1.314)
    wrist = (sign * .718, .008, 1.113)
    for name, data in {
        'thigh': (hip, knee, 'pelvis'), 'shin': (knee, ankle, 'thigh.' + side),
        'foot': (ankle, (x, .17, .075), 'shin.' + side),
        'arm': (shoulder, elbow, 'chest'), 'forearm': (elbow, wrist, 'arm.' + side),
        'hand': (wrist, (sign * .842, .01, 1.026), 'forearm.' + side),
    }.items():
        BONES[name + '.' + side] = data


# Right-hand rest axes shared by the mesh, animation and export sockets.
HAND_ROOT = V(BONES['hand.R'][0])
HAND_FORWARD = (V(BONES['hand.R'][1])-HAND_ROOT).normalized()
HAND_ACROSS = V((0, 1, 0))-HAND_FORWARD*HAND_FORWARD.y
HAND_ACROSS.normalize()
HAND_CURL = HAND_FORWARD.cross(HAND_ACROSS)

def hand_point(forward, across=0, curl=0):
    return HAND_ROOT+HAND_FORWARD*forward+HAND_ACROSS*across+HAND_CURL*curl

DIGITS = {
    'index': (.044, .091, (.041,.029,.026), .020),
    'middle': (.015, .100, (.047,.032,.027), .020),
    'ring': (-.014, .098, (.043,.030,.025), .019),
    'little': (-.041, .085, (.034,.025,.022), .017),
    'thumb': (.055, .042, (.048,.034), .023),
}

for digit,(across,forward,lengths,radius) in DIGITS.items():
    start = hand_point(forward,across)
    axis = (HAND_FORWARD*.68+HAND_ACROSS*.74).normalized() if digit=='thumb' else HAND_FORWARD
    parent = 'hand.R'
    for index,length in enumerate(lengths,1):
        tip = start+axis*length
        name = f'{digit}.{index}.R'
        BONES[name] = (tuple(start),tuple(tip),parent)
        start,parent = tip,name


def mesh(name, points, faces, material=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata(points, [], faces)
    data.validate()
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    if material:
        data.materials.append(MATERIALS[material])
    for poly in data.polygons:
        poly.use_smooth = True
    return obj


def loft(name, rings, material, sides=16, axes=((1, 0, 0), (0, 1, 0))):
    """Closed, ordered elliptical sections. Each ring is center, radii."""
    u, v = map(V, axes)
    points = [V(center) + u * (rx * cos(j*tau/sides)) + v * (ry * sin(j*tau/sides))
              for center, rx, ry in rings for j in range(sides)]
    faces = [tuple(range(sides-1, -1, -1))]
    for k in range(len(rings)-1):
        for j in range(sides):
            a, b = k*sides+j, k*sides+(j+1)%sides
            faces.append((a, b, b+sides, a+sides))
    faces.append(tuple(range(len(points)-sides, len(points))))
    obj = mesh(name, points, faces, material)
    recalc(obj)
    return obj


def recalc(obj):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(obj.data)
    bm.free()


def oval(name, center, scale, material, segments=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=12)
    obj = bpy.context.object
    obj.name = name
    for vert in obj.data.vertices:
        vert.co = V(center) + V([vert.co[i]*scale[i] for i in range(3)])
    obj.data.materials.clear()
    obj.data.materials.append(MATERIALS[material])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def taper(name, section, material, sides=12):
    axis = (V(section[-1][0])-V(section[0][0])).normalized()
    tangent = axis.cross(V((0, 1, 0)))
    if tangent.length < .1:
        tangent = axis.cross(V((1, 0, 0)))
    tangent.normalize()
    return loft(name, section, material, sides, (tangent, axis.cross(tangent)))


def bind(obj, rig, weights):
    obj.parent = rig
    mod = obj.modifiers.new('Skin', 'ARMATURE')
    mod.object = rig
    mod.use_deform_preserve_volume = True
    groups = {}
    for vert in obj.data.vertices:
        groups_for_vertex = weights(vert.co) if callable(weights) else {weights: 1}
        for key, weight in groups_for_vertex.items():
            if weight < .0001:
                continue
            if key not in groups:
                groups[key] = obj.vertex_groups.get(key) or obj.vertex_groups.new(name=key)
            groups[key].add([vert.index], weight, 'REPLACE')



def right_hand(rig):
    palm = loft('Right palm', [(hand_point(depth), width, thickness) for depth,width,thickness in [
        (-.006,.039,.043),(.025,.055,.037),(.064,.064,.030),(.091,.061,.027),
        (.107,.048,.019)]], 'skin', 18, (HAND_ACROSS,HAND_CURL))
    bind(palm,rig,'hand.R')
    for digit,(_,_,lengths,radius) in DIGITS.items():
        names = [f'{digit}.{index}.R' for index in range(1,len(lengths)+1)]
        start = V(BONES[names[0]][0])
        end = V(BONES[names[-1]][1])
        axis = (end-start).normalized()
        rings = [(start-axis*.012,radius*.82,radius*.91)]
        distance = 0
        for index,length in enumerate(lengths):
            radius_at_joint = radius*(1-index*.14)
            for phase in (.2,.62,.88):
                center = start+axis*(distance+length*phase)
                rings.append((center,radius_at_joint,radius_at_joint*.82))
            distance += length
        rings.append((end,radius*.34,radius*.31))
        finger = taper(digit.title()+' finger',rings,'skin',10)
        joints = [sum(lengths[:i]) for i in range(1,len(lengths))]

        def weights(point):
            depth = (point-start).dot(axis)
            for i,joint in enumerate(joints):
                if depth <= joint+.011:
                    if depth < joint-.011:
                        return {names[i]:1}
                    blend = (depth-joint+.011)/.022
                    return {names[i]:1-blend,names[i+1]:blend}
            return {names[-1]:1}

        bind(finger,rig,weights)

def create_rig():
    data = bpy.data.armatures.new('Hunter skeleton')
    rig = bpy.data.objects.new('Gon · character rig', data)
    bpy.context.collection.objects.link(rig)
    rig.show_in_front = True
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name, (head, tail, parent) in BONES.items():
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for bone in rig.pose.bones:
        bone.rotation_mode = 'QUATERNION'
    return rig


def body_material(p):
    x, y, z = p
    if z > 1.705:
        return 'skin'
    if z > 1.02 and abs(x) > .337:
        sleeve_axis = .72*(abs(x)-.227) - .69*(z-1.568)
        if sleeve_axis > .337:
            return 'skin'
        if sleeve_axis > .308:
            return 'trim'
        if sleeve_axis > .28:
            return 'cuff'
    if z > 1.147:
        if y > .093 and abs(x) < .025 and z > 1.19:
            return 'seam'
        if z < 1.18:
            return 'seam'
        return 'jacket'
    if z > .775:
        return 'panel' if abs(x) > .206 else 'shorts'
    if z > .731:
        return 'shorts'
    return 'skin'


def make_body(rig):
    parts = [loft('Jacket and pelvis', [((0, y, z), rx, ry) for z, y, rx, ry in [
        (.98, -.012, .205, .114), (1.07, -.010, .243, .14),
        (1.15, -.013, .241, .139), (1.22, -.008, .194, .127),
        (1.35, -.012, .202, .134), (1.48, -.010, .232, .137),
        (1.57, -.015, .251, .125), (1.63, -.011, .211, .10),
        (1.692, -.011, .110, .082), (1.79, -.003, .088, .076),
        (1.867, .003, .083, .074)]], 'jacket', 24)]
    for side in [-1, 1]:
        parts.append(taper('Bent sleeve and forearm', [
            ((side*.195, -.005, 1.566), .087, .102),
            ((side*.274, .000, 1.546), .103, .104),
            ((side*.362, .002, 1.458), .092, .092),
            ((side*.441, .005, 1.365), .077, .074),
            ((side*.480, .006, 1.316), .063, .061),
            ((side*.532, .007, 1.271), .070, .065),
            ((side*.648, .008, 1.169), .051, .049),
            ((side*.729, .008, 1.102), .042, .044)], 'jacket'))
        parts.append(loft('Shorts and leg', [((side*x, y, z), rx, ry) for z, x, y, rx, ry in [
            (.235, .151, .000, .047, .049), (.375, .150, -.013, .060, .059),
            (.50, .150, -.020, .077, .075), (.616, .146, .022, .068, .070),
            (.685, .145, .035, .075, .080), (.747, .143, .024, .113, .101),
            (.801, .142, .009, .112, .110), (.902, .139, -.005, .112, .120),
            (1.00, .133, -.005, .121, .126), (1.104, .116, -.006, .126, .124)
        ]], 'shorts'))
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts:
        obj.select_set(True)
    body = parts[0]
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.name = 'Continuous body · jacket, sleeves, shorts and limbs'
    body.data.remesh_voxel_size = .015
    bpy.ops.object.voxel_remesh()
    smooth = body.modifiers.new('Tailoring', 'SMOOTH')
    smooth.factor, smooth.iterations = .68, 6
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    body.data.materials.clear()
    for mat in MATERIALS.values():
        body.data.materials.append(mat)
    slots = {m.name:i for i,m in enumerate(body.data.materials)}
    for poly in body.data.polygons:
        poly.use_smooth = True
        poly.material_index = slots[body_material(poly.center)]
    decimate = body.modifiers.new('Bake topology', 'DECIMATE')
    decimate.ratio = .52
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    body.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    if not all(vert.groups for vert in body.data.vertices):
        raise RuntimeError('Unweighted vertices in the continuous body')
    for mod in body.modifiers:
        if mod.type == 'ARMATURE':
            mod.use_deform_preserve_volume = True


def stitch(name, coords, radius, color, rig, owner):
    rings = [(p, radius, radius) for p in coords]
    bind(taper(name, rings, color, 8), rig, owner)


def details(rig):
    # Mouth and eyes sit on the sculpted face. The cheek and chin have their own rings.
    face = loft('Face', [((0, y, z), wx, wy) for z, y, wx, wy in [
        (1.795,.037,.061,.062),(1.825,.047,.110,.099),(1.866,.035,.168,.131),
        (1.919,.015,.197,.155),(1.986,.005,.210,.165),(2.055,-.006,.213,.163),
        (2.127,-.020,.198,.154),(2.190,-.023,.148,.117),(2.220,-.025,.062,.052)
    ]], 'skin', 32)
    bind(face, rig, 'head')
    bind(oval('Nose', (0,.162,1.965), (.028,.030,.031), 'skin'), rig, 'head')
    stitch('Mouth', [(-.039,.171,1.904),(-.014,.181,1.899),(.024,.176,1.905)], .007,'lip',rig,'head')
    for side in [-1, 1]:
        bind(oval('Ear', (side*.198,-.012,1.959), (.047,.037,.066), 'skin'), rig, 'head')
        bind(oval('Inner ear', (side*.223,.010,1.959), (.021,.013,.036), 'ear'), rig, 'head')
        eye = oval('Eye', (side*.085,.150,2.019), (.060,.025,.037), 'white', 24)
        # Angle the eye onto the side of the face.
        from mathutils import Matrix
        pivot = V((side*.085,.150,2.019))
        rot = Matrix.Rotation(-side*.31, 3, 'Z')
        for vert in eye.data.vertices:
            vert.co = pivot + rot @ (vert.co-pivot)
        bind(eye, rig, 'head')
        bind(oval('Iris', (side*.073,.174,2.017), (.030,.009,.032), 'iris'), rig, 'head')
        bind(oval('Pupil', (side*.070,.182,2.018), (.014,.004,.024), 'ink'), rig, 'head')
        bind(oval('Catchlight', (side*.071-.010,.187,2.031), (.007,.004,.008), 'glint'), rig, 'head')
        stitch('Upper eyelid', [(side*.028,.163,2.023),(side*.061,.175,2.048),
               (side*.109,.164,2.047),(side*.137,.139,2.028)], .008, 'ink', rig, 'head')
        stitch('Brow', [(side*.034,.164,2.075),(side*.084,.163,2.093),
               (side*.138,.129,2.088)], .013, 'hair', rig, 'head')
    hair = loft('Spiked hair mass', [((0,y,z),wx,wy) for z,y,wx,wy in [
        (1.95,-.092,.112,.086),(2.02,-.088,.197,.103),(2.11,-.046,.225,.168),
        (2.17,-.022,.222,.177),(2.234,-.023,.188,.159),(2.276,-.041,.126,.106)
    ]], 'hair', 24)
    bind(hair, rig, 'head')
    spikes = [
        (-.152,-.10,2.16,-.285,-.09,2.34),(-.108,-.015,2.21,-.163,.018,2.47),
        (-.025,.007,2.231,-.025,.072,2.50),(.065,.008,2.218,.125,.061,2.46),
        (.142,-.031,2.187,.252,.002,2.375),(.171,-.10,2.145,.268,-.129,2.285),
        (.02,-.121,2.183,.078,-.25,2.415),(-.12,-.112,2.176,-.161,-.253,2.364),
        (.104,-.143,2.170,.168,-.278,2.304),(-.06,-.159,2.110,-.10,-.252,2.209),
    ]
    for i, s in enumerate(spikes):
        a, b = V(s[:3]), V(s[3:])
        lock = taper('Sculpted hair lock', [(a,.085,.095),(a.lerp(b,.43),.059,.062),
                     (a.lerp(b,.83),.021,.021),(b,.0015,.0015)],
                    'hair light' if i in [1,3,5,7] else 'hair tips', 10)
        bind(lock, rig, 'head')
    for side in [-1, 1]:
        bind(taper('Temple lock', [((side*.175,.084,2.188),.063,.071),
                    ((side*.187,.103,2.096),.042,.041),
                    ((side*.181,.093,2.018),.006,.012)], 'hair'), rig, 'head')
    bind(taper('Short fringe', [((-.037,.130,2.202),.079,.041),
               ((-.004,.164,2.153),.062,.031),((.041,.158,2.097),.003,.007)],
               'hair light'), rig, 'head')
    for side, suffix in [(-1,'L'),(1,'R')]:
        boot = loft('Boot leather', [((side*.151,y,z),rx,ry) for z,y,rx,ry in [
            (.028,.077,.086,.157),(.061,.079,.085,.153),(.120,.068,.079,.127),
            (.151,.041,.069,.091),(.192,.008,.062,.065),(.269,-.005,.061,.060),
            (.339,-.008,.071,.069),(.365,-.008,.069,.069)
        ]], 'boot', 18)
        def boot_weights(point, side=suffix):
            upper = max(0, min(1, (point.z-.17)/.147))
            return {'foot.'+side:1-upper, 'shin.'+side:upper}
        for poly in boot.data.polygons:
            if poly.center.z > .32:
                if 'leather' not in boot.data.materials:
                    boot.data.materials.append(MATERIALS['leather'])
                poly.material_index = 1
        bind(boot, rig, boot_weights)
        sole = loft('Boot sole', [((side*.151,.077,z),rx,ry) for z,rx,ry in [
            (.004,.076,.141),(.012,.088,.159),(.032,.089,.159),(.048,.085,.151)
        ]], 'sole', 20)
        bind(sole, rig, 'foot.'+suffix)
        for z in [.155,.179,.205,.231]:
            stitch('Boot lacing', [(side*.151-.036,.089-(z-.155)*.44,z-.006),
                (side*.151,.098-(z-.155)*.44,z),
                (side*.151+.036,.087-(z-.155)*.44,z+.008)], .009,
                'leather', rig, 'foot.'+suffix if z < .17 else 'shin.'+suffix)
        if suffix=='R':
            right_hand(rig)
        else:
            start, end = map(V, BONES['hand.L'][:2])
            bind(taper('Left palm and curled fingers', [(start,.044,.047),(start.lerp(end,.43),.060,.053),
                (start.lerp(end,.79),.065,.061),(end,.050,.044),
                (end+(end-start)*.10,.025,.025)], 'skin', 16), rig, 'hand.L')
            bind(oval('Left thumb', start.lerp(end,.66)+V((-.006,.046,-.018)),
                      (.049,.040,.038), 'skin'), rig, 'hand.L')
        stitch('Collar piping', [(side*.081,.065,1.708),(side*.153,.072,1.657),
               (side*.125,.112,1.605),(side*.038,.136,1.572)], .012,'trim',rig,'chest')
    stitch('Zip track', [(0,.140,1.175),(0,.124,1.27),(0,.133,1.38),
            (0,.137,1.49),(0,.132,1.573)], .013,'trim',rig,'chest')
    bind(oval('Zipper pull', (.009,.152,1.534), (.014,.009,.019), 'zip'),rig,'chest')
    for side in [-1,1]:
        stitch('Pocket opening', [(side*.071,.130,1.302),(side*.114,.123,1.275),
                (side*.149,.103,1.248)], .010,'seam',rig,'chest')
    return face


def build_character():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    rig = create_rig()
    make_body(rig)
    details(rig)
    return rig
