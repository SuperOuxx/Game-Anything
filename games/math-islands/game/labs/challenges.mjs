import {blank,choice,codes,eqSet,letters,names,part,series,sum,toggle} from './shared.mjs';
import {hasTrail,validTrail,walk} from './routes.mjs';
import {boundary} from './garden.mjs';
import {displacement,tank} from './space.mjs';

// Progress is awarded for the complete evidence in each dossier. Previewing a
// candidate, including an impossible one, never counts as proving the rule.
const equalRows=(a,b)=>eqSet(a.map(r=>r.join(',')),b.map(r=>r.join(',')));
function fileRow(v,row){
  const found=v.rows.some(r=>r.join(',')===row.join(','));
  v.message=found?'这份记录已在夹子里。':'';
  if(!found)v.rows.push(row);
}

// Every pair of machines must still be distinguishable after losing any one
// observation. The order in which the player chooses the three beats is free.
export const radios=[[0,1],[0,2,1],[0,2,2,1],[0,0,0,2,2],[0,1,2,2,1,1],[0,1,0,0,1,0,0]];
export const flash=(id,beat)=>radios[id][(beat-1)%radios[id].length];
export function collision(beats){
  for(let a=0;a<radios.length;a++)for(let b=a+1;b<radios.length;b++){
    const different=beats.filter(t=>flash(a,t)!==flash(b,t));
    if(different.length<2)return {a,b,missing:different[0]??beats[0]};
  }
  return null;
}
export const radioOwners=c=>[(c.seed+1)%6,(c.seed+4)%6];
const relay={
  init:()=>({beats:[],locked:false,answers:[-1,-1],message:''}),
  moves:v=>v.locked?['edit',...codes('ship0',6),...codes('ship1',6)]:[...codes('beat',12,1),'scan'],
  act(v,op){
    v.message='';
    if(op==='edit')Object.assign(v,{locked:false,answers:[-1,-1]});
    else if(op==='scan'){
      if(v.beats.length!==3){v.message='天线要设在三个不同的拍号。';return;}
      const clash=collision(v.beats);
      if(clash)v.message=`若第 ${clash.missing} 拍被雾遮住，${letters[clash.a]}机和${letters[clash.b]}机在其余两拍发出的信号完全相同。`;
      else v.locked=true;
    }else if(op.startsWith('beat-')){
      if(v.beats.length===3&&!v.beats.includes(part(op)))v.message='三处都已选好，可以先点掉一处再换。';
      else v.beats=toggle(v.beats,part(op)).sort((a,b)=>a-b);
    }else v.answers[Number(op[4])]=part(op);
  },
  issue(v,c){
    if(!v.locked||v.beats.length!==3||collision(v.beats))return '观测方案还没通过遮雾试验。';
    if(v.answers.includes(-1))return '请根据两份不完整的信号记录，分别签收两台灯机。';
    return radioOwners(c).every((id,i)=>id===v.answers[i])?'':'所选灯机在至少一处可见拍号上与收到的信号不同。';
  },
  facts:v=>`观测 ${v.beats.join('、')||'—'} 拍 · ${v.locked?'已通过遮雾试验':'尚未锁定'} · 签收 ${v.answers.map(i=>letters[i]||'—').join(' / ')}`
};

export const soundBridges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[2,4],[1,3]];
export const permits=[[5,7],[1,4],[2,5],[1,5],[4,6],[2,7],[3,4],[3,7]];
export const chart=i=>[...soundBridges,permits[i]];
export const patrolOrigin=2;
const floodBridge=8, floodStep=3;
export function tideRoute(i,route){
  return route[floodStep]===floodBridge&&validTrail(chart(i),patrolOrigin,route);
}
function feasiblePermit(i){
  const edges=chart(i);
  if(!hasTrail(edges,patrolOrigin))return false;
  function search(at,used,step){
    if(step===edges.length)return true;
    return edges.some(([a,b],id)=>{
      if(used&(1<<id) || (id===floodBridge)!==(step===floodStep) || (at!==a && at!==b))return false;
      return search(at===a?b:a,used|(1<<id),step+1);
    });
  }
  return search(patrolOrigin,0,0);
}
export const usablePermits=series(permits.length).filter(feasiblePermit);
const narrows={
  init:()=>({permit:0,routes:permits.map(()=>[]),signed:[],message:''}),
  moves(v){
    const n=v.routes[v.permit].length;
    return [...codes('permit',permits.length),...codes('cross',11),...codes('dock',8),'sign',
      ...(n?['back','restart']:[])];
  },
  act(v,op){
    v.message='';
    if(op.startsWith('permit-'))return choice(v,op);
    if(op==='sign'){v.signed=toggle(v.signed,v.permit);return;}
    const route=v.routes[v.permit], edges=chart(v.permit);
    if(op==='restart'){route.length=0;return;}
    if(op==='back'){route.pop();return;}
    const at=walk(edges,patrolOrigin,route).at(-1);
    const i=part(op);
    const id=op.startsWith('cross-')?i:edges.findIndex(e=>e.includes(at)&&e.includes(i)&&at!==i);
    if(!edges[id]?.includes(at))v.message='这座桥不在船员身边，不能在交叉处换桥。';
    else if(route.includes(id))v.message='这座桥已经巡过。';
    else if(id===floodBridge&&route.length!==floodStep)v.message='闸桥只在第 4 步开放。';
    else if(route.length===floodStep&&id!==floodBridge)v.message='走完这一步闸桥就会关闭，这条航迹将无法巡完。';
    else route.push(id);
  },
  issue(v){
    if(!v.signed.length)return '请在许可单上盖章，交出所有能修通的方案。';
    if(!v.signed.every(i=>tideRoute(i,v.routes[i])))return '盖章的许可中仍有未走通的航迹。每张单都要从丙出发，第 4 步过闸桥。';
    return eqSet(v.signed,usablePermits)?'':'这些巡检都走通了，许可清单还有遗漏。';
  },
  facts(v){
    const route=v.routes[v.permit];
    return `许可 ${v.permit+1} · ${route.length} / 11 座 · 已盖章 ${v.signed.length} 份 · ${names(walk(chart(v.permit),patrolOrigin,route))}`;
  }
};

// The order in which pieces come off the roll does not change a cutting plan.
export const sizes=[5,11,15], demand=[4,2,2], rollSize=24;
const totalLength=ns=>sum(ns.map((n,i)=>n*sizes[i]));
export const lengthOf=ids=>sum(ids.map(i=>sizes[i]));
export const pieceCounts=ids=>sizes.map((_,i)=>ids.filter(j=>i===j).length);
export const tightRolls=series(5).flatMap(a=>series(3).flatMap(b=>series(2).map(c=>[a,b,c])))
  .filter(ns=>totalLength(ns)<=rollSize && totalLength(ns)>rollSize-Math.min(...sizes));
const bestUse=Math.max(...tightRolls.map(totalLength));
const cutstock={
  init:()=>({slot:0,rolls:series(6).map(()=>[]),rows:[],message:''}),
  moves(v){
    return [...codes('slot',6),...codes('add',3),...(v.rolls[v.slot].length?['pop','clear']:[]),
      ...(v.slot===5?['file']:[]),...codes('remove',v.rows.length)];
  },
  act(v,op){
    const roll=v.rolls[v.slot];
    v.message='';
    if(op.startsWith('slot-'))choice(v,op);
    else if(op==='pop')roll.pop();
    else if(op==='clear')roll.length=0;
    else if(op.startsWith('remove-'))v.rows.splice(part(op),1);
    else if(op==='file'){
      if(rollSize-lengthOf(roll)>=5)v.message='试样还能裁出一段短绳，不能作为剪到底的记录。';
      else fileRow(v,pieceCounts(roll));
    }else{
      const i=part(op);
      if(lengthOf(roll)+sizes[i]>rollSize)v.message='余绳不够长，不能拼接。';
      else roll.push(i);
    }
  },
  issue(v){
    const order=v.rolls.slice(0,5);
    if(!pieceCounts(order.flat()).every((n,i)=>n===demand[i]))return '正式订单的三种长度中，有缺件或多件。试样不能用来交货。';
    if(!equalRows(v.rows,tightRolls))return '还没找全所有余绳不足 5 分米的试样剪法。不同顺序只记一次。';
    const used=order.filter(r=>r.length).length;
    return (used-1)*bestUse<totalLength(demand)?'':'这份用料可以交货，但试样没有证明少买一卷就一定不够。';
  },
  facts(v){
    const order=v.rolls.slice(0,5);
    return `正式用 ${order.filter(r=>r.length).length} 卷 · 5 / 11 / 15 分米各 ${pieceCounts(order.flat()).join(' / ')} 段 · 试样 ${v.rows.length} 种`;
  }
};

export function warehouse(a,b){
  const sent=a/3, left=a-sent, right=2*(b+sent);
  return {left,right,fullA:Math.floor(left/4),fullB:Math.floor(right/6)};
}
export const stockPairs=series(21).flatMap(i=>series(12).map(j=>[i+1,j+1])).filter(([a,b])=>{
  const {fullA,fullB}=warehouse(a,b);
  return a%3===0 && fullA===2 && fullB===4;
});
export const logLabels=['起初甲乙合计','起初甲比乙多','送出的件数','最后乙仓总件数'];
export const logValue=([a,b],i)=>[a+b,a-b,a/3,warehouse(a,b).right][i];
export const secretStock=c=>stockPairs[(c.seed+2)%stockPairs.length];
const separates=i=>new Set(stockPairs.map(pair=>logValue(pair,i))).size===stockPairs.length;
const customs={
  init:()=>({a:1,b:1,rows:[],clue:-1,locked:false,message:''}),
  moves:v=>v.locked?[...codes('choose',v.rows.length),'edit']:
    [...codes('a',21,1),...codes('b',12,1),'file',...codes('remove',v.rows.length),...codes('log',4)],
  act(v,op){
    v.message='';
    if(op==='edit')Object.assign(v,{locked:false,clue:-1});
    else if(op.startsWith('choose-'))v.clue=part(op);
    else if(op==='file'){
      if(v.a%3)v.message='甲仓无法整件分成三份。';
      else fileRow(v,[v.a,v.b]);
    }else if(op.startsWith('remove-'))v.rows.splice(part(op),1);
    else if(op.startsWith('log-')){
      if(!equalRows(v.rows,stockPairs))v.message='交来的原始单据还有遗漏或不符合装箱记录的情况。';
      else if(!separates(part(op)))v.message='至少两张原始单据会留下相同的这条记录。档案员无法保证辨认。';
      else {v.locked=true;v.log=part(op);}
    }else choice(v,op);
  },
  issue(v,c){
    if(!v.locked||!equalRows(v.rows,stockPairs)||!separates(v.log))return '先找全所有可能的原始单据，再申请一条对每种情况都能区分的记录。';
    if(v.clue<0)return '根据补来的记录，在原始单据中签收一张。';
    return logValue(v.rows[v.clue],v.log)===logValue(secretStock(c),v.log)?'':'这张原始单据与新记录对不上。';
  },
  facts:v=>`原单 ${v.rows.length} 张 · ${v.locked?'已调阅'+logLabels[v.log]:'待核对'} · ${v.clue<0?'未签收':'签收第 '+(v.clue+1)+' 张'}`
};

export const wagonKinds=['轻车','平板','棚车','重车'];
export const wagonStats=[[2,1,9],[4,3,14],[4,2,12],[6,5,19]];
export function convoy(counts){
  const [wheels,load,cost]=[0,1,2].map(j=>sum(counts.map((n,i)=>n*wagonStats[i][j])));
  const valid=counts.every(n=>n>=1)&&counts[2]>=2&&sum(counts)===10&&wheels===38&&load>=25;
  return {wheels,load,cost,valid};
}
export const fleets=series(11).flatMap(a=>series(11-a).flatMap(b=>series(11-a-b).map(c=>[a,b,c,10-a-b-c])))
  .filter(row=>convoy(row).valid);
const minFare=Math.min(...fleets.map(row=>convoy(row).cost));
const dispatch={
  init:()=>({cars:blank(4),rows:[],cheapest:[],message:''}),
  moves:v=>[...codes('more',4),...codes('less',4),...codes('sign',v.rows.length),
    ...codes('remove',v.rows.length),'file','clear'],
  act(v,op){
    const i=part(op);
    v.message='';
    if(op==='file')fileRow(v,[...v.cars]);
    else if(op==='clear')v.cars=blank(4);
    else if(op.startsWith('remove-')){
      v.rows.splice(i,1);
      v.cheapest=v.cheapest.filter(k=>k!==i).map(k=>k>i?k-1:k);
    }else if(op.startsWith('sign-'))v.cheapest=toggle(v.cheapest,i);
    else if(op.startsWith('more-')){
      if(sum(v.cars)===10)v.message='十个车位已满，先调走一辆。';
      else v.cars[i]++;
    }else if(v.cars[i])v.cars[i]--;
  },
  issue(v){
    if(!equalRows(v.rows,fleets))return '清单仍有遗漏或不合规的车队。请逐条核对车数、车种、轮数和运力。';
    const best=series(v.rows.length).filter(i=>convoy(v.rows[i]).cost===minFare);
    return eqSet(v.cheapest,best)?'':'所有合规车队都找到了。还要给全部运费最低的车单盖章。';
  },
  facts(v){
    const r=convoy(v.cars);
    return `${sum(v.cars)} 辆 · ${r.wheels} 轮 · 可运 ${r.load} 箱 · ${r.cost} 元 · 已存 ${v.rows.length} 单`;
  }
};

// Positive current before beat 3, negative afterwards. Unlaunched boats remain
// moored. These positions are computed independently for every frozen instant.
export function tidalPositions(a,b,t){
  const drift=x=>Math.min(x,3)-Math.max(0,x-3);
  const at=(start,d,speed)=>t<=d?start:Math.min(24,Math.max(0,start+speed*(t-d)+drift(t)-drift(d)));
  return [at(0,a,3),at(24,b,-3)];
}
export const sailingTime=([a,b,t])=>2*t-a-b;
export const sailings=series(5).flatMap(a=>series(5).flatMap(b=>series(8).flatMap(t=>{
  const [x,y]=tidalPositions(a,b,t);
  return x===y&&x>=10&&x<=16?[[a,b,t,x]]:[];
})));
const minSailing=Math.min(...sailings.map(sailingTime));
const turntide={
  init:()=>({a:0,b:0,tick:0,flag:-1,rows:[],best:-1,message:''}),
  moves:v=>[...codes('a',5),...codes('b',5),...codes('tick',15),...codes('flag',26,-1),
    ...(v.flag>=0&&v.tick%2===0?['file']:[]),...codes('sign',v.rows.length),...codes('remove',v.rows.length)],
  act(v,op){
    v.message='';
    const i=part(op);
    if(op==='file')fileRow(v,[v.a,v.b,v.tick/2,v.flag]);
    else if(op.startsWith('remove-')){
      v.rows.splice(i,1);
      v.best=v.best===i?-1:v.best>i?v.best-1:v.best;
    }else if(op.startsWith('sign-'))v.best=i;
    else choice(v,op);
  },
  issue(v){
    if(!equalRows(v.rows,sailings))return '班表有遗漏或不合规的记录。必须恰好在整拍碰面，还要核对交接区与旗位。';
    return v.best>=0&&sailingTime(v.rows[v.best])===minSailing?'':'班次齐了，再选两船合计航行时间最短的一班。等在岸边的时间不计。';
  },
  facts(v){
    const [x,y]=tidalPositions(v.a,v.b,v.tick/2);
    return `第 ${v.tick/2} 拍 · 甲 ${x} 格 · 乙 ${y} 格 · 间距 ${Math.abs(y-x)} 格 · 已存 ${v.rows.length} 班`;
  }
};

// Every occupied row needs two vertical sides, every occupied column at
// least two horizontal sides (one with the north wall). For 12 cells in
// 4×5, equality in the minimum bound forces a filled 3×4 or 4×3 rectangle.
export function cheapestLand(wall){
  let min=Infinity,boards=[];
  for(let h=1;h<=4;h++)for(let w=1;w<=5;w++){
    if(h*w!==12)continue;
    for(let y=0;y+h<=4;y++)for(let x=0;x+w<=5;x++){
      const cells=series(20).map(i=>+(i%5>=x&&i%5<x+w&&i>=y*5&&i<(y+h)*5));
      const cost=boundary(cells,5,wall).length;
      if(cost<min){boards=[];min=cost;}
      if(cost===min)boards.push(cells);
    }
  }
  return boards;
}
const bestLand=cheapestLand(false),wallLand=cheapestLand(true);
export function transformLand(tiles,op){
  const points=series(20).filter(i=>tiles[i]).map(i=>[i%5,Math.floor(i/5)]);
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const wide=bottom-top+1,high=Math.max(...xs)-left+1;
  const changed=points.map(([x,y])=>{
    if(op==='turn')return [Math.min(left,5-wide)+bottom-y,Math.min(top,4-high)+x-left];
    return [x+(op==='east')-(op==='west'),y+(op==='south')-(op==='north')];
  });
  if(changed.some(([x,y])=>x<0||x>=5||y<0||y>=4))return null;
  const next=blank(20);
  changed.forEach(([x,y])=>{next[y*5+x]=1;});
  return next;
}
const reserve={
  init:c=>({tiles:[...c.land],pick:-1,rows:[],wall:[],message:''}),
  moves:v=>[...codes('plot',20),'east','west','north','south','turn','file',...codes('sign',v.rows.length),...codes('remove',v.rows.length)],
  act(v,op){
    v.message='';
    const i=part(op);
    if(op.startsWith('plot-')){
      if(v.pick<0||v.tiles[v.pick]===v.tiles[i])v.pick=v.pick===i?-1:i;
      else{
        [v.tiles[v.pick],v.tiles[i]]=[v.tiles[i],v.tiles[v.pick]];
        v.pick=-1;
      }
      return;
    }
    v.pick=-1;
    if(op==='file')fileRow(v,[...v.tiles]);
    else if(op.startsWith('sign-'))v.wall=toggle(v.wall,i);
    else if(op.startsWith('remove-')){
      v.rows.splice(i,1);
      v.wall=v.wall.filter(k=>k!==i).map(k=>k>i?k-1:k);
    }else{
      const next=transformLand(v.tiles,op);
      if(next)v.tiles=next;else v.message='移过去会越过地图边界，地块留在原处。';
    }
  },
  issue(v){
    if(!equalRows(v.rows,bestLand))return '整圈都围时，图册中有遗漏或不是最省的摆法。位置不同就要分开收录。';
    return equalRows(v.wall.map(i=>v.rows[i]),wallLand)?'':'第一单的图已找全，再圈出借北墙以后仍是全岛用料最少的图。';
  },
  facts:v=>`12 格 · 整圈 ${boundary(v.tiles).length} 米 · 借墙 ${boundary(v.tiles,5,true).length} 米 · 已存 ${v.rows.length} 张`
};

export const footprints=[2,3,4,6], testDepths=[0.5,2,2.5,3,6,6.5,7];
export const unknownBlock=i=>{
  const [length,width]=[[2,1],[3,1],[2,2],[3,2]][Math.floor(i/5)];
  return {length,width,height:i%5+1};
};
export const observeBlock=(i,depth)=>displacement(tank,unknownBlock(i),depth);
export const possibleBlocks=series(20).filter(i=>observeBlock(i,1).final===1.5);
export const secretBlock=c=>possibleBlocks[(c.seed+2)%possibleBlocks.length];
export const safeTests=series(testDepths.length).filter(j=>{
  const readings=possibleBlocks.map(i=>observeBlock(i,testDepths[j]));
  return readings.every(r=>!r.overflow)&&new Set(readings.map(r=>r.final)).size===readings.length;
});
const soundings={
  init:()=>({models:[],tests:[],trial:0,locked:false,pick:-1,message:''}),
  moves:v=>v.locked?['edit',...v.models.map(i=>'pick-'+i)]:[
    ...codes('model',20),...codes('trial',testDepths.length),'sign','measure'],
  act(v,op){
    v.message='';
    if(op.startsWith('model-'))v.models=toggle(v.models,part(op)).sort((a,b)=>a-b);
    else if(op==='sign')v.tests=toggle(v.tests,v.trial);
    else if(op==='edit')Object.assign(v,{locked:false,pick:-1});
    else if(op==='measure'){
      if(!eqSet(v.models,possibleBlocks))v.message='先核对旧记录，候选测量块还有遗漏或不适合的。';
      else if(!eqSet(v.tests,safeTests))v.message='请找全不会溢水、又能确保每一种候选块读数都不同的水深。';
      else if(!v.tests.includes(v.trial))v.message='选一个已盖章的水深做实测。';
      else v.locked=true;
    }else choice(v,op);
  },
  issue(v,c){
    if(!v.locked||!eqSet(v.models,possibleBlocks)||!eqSet(v.tests,safeTests))return '还缺完整的候选表和一次能区分所有候选的实测。';
    return v.pick===secretBlock(c)?'':'交来的测量块与实测水位不符。';
  },
  facts:v=>`候选 ${v.models.length} 块 · 盖章 ${v.tests.length} 档 · 复测初深 ${testDepths[v.trial]} 分米`
};

export const challengeModels={relay,narrows,cutstock,customs,dispatch,turntide,reserve,soundings};
