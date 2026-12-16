import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../game/engine.mjs';

import {route,plans,finish,before} from './fixtures.mjs';

test('数学前置决定解锁，而不是年级入口或相邻编号',()=>{
  let s=engine.createState();
  assert.equal(engine.isUnlocked(s,12),false,'比必须先有分数实验');
  assert.equal(engine.isUnlocked(s,11),false,'体积必须先有面积实验');
  assert.equal(engine.isUnlocked(s,8),true,'面积有独立的发现入口');
  s=finish(s,0);
  assert.equal(engine.isUnlocked(s,3),true,'整数搭配迁移到小数采购');
  assert.equal(engine.isUnlocked(s,12),false);
});

test('从几何或方向入口出发，下一站沿本支知识联系而不是拉回全局第一关',()=>{
  let geometry=finish(engine.createState(),8);
  assert.equal(engine.transition(geometry,'next').level,11);
  geometry=finish(geometry,11);
  assert.equal(engine.transition(geometry,'next').level,9,'先补上分水缺少的引水通道，不跳回无关的装船');
  let direction=finish(engine.createState(),1);
  assert.equal(engine.transition(direction,'next').level,15);
});

test('单次成功只是初次实验，必须完成变式才部署水仓并解锁分水',()=>{
  let s=engine.transition(before(11),'visit-11');
  s=engine.transition({...s,values:plans[11][0]},'check');
  assert.equal(s.solved,true);
  assert.equal(s.completed.includes(11),false);
  assert.equal(s.records[11].length,1);
  s=engine.transition(s,'next');
  assert.equal(s.level,11);
  assert.equal(s.stage,1);
  assert.equal(engine.evaluate(11,plans[11][0],s).won,false,'旧方案占地过大，不能照搬');
});

test('真实跨关水量：24m³水仓→余水10m³→配方金液6m³→恢复12块→190元资助',()=>{
  let s=before(10);
  assert.equal(s.completed.includes(11),true);
  s=finish(s,10);
  s=engine.transition(s,'visit-12');
  s=engine.transition({...s,values:plans[12][0]},'check');
  s=engine.transition(s,'next');
  assert.equal(engine.evaluate(12,{a:6,b:9},s).won,false,'旧版15升答案不能无视实际余水');
  assert.equal(engine.evaluate(12,{a:4,b:6},s).won,true);
  s=engine.transition({...s,values:plans[12][1]},'check');
  s=finish(s,14);
  s=engine.transition(s,'visit-16');
  assert.equal(engine.evaluate(16,{shop:1,quantity:3},s).metrics.budget,190);
});

test('上游玩家选择确实改变下游条件，不只是换一段旁白',()=>{
  let s=finish(engine.createState(),0,[{a:0,b:5}]); // 5箱=180kg
  s=engine.transition(s,'visit-3');
  assert.equal(engine.evaluate(3,{plants:4,stones:5},s).won,false,'只有8个空位');
  assert.equal(engine.evaluate(3,{plants:5,stones:3},s).won,true);
  s=engine.transition({...s,values:{plants:5,stones:3}},'check');
  s=engine.transition(s,'visit-6');
  s=engine.transition({...s,values:plans[6][0]},'check');s=engine.transition(s,'next');
  assert.equal(engine.evaluate(6,{rolls:4,pieces:12},s).won,false);
  assert.equal(engine.evaluate(6,{rolls:5,pieces:15},s).won,true);
});

test('折扣迁移要求比较整单：扩单后最省钱的店会改变',()=>{
  let s=engine.transition(before(16),'visit-16');
  s=engine.transition({...s,values:plans[16][0]},'check');s=engine.transition(s,'next');
  assert.equal(engine.evaluate(16,{shop:1,quantity:5},s).won,false,'预算内但不是最低整单费用');
  assert.equal(engine.evaluate(16,{shop:0,quantity:5},s).won,true);
});

test('终点汇合面积与体积：同底不同高的圆锥不能照搬三桶结论',()=>{
  let s=engine.transition(before(17),'visit-17');
  s=engine.transition({...s,values:plans[17][0]},'check');s=engine.transition(s,'next');
  assert.equal(engine.evaluate(17,plans[17][0],s).won,false);
  assert.equal(engine.evaluate(17,plans[17][1],s).won,true);
});

test('28次实验后才完成18站；提示只留下使用记录，不修改方案或代替验证',()=>{
  let s=engine.createState();
  for(const i of route)s=finish(s,i);
  assert.equal(s.records.flat().length,28);
  assert.equal(s.completed.length,18);
  assert.equal(s.screen,'complete');
  let trial=engine.transition(engine.createState(),'start');
  const original=structuredClone(trial.values);
  for(let k=0;k<4;k++)trial=engine.transition(trial,'hint');
  assert.deepEqual(trial.values,original);
  trial=engine.transition({...trial,values:plans[0][0]},'check');
  assert.equal(trial.records[0][0].hints,3);
  assert.equal(trial.records[0][0].values.a,3);
});

test('重玩不暗改已部署设施；重置本轮不清除先前实验',()=>{
  let s=before(10);
  s=engine.transition(s,'visit-11');
  s=engine.transition({...s,values:{length:2,width:4,height:3}},'check');
  s=engine.transition(s,'next');
  s=engine.transition({...s,values:{length:6,width:1,height:4}},'check');
  assert.deepEqual(s.records[11][1].values,{length:3,width:2,height:4});
  s=engine.transition(s,'visit-10');
  s=engine.transition({...s,values:plans[10][0]},'check');
  s=engine.transition(s,'next');s=engine.transition(s,'retry');
  assert.equal(s.stage,1);assert.equal(s.records[10].length,1);
});

test('新版存档验证实验事实、依赖和当前轮；旧版只保留历史，不伪造迁移完成',()=>{
  let s=before(10);s=engine.transition(s,'visit-10');
  s=engine.transition({...s,values:plans[10][0]},'check');s=engine.transition(s,'next');
  assert.deepEqual(engine.restoreSave(JSON.parse(JSON.stringify(s))),s);
  for(const mutate of [
    x=>x.records[11][1].values.height=2,
    x=>x.records[8]=[],
    x=>x.stage=99,
    x=>x.completed.push(12),
    x=>x.records[10][0].hints=4
  ]){const bad=structuredClone(s);mutate(bad);assert.equal(engine.restoreSave(bad),null);}
  const old={version:1,seed:7,screen:'playing',level:12,values:{a:6,b:9},completed:[0,3,6,12],attempts:Array(18).fill(1),history:[],solved:true,paused:false,hintTier:0,ticks:1,feedback:null};
  const migrated=engine.restoreSave(old);
  assert.equal(migrated.version,2);
  assert.deepEqual(migrated.legacyCompleted,[0,3,6,12]);
  assert.deepEqual(migrated.completed,[]);
  assert.equal(engine.isUnlocked(migrated,12),false);
});
