// Tide Isle 1.23: data-driven, save-compatible field investigation.
// This is a side system: it never changes the original story quest state machines.
// The build replaces this JSON marker once; tests load the exact same file.
const WORLD_DATA=/*WORLD_DATA*/null;
const worldRegions=WORLD_DATA.regions;
const worldSurveys=WORLD_DATA.observations;
const worldFactions=WORLD_DATA.factions;
const worldReports=WORLD_DATA.reports;
const worldClock=WORLD_DATA.clock;
const worldSurveyById=Object.fromEntries(worldSurveys.map(s=>[s.id,s]));
const worldRegionById=Object.fromEntries(worldRegions.map(r=>[r.id,r]));
const worldFactionById=Object.fromEntries(worldFactions.map(f=>[f.id,f]));
const worldReportById=Object.fromEntries(worldReports.map(r=>[r.id,r]));
const worldModes={none:'观察',gyo:'凝',zetsu:'绝'};

function newWorldLog(){
 return {version:1,elapsed:worldClock.start_elapsed_seconds,
  visited:[],observed:[],report:null,
  reputation:Object.fromEntries(worldFactions.map(f=>[f.id,f.initial_trust]))};
}
function restoreWorldLog(raw){
 const out=newWorldLog();
 if(!raw||typeof raw!=='object'||raw.version!==1)return out;
 const validRegion=new Set(worldRegions.map(r=>r.id)),validSurvey=new Set(worldSurveys.map(s=>s.id));
 if(Number.isFinite(raw.elapsed))out.elapsed=Math.max(0,Math.min(raw.elapsed,60*60*24*365));
 if(Array.isArray(raw.visited))out.visited=[...new Set(raw.visited.filter(id=>validRegion.has(id)))];
 if(Array.isArray(raw.observed))out.observed=[...new Set(raw.observed.filter(id=>validSurvey.has(id)))];
 if(raw.report&&worldReportById[raw.report]&&out.observed.length>=worldReportById[raw.report].requires_observations)
  out.report=raw.report;
 if(raw.reputation&&typeof raw.reputation==='object')for(const f of worldFactions){
  const score=raw.reputation[f.id];
  if(Number.isFinite(score))out.reputation[f.id]=Math.max(0,Math.min(100,Math.round(score)));
 }
 return out;
}
function worldRegionAt(x,y){
 // The island world remains in original WU. Region anchors are for discovery only;
 // no fake canon coordinates or hidden world teleports are introduced here.
 let nearest=worldRegions[0],best=Infinity;
 for(const r of worldRegions){const d=(r.anchor.x-x)**2+(r.anchor.y-y)**2;
  if(d<best){best=d;nearest=r}}
 return nearest;
}
function worldNow(log){
 const sec=log.elapsed,cycle=worldClock.day_length_seconds;
 const fraction=((sec%cycle)+cycle)%cycle/cycle;
 const h=Math.floor(fraction*24),m=Math.floor((fraction*24-h)*60);
 const phase=h<5||h>=21?'深夜':h<11?'清晨':h<17?'正午':'黄昏';
 const tidePhase=Math.floor((fraction*4+.5)%4);
 return {day:Math.floor(sec/cycle)+1,time:`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`,
  phase,tide:worldClock.tide_phases[tidePhase],fraction};
}
function worldWeather(log,region){
 // Deterministic: replaying a save yields the same weather, without dependence on Math.random.
 const chunk=Math.floor(log.elapsed/(worldClock.day_length_seconds/4));
 const signature=(chunk*7+(region.weather_bias||0)*3+region.id.charCodeAt(0)+5)%11;
 const weather=signature<6?'晴朗':signature<9?'海雾':'阵雨';
 return weather;
}
function worldCondition(){
 const r=worldRegionAt(P.x,P.y),now=worldNow(P.world);
 return {region:r,...now,weather:worldWeather(P.world,r)};
}
function worldNearbySurvey(pos=P){
 let best=null,d=Infinity;
 for(const s of worldSurveys){
  if(P.world.observed.includes(s.id))continue;
  const dist=Math.hypot(pos.x-s.point.x,pos.y-s.point.y);
  if(dist<=s.radius&&dist<d){best=s;d=dist}
 }
 return best;
}
function worldRegionSurvey(regionId){
 const region=worldRegionById[regionId]||worldRegions[0];
 return region.survey_ids.map(id=>worldSurveyById[id]);
}
function worldNextSurvey(regionId){
 const byRegion=worldRegionSurvey(regionId);
 return byRegion.find(s=>!P.world.observed.includes(s.id))||byRegion[0];
}
function worldSurvey(id){
 if(A.drill||A.spar||A.enemy||A.down||A.result){tell('先退出演练或战斗，再记录野外调查');return false}
 const s=id?worldSurveyById[id]:worldNearbySurvey();
 if(!s){tell('附近没有未记录的观察点。按 U 查看调查档案。');return false}
 if(P.world.observed.includes(s.id)){tell('这条记录已经归档，可以在调查档案中回看。');return false}
 if(Math.hypot(P.x-s.point.x,P.y-s.point.y)>s.radius){tell('距离 '+s.title+' 太远，先前往观察点');return false}
 if(s.required_nen==='gyo'&&A.scan<=0){tell('先按 G 开启「凝」，再按 F 记录这处细节');return false}
 if(s.required_nen==='zetsu'&&!A.quiet){tell('先按 Z 维持「绝」，再按 F 观察');return false}
 P.world.observed.push(s.id);
 const region=worldRegionById[s.region_id];
 if(!P.world.visited.includes(region.id))P.world.visited.push(region.id);
 sound('find');effect('loot',s.point,1.6);
 tell('调查归档：'+s.title+'　'+P.world.observed.length+'/'+worldSurveys.length,3.2);
 saveGame();return true;
}
function worldReport(id){
 const report=worldReportById[id];
 if(!report)return false;
 if(P.world.report){tell('调查报告已提交；重大抉择不能重复领取奖励');return false}
 if(P.world.observed.length<report.requires_observations){tell('至少收集 '+report.requires_observations+' 条现场观察，才能提交报告');return false}
 // Every report must include direct observation and oral testimony; inference alone is insufficient.
 const observedTypes=P.world.observed.map(k=>worldSurveyById[k]?.evidence_type);
 if(!observedTypes.includes('fact')||!observedTypes.includes('testimony')){
  tell('报告需要至少一条实物证据和一条口述记录');return false;
 }
 P.world.report=report.id;
 for(const [key,delta] of Object.entries(report.changes)){
  P.world.reputation[key]=Math.min(100,Math.max(0,P.world.reputation[key]+delta));
 }
 sound('card');tell('已提交报告：'+report.title,3.6);saveGame();return true;
}
function worldTravel(id){
 const s=worldSurveyById[id];if(!s)return false;
 return travel(s.point,'调查：'+s.title);
}
function worldTick(dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 P.world.elapsed+=dt;
 const r=worldRegionAt(P.x,P.y);
 if(!P.world.visited.includes(r.id)){
  P.world.visited.push(r.id);
  if(!A.enemy&&!A.toast)tell('区域踏查：'+r.name,2.2);
  saveGame();
 }
}
function worldIntelStatus(){
 const now=worldCondition();return `${now.phase} ${now.time} · ${now.tide} · ${now.weather}`;
}
function worldFactionResponse(name,original){
 if(!P.world.report)return original;
 if(name.includes('澄')&&P.world.report==='port')return '港务收到你提交的实测记录，已安排再次核对灯号。旧案与眼前的补给工作仍需单独处理。';
 if(name.includes('守湖人')&&P.world.report==='wardens')return '林野守护者已经开始记录鹿群活动。即使判断相同，也不能把传言写成事实。';
 return original;
}
function worldAtmosphere(){
 // Subtle non-blocking weather tint. No fake collision or path effects.
 if(A.drill||A.spar)return;
 const cond=worldCondition();
 c.save();
 if(cond.phase==='深夜'){
  c.fillStyle='rgba(36,52,78,0.14)';c.fillRect(0,0,VW,VH);
 }else if(cond.phase==='黄昏'){
  c.fillStyle='rgba(227,162,107,0.052)';c.fillRect(0,0,VW,VH);
 }
 if(cond.weather==='海雾'){
  c.fillStyle='rgba(211,242,223,0.065)';c.fillRect(0,0,VW,VH);
  for(let i=0;i<3;i++){
   const y=(i*101+36+Math.sin(A.time*.31+i)*16)%VH;
   c.fillStyle='rgba(232,250,232,0.033)';c.fillRect(0,y,VW,17);
  }
 }else if(cond.weather==='阵雨'){
  c.strokeStyle='rgba(203,235,237,0.35)';c.lineWidth=1.2;c.beginPath();
  for(let i=0;i<38;i++){
   const x=((i*97+Math.floor(A.time*55))%(VW+52))-26;
   const y=((i*131+Math.floor(A.time*102))%(VH+70))-35;
   c.moveTo(x,y);c.lineTo(x-7,y+17);
  }
  c.stroke();
 }
 c.restore();
}
