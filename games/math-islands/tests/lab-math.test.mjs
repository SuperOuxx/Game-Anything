import test from 'node:test';
import assert from 'node:assert/strict';
import {tasks} from '../game/labs/catalog.mjs';
import {replay} from '../game/labs/expedition.mjs';
import {boundary,fenceReading,prices,segments} from '../game/labs/garden.mjs';
import {components,counterexample,designPairs,hasTrail,mailPairs,outerPairs,stamp,validTrail,walk} from '../game/labs/routes.mjs';
import {batteryPlan,carTotals,correctFleet,inventory,shiftResult,transfers,validBills,wheelCount} from '../game/labs/workshop.mjs';
import {firstContact,gateBand,gateProof,lightAt,position,signalAt,vessels} from '../game/labs/time.mjs';
import {area,block,cubeMeasures,displacement,intersection,puzzle,tank} from '../game/labs/space.mjs';
import {actions} from './lab-plans.mjs';

const indices = n=>Array.from({length:n},(_,i)=>i);
const bits = (n,k)=>indices(k).map(i=>(n>>i)&1);
function run(id,ops=actions[id],c={}){
  const v=replay(tasks[id],c,ops,ops.length,true);
  assert.ok(v,`非法动作 ${id}: ${ops.join(',')}`);
  return v;
}
function issue(id,ops,c={}){
  return tasks[id].model.issue(run(id,ops,c),c);
}

test('4×5 绿地的 125970 种摆法逐边计算与共边法一致，包括外缘、内孔和分散地块',()=>{
  const totals=new Map();
  let checked=0;
  // Enumerate exactly 12 of 20 positions, independently of the game engine.
  const tiles=Array(20).fill(0);
  function visit(i,remaining){
    if(remaining===0){
      let shared=0;
      for(let k=0;k<20;k++)if(tiles[k]){
        if(k%5>0&&tiles[k-1])shared++;
        if(k>=5&&tiles[k-5])shared++;
      }
      const n=boundary(tiles).length;
      assert.equal(n,48-2*shared);
      assert.equal(boundary(tiles,5,true).length,n-tiles.slice(0,5).reduce((a,b)=>a+b,0));
      totals.set(n,1+(totals.get(n)||0));
      checked++;
      return;
    }
    for(let j=i;j<=20-remaining;j++){
      tiles[j]=1;
      visit(j+1,remaining-1);
      tiles[j]=0;
    }
  }
  visit(0,12);
  assert.equal(checked,125970);
  assert.deepEqual([Math.min(...totals.keys()),totals.get(14),Math.max(...totals.keys()),totals.get(40)],[14,7,40,2]);
  assert.equal(boundary([1,1,1,1,0,1,1,1,1],3).length,16);
  assert.equal(boundary([0,0,1,1,0,0],3).length,8);
});

test('围栏接受增加与减少，靠墙情境必须同时保持整圈相同',()=>{
  const c={land:[...'11100111100111000011'].map(Number)};
  const v=run('fence',actions.fence,c);
  assert.equal(issue('fence',actions.fence,c),'');
  assert.equal(issue('fence',actions.fence,{land:v.tiles}),'');
  assert.ok(issue('wall',actions.fence,c));
  const wall=run('wall',actions.wall,c);
  const a=fenceReading(wall.first,'wall'),b=fenceReading(wall.tiles,'wall');
  assert.deepEqual([a.area,b.area,a.total,b.total,a.wood,b.wood],[12,12,18,18,15,16]);
  assert.equal(issue('six',['measure','keep','plot-3','plot-2','measure']).includes('一样长'),true);
});

test('三份独立询价同时检查预算、报价齐全和并列最优',()=>{
  assert.deepEqual([3,4,5].map(prices),[[192,189],[252,252],[312,315]]);
  const ask=indices(6).map(i=>'ask-'+i),pass=[];
  for(let i=0;i<64;i++){
    const signs=bits(i,6).flatMap((on,k)=>on?['sign-'+k]:[]);
    if(!issue('quote',[...ask,...signs]))pass.push(signs);
  }
  assert.deepEqual(pass,[['sign-1','sign-2','sign-3','sign-4']]);
  assert.ok(issue('quote',actions.quote.filter(x=>x!=='ask-0')));
});

test('不准栽的端点仍参与分段，环形路径的起止点可选任意同一位置',()=>{
  const bank=run('bank');
  assert.deepEqual(bank.rows.map(r=>r.filter(Boolean).length),[7,6,5]);
  assert.ok(issue('bank',[...actions.bank,'tree-0']));
  for(let i=0;i<6;i++){
    const loop=[...actions.loop.slice(0,-3),'post-'+i,'tool-2','post-'+i];
    assert.equal(issue('loop',loop),'');
    assert.ok(issue('loop',[...loop,'post-'+((i+1)%6)]));
  }
  assert.deepEqual(segments([]),[2.4]);
  assert.deepEqual(segments([4,2]),[0.8,0.8,0.8]);
  assert.match(tasks.rope.model.facts(run('rope',actions.rope,{rolls:2})),/逐卷共 4 刀.*对齐共 2 刀/);
});

test('平行桥按编号走，经过码头可重复，开放、闭合与指定起点分别核对',()=>{
  const edges=[[0,1],[0,1],[1,2]];
  assert.deepEqual(walk(edges,1,[0,1,2]),[1,0,1,2]);
  assert.equal(walk(edges,1,[0,0]),null);
  assert.equal(walk(edges,1,[0,2]),null);
  assert.equal(validTrail(edges,1,[1,0,2]),true);
  assert.equal(validTrail(edges,1,[1,0,2],{closed:true}),false);
  assert.equal(validTrail(edges,1,[1,0,2],{origin:2}),false);
  assert.ok(hasTrail(edges,2));
  assert.ok(!hasTrail(edges,0));
  assert.ok(!hasTrail(edges,3));
  assert.ok(hasTrail([[0,1],[0,1]],0,true));
  const split=tasks.coves.model.init({}).base;
  assert.equal(components(split).length,2);
  assert.equal(hasTrail(split),false);
  assert.equal(hasTrail([...split,[0,5]]),true);
  assert.equal(run('coves',['dock-0','divide']).phase,'divide');
  assert.equal(run('circuit',['dock-0']).start,-1);
  assert.equal(run('repair',['dock-0']).extra.length,0);
});

// Independent exhaustive search with edge removal, without a parity test.
function canWalk(edges,here){
  if(!edges.length)return true;
  return edges.some(([a,b],i)=>(here===a||here===b) &&
    canWalk(edges.filter((_,k)=>k!==i),here===a?b:a));
}
test('补桥的 12 种桥头顺序 × 64 张换班单，逐桥搜索全部指定起点的走法',()=>{
  const base=tasks.repair.model.init({}).base;
  assert.equal(outerPairs.length,6);
  for(const pair of outerPairs) for(const [a,b] of [pair,[...pair].reverse()]){
    const [start,end]=[1,2,3,4].filter(i=>i!==a&&i!==b);
    const first=[a,b,start,0,a,b,0,end].map(i=>'dock-'+i);
    const expected=outerPairs.map(edge=>+canWalk([...base,edge],a));
    assert.match(issue('repair',first),/换班/);
    assert.equal(expected.filter(Boolean).length,3);
    for(const mask of indices(64)){
      const selected=bits(mask,6);
      const marks=selected.flatMap((on,i)=>on?['option-'+i]:[]);
      assert.equal(!issue('repair',[...first,...marks]),selected.join('')===expected.join(''));
    }
  }
  assert.deepEqual(run('repair',[...actions.repair,'rebuild']).options,[]);
});

test('出题器的全部 1024 张原图对照逐桥搜索，原本可通、空图和补不好的图不能交题',()=>{
  const possible=indices(1024).map(mask=>{
    const edges=designPairs.filter((_,i)=>mask&(1<<i));
    const result=!!edges.length&&indices(5).some(first=>canWalk(edges,first));
    assert.equal(hasTrail(edges),result);
    return result;
  });
  for(const mask of indices(1024)){
    const ops=bits(mask,10).flatMap((on,i)=>on?['link-'+i]:[]);
    const canRepair=mask!==0&&!possible[mask]&&indices(10).some(i=>possible[mask|(1<<i)]);
    assert.equal(run('maker',[...ops,'seal']).phase==='build',canRepair,`原图 ${mask}`);
  }
});

test('双向联络、单程船票、网格长方形均按物件去重，两个对角标记同一矩形',()=>{
  for(const mode of [0,1,2]){
    const all=new Set(),n=mode===2?9:4;
    for(let a=0;a<n;a++)for(let b=0;b<n;b++)all.add(stamp(mode,a,b));
    all.delete(-1);
    assert.equal(all.size,[6,12,9][mode]);
    assert.deepEqual(all,new Set(mailPairs(mode)));
  }
  assert.equal(stamp(0,0,1),stamp(0,1,0));
  assert.notEqual(stamp(1,0,1),stamp(1,1,0));
  assert.equal(stamp(2,0,8),stamp(2,2,6));
  assert.equal(stamp(2,0,2),-1);
  const dup=run('mail',['site-0','site-1','site-1','site-0']);
  assert.equal(dup.lists[0].length,1);
  assert.match(dup.message,/重复/);
  assert.ok(issue('mail',actions.mail.slice(0,-2)));
});

test('分别穷举 8 枚先手与 9 枚可选先后的所有回应卡，单局获胜不能作为保证',()=>{
  assert.ok(issue('shells',actions.shells.slice(0,3)));
  for(const n of [8,9]){
    const guarantees=[];
    for(const lead of n===8?[1,2]:[0,1,2])for(const one of [1,2])for(const two of [1,2]){
      const path=counterexample(n,lead,[one,two]);
      if(!path)guarantees.push([lead,one,two]);
      else assert.match(path.join('，'),/点亮灯塔|无法执行/);
    }
    assert.deepEqual(guarantees,[[n===8?2:0,2,1]]);
  }
});

test('货架还原要求正放核对，负数或半箱停止，调拨单只接受实际成立的修正',()=>{
  assert.deepEqual(inventory(14,[0,2]),{path:[14,10,20],invalid:false});
  assert.ok(inventory(3,[0]).invalid);
  assert.ok(inventory(9,[3]).invalid);
  assert.ok(inventory(-1,[]).invalid);
  assert.ok(issue('rewind',['card-3','card-1']));
  assert.ok(issue('rewind',['card-1','card-3','forward']));
  assert.deepEqual(transfers(0).path,[[12,4],[9,7],[9,14],[13,10]]);
  assert.equal(transfers(1).invalid,1);
  assert.ok(issue('ledger',['flip-0','forward','result-3']));
  const accepted=[];
  for(const a of indices(4))for(const b of indices(4))for(const d of indices(4)){
    const ops=[a,b,d].flatMap((k,i)=>['flip-'+i,'forward','result-'+k]);
    if(!issue('ledger',ops))accepted.push([a,b,d]);
  }
  assert.deepEqual(accepted,[[3,1,2]]);
  assert.equal(issue('ledger',actions.ledger),'');
});

test('单据只有满箱数时须提交不同来源，申请多余的线索仍不能确定原数',()=>{
  assert.ok(validBills([12,14]));
  assert.ok(!validBills([12,14],true));
  assert.ok(validBills([13,14],true));
  assert.ok(!validBills([14,14]));
  assert.ok(!validBills([14,16]));
  const partial=run('manifest',['count-12','bill-0','bill-1']);
  assert.ok(!tasks.manifest.model.moves(partial).includes('clue-1'));
  assert.ok(issue('manifest',[...actions.manifest.slice(0,4),'clue-0']));
  assert.ok(issue('manifest',[...actions.manifest.slice(0,5),'count-13','confirm']));
  assert.equal(issue('manifest',['count-15','bill-0','count-13','bill-1','clue-1','count-14','confirm']),'');
});

test('检修单的 56 种编组同等有效，奇偶与容量各需自己的矛盾证据',()=>{
  let legal=0;
  for(const n of indices(256)){
    const fleet=bits(n,8).map(i=>i+1);
    const count=carTotals(fleet)[1];
    assert.equal(wheelCount(fleet),16+2*count);
    assert.equal(correctFleet(fleet),count===3);
    if(count===3)legal++;
  }
  assert.equal(legal,56);
  assert.equal(issue('garage',['large','order','mark-1','mark-2','mark-4','mark-5','mark-7','swap']),'');
  assert.ok(issue('garage',['small','car-0','car-1','car-2','order']));
  assert.match(issue('garage',['small','car-0','car-1','order','mark-0','mark-2','mark-3','swap']),/抵消/);
  assert.equal(issue('garage',['small','car-0','car-1','order','mark-7','swap']),'');
  assert.ok(issue('returns',['wheel-22','loose','mode-1','large','spare-32','spare-33']));
  assert.ok(issue('returns',actions.returns.slice(0,-1)));
  assert.ok(issue('returns',[...actions.returns,'car-0']));
  const equal=run('canopy',['small','car-0','car-1','car-2','save-0','car-1','car-1','car-3','save-1']);
  assert.equal(wheelCount(equal.variants[1]),22);
  assert.ok(!tasks.canopy.model.moves(equal).includes('receipt'));
  assert.ok(issue('canopy',actions.canopy.slice(0,-1)));
});

test('发电站的 1024 种顺序都核对前缀电量，计划净增相同不能替代中途可行性',()=>{
  const plans=[];
  for(const n of indices(1024)){
    const events=bits(n,10);
    const prefix=events.map((_,i)=>7*events.slice(0,i+1).filter(Boolean).length-2*(i+1));
    const net=prefix.at(-1),stop=prefix.findIndex(x=>x<0);
    assert.deepEqual(batteryPlan(events),{net,stop});
    if(net===29)plans.push({events,stop});
  }
  assert.equal(plans.length,120);
  let good=0;
  for(const a of plans)for(const b of plans){
    const legal=a.stop===-1&&b.events[0]===1&&b.stop>=0;
    const plan={events:a.events,other:b.events,cut:b.stop};
    assert.equal(!tasks.energy.model.issue(plan),legal);
    if(legal)good++;
  }
  assert.ok(good>0);
  const ops=actions.energy;
  assert.ok(issue('energy',ops.slice(0,7)));
  assert.ok(issue('energy',ops.slice(0,-1)));
  assert.ok(issue('energy',[...ops,'cut-4']));
  assert.ok(issue('energy',[...ops,'pair-0','pair-1','cut-0']));
  assert.equal(run('energy',[...ops,'pair-1','pair-4']).cut,-1);
  assert.equal(issue('energy',ops),'');
  assert.equal(run('energy',[...ops,'edit']).other,null);
});

test('排班先可行再最短，单有最短完工时间仍不能代替工序链',()=>{
  for(const mode of [0,1]){
    let min=Infinity;
    for(const a of indices(13))for(const b of indices(13))for(const c of indices(13)){
      const status=shiftResult([a,b,c],mode);
      assert.equal(status.feasible,a+6<=c && b+(mode?8:4)<=c);
      if(status.feasible)min=Math.min(min,status.finish);
    }
    assert.equal(min,mode?11:9);
  }
  assert.ok(issue('shifts',['job2-6','trial']));
  assert.ok(issue('shifts',actions.shifts.slice(0,-1)));
  assert.ok(issue('shifts',[...actions.shifts,'job2-9']));
  assert.equal(issue('shifts',[...actions.shifts,'job0-2']),'');
});

test('灯带接受非最短重复段，灯机须凭可区分的观测签收，间隔记录允许交换分组',()=>{
  assert.equal(issue('pattern',['cut-6','run']),'');
  assert.ok(issue('pattern',['cut-4','cut-8','run']));
  assert.ok(issue('pattern',['cut-3','run']));
  for(let n=1;n<=4;n++)assert.equal(lightAt(0,n),lightAt(1,n));
  assert.notEqual(lightAt(0,5),lightAt(1,5));
  for(const machine of [0,1])for(const n of indices(15)){
    const guessed=issue('beacon',['allow-1','allow-0','probe-'+(n+1),'pick-'+machine],{machine});
    assert.equal(!guessed,lightAt(0,n+1)!==lightAt(1,n+1));
  }
  assert.deepEqual(indices(10).map(i=>signalAt(i+1)),[1,10,2,9,3,8,4,7,5,6]);
  assert.equal(issue('signals',['group-1',...actions.signals.map(op=>op==='group-1'?'group-0':op)]),'');
});

test('水闸从第 1 拍标起，共同周期不等于共同开启，改起拍后接受所有合法时刻',()=>{
  const proof=run('gates',actions.gates.slice(0,6));
  assert.deepEqual(proof.a,gateBand(4,4));
  assert.deepEqual(proof.b,gateBand(1,6));
  assert.ok(gateProof(proof));
  assert.ok(!gateProof({...proof,span:6}));
  assert.equal(run('gates',['span-12','span-0']).span,0);
  assert.ok(issue('gates',actions.gates.slice(0,6)));
  const times=[];
  for(let first=1;first<=6;first++)for(let t=1;t<=12;t++){
    if(!tasks.gates.model.issue({...proof,first,time:t}))times.push([first,t]);
  }
  assert.deepEqual(times,[[2,8],[4,4],[6,12]]);
});

test('相遇、追及与共同水流分开判断，旗位、首次时刻和岸上等候均有作用',()=>{
  assert.deepEqual([0,1,2,3].map(m=>firstContact(...vessels(m))),[
    {t:4,x:12},{t:4,x:14},{t:4,x:18},{t:3,x:14}
  ]);
  assert.deepEqual(firstContact(...vessels(3,1)),{t:4,x:14});
  assert.ok(issue('chase',actions.meet));
  assert.ok(issue('chase',['tick-8','flag-14','report']));
  assert.ok(issue('chase',[...actions.chase,'change-4']));
  assert.ok(issue('chase',['tick-6','freeze','tick-8','freeze','change-2','flag-14','report']));
  assert.equal(issue('chase',['tick-7','freeze','tick-5','freeze','change-2','tick-8','flag-14','report']),'');
  assert.ok(issue('current',actions.current.filter(op=>op!=='delay-1')));
  assert.equal(run('meet',['flag-1','flag--1']).flag,-1);
  assert.ok(!tasks.meet.model.moves(run('meet',['flag-1','flag--1'])).includes('report'));
  assert.deepEqual(run('meet',['tick-1','freeze','tick-2','freeze','tick-3','freeze','tick-4','freeze']).logs.map(r=>r.tick),[2,3,4]);
});

test('模拟独立于显示帧，含帧间相遇、提前靠岸、等速重合、追不上和河段边界',()=>{
  const a={x:0,speed:3};
  assert.deepEqual(firstContact(a,{x:1,speed:0}),{t:1/3,x:1});
  assert.deepEqual(firstContact(a,{x:6,speed:2},6,9),{t:3,x:9});
  assert.deepEqual(firstContact(a,a),{t:0,x:0});
  assert.equal(firstContact(a,{x:6,speed:3},4),null);
  assert.equal(firstContact(a,{x:2,speed:4},4),null);
  assert.equal(firstContact(a,{x:12,speed:0},3.99),null);
  assert.equal(position({x:7,speed:-3,delay:4},3),7);
  assert.equal(position({x:7,speed:-3,delay:4},7),0);
  assert.throws(()=>firstContact(a,{x:25,speed:0}),RangeError);
  assert.throws(()=>firstContact(a,{x:5,speed:0,delay:-1}),RangeError);
  assert.throws(()=>firstContact(a,{x:4,speed:NaN}),RangeError);
});

test('切拼逐个比较三种错位、两种切法、所有整格落点和旋转，面积相等仍可能漏铺或重叠',()=>{
  for(const shift of [1,2,3]){
    const c={field:{shift,height:4}};
    for(const side of [0,1]){
      const valid=[];
      for(let line=1;line<=5+shift;line++)for(let turn=0;turn<4;turn++){
        for(let x=0;x<=6+shift;x++)for(let y=0;y<=4;y++){
          const v={cut:true,side,line,turn,x,y};
          const {fixed,moved}=puzzle(v,c);
          assert.ok(Math.abs(area(fixed)+area(moved)-24)<1e-8);
          if(!tasks.cut.model.issue(v,c))valid.push([line,turn,x,y]);
        }
      }
      assert.deepEqual(valid,[side?[6,0,0,0]:[shift,0,6,0]]);
    }
    assert.match(issue('cut',['line-'+shift,'slice'],c),/没盖到/);
    assert.match(issue('cut',['line-'+shift,'slice','x-4'],c),/叠在一起/);
  }
  const a=[[0,0],[1,0],[1,1],[0,1]];
  assert.equal(area(intersection(a,a.slice().reverse())),1);
  assert.equal(area(intersection(a,a.map(([x,y])=>[x+1,y]))),0);
});

test('积木切开但未分离不增加外露面，分离时新面分属上下两块，合拢后复原',()=>{
  assert.deepEqual(cubeMeasures(false),{volume:8,surface:24});
  assert.deepEqual(cubeMeasures(true),{volume:8,surface:32});
  assert.ok(issue('cube',actions.cube.slice(0,-1)));
  assert.ok(issue('cube',['slice','separate','face-0','face-7','close']));
  assert.equal(issue('cube',['slice','separate','face-6','face-1','close']),'');
});

test('水线按最终浸没部分计算，含齐顶、溢水、转向可放入和放不进的块',()=>{
  const measure=n=>displacement(tank,block,n);
  assert.deepEqual([4,1,2].map(n=>[measure(n).final,measure(n).wet,measure(n).state]),
    [[5,3,'完全盖过'],[1.5,1.5,'露出'],[3,3,'齐顶']]);
  assert.equal(measure(7.5).overflow,6);
  assert.equal(measure(8).rise,0);
  assert.equal(measure(-1),null);
  assert.equal(measure(8.5),null);
  assert.equal(displacement(tank,{...block,length:5,width:1},1),null);
  assert.ok(displacement(tank,{...block,length:1,width:4},1));
  for(let n=0;n<=80;n++){
    const r=measure(n/10);
    assert.ok(Math.abs(r.water-(12*r.final-4*r.wet+r.overflow))<1e-8);
  }
  assert.ok(issue('shoal',['sink','line-4','wet-6','log',...actions.shoal.slice(4)]));
  const c={tanks:[{length:2,width:4,height:3},{length:2,width:3,height:4}]};
  assert.ok(issue('basins',['depth-4',...actions.basins.slice(1)],c));
  assert.ok(issue('basins',['depth-6',...actions.basins.slice(1)],c));
  assert.ok(issue('basins',[...actions.basins,'water-2'],c));
  assert.ok(!tasks.basins.model.moves(run('basins',['shape-1'],c),c).includes('sink'));
});
