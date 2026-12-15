"""Apply deterministic 1.23 journal UI integration to V1.22 UI source."""
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'src/ui.js'
s=p.read_text(encoding='utf-8')
assert 'function worldFieldGuideMenu()' not in s
anchor='function modal(){'
insert='''
// The hunter journal distinguishes firsthand observations, statements and deductions.
// All buttons work in desktop browsers and simulated touch hit targets.
function worldFieldGuideMenu(){
 const {x,y,w,h}=modalFrame('猎人调查档案 · 区域探索',550,515,()=>openMenu('book'));
 const index=(A.worldPage+worldRegions.length)%worldRegions.length;
 const region=worldRegions[index],all=worldRegionSurvey(region.id);
 const narrow=h<415,selectedIndex=Math.min(A.worldSurveyStep||0,all.length-1);
 const selected=all[selectedIndex],now=worldCondition();
 const next=()=>{A.worldPage=(index+1)%worldRegions.length;A.worldSurveyStep=0;sound('menu')};
 const prev=()=>{A.worldPage=(index+worldRegions.length-1)%worldRegions.length;A.worldSurveyStep=0;sound('menu')};
 textButton('regionPrev','◀',x+14,y+65,46,33,prev,false,16);
 label(region.id+' · '+region.name,x+w/2,y+81,Math.min(17,w/21),sand,'center',800,serif);
 textButton('regionNext','▶',x+w-60,y+65,46,33,next,false,16);
 label('第 '+(index+1)+'/8 区 · '+(P.world.visited.includes(region.id)?'已踏足':'尚未到访'),x+18,y+118,12,muted,'left',500);
 label(now.phase+' '+now.time+' · '+now.tide+' · '+now.weather,x+w-17,y+118,12,muted,'right',500);
 if(!narrow){
   multiline(region.tone,x+18,y+149,w-36,13,19);
   label('观察资料 '+P.world.observed.length+'/'+worldSurveys.length+'　·　事实 / 口述 / 推论独立记载',x+18,y+179,12,sand,'left',500)
 }else{
   label('观察资料 '+P.world.observed.length+'/'+worldSurveys.length+'　·　现场调查',x+18,y+151,12,sand,'left',500)
 }
 const start=narrow?y+162:y+191,rowHeight=narrow?42:79,rowGap=narrow?5:10;
 all.forEach((s,i)=>{
   const done=P.world.observed.includes(s.id),active=i===selectedIndex;
   const top=start+i*(rowHeight+rowGap);
   panel(x+16,top,w-32,rowHeight,9,active?'#264f53':'#1b3f47',active?sand:'#567a72');
   label((done?'✓ ':'◇ ')+s.title,x+26,top+(narrow?15:21),narrow?13:15,done?'#a4e5ae':cream,'left',650);
   label(WORLD_DATA.evidence_semantics[s.evidence_type],x+w-26,top+(narrow?15:21),11,sand,'right',500);
   if(!narrow)multiline(done?s.finding:s.hint,x+26,top+42,w-52,12,17);
   hit('worldSurveyChoice'+i,s.title,x+16,top,w-32,rowHeight,()=>{A.worldSurveyStep=i;sound('menu')})
 });
 if(narrow)label(P.world.observed.includes(selected.id)?'已归档 '+selected.journal_tag:'条件：'+worldModes[selected.required_nen]+' · 到现场观察',x+18,y+h-114,12,cream,'left',500);
 const actionTop=y+h-100,bw=(w-42)/2;
 textButton('worldRoute','追踪观察点',x+14,actionTop,bw,36,()=>worldTravel(selected.id),true,13);
 textButton('worldSurvey','现场记录 F',x+28+bw,actionTop,bw,36,()=>worldSurvey(selected.id),false,13);
 textButton('worldReportOpen',P.world.report?'查看提交结果':'提交调查报告',x+14,y+h-55,bw,38,()=>openMenu('fieldReport'),false,13);
 textButton('worldBack','返回手记',x+28+bw,y+h-55,bw,38,()=>openMenu('book'),false,13);
}
function worldFieldReportMenu(){
 const {x,y,w,h}=modalFrame('调查报告 · 势力与后果',530,350,()=>openMenu('fieldGuide'));
 const seen=P.world.observed.length;
 const rep=P.world.reputation;
 const stat=worldFactions.map(f=>f.name+' '+rep[f.id]);
 label('现场观察 '+seen+'/'+worldSurveys.length+'　·　提交门槛至少 5 条，含事实和口述',x+17,y+82,13,sand,'left');
 multiline(stat.slice(0,3).join('　'),x+17,y+116,w-34,13,22);
 multiline(stat.slice(3).join('　'),x+17,y+153,w-34,13,22);
 if(P.world.report){
  const report=worldReportById[P.world.report];
  multiline('已提交：'+report.title+'。'+report.response,x+18,y+205,w-36,14,22);
  textButton('worldReturn','返回调查档案',x+16,y+h-57,w-32,39,()=>openMenu('fieldGuide'),true,14);
 }else{
  multiline('报告只能提交一次。提交港务或林野将改变双方信任。没有充分证据时，先去现场核对。',x+18,y+207,w-36,13,19);
  const bw=(w-47)/2;
  textButton('reportPort','交港务公所',x+15,y+h-58,bw,40,()=>worldReport('port'),true,13);
  textButton('reportWarden','交林野守护者',x+30+bw,y+h-58,bw,40,()=>worldReport('wardens'),false,13)
 }
}
'''
s=s.replace(anchor,insert+anchor,1)
s=s.replace(" if(A.menu==='map')return drawMap();", " if(A.menu==='map')return drawMap();\n if(A.menu==='fieldGuide')return worldFieldGuideMenu();\n if(A.menu==='fieldReport')return worldFieldReportMenu();",1)
s=s.replace("  textButton('openmap','查看全岛',x+18,y+h-58,(w-46)/2,41,()=>openMenu('map'));\n  textButton('resume','继续探索',x+w/2+5,y+h-58,(w-46)/2,41,closeMenu,true);return", "  const bw3=(w-50)/3;\n  textButton('worldOpen','调查档案 U',x+14,y+h-58,bw3,41,()=>openMenu('fieldGuide'),false,12);\n  textButton('openmap','查看全岛',x+24+bw3,y+h-58,bw3,41,()=>openMenu('map'),false,12);\n  textButton('resume','继续探索',x+34+2*bw3,y+h-58,bw3,41,closeMenu,true,12);return",1)
s=s.replace(" ['调查','R 对话　M 地图　I 手记']", " ['调查','R 对话　M 地图　I 手记　U 档案　F 记录']",1)
s=s.replace(' paintWorld();\n if(A.menu)modal();',' paintWorld();\n worldAtmosphere();\n if(A.menu)modal();',1)
s=s.replace("   label(sites[A.area].name,0,0,20,cream,'center',800,serif);sparkle(-66,0,5,sand);sparkle(66,0,5,sand);done()", "   label(sites[A.area].name,0,0,20,cream,'center',800,serif);sparkle(-66,0,5,sand);sparkle(66,0,5,sand);done();\n   label(worldIntelStatus(),VW/2,63,12,cream,'center',500)",1)
s=s.replace(" if(A.menu){\n  if(k==='enter'&&A.menu==='map')goFromMap();", " if(A.menu){\n  if(A.menu==='fieldGuide'){\n   if(k==='arrowright'||k==='d'){A.worldPage=(A.worldPage+1)%worldRegions.length;A.worldSurveyStep=0}\n   else if(k==='arrowleft'||k==='a'){A.worldPage=(A.worldPage+worldRegions.length-1)%worldRegions.length;A.worldSurveyStep=0}\n   else if(k==='1'||k==='2')A.worldSurveyStep=+k-1;\n   else if(k==='f'||k==='enter')worldSurvey(worldRegionSurvey(worldRegions[A.worldPage].id)[A.worldSurveyStep||0].id);\n   else if(k==='t')worldTravel(worldRegionSurvey(worldRegions[A.worldPage].id)[A.worldSurveyStep||0].id);\n   else if(k==='u'||k==='i')openMenu('book');\n   return\n  }\n  if(A.menu==='fieldReport'){if(k==='1')worldReport('port');else if(k==='2')worldReport('wardens');else if(k==='i'||k==='u')openMenu('fieldGuide');return}\n  if(k==='enter'&&A.menu==='map')goFromMap();",1)
s=s.replace(" else if(k==='i')openMenu('book');", " else if(k==='i')openMenu('book');\n else if(k==='u')openMenu('fieldGuide');\n else if(k==='f')worldSurvey();",1)
p.write_text(s,encoding='utf-8')
p=Path(__file__).resolve().parents[1]/'src/game.js'
s=p.read_text(encoding='utf-8').replace('quiet:false,worldPage:0,','quiet:false,worldPage:0,worldSurveyStep:0,')
p.write_text(s,encoding='utf-8')
