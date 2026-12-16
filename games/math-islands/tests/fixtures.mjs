import assert from 'node:assert/strict';
import * as engine from '../game/engine.mjs';

// Literal, hand-checked plans. Completing these goes through the real state machine.
export const route = [0,3,6,7,5,8,11,9,10,12,14,16,1,15,4,2,13,17];
export const plans = {
  0:[{a:3,b:3}], 1:[{angle:135}], 2:[{soak:0,saw:0,assemble:6}],
  3:[{plants:4,stones:5}], 4:[{base:5,left:3,right:4}],
  5:[{tiles:[1,0,0,1,1,1,0,1,1,0]}],
  6:[{rolls:3,pieces:9},{rolls:4,pieces:12}],
  7:[{mass:5},{mass:4}], 8:[{height:4,shift:2},{height:4,shift:1}],
  9:[{time:12}], 10:[{a:4,b:3},{a:8,b:6}],
  11:[{length:4,width:2,height:3},{length:3,width:2,height:4}],
  12:[{a:2,b:3},{a:4,b:6}], 13:[{radius:4},{radius:2}],
  14:[{tiles:Array.from({length:10},(_,i)=>+(i<6))},{tiles:Array.from({length:20},(_,i)=>+(i<12))}],
  15:[{up:3,down:2}], 16:[{shop:1,quantity:3},{shop:0,quantity:5}],
  17:[{radius:2,height:4,pours:3},{radius:2,height:4,pours:6}]
};

export function finish(s,i,choices=plans[i]) {
  s=engine.transition(s,`visit-${i}`);
  assert.equal(s.level,i,`station ${i} must be accessible`);
  for(let round=0;round<choices.length;round++) {
    assert.equal(s.stage,round);
    s=engine.transition({...s,values:structuredClone(choices[round])},'check');
    assert.equal(s.solved,true,`station ${i} round ${round}`);
    if(round<choices.length-1)s=engine.transition(s,'next');
  }
  return s;
}
export function before(target) {
  let s=engine.createState(7);
  for(const i of route) { if(i===target)return s; s=finish(s,i); }
  throw Error('unknown station');
}

