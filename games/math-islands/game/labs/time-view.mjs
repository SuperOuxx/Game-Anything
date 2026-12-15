import {series} from './shared.mjs';
import {gateBand,gateProof,lightAt,machines,readings,repeat,sailLabels,signalAt,strip,strips,vessels} from './time.mjs';
import {boat,group,line,svg,text,wavelets} from './art.mjs';
import {badge,caption,cells,label,paper,row} from './widgets.mjs';

export const lamp = id => `<span class="signal-light color-${id}" role="img" aria-label="${['红圆','蓝三角','黄方块'][id]}">${'●▲■'[id]}</span>`;
const band = items => row(items.map(lamp).join(''),'signal-strip');
function patternView({v},{b}) {
  const lines = strips(v.cuts);
  const output = repeat(lines[0],18);
  return `${label('灯塔的前 12 拍')}${band(strip)}
    ${caption('点拍号，在这一拍之后剪开。再点相同位置可以接回去。')}
    <div class="signal-cuts">${series(11).map(i => b(`cut-${i+1}`,`${i+1} ✂`,v.cuts.includes(i+1),'',
      `第 ${i+1} 拍后剪开`)).join('')}</div>
    ${paper(label('从每段第一拍起对齐')+`<div class="overlaid-strips">${lines.map(band).join('')}</div>`)}
    ${row(b('run','用第一段驱动灯机',null,'accent'))}
    ${v.run ? label('试放 · 前 12 拍')+band(output.slice(0,12))+label('接着播放第 13 至 18 拍')+band(output.slice(12)):''}`;
}
function beaconView({v,c},{b,tabs}) {
  return `${label('最初记录 · 从第 1 拍开始')}${band([0,1,0,1])}
    ${caption('只看最初四拍，圈出所有可能的灯机。每台都从头重复自己的灯带。')}
    ${cells(2,machines.map((seq,i) => b(`allow-${i}`,`${i?'乙':'甲'}机${band(seq)}`,v.possible.includes(i),'lamp-choice')).join(''))}
    ${caption('点拍号观测。最后选中的那一拍会随单送回灯塔。')}
    ${cells(5,series(15).map(i => b(`probe-${i+1}`,`<small>${i+1}</small>${v.seen.includes(i+1) ? lamp(lightAt(c.machine,i+1)):'？'}`,
      v.evidence===i+1,'probe',`观测第 ${i+1} 拍`)).join(''),'probes')}
    ${tabs('pick',['签收甲机','签收乙机'],v.pick)}`;
}
function signalsView({v},{b,tabs}) {
  return `${tabs('group',['标为青班','标为金班'],v.group)}
    ${cells(4,series(8).map(i => b(`mark-${i}`,`<small>第 ${i+1} 拍</small><b>${signalAt(i+1)} 盏</b>${['待分班','青班','金班'][v.marks[i]]}`,
      !!v.marks[i],'signal-count team-'+v.marks[i])).join(''))}
    ${tabs('target',v.numbers.map((n,i) => `第 ${i+9} 拍 · ${n || '？'} 盏`),v.target)}
    ${caption('选中一拍，再在下面排亮灯的数量。')}${cells(5,series(10).map(i => b('value-'+(i+1),i+1,v.numbers[v.target]===i+1)).join(''))}`;
}
function gatesView({v},{b,slider}) {
  const valid = gateProof(v);
  const bandRow = (field,on) => cells(6,series(12).map(i => b(`${field}-${i}`,`${i+1}`,!!on[i],'',`${field === 'a'?'甲':'乙'}闸第 ${i+1} 拍`)).join(''),'gate-band');
  return `${caption('点数字标出开闸拍。亮色为开，空白为关。')}${label('甲闸 · 第 4 拍起，每 4 拍一次')}${bandRow('a',v.a)}
    ${label('乙闸 · 第 1 拍起，每 6 拍一次')}${bandRow('b',v.b)}
    ${slider('span',v.span,0,12,'从第 1 拍起，标出重复段终点',v.span?`第 ${v.span} 拍`:'未标')}
    ${valid ? paper(label('原图已核完，现在平移乙闸')+slider('first',v.first,1,6,'乙闸首开',`第 ${v.first} 拍`)+
      caption('上行为甲闸，下行为改过的乙闸。选一拍试航。')+
      cells(6,gateBand(v.first,6).map((x,i) => b('time-'+(i+1),`<small>${i+1}</small><span>${v.a[i]?'●':'○'}</span><span>${x?'●':'○'}</span>`,
        v.time===i+1,'gate-report',`第 ${i+1} 拍试航`)).join(''),'gate-band')) : ''}`;
}

export function river(v,reading=readings(v.mode,v.tick,v.delay),craft=vessels(v.mode,v.delay)) {
  const {left,right,gap}=reading;
  const [a,b]=craft;
  const x = n => 39+22*n;
  const water = `<path d="M0 10H606V245H0Z" fill="#bedaD9"/>
    ${group(-10,20,wavelets(620,12))}
    <path d="M0 240Q220 234 606 242V300H0Z" fill="#eadeb7"/>
    ${series(25).map(i => line(x(i),238,x(i),i%2 ? 247:253,'#6b7760',2)+
      (i%2 ? '' : text(x(i),274,i,17))).join('')}`;
  const boats = `${line(x(a.x),79,x(left),79,'#b85c3c',3,'stroke-dasharray="4 6"')}
    ${line(x(b.x),184,x(right),184,'#326d70',3,'stroke-dasharray="4 6"')}
    ${line(x(left),83,x(left),236,'#ac6449',2,'stroke-dasharray="6 5"')}
    ${line(x(right),186,x(right),236,'#326d70',2,'stroke-dasharray="6 5"')}
    ${boat(x(left),72,'#c06e48',false,.85)}
    ${v.mode===3 ? group(x(right),185,'<path d="M-28 50V15h56v35" fill="#946440"/><path d="M-16 15V-15H16V15Z" fill="#fff5d5"/><path d="M-21-15 0-34 21-15Z" fill="#b6644b"/>') :
      boat(x(right),181,'#326d70',v.mode === 0,.85)}
    ${line(x(left),112,x(right),112,'#335c59',3)}
    ${[left,right].map(n => line(x(n),105,x(n),119,'#335c59',3)).join('')}
    ${gap > 3 ? text(x((left+right)/2),104,`${gap} 格`,16) : ''}
    ${v.flag>=0 ? group(x(v.flag),236,'<path d="M0 0V-41" stroke="#8b6436" stroke-width="3"/><path d="M0-43 26-33 0-24Z" fill="#d68c33"/>') : ''}`;
  return svg(606,290,`甲在 ${left} 格，${v.mode===3?'引航员':'乙'}在 ${right} 格`,water+boats,'river');
}
function shipView({t,v,playing},{b,slider,locked}) {
  const modes = t.id === 'current' ? [1,2,3] : [v.mode];
  const [a,d] = vessels(v.mode,v.delay);
  const speed = n => n ? `${n>0?'→':'←'} ${Math.abs(n)} 格/拍`:'固定';
  const records = modes.map(i => v.reports[i] ?
    badge(`${sailLabels[i]}　${v.reports[i].tick/2} 拍 · ${v.reports[i].flag} 格`):'').join('');
  return `${modes.length>1 ? row(modes.map(i => b(`mode-${i}`,sailLabels[i],i===v.mode)).join(''),'lab-tabs'):''}
    ${row(badge(`橙船 ${speed(a.speed)}`)+badge(v.mode===3?'引航员固定在岸边':`青船 ${speed(d.speed)}`)+badge(v.mode>1?'水流 → 1 格/拍':'静水'))}
    ${v.mode===3 ? slider('delay',v.delay,0,4,'甲船系在岸边等待',`${v.delay} 拍`):''}
    ${river(v)}
    ${slider('tick',v.tick,0,12,'时间针 · 每小格半拍',`第 ${v.tick/2} 拍`)}
    ${row(`<button class="lab-key accent" data-ui="sail" ${locked?'disabled':''}>${playing?'暂停试航':v.tick===12?'从头试航':'自动试航'}</button>`+
      b('freeze','留下定格',null))}
    ${v.logs.length ? paper(v.logs.map(log => {
      const r = readings(log.mode,log.tick,log.delay);
      return caption(`${sailLabels[log.mode]}${log.mode===3?` · 等候 ${log.delay} 拍`:''} · ${r.t} 拍 · 位置 ${r.left} / ${r.right} 格 · 间距 ${r.gap} 格`);
    }).join('')):''}
    ${t.id==='chase'?paper(label('两张定格相差 1 拍，间距缩小几格？')+
      row(series(7).map(i=>b('change-'+i,i+' 格',v.change===i)).join(''))):''}
    ${slider('flag',v.flag,-1,24,'岸边插旗',v.flag<0?'未插旗':`第 ${v.flag} 格`)}
    ${row(b('report','给当前时刻和旗位盖章',null,'accent'))}${records ? row(records):''}
    ${caption('第 0 拍开始，到河段端点就停靠。定格最多留三张，试航不计时。')}`;
}

export const timeViews = {pattern:patternView,beacon:beaconView,signals:signalsView,gates:gatesView,
  meet:shipView,chase:shipView,current:shipView};
