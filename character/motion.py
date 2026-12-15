"""Keyed body poses and two-link limb constraints for the Blender sample."""
from math import cos, sin, tau, pi, sqrt
from mathutils import Matrix, Vector
from model import BONES, DIGITS, HAND_CURL

V = Vector
STRIDE = 1.43
RUN_FRAMES = 16
STOP_PHASES = 8
STOP_FRAMES = 5
TURN_FRAMES = 7
ROCK_WIND_FRAMES = 12
ROCK_END_FRAMES = 9
PAPER_WIND_FRAMES = 8
PAPER_END_FRAMES = 8
SCISSORS_STARTS = 10  # The latest legal linked switch is in Rock wind-up sample 9.
SCISSORS_SWITCH_FRAMES = 5
SCISSORS_END_FRAMES = 8
FIST = (1.22, 1.32, 1.10, 1.36, .92)
BLADE = (.055, .075, 1.34, 1.39, 1.05)
PALM = (.047, .073, .095, .17, .33)

def smooth(t):
    t = min(1, max(0, t))
    return t*t*(3-2*t)

def lerp(a, b, u):
    return (1-u)*a+u*b

def rotate(yaw=0, pitch=0, bank=0):
    return Matrix.Rotation(yaw,3,'Z') @ Matrix.Rotation(pitch,3,'X') @ Matrix.Rotation(bank,3,'Y')

def neutral():
    return dict(pelvis=V((0,0,1.052)), yaw=.03, roll=0, pitch=-.035,
                chest=-.05, chest_pitch=-.025, head=.018,
                feet=(V((-.164,.052,.192)), V((.166,-.052,.192))), foot_pitch=(0,0),
                hands=(V((-.303,.097,1.029)),V((.303,.085,1.029))),
                wrists=(V((-.01,.57,-.82)),V((.01,.57,-.82))),
                wrist_roll=0, fingers=FIST, spread=0)

def contact(phase):
    return ((phase+.2)%1)<.4

def gait_foot(phase):
    p = (phase+.2)%1
    if p < .4:
        return STRIDE*(.2-p), 0, 0
    u = (p-.4)/.6
    rise = sin(pi*u)**2
    travel = STRIDE*(-.2-.6*u+smooth(u))
    return travel, .31*rise, -.55*rise*sin(tau*u)

def run(phase):
    a = tau*phase
    p = neutral()
    p.update(pelvis=V((.032*cos(a),.033,1.005+.039*cos(2*a+.48))),
             yaw=.23*sin(a), roll=-.081*cos(a), pitch=-.095,
             chest=-.37*sin(a+.15),chest_pitch=-.11,
             head=.095*sin(a-.12))
    feet, toes, hands, wrists = [], [], [], []
    for i, s in enumerate([-1,1]):
        u = phase+i*.5
        travel, lift, toe = gait_foot(u)
        swing = cos(tau*u)
        feet.append(V((s*(.140+.025*lift),travel,.192+lift)))
        toes.append(toe)
        hands.append(V((s*(.298+.042*max(0,swing)),-.045-.335*swing,1.25-.12*swing)))
        wrists.append(V((-s*.07,.88,-.41+.54*swing)).normalized())
    p.update(feet=feet,foot_pitch=toes,hands=hands,wrists=wrists)
    return p

def blend(a,b,t):
    result = {}
    for k,v in a.items():
        if isinstance(v,(list,tuple)):
            result[k] = [lerp(s,u,t) for s,u in zip(v,b[k])]
        else:
            result[k] = lerp(v,b[k],t)
    return result

def stop(phase, t):
    initial, rest = run(phase),neutral()
    p = blend(initial,rest,smooth(t))
    planted = 0 if contact(phase) else 1 if contact(phase+.5) else min(range(2),key=lambda i:initial['feet'][i].z)
    other = 1-planted
    p['feet'][planted] = initial['feet'][planted].lerp(rest['feet'][planted],smooth((t-.56)/.44))
    p['feet'][planted].z += .051*sin(pi*smooth((t-.53)/.47))
    p['feet'][other] = initial['feet'][other].lerp(rest['feet'][other],smooth(t/.73))
    p['feet'][other].z += .063*sin(pi*smooth(t/.73))
    return p

def pivot(t):
    p = neutral()
    bend = sin(pi*t)
    p.update(pelvis=V((-.047*bend,.018*bend,1.052-.067*bend)),
             roll=-.06*bend, pitch=-.038-.097*bend, yaw=.10*bend, chest=-.14*bend, head=.16*bend)
    p['feet'][0].y += .04*bend
    p['feet'][1].z += .123*bend
    p['feet'][1].y += .139*bend
    p['foot_pitch'] = (0,-.26*bend)
    p['hands'][0].y += .095*bend
    p['hands'][1].y -= .093*bend
    return p

def rock_pose(pelvis, yaw, roll, pitch, chest, chest_pitch, head, feet, hands, wrists):
    p = neutral()
    p.update(pelvis=V(pelvis),yaw=yaw,roll=roll,pitch=pitch,
             chest=chest,chest_pitch=chest_pitch,head=head,
             feet=[V(x) for x in feet],hands=[V(x) for x in hands],wrists=[V(x).normalized() for x in wrists])
    return p

left = (-.191,.301,.192)
right = (.222,-.272,.192)
rock_keys = [
    (0,neutral()),
    (.23,rock_pose((.030,-.071,1.002),-.30,.09,.01,-.23,-.08,.34,
                 (left,right),((-.024,.264,1.26),(.259,.109,1.233)),((.48,.82,.08),(-.40,.86,.16)))),
    (.61,rock_pose((.069,-.151,.946),-.51,.14,.014,-.38,-.067,.63,
                 (left,right),((.075,.242,1.196),(.236,.123,1.164)),((.66,.54,-.10),(-.45,.88,.13)))),
    (.84,rock_pose((.065,-.152,.929),-.55,.15,-.03,-.36,-.055,.63,
                 (left,right),((.09,.233,1.183),(.241,.115,1.156)),((.58,.66,-.10),(-.43,.86,.13)))),
    (.93,rock_pose((.016,-.053,.924),-.095,.10,-.11,-.33,-.133,.29,
                 (left,right),((-.111,.161,1.267),(.255,.291,1.193)),((.37,.78,.1),(-.04,.97,.17)))),
    (1,rock_pose((-.063,.126,.973),.49,-.073,-.17,.48,-.16,-.73,
                 (left,right),((-.286,.006,1.24),(.068,.801,1.295)),((-.20,.67,.02),(-.13,.98,.06)))),
    (1.16,rock_pose((-.090,.161,.950),.57,-.056,-.21,.49,-.13,-.73,
                 (left,right),((-.318,-.053,1.233),(.060,.795,1.285)),((-.14,.82,-.08),(-.14,.98,.03)))),
    (1.44,rock_pose((-.042,.075,.982),.31,-.035,-.12,.29,-.075,-.44,
                 (left,right),((-.325,.016,1.208),(.118,.555,1.214)),((-.21,.82,-.21),(-.21,.91,.12)))),
    (1.74,rock_pose((-.021,.022,1.008),.035,-.005,-.065,.012,-.067,-.055,
                 ((-.182,.214,.192),(.204,-.132,.237)),((-.327,.103,1.153),(.276,.182,1.140)),
                 ((-.05,.60,-.42),(-.04,.68,-.38)))),
    (2,neutral()),
]

def keyed(keys,t):
    for (a,first),(b,last) in zip(keys,keys[1:]):
        if t <= b:
            return blend(first,last,smooth((t-a)/(b-a)))
    return keys[-1][1]

def step_between(p, before, after, t, order=(0,1), lift=.068):
    feet = [None,None]
    for i,leg in enumerate(order):
        u = smooth((t-i*.43)/.53)
        feet[leg] = before[leg].lerp(after[leg],u)
        feet[leg].z += min(lift,(after[leg]-before[leg]).length*.43)*sin(pi*u)
    p['feet'] = feet
    return p

def rock(t):
    p = keyed(rock_keys,t)
    if t < .36:
        step_between(p,neutral()['feet'],(V(left),V(right)),t/.36)
    elif t > 1.47:
        step_between(p,(V(left),V(right)),neutral()['feet'],(t-1.47)/.53,(1,0))
    return p

blade_feet = ((-.204,.298,.192),(.233,-.280,.192))
blade_guard = rock_pose((.040,-.080,.961),-.32,.075,-.035,-.24,-.055,.43,
                        blade_feet,((.025,.209,1.19),(.328,.174,1.28)),((.59,.64,-.15),(-.27,.91,.05)))
blade_guard.update(fingers=BLADE,spread=.72,wrist_roll=-.30)
blade_impact = rock_pose((-.041,.057,.950),.36,-.08,-.11,.39,-.07,-.53,
                         blade_feet,((-.307,.053,1.17),(.151,.756,1.427)),((-.21,.78,-.29),(-.15,.98,.11)))
blade_impact.update(fingers=BLADE,spread=.80,wrist_roll=-.43)
blade_follow = rock_pose((-.081,.108,.973),.51,-.115,-.155,.48,-.07,-.73,
                         blade_feet,((-.330,-.022,1.16),(-.066,.702,1.503)),((-.23,.80,-.36),(-.44,.87,.21)))
blade_follow.update(fingers=BLADE,spread=.63,wrist_roll=-.62)

def scissors_switch(start, t):
    initial = rock(start/ROCK_WIND_FRAMES)
    p = keyed([(0,initial),(.60,blade_guard),(1,blade_impact)],t)
    p['fingers'] = blend(initial,blade_guard,smooth(t/.75))['fingers']
    return step_between(p,initial['feet'],blade_impact['feet'],t/.88)

def scissors_recover(t):
    p = keyed([(0,blade_impact),(.24,blade_follow),(.72,blend(blade_guard,neutral(),.72)),(1,neutral())],t)
    return step_between(p,blade_impact['feet'],neutral()['feet'],(t-.32)/.68,(1,0))

paper_feet = ((-.220,.235,.192),(.204,-.234,.192))
paper_cup = rock_pose((.050,-.104,.981),-.25,.071,-.047,-.24,-.07,.35,
                      paper_feet,((-.059,.340,1.149),(.171,.192,1.226)),((.65,.64,.40),(-.18,.71,.68)))
paper_cup.update(fingers=(.71,.59,.61,.70,.38),spread=.27,wrist_roll=.22)
paper_impact = rock_pose((-.042,.100,.991),.32,-.065,-.135,.37,-.10,-.56,
                         paper_feet,((-.275,.033,1.183),(.180,.717,1.352)),((-.27,.75,-.26),(-.085,.43,.90)))
paper_impact.update(fingers=PALM,spread=1,wrist_roll=.27)
paper_follow = rock_pose((-.064,.141,.977),.43,-.069,-.145,.39,-.11,-.65,
                         paper_feet,((-.313,.003,1.145),(.146,.697,1.343)),((-.22,.76,-.39),(-.17,.57,.80)))
paper_follow.update(fingers=PALM,spread=.94,wrist_roll=.25)

def paper(t):
    p = keyed([(0,neutral()),(.56,paper_cup),(1,paper_impact),(1.18,paper_follow),
               (1.61,blend(paper_cup,neutral(),.74)),(2,neutral())],t)
    if t <= 1:
        return step_between(p,neutral()['feet'],paper_impact['feet'],t/.82)
    return step_between(p,paper_impact['feet'],neutral()['feet'],(t-1.28)/.72,(1,0))

def solve(a, b, pole, upper, lower):
    """Limit wrist/ankle targets to anatomical reach, then put the joint in its bend plane."""
    ray = b-a
    d = max(.0001, ray.length)
    direction = ray.normalized()
    length = min(d,upper+lower-.002)
    tip = a+direction*length
    root = (upper*upper-lower*lower+length*length)/(2*length)
    bend = (pole-direction*pole.dot(direction)).normalized()
    return a+direction*root+bend*sqrt(max(0,upper*upper-root*root)), tip

def pose_character(rig, p):
    targets = {}
    def orient(name, anchor, rot):
        rest = rig.data.bones[name].matrix_local.to_3x3()
        result = (rot@rest).to_4x4()
        result.translation = anchor
        targets[name] = result
    def limb(name, a, b):
        root, tip, _ = BONES[name]
        spin = (V(tip)-V(root)).rotation_difference(b-a).to_matrix()
        orient(name,a,spin)
    pelvis = p['pelvis'].copy()
    hips = rotate(p['yaw'],p['pitch'],p['roll'])
    chest = rotate(p['yaw']+p['chest'],p['pitch']+p['chest_pitch'],p['roll']*.45)
    # Lower the root for extended ankles instead of stretching the leg.
    for i,s in enumerate([-1,1]):
        hip = pelvis+hips@V((s*.151,0,.02))
        delta = p['feet'][i]-hip
        reach = .905 - .007
        vertical = sqrt(max(0,reach*reach-delta.x*delta.x-delta.y*delta.y))
        pelvis.z = min(pelvis.z,p['feet'][i].z-(hip.z-pelvis.z)+vertical)
    chest_base = pelvis+hips@V((0,0,.23))
    neck_base = chest_base+chest@V((0,0,.35))
    skull = neck_base+chest@V((0,0,.20))
    orient('pelvis',pelvis,hips)
    orient('chest',chest_base,chest)
    orient('neck',neck_base,chest)
    face = rotate(p['yaw']+p['chest']+p['head'],(p['pitch']+p['chest_pitch'])*.27)
    orient('head',skull,face)
    for i,(s,side) in enumerate([(-1,'L'),(1,'R')]):
        hip = pelvis+hips@V((s*.151,0,.02))
        shoulder = chest_base+chest@V((s*.227,0,.258))
        knee,ankle = solve(hip,p['feet'][i],V((s*.16,1,0)),.456,.454)
        limb('thigh.'+side,hip,knee)
        limb('shin.'+side,knee,ankle)
        shoe = rotate(.09*s+p['yaw']*.23,p['foot_pitch'][i])
        orient('foot.'+side,ankle,shoe)
        elbow,wrist = solve(shoulder,p['hands'][i],V((s*.53,-.78,-.35)),.357,.313)
        limb('arm.'+side,shoulder,elbow)
        limb('forearm.'+side,elbow,wrist)
        hand_length = (V(BONES['hand.'+side][1])-V(BONES['hand.'+side][0])).length
        hand = wrist+p['wrists'][i]*hand_length
        limb('hand.'+side,wrist,hand)
    hand_bone = rig.data.bones['hand.R']
    hand_pose = targets['hand.R']
    roll = Matrix.Rotation(p['wrist_roll'],4,p['wrists'][1].normalized())
    hand_pose = roll@hand_pose
    hand_pose.translation = targets['hand.R'].translation
    targets['hand.R'] = hand_pose
    hand_delta = hand_pose@hand_bone.matrix_local.inverted()
    for finger,(digit,(_,_,lengths,_)) in enumerate(DIGITS.items()):
        name = f'{digit}.1.R'
        anchor = V(BONES[name][0])
        side = (finger-1.5)*.115 if digit!='thumb' else .12
        spread = Matrix.Rotation(p['spread']*side,3,HAND_CURL)
        transform = spread.to_4x4()
        transform.translation = anchor-spread@anchor
        for index in range(1,len(lengths)+1):
            name = f'{digit}.{index}.R'
            base,tip,_ = BONES[name]
            axis = (V(tip)-V(base)).normalized()
            curl_axis = axis.cross(HAND_CURL).normalized()
            joint = Matrix.Rotation(p['fingers'][finger]*[.84,1,.74][index-1],3,curl_axis)
            bend = joint.to_4x4()
            bend.translation = V(base)-joint@V(base)
            transform = transform@bend
            targets[name] = hand_delta@transform@rig.data.bones[name].matrix_local
    for name, matrix in targets.items():
        bone = rig.pose.bones[name]
        kwargs = dict(invert=True)
        if bone.parent:
            kwargs.update(parent_matrix=targets[bone.parent.name],parent_matrix_local=bone.parent.bone.matrix_local)
        bone.matrix_basis = bone.bone.convert_local_to_pose(matrix,bone.bone.matrix_local,**kwargs)

def clips():
    yield 'Idle', [neutral()]
    yield 'Run', [run(i/RUN_FRAMES) for i in range(RUN_FRAMES)]
    for i in range(STOP_PHASES):
        yield f'Brake {i+1}', [stop(i/STOP_PHASES,j/(STOP_FRAMES-1)) for j in range(STOP_FRAMES)]
    yield 'Pivot', [pivot(i/(TURN_FRAMES-1)) for i in range(TURN_FRAMES)]
    ages = [i/ROCK_WIND_FRAMES for i in range(ROCK_WIND_FRAMES+1)]
    ages.extend(1+i/ROCK_END_FRAMES for i in range(1,ROCK_END_FRAMES+1))
    yield 'Rock', [rock(t) for t in ages]
    ages = [i/PAPER_WIND_FRAMES for i in range(PAPER_WIND_FRAMES+1)]
    ages.extend(1+i/PAPER_END_FRAMES for i in range(1,PAPER_END_FRAMES+1))
    yield 'Paper', [paper(t) for t in ages]
    yield 'Scissors', [scissors_recover(i/SCISSORS_END_FRAMES) for i in range(SCISSORS_END_FRAMES+1)]
    for i in range(SCISSORS_STARTS):
        yield f'Scissors from Rock {i+1}', [
            scissors_switch(i,j/SCISSORS_SWITCH_FRAMES) for j in range(SCISSORS_SWITCH_FRAMES+1)]

JAB_WIND_FRAMES = 6
JAB_END_FRAMES = 8

# The lead hand sets distance, the rear cross transfers weight, then the
# character rises on the uppercut and reverses the shoulders into the finish.
JAB_IMPACTS = (
    rock_pose((.002,.067,.993),-.17,.034,-.107,-.27,-.067,.36,
              ((-.182,.180,.192),(.183,-.166,.192)),
              ((-.105,.735,1.418),(.185,.157,1.214)),((.04,.98,.13),(-.39,.85,.12))),
    rock_pose((-.032,.104,.986),.40,-.065,-.133,.38,-.118,-.57,
              ((-.187,.189,.192),(.178,-.167,.192)),
              ((-.166,.161,1.209),(.128,.780,1.391)),((.42,.86,-.04),(-.09,.98,.13))),
    rock_pose((.028,.081,1.051),-.35,.047,-.031,-.28,-.014,.47,
              ((-.204,.155,.192),(.181,-.162,.192)),
              ((-.068,.576,1.728),(.207,.104,1.147)),((.16,.62,.74),(-.33,.91,-.05))),
    rock_pose((-.077,.139,.936),.54,-.120,-.193,.48,-.135,-.73,
              ((-.219,.272,.192),(.194,-.224,.192)),
              ((-.260,.015,1.127),(.067,.817,1.297)),((.10,.91,-.36),(-.15,.98,.06)))
)

def jab(order,t):
    impact = JAB_IMPACTS[order-1]
    first = neutral()
    arm = (order-1)%2
    anticipation = blend(first,impact,.33)
    anticipation['hands'][arm] = first['hands'][arm].lerp(V((-.27 if arm==0 else .27,.02,1.28)),.83)
    anticipation['pelvis'].y -= .072 if order==4 else .032
    anticipation['pelvis'].z -= .063 if order>=3 else .032
    follow = blend(first,impact,.82)
    follow['hands'][arm].z += [.02,-.015,.043,-.062][order-1]
    follow['pelvis'].y += .024 if order==4 else .010
    # A third hit can cancel into a specialist move at +45 ms. Return to
    # their shared opening pose by the time that input is accepted.
    settle = .26 if order==3 else .78
    p = keyed([(0,first),(.31,anticipation),(1,impact),(1+.13 if order==3 else 1+.21,follow),
               (1+settle,first)],t)
    if t <= 1:
        return step_between(p,first['feet'],impact['feet'],t,(0,1),lift=.038)
    return step_between(p,impact['feet'],first['feet'],(t-1)/settle,(1,0),lift=.035)

def jab_clips():
    ages = [i/JAB_WIND_FRAMES for i in range(JAB_WIND_FRAMES+1)]
    ages.extend(1+i/JAB_END_FRAMES for i in range(1,JAB_END_FRAMES+1))
    for order in range(1,5):
        yield f'Jab {order}', [jab(order,t) for t in ages]

DODGE_STEPS = 12
DODGE_ENTRY_STEPS = 4
DODGE_ENTRY_PHASES = (0,.5)

# Compress, push from the rear foot, then land on the leading boot.
DODGE_KEYS = [
    (0,neutral()),
    (.18,rock_pose((.044,-.052,.902),-.20,.086,-.136,-.17,-.105,.29,
                  ((-.214,.169,.192),(.168,-.159,.192)),
                  ((-.210,.262,1.238),(.274,.066,1.140)),((.07,.84,.40),(-.29,.88,.23)))),
    (.34,rock_pose((.012,.057,.912),.09,.162,-.373,-.18,-.137,.11,
                  ((-.166,.306,.269),(.224,-.321,.192)),
                  ((-.218,.343,1.074),(.255,-.187,1.128)),((.29,.76,.57),(-.13,.61,-.65)))),
    (.51,rock_pose((-.027,.128,.964),.22,.137,-.331,.20,-.116,-.27,
                  ((-.174,.403,.333),(.176,-.292,.293)),
                  ((-.219,.248,1.148),(.273,-.162,1.158)),((.12,.92,.32),(-.27,.67,-.64)))),
    (.67,rock_pose((-.034,.088,.843),.26,-.031,-.239,.28,-.191,-.39,
                  ((-.212,.357,.192),(.176,-.193,.280)),
                  ((-.180,.273,1.064),(.240,.034,1.152)),((.27,.74,.58),(-.44,.76,.44)))),
    (.83,rock_pose((-.040,.074,.941),.182,-.027,-.144,.135,-.098,-.22,
                  ((-.195,.176,.192),(.186,-.115,.192)),
                  ((-.222,.200,1.175),(.228,.047,1.109)),((.13,.77,.52),(-.28,.78,-.41)))),
    (1,neutral()),
]
DODGE_KEYS[2][1]['foot_pitch'] = (-.23,.21)
DODGE_KEYS[3][1]['foot_pitch'] = (-.15,.51)
DODGE_KEYS[4][1]['foot_pitch'] = (0,.32)

def dodge_contact(pose):
    # Forward and rear edges of the two lowest sole rings. Foot pitch
    # must clear both edges when rolling off the toe or leading heel.
    edges = [(.077+side*radius,z-.192) for side in (-1,1)
             for z,radius in ((.004,.141),(.012,.159))]
    feet = [foot.copy() for foot in pose['feet']]
    for foot, pitch in zip(feet,pose['foot_pitch']):
        bottom = min(y*sin(pitch)+z*cos(pitch) for y,z in edges)
        foot.z = max(foot.z,.004-bottom)
    pose['feet'] = feet
    return pose

def dodge_clips():
    yield 'Dodge', [dodge_contact(keyed(DODGE_KEYS,i/DODGE_STEPS)) for i in range(DODGE_STEPS+1)]
    for index,phase in enumerate(DODGE_ENTRY_PHASES,1):
        planted = run(phase)
        frames = []
        for step in range(DODGE_ENTRY_STEPS+1):
            progress = step/DODGE_STEPS
            pose = keyed(DODGE_KEYS,progress)
            frames.append(dodge_contact(blend(planted,pose,smooth(step/DODGE_ENTRY_STEPS))))
        yield f'Dodge from Run {index}', frames
