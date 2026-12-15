#!/usr/bin/env python3
"""Rebuild the fixed, editorially reviewed Tide Isle exploration data.

Coordinates are the existing game world's WU, not distances on the canon world map.
All lore below is fan-original (F) or game adaptation (G), never new official canon.
"""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]

def region(id,name,anchor,survey_ids,sites,tone,theme,ecology,faction,visibility,weather_bias):
    return {'id':id,'name':name,'anchor':dict(zip(('x','y'),anchor)),'survey_ids':survey_ids,
            'site_ids':sites,'tone':tone,'theme':theme,'ecology':ecology,'faction_id':faction,
            'visibility':visibility,'weather_bias':weather_bias,'canonical_status':'F'}

regions=[
 region('A','晴帆港生活圈',(350,770),['A01','A02'],[0],'海风、叫卖、航海绳索与暖色屋檐','贸易与守望','涨落潮会改变堤岸露出的痕迹','port','开放',0),
 region('B','风铃坡与磨坊',(565,604),['B01','B02'],[1,2],'麦田、铜铃与浅丘的宁静','白鹿和失踪的货签','鹿的足迹需区分雨痕与车辙','wardens','开放',0),
 region('C','苔光林与白鹿潭',(730,475),['C01','C02'],[3,4],'透亮苔绿、露水和潮湿林冠','珍兽与生境保护','林地环境异象不必来自念','wardens','隐蔽',2),
 region('D','镜湖与雾松祠',(310,375),['D01','D02'],[11,12],'水面回声、寂静木祠','感知错位与传闻','山雾影响视觉证词可靠性','research','隐蔽',2),
 region('E','琥珀市集与驿站',(985,555),['E01','E02'],[7,8],'旗帜、旧秤、装货的车辙','人情与物流','粮盐、木材和药品形成一张供应网','freight','开放',0),
 region('F','北道救援带',(795,435),['F01','F02'],[],'湿石、风灯与急救绳','责任与路径选择','雨后路面和绳桩决定救援效率','rescue','危险',1),
 region('G','远山试炼带',(910,240),['G01','G02'],[5,9,13],'枫色、星石与石阵静默','观察和应对念兽','试炼机关不是自由繁殖的野生物种','research','危险',1),
 region('H','灯塔与星砂海岸',(1190,640),['H01','H02'],[6,10],'夕照长影、海潮与守夜灯','航路记忆与最终抉择','涨潮淹没的贝壳痕迹需要重新观察','lighthouse','开放',1),
]

def survey(id,rid,title,xy,kind,mode,clue,summary,impact):
    return {'id':id,'region_id':rid,'title':title,'point':dict(zip(('x','y'),xy)),
            'evidence_type':kind,'required_nen':mode,'radius':18,'hint':clue,
            'finding':summary,'journal_tag':impact,'canonical_status':'F'}

observations=[
 survey('A01','A','码头潮痕',(350,770),'fact','none','去晴帆港石堤，按 F 记录落潮留下的盐线。','石堤的两道盐线相隔约一个值夜周期；潮位不是静止的。','航路'),
 survey('A02','A','卸货台的换签说法',(357,769),'testimony','none','靠近领航员澄，按 F 记录一份可疑口述。','有人声称所有货签都在日落前收齐；仍需与实物核对。','口述'),
 survey('B01','B','坡铃上的细纹',(395,662),'fact','gyo','风铃坡按 G 展开凝，再按 F 对照旧铃纹。','铃口的刻痕与风磨痕方向不同，存在人工调整迹象。','实物'),
 survey('B02','B','磨坊车辙',(565,604),'fact','none','到蜜穗磨坊附近记录车辙，按 F。','沉陷最深的痕迹来自装载后的车辆，不能当作鹿蹄印。','交通'),
 survey('C01','C','苔光异色',(695,506),'fact','gyo','到苔光林按 G 再 F，比较蘑菇周围的微弱念流。','苔光和残留念并不完全同步，异光具有自然成分。','生态'),
 survey('C02','C','白鹿保持距离',(785,425),'inference','zetsu','靠近白鹿潭，先按 Z 保持绝，再按 F。','降低自身气息后，白鹿更愿意在远处停留；还不能推断它相信任何人。','生境'),
 survey('D01','D','镜湖倒影',(225,458),'testimony','none','靠近镜湖西岸，按 F 记下关于倒影的传言。','守湖人的说法提及“倒影先动”；仍缺少重复观测。','传言'),
 survey('D02','D','雾松祠石纹',(379,287),'fact','gyo','到雾松祠按 G，再按 F 检查石纹。','旧石纹记录了方向，而非绝对的神谕或预言。','档案'),
 survey('E01','E','驿站货秤',(856,641),'fact','none','到白桦驿站附近，按 F 记录秤盘痕迹。','秤盘受力与货签载重不完全一致；可能涉及补签或换货。','经济'),
 survey('E02','E','市集的供货传闻',(1060,493),'testimony','none','到琥珀市集，按 F 记下商人们的说法。','不同商人对北道断供时间的说法不一致，不能直接定责。','口述'),
 survey('F01','F','医棚补给记录',(781,433),'fact','none','到北道医棚按 F，记录药品到达时间。','医棚的药箱与车账可能存在时间差；伤员仍需要优先处理。','救援'),
 survey('F02','F','岔口绳桩承力',(842,452),'fact','gyo','到南坡绳桩按 G，再按 F 查验。','薄泥下有新旧两层桩眼，必须以现场测试决定通行。','风险'),
 survey('G01','G','落星遗迹刻度',(680,172),'fact','none','到落星遗迹按 F 记录石影与刻度。','石柱刻度用于观察季节变化，不能据此认定有黑暗大陆科技。','遗迹'),
 survey('G02','G','赤枫试炼的残留',(1132,294),'inference','gyo','去赤枫台地按 G 再按 F 观察阵眼。','训练装置留下的念痕具有重复性，不能当作天然生物踪迹。','念兽'),
 survey('H01','H','灯塔值夜灯影',(1154,714),'fact','none','到望潮灯塔按 F，记下灯影对岸线的方向。','灯影与旧航路图存在小角度偏差，需要更多夜班记录确认。','灯号'),
 survey('H02','H','星砂湾潮差',(1255,555),'fact','none','到星砂湾按 F，记录滩面沉积。','潮水冲刷后留下了两套贝壳边界，足以用于对比不同潮期。','潮汐'),
]

world={
 'schema_version':'1.23.0','kind':'tide-isle-exploration','canonical_status':'F/G',
 'world_dimensions':{'width_world_units':1440,'height_world_units':960,'origin':'original-v1.22','do_not_reproject_save_xy':True},
 'clock':{'day_length_seconds':720,'start_elapsed_seconds':240,'phases':['清晨','正午','黄昏','深夜'],
          'tide_phases':['低潮','涨潮','高潮','落潮'],
          'weather_patterns':['晴朗','阵雨','海雾'],
          'note':'Visual ambience prototype; weather does not yet change pathfinding or NPC routines.'},
 'regions':regions,'observations':observations,
 'factions':[
   {'id':'port','name':'港务公所','initial_trust':40,'canonical_status':'F'},
   {'id':'wardens','name':'林野守护者','initial_trust':40,'canonical_status':'F'},
   {'id':'research','name':'潮痕研究会','initial_trust':35,'canonical_status':'F'},
   {'id':'freight','name':'潮链货运社','initial_trust':35,'canonical_status':'F'},
   {'id':'rescue','name':'北道互助队','initial_trust':45,'canonical_status':'F'},
   {'id':'lighthouse','name':'灯塔守望团','initial_trust':40,'canonical_status':'F'}
 ],
 'reports':[
   {'id':'port','title':'向港务公所提交', 'requires_observations':5,
    'changes':{'port':12,'wardens':-6,'freight':4},
    'response':'公所收到了异常潮位报告，增派查灯员，但林野守护者希望补充生态证据。'},
   {'id':'wardens','title':'向林野守护者提交','requires_observations':5,
    'changes':{'wardens':12,'port':-6,'research':4},
    'response':'守护者开始联合观察白鹿与苔光异色，港务仍要求核对正式航运记录。'}
 ],
 'evidence_semantics':{'fact':'实物／重复观察','testimony':'口述／记录中的说法','inference':'尚未证实的推论'},
 'integration_note':'Independent side investigation. Does not override original deer/exam/license/fog quest state machines.',
 'license_policy':'Local candidate checks are not a Hunter Association-issued global Hunter License.'
}

refs=[
 ('botw','塞尔达传说：旷野之息',35,'exploration','发现导向、远景引导、非线性行动','不复制神庙、希卡之石或地图布局','https://zelda.nintendo.com/features/'),
 ('wilds','怪物猎人：荒野',25,'ecology','生境/天气/调查准备、追踪与生物互动','不复制怪物外观、招式和武器树','https://www.playstation.com/en-us/games/monster-hunter-wilds/'),
 ('bg3','博德之门3',15,'social','势力关系、证据分流、选择有可观察的后果','不照搬种族、D&D 职业与对话文本','https://baldursgate3.game/about/'),
 ('outer_wilds','星际拓荒',15,'investigation','知识门槛、线索交叉核验、探索记录','不复制时间循环、星系和原作谜底','https://new.annapurnainteractive.com/en/games/outer-wilds'),
 ('elden_ring','艾尔登法环',10,'challenge','危险区域梯度、手工隐藏路线、谨慎探险','不把游戏做成高惩罚 Boss 刷怪循环','https://en.bandainamcoent.eu/elden-ring/elden-ring')
]
principles={'version':'1.23.0','recommendation_type':'inspiration_only_not_replication','reference_games':[
 {'id':id,'title':title,'influence_weight':weight,'system':system,'borrow_mechanism':borrow,'must_not_copy':avoid,'official_source':url}
 for id,title,weight,system,borrow,avoid,url in refs],
 'activity_target_percent':{'exploration':35,'investigation':25,'nen_combat':20,'social_factions':15,'gathering_crafting':5},
 'development_pillars':['自由探索优先于线性主线','线索必须标注事实/口述/推论','念能力要有使用条件与代价','珍兽生态与念兽不混为一谈','选择造成可验证的世界反馈','单一世界坐标、投影和美术准入规则'],
 'gate_status':{'camera_elevation':'PROPOSED_60_DEG_PENDING_GOLDEN_SCENE','rig_clips':'PROTOTYPE_3_OF_6','mobile_hardware':'NOT_TESTED'},
 'scope_v1_23':'Interactive investigation journal + eight regions + sixteen field observations + ambient time/weather/tide + one irreversible report choice. No full NPC AI or ecology simulation.'}

story={'version':'1.23.0','arc_title':'七夜灯号','canonical_status':'F/G',
 'acts':[
  {'id':'prologue','name':'白鹿与空货签','existing_modules':['deer-case','deer-freight'],'planned_hooks':['cross-check evidence fields']},
  {'id':'act1','name':'三栈桥的误灯','existing_modules':['harbor-case'],'planned_hooks':['public harbor notices']},
  {'id':'act2','name':'借来的执照','existing_modules':['exam','pair-exam'],'planned_hooks':['distinguish local checks from Hunter License']},
  {'id':'act3','name':'路签与病人','existing_modules':['license-case','north-road'],'planned_hooks':['route consequence and clinic stock']},
  {'id':'act4','name':'雾班交接','existing_modules':['fog-rescue'],'planned_hooks':['evidence comparison']},
  {'id':'finale','name':'灯塔下的第八页','existing_modules':[],'status':'DESIGN_ONLY','planned_hooks':['three evidence-dependent endings']}
 ],
 'narrative_contract':'Existing quest events stay save-compatible. Finale is not implemented in this release.'}

assets={'version':'1.23.0','qa_policy':'PROTOTYPE_UNTIL_6_CLIPS_AND_GOLDEN_SCENE','rigs':[
 {'id':name,'model_path':f'character/studio/output/{name}.glb','atlas_path':f'character/studio/output/{name}.webp',
  'animation_clips':['idle','walk','run'],'directions':8,'rig_bones':17,
  'art_profile_id':'GMZH_ART_RULES_V1','camera_profile_id':'GMZH_ORTHO_60_V1',
  'qa_status':'PROTOTYPE_PENDING_GOLDEN_SCENE','canonical_status':'C' if name in ('gon','killua','kurapika','leorio') else 'F'}
 for name in ['gon','killua','kurapika','leorio','resident','courier','walker','stretcher']],
 'note':'Character sprites and GLB are preexisting V1.22 assets; no claim of new Blizzard, Blender validation or full six-clip compliance.'}

for name, obj in [('world-v1.23.json',world),('experience-guidelines-v1.23.json',principles),('story-acts-v1.23.json',story),('character-asset-register-v1.23.json',assets)]:
 (ROOT/'data'/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
 print(name)
