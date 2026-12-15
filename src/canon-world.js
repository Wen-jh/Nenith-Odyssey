// Canon-first atlas: data reference only, separate from the playable fan-made Tide Isle sandbox.
// Source citations and place identifiers are authored in data/canon-world-v1.24.json.
// The build embeds data so the offline release does not require network access.
const CANON_DATA=/*CANON_DATA*/null;
const canonChapters=CANON_DATA.chapters;
const canonPlaces=CANON_DATA.locations;
const canonPlaceById=Object.fromEntries(canonPlaces.map(p=>[p.id,p]));
const canonSourceById=Object.fromEntries(CANON_DATA.source_register.map(s=>[s.id,s]));
function canonChapterAt(index){
 const n=canonChapters.length;
 return canonChapters[((index%n)+n)%n];
}
function canonChapterPlaces(index){
 return canonChapterAt(index).primary_location_ids.map(id=>canonPlaceById[id]).filter(Boolean);
}
function canonSourceNames(ids){
 return [...new Set(ids.map(id=>canonSourceById[id]?.publisher).filter(Boolean))].join(' / ');
}
function canonSceneReady(place){
 // No canonical physical scenes ship in the current release. Do not leak the old
 // Tide Isle map or original sidequests through an apparently official world link.
 return !!place&&place.id==='whale_island'&&place.scene_status==='PLAYABLE_CANON_ADAPTED'
   &&WHALE_DATA?.scene_id==='whale_island_departure_slice';
}
function canonTryEnter(placeId){
 const place=canonPlaceById[placeId];
 if(!place)return false;
 if(!canonSceneReady(place)){
  tell('「'+place.name+'」已收录原作资料，正式可探索场景仍在制作；当前地图是非原作测试区。',4.4);
  return false;
 }
 // Only the tested, scene-local Whale Island adapter can be entered.
 // All other canon geography stays informational until separately implemented.
 return whaleEnter();
}
function canonInfoStatus(place){
 return canonSceneReady(place)?'鲸鱼岛序章可玩 · 非官方地形布局':'原作资料 · 场景待制作';
}
