import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,mainRounds,mainSize,restoreSave,transition} from '../game/engine.mjs';
import {challengeIds,coreIds,extraIds,itinerary,stations,tasks,thinkingRoutes} from '../game/labs/catalog.mjs';
import {
  available,context,delivered,labProgress,preferred,proofValues,recommendation,snapshot
} from '../game/labs/expedition.mjs';
import {labJournal,labPage,renderModel} from '../game/labs/ui.mjs';
import {boundary,patrolCounts,thirdRoute} from '../game/labs/garden.mjs';
import {actions,patrolPlan,snips} from './lab-plans.mjs';
import {before,finish,plans,route} from './fixtures.mjs';

const act = (s,...ops) => ops.reduce((state,op) => {
  const next=transition(state,op);
  assert.notEqual(next,state,`不应拒绝 ${op}，所在场景 ${state.exploration.active}`);
  return next;
},s);
const visit = (s,key) => act(s,'explore-'+key);
const play = (s,ops) => act(s,...ops.map(op=>'lab-'+op));
function solve(s,key,ops=actions[key]) {
  s=key==='guest' ? act(s,'lab-pass') : visit(s,key);
  s=act(play(s,ops),'check');
  assert.ok(snapshot(s).solved,`${key} ${snapshot(s).issue}`);
  return s;
}
const restore = s => restoreSave(JSON.parse(JSON.stringify(s)));
const mainDone = () => route.reduce((s,i)=>finish(s,i),createState());

test('主线和来信分别计数，思维手册和活动入口不重复、不遗漏',()=>{
  assert.deepEqual([mainSize,mainRounds,stations.length,coreIds.length,extraIds.length],[18,28,8,24,12]);
  assert.deepEqual(stations.map(s=>s.number),[19,20,21,22,23,24,25,26]);
  assert.deepEqual([...itinerary].sort(),[...coreIds].sort());
  assert.deepEqual([...coreIds,...extraIds,...challengeIds,'guest'].sort(),Object.keys(actions).sort());
  assert.deepEqual(thinkingRoutes.flatMap(([,list])=>list).sort(),Object.keys(tasks).sort());
  const s=createState();
  for(const station of stations){
    const [first,second]=station.rounds;
    assert.ok(available(s,first));
    assert.equal(available(s,second),false);
    assert.equal(available(s,station.visit),false);
    assert.equal(tasks[second].before,first);
    assert.equal(tasks[station.visit].before,second);
  }
  assert.equal(available(s,'guest'),false);
  assert.equal(available(s,'tour-mine'),false);
  assert.equal(available(s,'constructor'),false);
  for(const t of Object.values(tasks)){
    assert.equal(t.hints.length,3,t.id);
    assert.ok(t.source && t.lesson && t.method && t.another,t.id);
  }
});

test('45 个场景从入口逐步操作，每一步存档复核，首次证据可重放，完成与手册一致',()=>{
  let s=createState();
  for(const [id,ops] of Object.entries(actions)){
    s=id==='guest' ? act(s,'lab-pass') : visit(s,id);
    const t=tasks[id];
    assert.equal(snapshot(s).key,id);
    assert.ok(t.model.issue(snapshot(s).v,context(s,id)),id+' 初始即过关');
    const untouched=labPage(s,'',false);
    assert.ok(!untouched.includes('class="other-method"')&&!untouched.includes('class="hint-item"'));
    for(const op of ops){
      s=play(s,[op]);
      const p=snapshot(s), recovered=restore(s);
      assert.ok(recovered,`${id} 存档不能还原 ${op}`);
      assert.deepEqual(snapshot(recovered).v,p.v);
      assert.doesNotMatch(renderModel(p),/NaN|undefined|Infinity/);
    }
    s=act(s,'check');
    const p=snapshot(s);
    assert.ok(p.solved,`${id} ${p.issue}`);
    assert.deepEqual(p.w.proof.events,ops);
    assert.deepEqual(proofValues(s,id),p.v);
    assert.ok(restore(s));
    assert.match(labPage(s,'',false),/看看另一种做法/);
    assert.equal(s.completed.length,0);
  }
  assert.deepEqual(labProgress(s),{stations:8,rounds:16,visits:8,core:24,extra:12,challenges:8,complete:true});
  assert.equal(recommendation(s),undefined);
  const journal=labJournal(s,{},String);
  assert.equal(journal.match(/class="journal-entry lab-record"/g).length,45);
  for(const id of Object.keys(tasks))assert.equal(journal.split(`data-ui="record-${id}"`).length,2);
  assert.equal(act(s,'lab-exit').screen,'title');
});

test('按推荐顺序经过 16 封站内信和 8 封回访即可完成核心，解锁委托无需整条主线',()=>{
  let s=createState();
  const seen=[];
  while(!labProgress(s).complete){
    const key=recommendation(s);
    assert.ok(available(s,key));
    seen.push(key);
    s=solve(s,key);
    assert.ok(seen.length<=24);
  }
  assert.deepEqual(seen,itinerary);
  assert.equal(labProgress(s).extra,0);
  assert.equal(s.records.flat().length,0);
  assert.equal(available(s,'patrol'),true);
  assert.equal(available(s,'patrol-mine'),false);
});

test('草稿、失败对照、撤销重做、从任一步分叉和刷新不改变主线现场',()=>{
  const main=act(createState(),'start','a-plus','hint');
  let s=visit(main,'tour');
  const empty=snapshot(s).v;
  s=act(s,'hint','hint','hint','lab-hints');
  assert.deepEqual(snapshot(s).v,empty);
  assert.equal(transition(s,'hint'),s);
  s=act(s,'lab-dock-1','lab-cross-0','lab-cross-0','check','lab-pin');
  const failed=snapshot(s);
  assert.ok(failed.issue);
  assert.deepEqual(failed.v.route,[0]);
  s=act(s,'undo','undo','lab-redo','pause');
  assert.equal(transition(s,'lab-cross-1'),s);
  s=act(s,'pause','lab-go-1','lab-cross-1');
  assert.equal(transition(s,'lab-redo'),s);
  assert.deepEqual(snapshot(s).v.route,[1]);
  s=visit(visit(s,'garage'),'tour');
  s=act(restore(s),'retry','lab-recall');
  assert.deepEqual(snapshot(s).v,failed.v);
  assert.equal(snapshot(s).w.hints,3);
  const back=act(s,'lab-exit');
  const {exploration,...first}=main;
  assert.deepEqual({...back,exploration:undefined},{...first,exploration:undefined});
  assert.deepEqual(exploration.work,{});
});

test('提示与工具有独立记录，重玩其他有效路线时第一次交付可复原',()=>{
  let s=act(visit(createState(),'tour'),'hint','lab-pin','lab-dock-1','undo');
  s=act(play(s,actions.tour),'check');
  const original=structuredClone(snapshot(s).w.proof);
  assert.deepEqual(original.tools,['对照图','回看步骤']);
  assert.equal(original.hints,1);
  s=act(s,'retry');
  assert.equal(snapshot(s).w.hints,0);
  s=act(play(s,['dock-1',...actions.tour.slice(1,11).reverse(),'origin-1','origin-0']),'check');
  assert.ok(snapshot(s).solved);
  assert.deepEqual(snapshot(s).w.proof,original);
  assert.deepEqual(snapshot(act(restore(s),'retry','lab-original')).v,proofValues(s,'tour'));
});

test('版本 2 的已有 28 轮和结局仍然可用，旧进度不会补发探索证据',()=>{
  const old=mainDone();
  delete old.exploration;
  const migrated=restore(old);
  assert.ok(migrated);
  assert.equal(migrated.screen,'complete');
  assert.equal(labProgress(migrated).core,0);
  const s=solve(migrated,'bank');
  const back=act(restore(s),'lab-exit');
  assert.equal(back.screen,'complete');
  assert.deepEqual(back.records,old.records);
  assert.deepEqual(back.values,old.values);
  assert.ok(delivered(back,'bank'));
  assert.equal(act(back,'retry','check').screen,'playing');
});

test('伪造通过标志、动作、前置、对照图、游标和来源都不能替代证据',()=>{
  let s=solve(solve(createState(),'tour'),'repair');
  s=act(s,'lab-pin');
  const corruptions=[
    x=>x.work.tour.proof.events.pop(),
    x=>x.work.tour.proof.events[0]='dock-99',
    x=>x.work.repair.proof.events=['dock-1','dock-2'],
    x=>x.work.repair.proof=null,
    x=>x.work.repair.tools.push('自动解答'),
    x=>x.work.repair.events.push('cross-999'),
    x=>x.work.repair.cursor++,
    x=>x.work.repair.pin.push('link-22'),
    x=>x.work.repair.hints=4,
    x=>x.work.repair.checks=-1,
    x=>x.work['tour-mine']=x.work.tour,
    x=>delete x.work.tour,
    x=>x.last='absent',
    x=>x.back='complete',
    x=>x.active=null,
    x=>x.gift=['seal'],
    x=>x.version=2
  ];
  for(const mutate of corruptions){
    const bad=structuredClone(s);
    mutate(bad.exploration);
    assert.equal(restore(bad),null,mutate.toString());
  }
  assert.equal(transition(s,'lab-cross-0'),s);
  assert.equal(transition(s,'explore-guest'),s);
  const broken=solve(before(6),'garage');
  broken.exploration.work.garage.proof.events=[];
  const kept=restoreSave(broken,{recoverExploration:true});
  assert.equal(kept.screen,'playing');
  assert.deepEqual(kept.records,broken.records);
  assert.equal(labProgress(kept).core,0);
  broken.records[0][0].values.a=0;
  assert.equal(restoreSave(broken,{recoverExploration:true}),null);
});

test('按封恢复旧来信，保留能重放的证据和草稿，不能把未完成的换班单记为成功',()=>{
  let s=solve(solve(solve(createState(),'tour'),'repair'),'coves');
  s=solve(solve(s,'relay'),'bank');
  const x=s.exploration.work;
  // This was a complete first crew route before the second crew was added.
  x.repair.events=x.repair.events.slice(0,-3);
  x.repair.cursor=x.repair.events.length;
  x.repair.proof.events=[...x.repair.events];
  x.relay.events.push('bad-action');
  x.bank.pin=['missing'];
  assert.equal(restore(s),null);
  const safe=restoreSave(s,{recoverExploration:true});
  assert.equal(safe.screen,'title');
  assert.ok(restore(safe));
  assert.deepEqual(safe.exploration.work.tour,x.tour);
  assert.deepEqual(safe.exploration.work.relay.proof,x.relay.proof);
  assert.deepEqual(safe.exploration.work.bank.proof,x.bank.proof);
  assert.equal(safe.exploration.work.bank.pin,null);
  assert.equal(delivered(safe,'repair'),false);
  assert.equal(available(safe,'coves'),false);
  assert.ok(!safe.exploration.work.coves);
  const resumed=visit(safe,'repair');
  assert.equal(snapshot(resumed).v.route.length,5);
  const repaired=act(play(resumed,actions.repair.slice(-3)),'check');
  assert.equal(delivered(repaired,'repair'),true);
  assert.equal(available(repaired,'coves'),true);
  assert.equal(delivered(repaired,'coves'),false);
  assert.ok(restore(repaired));
});

test('朋友只从原图起步，可用另一座桥交付，不继承出题人的航迹',()=>{
  let s=createState();
  for(const id of ['tour','repair','maker'])s=solve(s,id);
  const maker=snapshot(s);
  s=act(s,'lab-pass');
  assert.deepEqual(snapshot(s).v.base,maker.v.base);
  assert.deepEqual(snapshot(s).v.extra,[]);
  assert.deepEqual(snapshot(s).v.route,[]);
  s=act(play(s,['dock-3','dock-4','dock-1','cross-0','cross-2','cross-4','cross-3','cross-1']),'check');
  assert.ok(snapshot(s).solved);
  assert.ok(restore(s));
  assert.equal(labProgress(s).extra,1);
  const forged=structuredClone(s);
  forged.exploration.gift.pop();
  assert.equal(restore(forged),null);
});

test('部署的两轮水仓、田地错位、最短或有孔的绿地都能生成独立个人副本',()=>{
  const designs=[
    '11110111101111000000',
    '11110101101111000001'
  ];
  for(const [i,bits] of designs.entries()){
    const tiles=[...bits].map(Number);
    assert.equal(tiles.reduce((n,x)=>n+x),12);
    if(!i)assert.equal(boundary(tiles).length,14);
    const main=finish(before(14),14,[plans[14][0],{tiles}]);
    const original=structuredClone(main.records);
    let s=visit(main,'cut-mine');
    assert.equal(snapshot(s).c.field.shift,1);
    s=solve(s,'cut-mine',['line-1','slice','x-6']);
    assert.equal(snapshot(visit(s,'cut')).c.field.shift,2);
    assert.equal(preferred(s,'fence'),'fence-mine');
    s=visit(s,'fence-mine');
    assert.deepEqual(snapshot(s).v.tiles,tiles);
    if(i){
      s=act(play(s,['measure','keep','plot-0','plot-18','measure']),'check');
      assert.match(snapshot(s).issue,/木料一样长/);
      s=act(s,'lab-pin','retry');
    }
    s=solve(s,'fence-mine',['measure','keep','plot-0','plot-16','measure']);
    const b=proofValues(s,'fence-mine').tiles;
    assert.notDeepEqual(b,tiles);
    assert.ok(available(s,'patrol-mine'));
    assert.equal(available(s,'patrol'),false);
    s=solve(s,'patrol-mine',patrolPlan(b));
    const patrol=proofValues(s,'patrol-mine');
    assert.deepEqual(patrolCounts(patrol),{a:8,b:7,both:3,all:12});
    const third=thirdRoute({patrol});
    s=solve(s,'triple-mine',third.flatMap((x,k)=>x&&patrol.a[k]&&patrol.b[k]?['mark-'+k]:[]));
    s=solve(solve(s,'dive'),'shoal');
    s=solve(s,'basins-mine',actions.basins);
    assert.deepEqual(context(s,'basins-mine').tanks,original[11].map(r=>r.values));
    s=solve(s,'fence');
    assert.equal(labProgress(s).rounds,4,'同站的样板和个人图只计一次');
    assert.notDeepEqual(proofValues(s,'fence').tiles,b);
    assert.deepEqual(restore(s).records,original);
    assert.deepEqual(proofValues(restore(s),'patrol-mine'),patrol);
  }
});

test('装船和采购的不同选择传递到裁绳，部署前的样板草稿仍可续玩',()=>{
  for(const rolls of [4,5]){
    let s=solve(solve(createState(),'bank'),'loop');
    s=play(visit(s,'rope'),['snip-2']);
    assert.equal(available(s,'rope-mine'),false);
    s=finish(s,0,rolls===4 ? plans[0]:[{a:0,b:5}]);
    s=finish(s,3,rolls===4 ? plans[3]:[{plants:5,stones:3}]);
    s=finish(s,6,[plans[6][0],{rolls,pieces:3*rolls}]);
    assert.equal(preferred(s,'rope'),'rope');
    assert.equal(snapshot(visit(s,'rope')).c.rolls,2);
    const original=structuredClone(s.records);
    s=solve(s,'rope-mine',snips(rolls));
    assert.equal(snapshot(s).v.cuts.length,rolls+1);
    assert.equal(snapshot(s).c.rolls,rolls);
    assert.deepEqual(snapshot(visit(restore(s),'rope')).v.cuts,[[2],[],[]]);
    assert.deepEqual(s.records,original);
    assert.equal(labProgress(s).visits,1);
  }
});
