import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,restoreSave,transition} from '../game/engine.mjs';
import {challengeIds,mainChallenge,tasks} from '../game/labs/catalog.mjs';
import {available,labProgress,replay,snapshot} from '../game/labs/expedition.mjs';
import {hasTrail} from '../game/labs/routes.mjs';
import {boundary} from '../game/labs/garden.mjs';
import {
  chart,collision,convoy,fleets,flash,logValue,permits,possibleBlocks,radioOwners,
  safeTests,sailings,secretBlock,secretStock,stockPairs,testDepths,tidalPositions,tightRolls,
  transformLand,usablePermits,cheapestLand
} from '../game/labs/challenges.mjs';
import {actions,hardActions} from './lab-plans.mjs';

const seq=n=>Array.from({length:n},(_,i)=>i);
const c={seed:1,land:[...'11100111100111000011'].map(Number)};
function trial(id,ops=actions[id],config=c){
  const task=tasks[id];
  const v=replay(task,config,ops,ops.length,true);
  assert.ok(v,`${id} 非法步骤 ${ops.join(' ')}`);
  return {v,issue:task.model.issue(v,config)};
}
test('18 站都有进阶入口。新游戏可直接开始，一份不完整的交付不影响主线',()=>{
  assert.equal(challengeIds.length,8);
  assert.deepEqual([...challengeIds].sort(),Object.keys(hardActions).sort());
  assert.deepEqual(new Set(seq(18).map(mainChallenge)),new Set(challengeIds));
  for(const id of challengeIds){
    let s=createState();
    assert.ok(available(s,id));
    s=transition(s,'explore-'+id);
    for(const op of actions[id].slice(0,-1))s=transition(s,'lab-'+op);
    s=transition(s,'check');
    assert.ok(snapshot(s).issue,id);
    assert.equal(labProgress(s).challenges,0);
    s=transition(s,'lab-pin');
    s=transition(s,'lab-'+actions[id].at(-1));
    s=transition(s,'check');
    assert.ok(snapshot(s).solved,id);
    assert.equal(labProgress(s).challenges,1);
    assert.equal(labProgress(s).core,0);
    const bad=structuredClone(s);
    bad.exploration.work[id].proof.events.pop();
    assert.equal(restoreSave(bad),null);
    const resume=transition(restoreSave(s),'lab-exit');
    assert.equal(resume.screen,'title');
    assert.equal(resume.records.flat().length,0);
  }
});

test('五桥练习可逆切换，十桥正式图要走通且找出所有起点',()=>{
  const warm=['switch','dock-0','cross-0','cross-1','cross-2','cross-3','cross-4'];
  assert.match(trial('tour',warm).issue,/练习图已走通/);
  const route=trial('tour',actions.tour.slice(0,-2));
  assert.match(route.issue,/起点单/);
  assert.equal(route.v.base.length,10);
  assert.deepEqual(seq(7).filter(i=>hasTrail(route.v.base,i)),[0,1]);
  assert.ok(trial('tour',[...actions.tour,'origin-4']).issue);
  const restored=trial('tour',[...actions.tour,'switch','dock-0','cross-0','switch']);
  assert.equal(restored.issue,'');
  assert.deepEqual(restored.v.other.route,[0]);
});

test('闸桥在指定步数开放，独立搜索所有许可，合法的两份均要有完整路线',()=>{
  const solutions=permits.map((_,i)=>{
    const edges=chart(i),found=[];
    function walkFrom(port,path){
      if(path.length===11){if(path[3]===8)found.push(path);return;}
      for(const [k,pair] of edges.entries()){
        if(!path.includes(k)&&pair.includes(port))walkFrom(pair[0]===port?pair[1]:pair[0],[...path,k]);
      }
    }
    walkFrom(2,[]);
    return found;
  });
  assert.deepEqual(solutions.map(x=>x.length),[0,4,0,0,0,0,4,0]);
  assert.deepEqual(usablePermits,[1,6]);
  assert.match(trial('narrows',['cross-8']).v.message,/第 4 步/);
  assert.match(trial('narrows',actions.narrows.slice(0,13)).issue,/遗漏/);
  assert.ok(trial('narrows',[...actions.narrows,'permit-0','sign']).issue);
  for(const r of solutions[1])for(const q of solutions[6]){
    const stamp=(i,path)=>['permit-'+i,...path.map(k=>'cross-'+k),'sign'];
    assert.equal(trial('narrows',[...stamp(6,q),...stamp(1,r)]).issue,'');
  }
});

test('220 种观测三元组逐一遮去一拍，只有能可靠区分六台灯机的方案通过',()=>{
  const ok=[];
  for(let a=1;a<=10;a++)for(let b=a+1;b<=11;b++)for(let d=b+1;d<=12;d++){
    const beats=[a,b,d];
    const pairs=[[a,b],[a,d],[b,d]];
    const robust=pairs.every(([i,j])=>new Set(seq(6).map(m=>flash(m,i)*3+flash(m,j))).size===6);
    assert.equal(collision(beats)===null,robust);
    if(robust)ok.push(beats);
  }
  assert.deepEqual(ok,[[5,6,10],[5,10,11]]);
  const failed=trial('relay',['beat-1','beat-2','beat-3','scan']);
  assert.ok(failed.issue);
  assert.match(failed.v.message,/相同/);
  for(const seed of seq(6)){
    const answer=radioOwners({seed});
    for(const beats of ok)assert.equal(trial('relay',[
      ...beats.map(t=>'beat-'+t),'scan','ship0-'+answer[0],'ship1-'+answer[1]
    ],{seed}).issue,'');
  }
});

test('三卷总长虽然正好，单卷切法的最高利用率使三卷不可行',()=>{
  assert.deepEqual(tightRolls,[[0,2,0],[1,0,1],[2,1,0],[4,0,0]]);
  const lengths=tightRolls.map(([a,b,k])=>a*5+b*11+k*15);
  assert.equal(Math.max(...lengths),22);
  assert.ok(3*Math.max(...lengths)<72);
  const cut=actions.cutstock,trialStart=cut.indexOf('slot-5');
  assert.ok(trial('cutstock',cut.slice(0,trialStart)).issue);
  assert.match(trial('cutstock',['add-2','add-1']).v.message,/余绳不够/);
  const notMinimum=[...cut.slice(0,trialStart),'pop','slot-4','add-0',...cut.slice(trialStart)];
  assert.match(trial('cutstock',notMinimum).issue,/少买一卷/);
  const alternative=['add-2','slot-1','add-2','slot-2','add-1','add-1','slot-3','add-0','add-0','add-0','add-0'];
  assert.equal(trial('cutstock',[...alternative,...cut.slice(trialStart)]).issue,'');
});

test('只能补查一个字段时要求所有原单均可辨认，核查每一个可能的真实来源',()=>{
  assert.deepEqual(stockPairs,[[12,8],[12,9],[12,10],[15,7],[15,8],[15,9]]);
  assert.deepEqual(seq(4).map(i=>new Set(stockPairs.map(pair=>logValue(pair,i))).size),[5,6,2,3]);
  const prefix=actions.customs.slice(0,-2);
  for(const i of [0,2,3])assert.equal(trial('customs',[...prefix,'log-'+i]).v.locked,false);
  for(const seed of seq(6)){
    const index=stockPairs.indexOf(secretStock({seed}));
    assert.equal(trial('customs',[...prefix,'log-1','choose-'+index],{seed}).issue,'');
  }
});

test('四种车的联运合同同时验证全集、并列最低运费和删除后的签章对应',()=>{
  assert.deepEqual(fleets,[[2,4,3,1],[2,5,2,1],[3,2,3,2],[3,3,2,2],[4,1,2,3]]);
  assert.deepEqual(fleets.map(ns=>convoy(ns).cost),[129,131,129,131,131]);
  assert.ok(trial('dispatch',actions.dispatch.slice(0,-1)).issue);
  assert.ok(trial('dispatch',[...actions.dispatch,'sign-1']).issue);
  assert.ok(trial('dispatch',[...actions.dispatch,'remove-4']).issue);
  assert.deepEqual(trial('dispatch',[...actions.dispatch,'remove-1']).v.cheapest,[0,1]);
  assert.equal(trial('dispatch',[...actions.dispatch,'file']).v.rows.length,5);
});

test('分段水流按半拍独立推进所有班次，最早交接不一定最省航时',()=>{
  const expected=[];
  for(const a of seq(5))for(const b of seq(5)){
    let x=0,y=24;
    for(let i=0;i<=14;i++){
      const t=i/2;
      assert.deepEqual(tidalPositions(a,b,t),[x,y]);
      if(t%1===0&&x===y&&x>=10&&x<=16)expected.push([a,b,t,x]);
      const current=t<3?1:-1;
      if(t>=a)x=Math.min(24,x+(3+current)/2);
      if(t>=b)y=Math.max(0,y+(-3+current)/2);
    }
  }
  assert.deepEqual(expected,sailings);
  assert.deepEqual(sailings,[[0,0,4,14],[0,3,5,16],[1,1,5,12],[2,2,6,10],[2,4,7,12]]);
  assert.ok(trial('turntide',[...actions.turntide,'sign-0']).issue);
  assert.ok(trial('turntide',[...actions.turntide,'remove-2']).issue);
});

test('整册最优图和借墙单分别对照 125970 种布局，不遗漏旋转、平移、空洞或散点',()=>{
  const best=[Infinity,Infinity],all=[[],[]];
  for(let mask=0;mask<(1<<20);mask++){
    let n=0;
    for(let k=mask;k;k&=k-1)n++;
    if(n!==12)continue;
    const board=seq(20).map(i=>(mask>>i)&1);
    for(const wall of [0,1]){
      const cost=boundary(board,5,!!wall).length;
      if(cost<best[wall]){best[wall]=cost;all[wall]=[];}
      if(cost===best[wall])all[wall].push(board.join(''));
    }
  }
  assert.deepEqual(best,[14,10]);
  for(const wall of [0,1])assert.deepEqual(cheapestLand(!!wall).map(x=>x.join('')).sort(),all[wall].sort());
  assert.equal(transformLand(c.land,'north'),null);
  assert.ok(trial('reserve',[...actions.reserve,'sign-3']).issue);
  assert.ok(trial('reserve',[...actions.reserve,'remove-4']).issue);
});

test('相同旧水位允许不同底面积与浸没状态，必须找全安全且可区别的复测档',()=>{
  assert.deepEqual(possibleBlocks,[11,12,13,14,15]);
  assert.deepEqual(safeTests.map(i=>testDepths[i]),[3,6]);
  for(const seed of seq(5)){
    const id=secretBlock({seed});
    const ops=[...actions.soundings.slice(0,-1),'pick-'+id];
    assert.equal(trial('soundings',ops,{seed}).issue,'');
  }
  assert.match(trial('soundings',actions.soundings.slice(1,-1)).v.message,/候选测量块/);
  assert.match(trial('soundings',[...actions.soundings.slice(0,-2),'trial-5','sign','measure']).v.message,/溢水/);
});
