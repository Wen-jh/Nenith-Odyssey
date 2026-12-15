/* Client-only comparison of approved numerical candidates, never changes acceptance data. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  function render(){
    const viewport=$('viewport').value, mode=$('mode').value;
    const entries=CAMERA_MATRIX.entries.filter(e=>e.viewport.join('x')===viewport);
    $('angles').replaceChildren();
    for(const e of entries){
      const fit=e[mode], warning=fit.adolescent_below_candidate_legibility;
      const card=document.createElement('article');card.className='angle';
      card.dataset.angle=String(e.elevation_deg);
      const adult=Math.min(98,fit.adult_px),teen=Math.min(98,fit.teen_px);
      card.innerHTML=`<div class="sub">ORTHOGRAPHIC / CANDIDATE</div><h2>${e.elevation_deg}°</h2>
        <div class="visual" aria-label="Relative adult and adolescent projected heights"><div class="human" style="height:${Math.max(2,adult)}px"></div><div class="human teen" style="height:${Math.max(2,teen)}px"></div></div>
        <div class="stats"><div class="stat"><span>Adult</span><b>${fit.adult_px} px</b></div>
        <div class="stat"><span>Adolescent</span><b>${fit.teen_px} px</b></div>
        <div class="stat"><span>Scale</span><b>${fit.pixels_per_meter} px/m</b></div></div>
        <div class="warn ${warning?'':'ok'}">${mode==='full_lot_fit'?(warning?'READABILITY ALERT':'No pixel-height alert'):
        `${warning?'READABILITY ALERT · ':''}Visible anchors: ${fit.visible_ground_anchors}/${fit.total_ground_anchors}`}</div>`;
      $('angles').append(card);
    }
    $('measure-title').textContent=`${viewport.replace('x',' × ')} / ${mode==='full_lot_fit'?'Full lot':'Follow hero'}`;
    $('detail').textContent=mode==='full_lot_fit'?
      'Camera scales to include the complete metric proxy lot inside a 24px margin. Small on-screen characters are a measurable risk, not yet a visual failure.' :
      'Camera retains the 62px/metre candidate scale and centers the adolescent foot at 50% width / 70% height. Distant anchors may intentionally leave view.';
    document.body.dataset.mode=mode;document.body.dataset.viewport=viewport;
  }
  $('mode').addEventListener('change',render);$('viewport').addEventListener('change',render);render();
})();
