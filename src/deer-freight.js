// The two follow-up leads verify different freight records at Birch Station.
const freightDesk=xy(875,650);
const freightPlaces={witness:xy(861,651),rescue:xy(868,656)};
const freightActions={
 desk:'核对货签',stub:'检查过秤副联',wax:'查看青蜡',market:'出示芦纹货签',
 shore:'解开回库笼',untying:'停止解笼'
};
const amberTrader=people.find(p=>p.name==='小贩'&&p.x>1000);
const freightDestinations={
 witness:{
   point:xy(1062,493),name:'琥珀市集',title:'买家的收货凭单',item:'物证 · 芦行收货凭单',
   hint:'去琥珀市集，向小贩出示芦纹货签。',
   report:'小贩按货号翻出凭单。买方盖的是「芦行」商号，活货昨夜已改由船运。这张凭单记着商号和换船的泊位。'
 },
 rescue:{
   point:xy(1259,559),name:'星砂湾',title:'回库笼里的压模',item:'物证 · 双裂蜡印压模',
   hint:'到星砂湾找回库笼。用「绝」避开会感知念的封绳。',
   report:'你取下双裂蜡印的压模，封绳也不再发鸣。压模能证明货签被伪造，笼子上没有买家的名字。'
 }
};
const freightOptions=[
 {id:'rush',title:'临时改签',mark:'芦纹 · 记为空车',reason:'这张只有芦纹和空车记录。'},
 {id:'flour',title:'磨坊麦货',mark:'青蜡 · 一道裂纹',reason:'这张青蜡只有一道裂纹。'},
 {id:'return',title:'旧笼回库',mark:'青蜡 · 两道裂纹',reason:'这张回库签用了双裂青蜡。'}
];
const freightLeads={
 witness:{
   answer:'rush',
   search:'查驿站东侧卸货台的过秤副联。',
   clue:'同一张芦纹签写着空车，过秤副联却多记一副锁笼。',
   note:'副联的重量来自加上的锁笼。空车记录是遮掩，赶车人从北路去了琥珀市集。',
   filed:'已查出载鹿的车开往琥珀市集。'
 },
 rescue:{
   answer:'return',
   search:'去卸货台南边，用「凝」查看旧笼旁的青蜡。',
   clue:'念退开后，青蜡上露出两道裂纹，和鹿颈上的蜡印相同。',
   note:'双裂青蜡把旧笼和那枚铜铃连了起来。回库签的收货地在星砂湾。',
   filed:'已查出空念笼会被送往星砂湾。'
 }
};
const newFreight = () => ({clue:false,filed:false,confirmed:false});

function restoreFreight(data,available){
 const clue=available&&data?.clue===true;
 const filed=clue&&data.filed===true;
 return {clue,filed,confirmed:filed&&data.confirmed===true}
}
function currentFreightLead(){
 const story=P.deerCase;
 if(story?.phase==='closed'&&story.revisited)return freightLeads[story.ending];
 return null
}
function currentFreightDestination(){
 if(currentFreightLead()&&P.deerCase.freight.filed)return freightDestinations[P.deerCase.ending];
 return null
}
function trackFreight(){
 const lead=currentFreightLead(),state=P.deerCase?.freight;
 if(!lead||state.confirmed)return;
 const destination=currentFreightDestination();
 if(destination){travel(destination.point,destination.name);return}
 const point=state.clue?freightDesk:freightPlaces[P.deerCase.ending];
 travel(point,state.clue?'核对货签':'白桦驿站 · 卸货台')
}
function freightAction(){
 if(!currentFreightLead())return '';
 const {ending,freight}=P.deerCase;
 if(freight.filed){
   if(ending==='witness'&&distance(P,amberTrader)<7.5)return 'market';
   if(ending==='rescue'&&distance(P,freightDestinations.rescue.point)<5){
     return A.freightOpen>0?'untying':'shore'
   }
 }
 if(distance(P,freightDesk)<4.5)return 'desk';
 if(distance(P,freightPlaces[ending])<4.5)return ending==='witness'?'stub':'wax';
 return ''
}
function recordFreightClue(){
 const state=P.deerCase.freight,lead=currentFreightLead();
 if(!state.clue){state.clue=true;sound('find')}
 cancel();say(P.deerCase.ending==='witness'?'过秤副联':'青蜡的念痕',lead.clue)
}
function scanFreight(){
 if(!currentFreightLead()||P.deerCase.ending!=='rescue'||distance(P,freightPlaces.rescue)>=7)return false;
 recordFreightClue();return true
}
function interactFreight(){
 const action=freightAction();
 if(!action)return false;
 const lead=currentFreightLead(),state=P.deerCase.freight;
 if(action==='market'||action==='shore'&&state.confirmed){
   confirmFreightDestination()
 }else if(action==='untying'){
   A.freightOpen=0;tell('你松开了封绳。')
 }else if(action==='shore'){
   if(!A.quiet)tell('封绳在感知你的气息。用「绝」后再动。');
   else{cancel();A.freightOpen=1.6;tell('保持「绝」，慢慢解开封绳。',1.6)}
 }else if(action==='desk'){
   cancel();
   if(state.filed)say('货签已核验',lead.note);
   else if(!state.clue)say('三张货签','卸货台还留着可供比对的证据。'+lead.search);
   else{A.freightHint='';openMenu('freight')}
 }else if(action==='stub')recordFreightClue();
 else if(state.clue)say('青蜡的念痕',lead.clue);
 else tell('封蜡上的纹路被念遮住了。靠近用「凝」。');
 return true
}
function confirmFreightDestination(){
 const {title,report,item}=currentFreightDestination(),state=P.deerCase.freight;
 const first=!state.confirmed;
 if(first){state.confirmed=true;sound('find');effect('loot',P,1.3)}
 cancel();say(title,report,first?item:'')
}
function updateFreight(dt){
 if(!A.freightOpen)return;
 if(!A.quiet||distance(P,freightDestinations.rescue.point)>=5||A.enemy){
   A.freightOpen=0;tell('封绳又收紧了。收敛气息后可以再试。');return
 }
 A.freightOpen=max(0,A.freightOpen-dt);
 if(!A.freightOpen)confirmFreightDestination()
}
function fileFreight(id){
 const lead=currentFreightLead(),state=P.deerCase?.freight;
 if(A.menu!=='freight'||!lead||!state.clue||state.filed||distance(P,freightDesk)>=4.5)return;
 if(id!==lead.answer){
   const option=freightOptions.find(entry=>entry.id===id);
   if(option)A.freightHint=option.reason+' 再对照刚找到的证据。';
   return
 }
 state.filed=true;sound('find');
 say('货签已核验',lead.note)
}
