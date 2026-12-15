import {series} from './shared.mjs';
import {batteryPlan,carTotals,durations,inventory,jobLabels,ledgerLabels,operations,shiftResult,transfers,validBills,wheelCount} from './workshop.mjs';
import {cart,crate,svg} from './art.mjs';
import {badge,caption,cells,label,notice,paper,readout,row} from './widgets.mjs';

const box = svg(56,48,'一只木箱',crate(2,45),'box-icon');
function rewindView({v},{b}) {
  const reverse = inventory(20,v.log);
  const run = inventory(reverse.path.at(-1),[0,2]);
  const trail = (result,log) => row(result.path.map((x,i) =>
    `${i ? `<small>${operations[log[i-1]]} →</small>`:''}<span class="stock-box">${box}${x} 箱</span>`).join('') +
    (result.invalid ? badge('无法出库') : ''),'inventory-trail');
  return `${caption('原日志　送出 4 箱 → 数量翻倍 → 货架上有 20 箱')}
    ${paper(label('从末尾开始倒放')+trail(reverse,v.log))}
    ${cells(2,operations.map((name,i) => b(`card-${i}`,name)).join(''),'choice-grid')}
    ${row(b('erase','取下末张')+b('forward','按原日志正放',null,'accent'))}
    ${v.replay && !reverse.invalid ? paper(label('按原顺序重放')+trail(run,[0,2])):''}`;
}
function manifestView({v},{b,slider}) {
  const labels = ['空箱颜色','剩余件数','码头名称'];
  const result = ['木箱是桔黄色。','散件架剩 2 件。','从启航港送来。'];
  const bills = validBills(v.bills);
  const cargo = series(20).map(i => `<i class="${i<v.tray ? 'packed':''}"></i>`);
  return `${cells(5,series(5).map(i => `<div class="packing-case">${cargo.slice(4*i,4*i+4).join('')}</div>`).join(''),'packs')}
    ${slider('count',v.tray,0,19,'盘中货物',`${v.tray} 件`)}
    ${caption(`装满 ${Math.floor(v.tray/4)} 箱 · 散件 ${v.tray%4} 件`)}
    ${cells(2,v.bills.map((n,i) => b('bill-'+i,`记到单 ${i?'B':'A'}<strong>${n>=0?n+' 件':'空白'}</strong>`,n>=0,'bill')).join(''))}
    ${bills ? paper(label('两份都符合原日志。找档案员申请一条新记录。')+
      row(labels.map((name,i) => b('clue-'+i,name,v.clue===i)).join(''))+
      (v.clue>=0 ? readout(result[v.clue]):'')+(v.clue===1 ? row(b('confirm',`给 ${v.tray} 件盖确认章`,null,'accent')):'')) :
      caption('两份来源不同又都说得通，档案室才会开放。')}`;
}
function ledgerView({v},{b}) {
  const original = ['乙给甲 3 箱','乙翻倍','乙给甲 4 箱'];
  const changed = ['甲给乙 3 箱','乙减半','甲给乙 4 箱'];
  const {path,invalid} = transfers(v.row);
  return `<div class="ledger-table">
    <div><span>点一行改箭头</span><span>甲仓</span><span>乙仓</span></div>
    <div><strong>开仓</strong><b>12</b><b>4</b></div>
    ${original.map((name,i) => `<div>${b('flip-'+i,v.row===i?changed[i]:name,v.row===i)}
      ${[0,1].map(j => `<span>${v.replay && path[i+1] ? path[i+1][j]:'—'}</span>`).join('')}</div>`).join('')}
    <div><strong>目标盘点</strong><b>13</b><b>10</b></div>
    </div>${row(b('forward','重放调拨和加工',null,'accent'))}
    ${v.replay && invalid>=0 ? notice(`第 ${invalid+1} 行中断，仓库不能出现负数或半箱。`):''}
    ${v.replay && v.row>=0 ? paper(label(`只改第 ${v.row+1} 行 · 这次重放的结果是？`)+
      cells(2,ledgerLabels.map((name,i)=>b('result-'+i,name,v.findings[v.row]===i)).join(''))):''}
    ${label('三次核对单')}${cells(3,v.findings.map((mark,i)=>
      readout(`改第 ${i+1} 行<br><b>${ledgerLabels[mark]||'待记录'}</b>`)).join(''))}`;
}

const littleCart = type => svg(86,65,['','两轮车','四轮车','带棚车'][type],cart(type),'cart-icon');
function fleetBoard(v,b,canopy=false) {
  const types = ['空车位','两轮','四轮','带棚四轮'];
  return `${row(b('small','全两轮')+b('large','全四轮')+b('clear','空车库'))}
    ${cells(4,v.fleet.map((type,i) => b('car-'+i,
      `${type?littleCart(type):'<span class="vacant-car">＋</span>'}<small>${types[type]}</small>`,null,'parking-spot',
      `车位 ${i+1}，${types[type]}，点按换车`)).join(''),'parking')}
    ${caption(`点车位换车 · 两轮 → 四轮${canopy?' → 带棚四轮':''} → 两轮`)}
    ${readout(`${v.fleet.filter(Boolean).length} 辆车 · 共 ${wheelCount(v.fleet)} 只轮`)}`;
}
function garageView({t,v},{b}) {
  if (t.id === 'garage') {
    const head=label('检修单 · 8 辆车，22 只轮');
    if(!v.base)return head+fleetBoard(v,b)+row(b('order','留作底单，规划换车',null,'accent'))+notice(v.message);
    const before=wheelCount(v.base);
    return `${head}${readout(`底单共 ${before} 轮 · 点车位挂上或撤下换车牌`)}
      ${cells(4,v.fleet.map((type,i)=>b('mark-'+i,
        `${littleCart(type)}<small>${v.marked.includes(i)?(v.trial?'已换':'待换'):'原车'} · ${type*2} 轮</small>`,
        v.marked.includes(i),'parking-spot',`车位 ${i+1}，${type*2} 轮${v.marked.includes(i)?'，挂了换车牌':''}`)).join(''),'parking')}
      ${caption('挂好牌后一起换车。改动标记会先回到底单。')}
      ${row(b('edit','重选底单')+b('swap','一起试换',null,'accent'))}
      ${v.trial?readout(`试换前 ${before} 轮 → 试换后 ${wheelCount(v.fleet)} 轮`):''}`;
  }
  const ready = t.model.moves(v).includes('receipt');
  return `${fleetBoard(v,b,true)}${caption('存单顺序为两轮 / 普通四轮 / 带棚四轮')}
    ${cells(2,v.variants.map((f,i) => b('save-'+i,`存单 ${i?'B':'A'}<strong>${f?carTotals(f).join(' / '):'空白'}</strong>`,!!f,'bill')).join(''))}
    ${v.receipt ? notice('领用记录找到了。这一批共领了 2 张棚布。') :
      row(b('receipt','领取棚布单',null,'accent')+(ready ? '' : badge('先备好两份不同的车单')))}`;
}
function returnsView({v},{b,tabs}) {
  const wheel = (i,tag,on,kind) => b(`${v.mode?'spare':'wheel'}-${i}`,
    `<span>${i+1}</span><small>${tag}</small>`,on,'wheel '+kind,`${i+1} 号轮子 ${tag}`);
  const pairs = series(23).map(i => {
    const n = v.pairs.findIndex(pair => pair.includes(i));
    const tag = n>=0 ? `${n+1} 对` : v.loose===i ? '孤轮' : v.pick===i ? '选中' : '';
    return wheel(i,tag,!!tag,v.loose===i?'spare-wheel':v.pick===i?'picked-wheel':'');
  });
  return `${tabs('mode',['第一单 · 23 轮','第二单 · 34 轮'],v.mode)}
    ${v.mode === 0 ?
      `${caption('依次点两只配对。点配好的轮可拆开。选中单只后可以圈为孤轮。')}
      <div class="wheels">${pairs.join('')}</div>${row(b('loose','圈为孤轮',null,'accent'))}` :
      `${fleetBoard(v,b)}${caption('按编号顺序装到车上。点编号，标退装不下的轮。')}
      <div class="wheels">${series(34).map(i => wheel(i,v.unmatched.includes(i)?'标退':'',v.unmatched.includes(i),'spare-wheel')).join('')}</div>`}`;
}
function energyView({v},{b}) {
  const plan=v.other||v.events;
  const head=v.other?'乙单 · 点两张卡互换，可换多次':'甲单 · 点事件卡翻面';
  const signed=x=>x?'+5':'−2';
  const total=batteryPlan(v.events).net;
  const cards=cells(5,plan.map((x,i)=>b((v.other?'pair-':'event-')+i,
    `<small>第 ${i+1} 次</small><b>${signed(x)}</b>${v.pick===i?'待换':x?'发电':'耗电'}`,
    v.other?v.pick===i:!!x,'power-event',`第 ${i+1} 次，${x?'发电 5 格':'耗电 2 格'}`)).join(''),'power-log');
  const original=paper(label('甲单 · 原顺序')+cells(5,v.events.map((x,i)=>
    `<span class="power-slip"><small>${i+1}</small>${signed(x)}</span>`).join('')));
  return `${v.other?original:''}${label(head)}${cards}
    ${readout(`起始 0 格 · 计划净变化 ${total} 格`)}
    ${v.other?
      label('乙单 · 第几次最先缺电？')+
      cells(5,plan.map((_,i)=>b('cut-'+i,i+1,v.cut===i,'',`第 ${i+1} 次无法执行`)).join(''))+
      row(b('edit','重新编辑甲单',null,'link-key'))+caption('改回甲单会清空乙单。改动乙单顺序后，需重新标记。'):
      row(b('copy','复制到乙单，调换顺序',null,'accent'))}`;
}

function shiftView({v},{b,tabs,locked}) {
  const starts = v.starts[v.mode], lengths = durations(v.mode), result = shiftResult(starts,v.mode);
  return `${v.trial ? tabs('mode',['锯木 4 分','锯木 8 分'],v.mode) : label('第一份排班 · 先让它能执行')}
    ${caption('横拖彩条调整工序的起点。浸泡自动进行，工人负责锯木和装配。')}
    <div class="schedule-board">
      ${starts.map((start,i) => `<label class="schedule-job">
        <span>${jobLabels[i]} ${lengths[i]} 分　<b>第 ${start} 至 ${start+lengths[i]} 分钟</b></span>
        <span class="schedule-line" style="--start:${start};--length:${lengths[i]}">
          <span class="shift-bar job-${i}">${jobLabels[i]}</span>
          <input type="range" min="0" max="12" step="1" value="${start}" aria-label="${jobLabels[i]}开始分钟" data-lab-slider="job${i}" ${locked?'disabled':''}>
        </span></label>`).join('')}
      <div class="shift-scale">${series(6).map(i => `<span>${i*4}</span>`).join('')}</div>
    </div>
    ${result.feasible ? readout(`第 ${result.finish} 分钟完工`) : notice('装配开始的时候，准备工作还未结束。')}
    ${v.trial ? `${caption(`第一份可行排班在第 ${v.trial[2]+3} 分钟完工。现在圈出说明本单不能更早的工序。`)}
      ${row(jobLabels.map((name,i) => b('chain-'+i,name,v.chains[v.mode].includes(i))).join(''))}` :
      row(b('trial','留下可行排班',null,'accent'))}`;
}
export const workshopViews = {rewind:rewindView,manifest:manifestView,ledger:ledgerView,
  garage:garageView,canopy:garageView,returns:returnsView,energy:energyView,shifts:shiftView};
