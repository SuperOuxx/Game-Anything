import {replay,snapshot} from './expedition.mjs';
import {renderModel} from './ui.mjs';

// Keep the active range element in place during a drag. Replacing it would lose
// pointer capture. The state machine receives just one event on release.
export function previewSlider(root,state,input){
  const name=input.dataset.labSlider;
  const p=snapshot(state);
  const {t,w,c}=p;
  const canvas=root.querySelector('.lab-canvas');
  if(name==='go'){
    p.v=replay(t,c,w.events,Number(input.value));
    canvas.innerHTML=renderModel(p,Number(input.value)!==w.cursor);
    input.closest('details').querySelector('summary').textContent=`回看步骤 · 第 ${input.value} / ${w.events.length} 步`;
  }else{
    const op=`${name}-${input.value}`;
    if(!t.model.moves(p.v,c).includes(op))return;
    t.model.act(p.v,op,c);
    const temp=document.createElement('template');
    temp.innerHTML=renderModel(p);
    const copy=temp.content.querySelector(`[data-lab-slider="${name}"]`);
    const readout=input.closest('label').querySelector('b');
    const text=copy?.closest('label').querySelector('b')?.textContent;
    if(readout&&text){
      readout.textContent=text;
      input.setAttribute('aria-valuetext',text);
    }
    const strip=input.closest('.schedule-line');
    if(strip)strip.style.setProperty('--start',input.value);
    for(const selector of ['.river','.vessel-image','.field-puzzle','.packs']){
      const fresh=temp.content.querySelector(selector);
      if(fresh)canvas.querySelector(selector)?.replaceWith(fresh);
    }
    const sail=canvas.querySelector('[data-ui="sail"]');
    if(sail)sail.textContent=p.v.tick===12?'从头试航':'自动试航';
  }
  root.querySelector('.lab-facts').textContent=t.model.facts(p.v,c);
}

export function bindPieceDrag(root,apply){
  let drag=null;
  // The drawing is replaced on pointerup. End native gesture handling here
  // so that a swipe never swallows the next tap (for example, Undo).
  root.addEventListener('touchstart',e=>{
    if(e.cancelable && e.target.closest('[data-movable]'))e.preventDefault();
  },{passive:false});
  root.addEventListener('pointerdown',e=>{
    const piece=e.target.closest('[data-movable]');
    if(!piece||root.dataset.paused==='true'||!e.isPrimary||e.button!==0)return;
    if(e.pointerType==='mouse')e.preventDefault();
    piece.setPointerCapture(e.pointerId);
    drag={piece,id:e.pointerId,x:e.clientX,y:e.clientY,unit:piece.getScreenCTM().a*Number(piece.dataset.grid)};
  });
  root.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const {piece,unit,x,y}=drag;
    const grid=Number(piece.dataset.grid);
    const xx=Number(piece.dataset.x),yy=Number(piece.dataset.y);
    drag.left=Math.max(0,Math.min(Number(piece.dataset.maxX),Math.round(xx+(e.clientX-x)/unit)));
    drag.top=Math.max(0,Math.min(4,Math.round(yy+(e.clientY-y)/unit)));
    piece.setAttribute('transform',`translate(${(drag.left-xx)*grid},${(drag.top-yy)*grid})`);
  });
  root.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const {left,top,piece}=drag;
    drag=null;
    if(piece.isConnected&&left!==undefined&&root.dataset.paused!=='true')apply(`lab-place-${left}-${top}`);
  });
  root.addEventListener('pointercancel',e=>{
    if(drag?.id===e.pointerId){drag.piece.removeAttribute('transform');drag=null;}
  });
}
