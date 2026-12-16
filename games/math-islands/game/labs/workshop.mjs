import {blank, choice, codes, eqSet, part, same, series, sum, toggle} from './shared.mjs';

const stock = n => Number.isInteger(n) && n >= 0;
export const operations = ['送出 4 箱','收回 4 箱','数量翻倍','留下一半'];
export function inventory(start, log) {
  const path = [start];
  if (!stock(start)) return {path,invalid:true};
  for (const op of log) {
    const value = path.at(-1);
    const next = [value-4,value+4,value*2,value/2][op];
    if (!stock(next)) return {path, invalid:true};
    path.push(next);
  }
  return {path, invalid:false};
}
const rewind = {
  init: () => ({log:[], replay:false}),
  moves: v => [...(v.log.length < 2 ? codes('card',4) : ['forward']), ...(v.log.length ? ['erase'] : [])],
  act(v,op) {
    if (op === 'forward') v.replay = true;
    else {
      v.replay = false;
      if (op === 'erase') v.log.pop();
      else v.log.push(part(op));
    }
  },
  issue(v) {
    if (!v.replay) return '倒放两步后，还要按原来的日志正放一遍。';
    const undo = inventory(20,v.log);
    if (undo.invalid) return '途中出现了负数或半箱，仓库只收完整的箱子。';
    const run = inventory(undo.path.at(-1),[0,2]);
    return !run.invalid && same(run.path,undo.path.reverse()) ? '' : '按原日志正放，途中库存与倒放的同一时刻对不上。';
  },
  facts: v => `从末尾倒放 · ${inventory(20,v.log).path.join(' → ')} 箱`
};

export function validBills(bills, hasRemainder = false) {
  return bills.length === 2 && bills[0] !== bills[1] &&
    bills.every(n => stock(n) && Math.floor(n/4) === 3 && (!hasRemainder || n%4 > 0));
}
const manifest = {
  init: () => ({tray:0,bills:[-1,-1],clue:-1,confirmed:-1}),
  moves: v => [
    ...codes('count',20), ...codes('bill',2),
    ...(validBills(v.bills) ? codes('clue',3) : []),
    ...(v.clue === 1 ? ['confirm'] : [])
  ],
  act(v,op) {
    if (op.startsWith('count-')) v.tray = part(op);
    else if (op.startsWith('bill-')) {
      v.bills[part(op)] = v.tray;
      v.confirmed = v.clue = -1;
    } else if (op === 'confirm') v.confirmed = v.tray;
    else { v.confirmed = -1; choice(v,op); }
  },
  issue(v) {
    if (!validBills(v.bills)) return '要交两份原数不同、装完都符合日志的物资单。原日志没有写零头一定存在。';
    if (v.clue !== 1) return '有了这条记录，是否仍然能写出不同的原数？';
    if (v.confirmed < 0) return '用新记录重新装一盘，盖章确认最后的原数。';
    return Math.floor(v.confirmed/4) === 3 && v.confirmed%4 === 2 ? '' : '确认单上的满箱数或散件数与补来的记录不符。';
  },
  facts: v => `两份来源 ${v.bills.map(n => n<0?'—':n).join('、')} 件 · 确认 ${v.confirmed<0?'—':v.confirmed} 件`
};

export function transfers(flip) {
  const path = [[12,4]];
  for (let row=0; row<3; row++) {
    const [a,b] = path.at(-1), direction = flip === row ? -1 : 1;
    const next = row === 0 ? [a+3*direction,b-3*direction] :
      row === 1 ? [a,b*(direction === 1 ? 2 : 0.5)] : [a+4*direction,b-4*direction];
    if (!next.every(stock)) return {path,invalid:row,reason:next.some(n=>n<0)?0:1};
    path.push(next);
  }
  return {path, invalid:-1};
}
export const ledgerLabels=['库存不足','出现半箱','收仓对不上','全部符合'];
function ledgerResult(row) {
  const {path,invalid,reason}=transfers(row);
  if(invalid>=0) return reason;
  return same(path.at(-1),[13,10]) ? 3 : 2;
}
const ledger = {
  init: () => ({row:-1, replay:false,findings:[-1,-1,-1]}),
  moves: v => [...codes('flip',3),'forward',...(v.replay&&v.row>=0 ? codes('result',ledgerLabels.length) : [])],
  act(v,op) {
    if (op === 'forward') v.replay = true;
    else if (op.startsWith('result-')) v.findings[v.row]=part(op);
    else { v.row = v.row === part(op) ? -1 : part(op); v.replay = false; }
  },
  issue(v) {
    if (v.findings.includes(-1)) return '还有改法没核对。分别只改第一、第二、第三行，重放后记录每一种结果。';
    if (!v.findings.every((mark,i)=>mark===ledgerResult(i))) return '核对单上有记录和实际重放不符。先看每步能不能执行，再核对收仓数。';
    return '';
  },
  facts: v => `已核对 ${v.findings.filter(n=>n>=0).length}/3 种 · `+(v.replay ?
    `甲 / 乙 · ${transfers(v.row).path.map(pair => pair.join('/')).join(' → ')} 箱` :
    `甲 / 乙 · 开仓 12 / 4 箱 · ${v.row<0?'尚未改动':'已改第 '+(v.row+1)+' 行'} · 待重放`)
};

export const wheelCount = fleet => sum(fleet.map(type => [0,2,4,4][type]));
export const carTotals = fleet => [1,2,3].map(t => fleet.filter(x => x === t).length);
export const correctFleet = fleet => fleet.length === 8 && !fleet.includes(0) && wheelCount(fleet) === 22;
const fleetOps = ['small','large','clear',...codes('car',8)];
function switchCar(fleet,op,types = 2) {
  if (op.startsWith('car-')) {
    const i = part(op);
    fleet[i] = fleet[i] === types ? 1 : fleet[i]+1;
  } else fleet.fill({small:1,large:2,clear:0}[op]);
}
const garage = {
  init: () => ({fleet:blank(8),base:null,marked:[],trial:false,message:''}),
  moves: v => v.base ? [...codes('mark',8),'edit','swap'] : [...fleetOps,'order'],
  act(v,op) {
    v.message='';
    if(op==='order'){
      if(v.fleet.includes(0))v.message='底单要有八辆车，先把车位填满。';
      else if(correctFleet(v.fleet))v.message='这队车已经合格，请选一队需要换车的车队作底单。';
      else v.base=[...v.fleet];
    }else if(op==='edit')Object.assign(v,{fleet:[...v.base],base:null,marked:[],trial:false});
    else if(op==='swap'){
      v.fleet=v.base.map((type,i)=>v.marked.includes(i)?3-type:type);
      v.trial=true;
    }else if(op.startsWith('mark-')){
      v.fleet=[...v.base];
      v.marked=toggle(v.marked,part(op));
      v.trial=false;
    }else switchCar(v.fleet,op);
  },
  issue(v) {
    if(!v.base)return '还需要一份有八辆车、轮数不合的底单。';
    if(!v.trial)return '在底单上标记要换的车位，再一起试换。';
    if(!correctFleet(v.fleet))return '试换后的轮数和检修单不符，可以改标记再试。';
    return v.marked.length===Math.abs(22-wheelCount(v.base))/2?'':'轮数合格，但这份计划里有些换车动作互相抵消了。';
  },
  facts: v => v.base ? `底单 ${wheelCount(v.base)} 轮 · 标出 ${v.marked.length} 辆 · ${v.trial?'试换后 '+wheelCount(v.fleet)+' 轮':'待试换'}`:
    `${v.fleet.filter(Boolean).length} 辆车 · 共 ${wheelCount(v.fleet)} 轮`
};

const returns = {
  init: () => ({mode:0, pairs:[], pick:-1, loose:-1, fleet:blank(8), unmatched:[]}),
  moves(v) {
    return ['mode-0','mode-1',...(v.mode ? [...fleetOps,...codes('spare',34)] :
      [...codes('wheel',23),...(v.pick < 0 ? [] : ['loose'])])];
  },
  act(v,op) {
    if (op.startsWith('mode-')) return choice(v,op);
    const i = part(op);
    if (op.startsWith('spare-')) v.unmatched = toggle(v.unmatched,i);
    else if (v.mode) switchCar(v.fleet,op);
    else if (op === 'loose') { v.loose = v.pick; v.pick = -1; }
    else if (v.pairs.some(pair => pair.includes(i))) v.pairs = v.pairs.filter(pair => !pair.includes(i));
    else if (v.loose === i) v.loose = -1;
    else if (v.pick === i) v.pick = -1;
    else if (v.pick < 0) v.pick = i;
    else { v.pairs.push([v.pick,i]); v.pick = -1; }
  },
  issue(v) {
    if (v.loose < 0 || !eqSet([...v.pairs.flat(),v.loose],series(23))) return '23 轮单缺少完整证据。每只轮子都要入对或作为唯一的孤轮标出。';
    if (!v.fleet.every(t => t === 2)) return '34 轮单要先展示八个车位能装上的最多轮数。';
    return eqSet(v.unmatched,series(34).slice(wheelCount(v.fleet))) ? '' : '从头按顺序装轮后，退回标记没有恰好盖住装不上的那些轮。';
  },
  facts: v => `${v.pairs.length} 对 · ${+(v.loose >= 0)} 只孤轮 · 另一单装 ${wheelCount(v.fleet)} 轮，标退 ${v.unmatched.length} 轮`
};
const canopy = {
  init: () => ({fleet:blank(8), variants:[null,null], receipt:false}),
  moves(v) {
    return [...fleetOps, ...codes('save',2), ...(twoFleets(v) ? ['receipt'] : [])];
  },
  act(v,op) {
    if (op === 'receipt') v.receipt = true;
    else if (op.startsWith('save-')) { v.variants[part(op)] = [...v.fleet]; v.receipt = false; }
    else switchCar(v.fleet,op,3);
  },
  issue(v) {
    if (!twoFleets(v)) return '两张车单都要符合轮数和车数，且带棚车的数量不同。';
    if (!v.receipt) return '两份证据备好了，可以去领棚布单。';
    return correctFleet(v.fleet) && carTotals(v.fleet)[2] === 2 ? '' : '现在的编组与车单或棚布领用量不符。';
  },
  facts: v => `两轮 / 四轮 / 带棚 ${carTotals(v.fleet).join(' / ')} 辆 · 共 ${wheelCount(v.fleet)} 轮`
};
function twoFleets(v) {
  return v.variants.every(f => f && correctFleet(f)) &&
    carTotals(v.variants[0])[2] !== carTotals(v.variants[1])[2];
}

// Scheduled totals and executable steps answer different questions.
export function batteryPlan(events) {
  let net=0, stop=-1;
  for (const [i,charge] of events.entries()) {
    net+=charge ? 5 : -2;
    if (net<0 && stop<0) stop=i;
  }
  return {net,stop};
}
const energy = {
  init: () => ({events:blank(10),other:null,pick:-1,cut:-1}),
  moves: v => v.other ? ['edit',...codes('pair',10),...codes('cut',10)] : [...codes('event',10),'copy'],
  act(v,op) {
    const i=part(op);
    if(op==='copy') v.other=[...v.events];
    else if(op==='edit') Object.assign(v,{other:null,pick:-1,cut:-1});
    else if(op.startsWith('event-')) v.events[i]^=1;
    else if(op.startsWith('cut-')) v.cut=v.cut===i?-1:i;
    else if(v.pick===-1) v.pick=i;
    else {
      if(v.other[v.pick]!==v.other[i]){
        [v.other[v.pick],v.other[i]]=[v.other[i],v.other[v.pick]];
        v.cut=-1;
      }
      v.pick=-1;
    }
  },
  issue(v) {
    const a=batteryPlan(v.events);
    if(a.net!==29) return '甲单上十次事件的净变化与电表日志不同。';
    if(a.stop>=0) return '从零格开始执行，甲单会在中途用到还没发出的电。';
    if(!v.other) return '甲单可以执行。还需要一份只换顺序、中途无法执行的乙单。';
    if(!v.other[0]) return '两台机器启动时都要先发电。';
    const b=batteryPlan(v.other);
    if(b.stop<0) return '按乙单从头到尾试过，每次消耗时电量都足够。';
    return v.cut===b.stop ? '' : '再看乙单。你要标出第一次没有足够电量的那张卡。';
  },
  facts: v => `发电 ${sum(v.events)} 次 · 耗电 ${10-sum(v.events)} 次 · 计划净变化 ${batteryPlan(v.events).net} 格`+
    (v.other ? ' · 乙单'+(v.cut<0?'未标停机处':`标记第 ${v.cut+1} 次`):'')
};

export const jobLabels = ['浸泡','锯木','装配'];
export const durations = mode => [6,mode ? 8 : 4,3];
export function shiftResult(starts,mode) {
  const [soak,saw,assemble] = starts, lengths = durations(mode);
  const ready = Math.max(soak+lengths[0],saw+lengths[1]);
  return {feasible:assemble>=ready,finish:assemble+lengths[2],limit:Math.max(...lengths.slice(0,2))+lengths[2]};
}
const shifts = {
  init: () => ({mode:0, starts:[[0,0,0],[0,0,0]], trial:null, chains:[[],[]]}),
  moves(v) {
    return [...series(3).flatMap(i => codes(`job${i}`,13)), 'trial',
      ...(v.trial ? ['mode-0','mode-1',...codes('chain',3)] : [])];
  },
  act(v,op) {
    if (op === 'trial') {
      if (!v.mode && shiftResult(v.starts[0],0).feasible) v.trial = [...v.starts[0]];
    } else if (op.startsWith('mode-')) choice(v,op);
    else if (op.startsWith('chain-')) v.chains[v.mode] = toggle(v.chains[v.mode],part(op));
    else v.starts[v.mode][Number(op[3])] = part(op);
  },
  issue(v) {
    if (!v.trial || !shiftResult(v.trial,0).feasible) return '先交一份可执行的排班。装配开始时，两项准备都要结束。';
    for (const i of [0,1]) {
      const {feasible,finish,limit} = shiftResult(v.starts[i],i);
      const msg = `锯木 ${durations(i)[1]} 分钟的订单`;
      if (!feasible) return `${msg}里，开始装配时还有工序没结束。`;
      if (finish !== limit) return `${msg}可以完成，但工人或机器还有能缩短的等待。`;
      const chain = v.chains[i];
      if (chain.length !== 2 || !chain.includes(2) || sum(chain.map(k => durations(i)[k])) !== finish) {
        return `${msg}的证据还不能说明为什么不能更早。圈出一条必须接着做、总长正好到完工时刻的工序链。`;
      }
    }
    return '';
  },
  facts: v => v.starts.map((s,i) => `锯木 ${durations(i)[1]} 分 · ${shiftResult(s,i).feasible ? `第 ${s[2]+3} 分钟完工`:'工序冲突'}`).join('　')
};

export const workshopModels = {rewind, manifest, ledger, garage, returns, energy, canopy, shifts};
