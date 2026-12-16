"""Bake the Whale Island review assets with one orthographic camera.

  blender -b -t 5 --python tools/bake_whale_visuals.py -- /path/to/frames gon 0,1
  blender -b -t 5 --python tools/bake_whale_visuals.py -- /path/to/frames scenery
  python tools/pack_whale_visuals.py /path/to/frames

The V03 skinning below is specific to this mesh and used for the game-view
trial. It drives the existing textured mesh and leaves the source GLB intact.
"""
from math import atan2, cos, pi, radians, sin, sqrt, tau
from pathlib import Path
import json
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / "character/review_assets"
PROPS = ROOT / "art/review_assets/whale_island"
PIXELS = 72
OUTDOOR_PIXELS = 42
PITCH = radians(46)
WIDTH, HEIGHT = 106, 146
ANCHOR = (53, 108)
FRAMES = 32
DIRECTIONS = 16
GAIT = {
    # Stride is the distance between successive contacts of the same foot.
    "walk": {"stride": .84, "stance": .62, "lift": .076, "heel": 8, "toe": 18},
    "run": {"stride": 1.17, "stance": .52, "lift": .122, "heel": 5, "toe": 24},
}
FRONT = Vector((0, -1, 0))
CAMERA_RAY = Vector((0, -cos(PITCH), sin(PITCH)))
CAMERA_UP = Vector((0, sin(PITCH), cos(PITCH)))

CHARACTERS = {
    "mito": ("mito/mito-close-review.glb", 1.66, 0),
    "villager": ("villager/villager-npc-review.glb", 1.69, 25),
    "dock_worker": ("dock_worker/dock_worker-npc-review.glb", 1.74, -32),
}
SCENERY = {
    "mito_home": ("mito_home", 0),
    "fisher_store": ("fisher_store", 0),
    "hill_hut": ("hill_hut", 0),
    "tree": ("tree", 0), "tree_turn": ("tree", 115),
    "grass": ("grass", 0), "rock": ("rock", 0),
    "barrel": ("barrel", 0), "crate": ("crate", 0),
    "ship": ("ship", 0), "pier": ("pier", 90),
    "kitchen_counter": ("kitchen_counter", 0), "dining_table": ("dining_table", 0),
    "sleeping_bench": ("sleeping_bench", 90), "satchel_bench": ("satchel_bench", 0),
    "tea": ("tea", 0), "satchel": ("satchel", 0), "family_photo": ("family_photo", 0),
}

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 10
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = .35
    scene.world = bpy.data.worlds.new("Coastal sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.62, .78, .84, 1)
    background.inputs[1].default_value = .48
    light = bpy.data.lights.new("Afternoon sun", "SUN")
    light.color, light.energy, light.angle = (1, .87, .71), 2.1, .16
    sun = bpy.data.objects.new(light.name, light)
    scene.collection.objects.link(sun)
    sun.rotation_euler = Vector((.53, .52, -1)).to_track_quat("-Z", "Y").to_euler()
    camera = bpy.data.cameras.new("Exploration orthographic camera")
    camera.type = "ORTHO"
    camera.sensor_fit = "HORIZONTAL"
    scene.camera = bpy.data.objects.new(camera.name, camera)
    scene.collection.objects.link(scene.camera)
    scene.camera.rotation_euler = (-CAMERA_RAY).to_track_quat("-Z", "Y").to_euler()
    return scene

def import_asset(path, angle=0, height=None):
    old = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    imported = set(bpy.data.objects) - old
    meshes = sorted((obj for obj in imported if obj.type == "MESH"), key=lambda obj: obj.name)
    turn = Matrix.Rotation(radians(angle), 4, "Z")
    bounds = [turn @ obj.matrix_world @ Vector(v) for obj in meshes for v in obj.bound_box]
    normalization = Matrix.Identity(4)
    if height is not None:
        floor = min(p.z for p in bounds)
        normalization = Matrix.Scale(height / (max(p.z for p in bounds) - floor), 4)
        normalization @= Matrix.Translation((0, 0, -floor))
    transforms = [(obj, normalization @ turn @ obj.matrix_world) for obj in meshes]
    for obj, transform in transforms:
        obj.parent = None
        obj.matrix_world = transform
    for obj in imported - set(meshes):
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.context.view_layer.update()
    return meshes

def import_whale_gon():
    return import_asset(MODELS / "gon/gon-tripo-v03-full-review.glb", -90, 1.50)


def render(scene, path, width, height, anchor):
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.camera.data.ortho_scale = width / PIXELS
    center = Vector(((width / 2 - anchor[0]) / PIXELS, 0, 0))
    center += CAMERA_UP * ((anchor[1] - height / 2) / PIXELS)
    scene.camera.location = center + CAMERA_RAY * 18
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)

def add_door_recess(key, objects):
    x = -.51 if key == "mito_home" else -.22
    y = {"mito_home": -1.85, "fisher_store": -1.34, "hill_hut": -1.315}[key]
    # The review model has an open frame. A recessed panel gives that doorway
    # depth from the fixed exterior camera while the gameplay transition opens it.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y+.19, 1.075))
    panel = bpy.context.object
    panel.dimensions = (.978,.06,2.15)
    mat = bpy.data.materials.new("Dim green doorway")
    mat.diffuse_color = (.095,.114,.081,1)
    panel.data.materials.append(mat)
    objects.append(panel)

def bake_scenery(output):
    scene = setup()
    data = json.loads((ROOT / "data/whale-island-v1.25.json").read_text())
    buildings = {b["id"]: b for b in data["buildings"]}
    footprints = {"mito_home": (5.24, 3.70), "fisher_store": (3.59, 2.68), "hill_hut": (3.03, 2.63)}
    for key, (source, angle) in SCENERY.items():
        objects = import_asset(PROPS / (source + ".glb"), angle)
        depth = None
        if key == "pier":
            pier = data["piers"][0]
            scale = Matrix.Diagonal((pier["w"] / (5.24 * OUTDOOR_PIXELS),
                                     pier["h"] / (2.35 * OUTDOOR_PIXELS * sin(PITCH)), 1., 1.))
            transform = scale @ Matrix.Translation((0, 0, -.665))
            for obj in objects:
                obj.matrix_world = transform @ obj.matrix_world
        if key == "sleeping_bench":
            for obj in objects:
                obj.matrix_world = Matrix.Diagonal((2.37, 1., 1., 1.)) @ obj.matrix_world
        if key in buildings:
            add_door_recess(key, objects)
            b = buildings[key]
            original_width, original_depth = footprints[key]
            depth = min(original_depth * 1.04, (b["h"] * .48 + 36) / (OUTDOOR_PIXELS * sin(PITCH)))
            scale = Matrix.Diagonal((b["w"] / (original_width * OUTDOOR_PIXELS),
                                     depth / original_depth, 1., 1.))
            bpy.context.view_layer.update()
            for obj in objects:
                obj.matrix_world = scale @ obj.matrix_world
        bpy.context.view_layer.update()
        points = [obj.matrix_world @ Vector(v) for obj in objects for v in obj.bound_box]
        left = int(np.floor(min(p.x for p in points) * PIXELS)) - 4
        right = int(np.ceil(max(p.x for p in points) * PIXELS)) + 4
        top = int(np.floor(min(-p.dot(CAMERA_UP) for p in points) * PIXELS)) - 4
        bottom = int(np.ceil(max(-p.dot(CAMERA_UP) for p in points) * PIXELS)) + 4
        anchor = (-left, -top)
        render(scene, output / (key + ".png"), right - left, bottom - top, anchor)
        metadata = {"anchor": anchor}
        if depth is not None:
            metadata["depth"] = depth
        (output / (key + ".json")).write_text(json.dumps(metadata))
        for obj in objects:
            bpy.data.objects.remove(obj, do_unlink=True)
    for key, (source, size, angle) in CHARACTERS.items():
        objects = import_asset(MODELS / source, angle, size)
        render(scene, output / (key + ".png"), WIDTH, HEIGHT, ANCHOR)
        (output / (key + ".json")).write_text(json.dumps({"anchor": ANCHOR}))
        for obj in objects:
            bpy.data.objects.remove(obj, do_unlink=True)

def smooth(a, b, value):
    t = np.clip((value - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def turn_x(points, pivot, angle):
    rotation = np.array(Matrix.Rotation(angle, 3, "X"))
    return (points - pivot) @ rotation.T + pivot

def rotate_link(points, rest_start, rest_end, start, end):
    rotation = np.array(Vector(rest_end - rest_start).rotation_difference(Vector(end - start)).to_matrix())
    return (points - rest_start) @ rotation.T + start

def ease(start, end, value):
    t = min(1., max(0., (value - start) / (end - start)))
    return t**3 * (10 + t * (-15 + 6 * t))


def soft_min(a, b, width):
    # Smoothly cap leg extension without a visible snap in the pelvis.
    near = max(0., width - abs(a - b)) / width
    return min(a, b) - near * near * width / 4


class V03Pose:
    def __init__(self, rest):
        self.rest = rest
        x, y, z = rest.T
        self.upper = smooth(.59, .76, z)[:, None]
        self.sides = []
        for side in (-1, 1):
            hip = np.array([side * .098, .008, .661])
            knee = np.array([side * .121, .012, .392])
            ankle = np.array([side * .155, .034, .108])
            leg = smooth(0, .042, x * side)[:, None] * (1 - self.upper)
            boot = (1 - smooth(.157, .264, z))[:, None]
            thigh = smooth(.328, .460, z)[:, None]
            boundary = .133 + np.maximum(0, 1.0 - z) * .30
            arm = (smooth(boundary - .026, boundary + .036, x * side) *
                   smooth(.49, .59, z) * (1 - smooth(1.015, 1.115, z)))[:, None]
            elbow = (1 - smooth(.75, .88, z))[:, None]
            boot_vertices = rest[(x * side > .065) & (z < .105)]
            self.sides.append(dict(hip=hip, knee=knee, ankle=ankle, leg=leg, boot=boot,
                                   thigh=thigh, arm=arm, elbow=elbow,
                                   sole=boot_vertices, side=side))

    def foot(self, limb, motion, phase):
        gait = GAIT[motion]
        stride, stance = gait["stride"], gait["stance"]
        heel, toe = radians(gait["heel"]), radians(gait["toe"])
        # The landing point stays fixed in world space throughout stance.
        u = max(0., (phase - stance) / (1 - stance))
        forward = stride * (.47 * stance - phase + ease(0, 1, u))
        lift = gait["lift"] * sin(pi * u)**2
        if phase < stance:
            pitch = -heel * (1 - ease(0, .135, phase)) + toe * ease(stance - .17, stance, phase)
        else:
            pitch = toe * (1 - ease(0, .43, u)) - heel * ease(.63, 1, u)
        pivot_y = -.132 + .196 * (ease(-.035, .035, -pitch))
        pivot = np.array([limb["ankle"][0], pivot_y, 0.])
        rotation = np.array(Matrix.Rotation(pitch, 3, "X"))
        sole_z = ((limb["sole"] - pivot) @ rotation.T)[:, 2].min()
        offset = np.array([0., -forward, lift - sole_z])
        target = (limb["ankle"] - pivot) @ rotation.T + pivot + offset
        contact = np.array([pivot[0], -.033 - forward, lift])
        return target, pivot, rotation, offset, contact

    def frame(self, motion, phase):
        if motion == "idle":
            return self.rest.copy(), [[-.155, -.033, 0.], [.155, -.033, 0.]]
        running = motion == "run"
        phases = (phase, (phase + .5) % 1)
        feet = [self.foot(limb, motion, p) for limb, p in zip(self.sides, phases)]
        pelvis = -.019 - (.012 if running else .007) * cos(4 * pi * phase)
        limits = []
        for limb, (ankle, _, _, _, _) in zip(self.sides, feet):
            hip, knee, rest_ankle = limb["hip"], limb["knee"], limb["ankle"]
            upper = np.linalg.norm(knee - hip)
            lower = np.linalg.norm(rest_ankle - knee)
            horizontal = np.linalg.norm(ankle[:2] - hip[:2])
            limits.append(ankle[2] - hip[2] + sqrt((upper + lower - .008)**2 - horizontal**2))
        pelvis = soft_min(pelvis, soft_min(*limits, .018), .012)
        lean = (.082 if running else .028) + .01 * cos(4 * pi * (phase - .13))
        torso = turn_x(self.rest, np.array([0., 0., .70]), lean)
        torso[:, 2] += pelvis
        final = torso.copy()
        contacts = []
        for limb, p, (target, pivot, boot_rotation, boot_offset, contact) in zip(self.sides, phases, feet):
            hip, knee, ankle = limb["hip"], limb["knee"], limb["ankle"]
            shifted_hip = hip + np.array([0., 0., pelvis])
            delta = target - shifted_hip
            d = np.linalg.norm(delta)
            upper, lower = np.linalg.norm(knee - hip), np.linalg.norm(ankle - knee)
            if not abs(upper - lower) < d < upper + lower:
                raise ValueError(f"Unreachable ankle: {motion} at {phase:.3f}")
            along = (upper**2 + d**2 - lower**2) / (2 * d)
            axis = delta / d
            bend = np.array(FRONT) - axis * np.dot(axis, FRONT)
            bend /= np.linalg.norm(bend)
            joint = shifted_hip + axis * along + bend * sqrt(upper**2 - along**2)
            thigh = rotate_link(self.rest, hip, knee, shifted_hip, joint)
            shin = rotate_link(self.rest, knee, ankle, joint, target)
            foot = (self.rest - pivot) @ boot_rotation.T + pivot + boot_offset
            lower_leg = thigh * limb["thigh"] + shin * (1 - limb["thigh"])
            leg = lower_leg * (1 - limb["boot"]) + foot * limb["boot"]
            final += (leg - torso) * limb["leg"]

            arm_cycle = cos(tau * (p - .02))
            swing = arm_cycle * (.39 if running else .21)
            flex = (.48 if running else .23) + (.11 if running else .068) * (1 - arm_cycle)
            side = limb["side"]
            shoulder = np.array([side * .135, -.011, 1.018 + pelvis])
            elbow = np.array([side * .215, .01, .825 + pelvis])
            forearm = turn_x(torso, elbow, -flex)
            arm = turn_x(torso + (forearm - torso) * limb["elbow"], shoulder, swing)
            final += (arm - torso) * limb["arm"]
            contacts.append(contact)
        return final, contacts


def remove_v03_sole_fragments(mesh):
    # Seven thin islands sit behind the heels in this specific GLB. Remove
    # only islands wholly inside the slab, keeping everything joined to a boot.
    coordinates = np.empty(len(mesh.data.vertices) * 3, dtype=np.float32)
    mesh.data.vertices.foreach_get("co", coordinates)
    _, y, z = coordinates.reshape(-1, 3).T
    slab = (y > .065) & (z < .0075)
    edges = np.empty(len(mesh.data.edges) * 2, dtype=np.int32)
    mesh.data.edges.foreach_get("vertices", edges)
    edges = edges.reshape(-1, 2)
    inside = slab[edges]
    touching = inside[:, 0] != inside[:, 1]
    joined = set(map(int, edges[touching][inside[touching]]))
    neighbors = {}
    for a, b in edges[inside.all(axis=1)]:
        neighbors.setdefault(int(a), []).append(int(b))
        neighbors.setdefault(int(b), []).append(int(a))

    pending = list(joined)
    while pending:
        for other in neighbors.get(pending.pop(), ()):
            if other not in joined:
                joined.add(other)
                pending.append(other)
    fragments = set(np.flatnonzero(slab)) - joined
    if len(fragments) != 4931:
        raise ValueError(f"Unexpected V03 sole fragment count: {len(fragments)}")

    group = mesh.vertex_groups.new(name="Detached sole fragments")
    group.add(sorted(map(int, fragments)), 1., "REPLACE")
    mask = mesh.modifiers.new("Hide detached sole fragment islands", "MASK")
    mask.vertex_group = group.name
    mask.invert_vertex_group = True
    bpy.ops.object.modifier_apply(modifier=mask.name)


def bake_gon(output, directions, check_only=False):
    scene = setup()
    [mesh] = import_whale_gon()
    for material in mesh.data.materials:
        nodes = material.node_tree.nodes
        bsdf = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
        base = bsdf.inputs["Base Color"]
        if base.links:
            src = base.links[0].from_socket
            hue = nodes.new("ShaderNodeHueSaturation")
            hue.inputs["Saturation"].default_value = .86
            material.node_tree.links.new(src, hue.inputs["Color"])
            material.node_tree.links.new(hue.outputs["Color"], base)
    # The published sheets render at 72 px/m. Mip the working textures before
    # rasterizing so the high-resolution source remains independent.
    for texture in bpy.data.images:
        width, height = texture.size
        if max(width, height) > 1024:
            ratio = 1024 / max(width, height)
            texture.scale(round(width * ratio), round(height * ratio))
    # Retain the original UVs while making CPU renders affordable.
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.select_all(action="DESELECT")
    mesh.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    remove_v03_sole_fragments(mesh)
    decimate = mesh.modifiers.new("Game-view render simplification", "DECIMATE")
    decimate.ratio = .09
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    coords = np.empty(len(mesh.data.vertices) * 3, dtype=np.float32)
    mesh.data.vertices.foreach_get("co", coords)
    pose = V03Pose(coords.reshape(-1, 3).copy())
    scene.render.use_persistent_data = True
    scene.cycles.samples = 8
    mesh.rotation_mode = "XYZ"
    rotations = {}
    for direction in directions:
        screen_angle = direction * tau / DIRECTIONS
        yaw = atan2(sin(screen_angle), cos(screen_angle) / sin(PITCH))
        rotations[direction] = (yaw, np.array(Matrix.Rotation(yaw, 3, "Z")))
    tracks = {direction: [] for direction in directions}
    samples = [("idle", 0)] + [(kind, i / FRAMES) for kind in GAIT for i in range(FRAMES)]
    for row, (kind, phase) in enumerate(samples):
        points, feet = pose.frame(kind, phase)
        draw_frame = not check_only or kind == "idle" or round(phase * FRAMES) % (FRAMES // 4) == 0
        if draw_frame:
            mesh.data.vertices.foreach_set("co", points.astype(np.float32).ravel())
            mesh.data.update()
        for direction, (yaw, rotation) in rotations.items():
            projected = np.asarray(feet) @ rotation.T
            tracks[direction].append([[round(x, 5), round(-y * sin(PITCH), 5), round(z, 5)] for x, y, z in projected])
            if draw_frame:
                mesh.rotation_euler.z = yaw
                render(scene, output / f"gon-{direction}-{row:02}.png", WIDTH, HEIGHT, ANCHOR)
    for direction, rows in tracks.items():
        (output / f"gon-{direction}.json").write_text(json.dumps(rows, separators=(",", ":")))
    if 0 in directions:
        (output / "camera.json").write_text(json.dumps(dict(
            pixelsPerMeter=PIXELS, pitch=PITCH, width=WIDTH, height=HEIGHT, anchor=ANCHOR,
            frames=FRAMES, directions=DIRECTIONS,
            strides={key: gait["stride"] for key, gait in GAIT.items()}), separators=(",", ":")))

if __name__ == "__main__":
    output, mode, *extra = sys.argv[sys.argv.index("--") + 1:]
    output = Path(output).resolve()
    output.mkdir(parents=True, exist_ok=True)
    if mode == "scenery":
        bake_scenery(output)
    else:
        bake_gon(output, [int(i) for i in extra[0].split(",")], len(extra) > 1)
