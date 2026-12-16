import test from 'node:test';
import assert from 'node:assert/strict';
import { levels } from '../game/levels.mjs';
import { resolveLevel, nodes, roundCount } from '../game/journey.mjs';
import { createState, transition, evaluate, legalActions, restoreSave, validValues } from '../game/engine.mjs';
import { plans, route, before } from './fixtures.mjs';

for(const i of route)for(let stage=0;stage<plans[i].length;stage++)test(`站点${i+1}第${stage+1}轮：接受实际解、拒绝初始方案`,()=>{
  let s=transition(before(i),`visit-${i}`);
  if(stage){s=transition({...s,values:plans[i][0]},'check');s=transition(s,'next');}
  assert.equal(evaluate(i,plans[i][stage],s).won,true);
  assert.equal(evaluate(i,s.values,s).won,false);
  assert.equal(resolveLevel(i,s).hints.length,3);
  assert.ok(levels[i].source.book&&levels[i].source.pages);
});

test('数学边界：退化三角形、零拍、超分配、金额、圆柱与圆锥',()=>{
  assert.equal(evaluate(4,{base:6,left:3,right:3}).won,false);
  assert.equal(evaluate(9,{time:0}).won,false);
  assert.equal(evaluate(10,{a:8,b:8}).won,false);
  assert.equal(evaluate(3,{plants:4,stones:5}).metrics.cost,10);
  assert.equal(evaluate(13,{radius:2}).won,false);
  assert.equal(evaluate(17,{radius:2,height:4,pours:1}).won,false);
});

test('撤销、提示上限、暂停、确定性与非法动作防御',()=>{
  let a=transition(createState(12),'start'),b=structuredClone(a);
  for(const id of ['a-plus','b-plus','check','hint','wait','undo']){
    a=transition(a,id);b=transition(b,id);assert.deepEqual(a,b);
    assert.equal(legalActions(a).filter(x=>x.idle).length,1);
  }
  assert.equal(a.values.b,0);
  for(let i=0;i<8;i++)a=transition(a,'hint');assert.equal(a.hintTier,3);
  a=transition(a,'pause');
  for(const id of ['a-plus','check','hint','wait','visit-8','bad-action'])assert.deepEqual(transition(a,id),a);
  assert.deepEqual(transition(createState(),'wait'),createState());
  assert.equal(evaluate(0,{a:-1,b:6}).won,false);
  assert.equal(evaluate(0,{a:NaN,b:5}).won,false);
  assert.equal(evaluate(0,{a:3,b:3,extra:1}).won,false);
});

test('存档恢复不接受损坏、伪造值域或异常历史',()=>{
  const s=transition(transition(createState(5),'start'),'a-plus');
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(s))),s);
  for(const bad of [null,{},'bad',{...s,level:99},{...s,values:{a:Infinity,b:0}},
    {...s,completed:[99]},{...s,version:0},{...s,hintTier:4},{...s,history:[{a:1.5,b:1}]},
    {...s,attempts:Array(18).fill(-1)},{...s,legacyCompleted:[0,0]},{...s,screen:'complete'}])assert.equal(restoreSave(bad),null);
});

test('知识图可拓扑到达全部站点；没有将资源门槛隐藏为相邻编号解锁',()=>{
  const seen=new Set();
  for(const i of route){assert.ok(nodes[i].requires.every(p=>seen.has(p)));seen.add(i);}
  assert.equal(seen.size,18);
  assert.equal(route.reduce((n,i)=>n+roundCount(i),0),28);
});

test('全部数值轮次穷举合法值域，用独立公式交叉验证（含变式）',()=>{
  let cases=0;
  const predicates={
    0:[v=>24*v.a+36*v.b===180&&v.a+v.b<=6],
    1:[v=>v.angle===90+45],
    2:[v=>v.assemble>=v.soak+6&&v.assemble>=v.saw+4&&v.assemble+3<=9],
    3:[v=>v.plants>=4&&v.plants+v.stones===9&&150*v.plants+80*v.stones<=1000],
    4:[v=>v.base>=5&&v.base+v.left+v.right===12&&Math.max(v.base,v.left,v.right)*2<12],
    6:[v=>v.pieces===9&&v.rolls*24===v.pieces*8,v=>v.pieces===12&&v.rolls*24===v.pieces*8],
    7:[v=>v.mass===(17-2)/3,v=>v.mass===(11-3)/2],
    8:[v=>6*v.height===24&&v.shift>=1&&v.shift<=3,v=>6*v.height===24&&v.shift>=1&&v.shift<=3&&v.shift!==2],
    9:[v=>v.time>0&&v.time<=12&&[4,6].every(n=>v.time/n===Math.floor(v.time/n))],
    10:[v=>v.a/12===1/3&&v.b/12===1/4,v=>v.a/24===1/3&&v.b/24===1/4],
    11:[v=>v.length*v.width*v.height===24&&v.length*v.width<=8&&v.height<=3,v=>v.length*v.width*v.height===24&&v.length*v.width<=6&&v.height<=4],
    12:[v=>v.a>0&&v.a/v.b===2/3&&v.a+v.b===5,v=>v.a>0&&v.a/v.b===2/3&&v.a+v.b===10],
    13:[v=>628*v.radius<=2512&&314*v.radius**2>=5024,v=>628*v.radius<=1256&&314*v.radius**2>=1256],
    15:[v=>v.up+v.down<=5&&3*v.up-2*v.down===2-(-3)],
    16:[v=>v.quantity===3&&v.shop===1,v=>v.quantity===5&&v.shop===0],
    17:[v=>v.radius===4*50/100&&v.height===8*50/100&&v.pours===3,v=>v.radius===4*50/100&&v.height===8*50/100&&v.pours===6]
  };
  for(const i of route){
    if(!predicates[i])continue;
    let s=transition(before(i),`visit-${i}`);
    for(let stage=0;stage<predicates[i].length;stage++){
      const l=resolveLevel(i,s);
      function enumerate(k,v){
        if(k===l.fields.length){assert.equal(evaluate(i,v,s).won,predicates[i][stage](v),`${i}/${stage} ${JSON.stringify(v)}`);cases++;return;}
        const f=l.fields[k];for(let n=f.min;n<=f.max;n+=f.step)enumerate(k+1,{...v,[f.key]:n});
      }
      enumerate(0,{});
      if(stage+1<predicates[i].length){s=transition({...s,values:plans[i][stage]},'check');s=transition(s,'next');}
    }
  }
  assert.ok(cases>4000);console.log(`独立规则交叉验证：${cases}个数值方案`);
});

test('两种土地整体都按相同百分比验证，而非固定点亮十二格',()=>{
  let s=transition(before(14),'visit-14');
  for(let stage=0;stage<2;stage++){
    const count=stage?20:10;
    for(let filled=0;filled<=count;filled++){
      const tiles=Array.from({length:count},(_,i)=>+(i<filled));
      assert.equal(evaluate(14,{tiles},s).won,filled===(stage?12:6));
    }
    assert.equal(validValues(14,{tiles:Array(count+1).fill(0)},s),false);
    if(!stage){s=transition({...s,values:plans[14][0]},'check');s=transition(s,'next');}
  }
});
