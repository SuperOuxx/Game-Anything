import {button,pill,portrait} from '../ui.mjs'
import {range,names} from '../tools.mjs'
import {svg,box,dot,label,stroke,ink,pine,group} from '../art.mjs'
import {fig,gardenGrid} from './town.mjs'
import {bridges} from './models.mjs'
import {gates} from '../letters/express.mjs'
import {changedBoards} from './changes.mjs'
import {readAt} from '../letters/lake.mjs'

function channel(t,v){
  const shows=t.shows.concat(range(6).map(i=>t.fields[0].items[v.shows[i]]||'…'))
  return '<div class="channels">'+shows.map((show,i)=>'<div class="slot '+(i>7?'blank':'')+'"><b>'+(i+1)+'</b>'+show+'</div>').join('')+'</div>'
}
function posters(t){
  const road=(points,y)=>stroke('M26 '+y+'H398','#c3955d',9)+points.map(i=>pine(26+31*i,y,.43)).join('')
  const ring=range(12).map(i=>dot(517+54*Math.sin(i*Math.PI/6),80-54*Math.cos(i*Math.PI/6),4,'#966b44')).join('')
  return svg('0 0 608 188',road(t.original.pine,62)+road(t.original.lake,150)+
    dot(517,80,54,'none','#c3955d',8)+ring+t.original.ring.map(i=>pine(517+54*Math.sin(i*Math.PI/6),80-54*Math.cos(i*Math.PI/6),.29)).join('')+
    label(220,88,ink,15,'Pine')+label(220,176,ink,15,'Lake')+label(517,88,ink,15,'Round'),'diagram')
}
function handoff(t,v){
  const trials=Array.from(new Set([...v.checks.flat(),v.test])).filter(i=>i>=0)
  const log=trials.map(i=>{
    const {rows,stop}=t.options[i]
    return '<tr><th>'+t.fields[0].items[i]+'</th>'+range(4).map(j=>'<td>'+(rows[j]?.join(' / ')??(stop===j?'停止':'—'))+'</td>').join('')+'</tr>'
  }).join('')
  const table=log?'<small>每格为 Red / Gold，按原顺序重放</small><table class="truck"><tr><th>改行</th><th>开始</th><th>① 后</th><th>② 后</th><th>③ 后</th></tr>'+log+'</table>':''
  return '<div class="journal-lines">'+t.info.map((x,i)=>'<div><b>'+(i+1)+'</b><span>'+x+'</span><strong>'+(v.test===i?['Gold → Red · 4','Red sends half away','Red → Gold · 3'][i]:'')+'</strong></div>').join('')+'</div>'+table
}
function battery(t,v){
  return ['safe','bad'].map((k,i)=>{
    const series=t.readings({queue:v[k]})
    return fig(i?'反例':'执行单','<div class="charges">'+series.map(n=>'<span>'+n+'</span>').join('')+'</div>')
  }).join('')
}
function wall(t){
  return '<div class="gardens">'+['A','B'].map(k=>fig(k+' · 北墙在上',gardenGrid(t[k],5,4,null,true))).join('')+'</div>'
}
function basins(t){
  return svg('0 0 430 142',t.tankBases.map((b,i)=>group(110+214*i,96,1,
    box(-b*10,-46,b*20,46,0,'#8ed8dc')+
    stroke('M-'+b*10+' -82v82h'+b*20+'v-82',ink,3)+box(-15,-30,30,30,0,'#ad816a',ink,1.5)+
    label(0,-57,ink,14,'1.5 m')+label(0,26,ink,15,names[i]+' · '+b+' m²'))).join(''),'diagram')+
    '<small>原水线示意 · 各仓独立实验</small>'
}
function permit(t,v,ui) {
  const step=ui.permit||1,key='g'+step
  const nav=gates.map(n=>button('permit:'+n,'第 '+n+' 步'+(v['g'+n].length?' · '+v['g'+n].length:''),'pick '+(n===step?'selected':''))).join('')
  return '<div class="pick-list">'+nav+'</div>'+bridges(t,{...v,start:1,road:v[key]},key,'')+
    pill(key+':clear','reset','清空这张票','',!v[key].length)
}
function radio(t,v) {
  const beats=[...v.times].sort((a,b)=>a-b)
  const tag=c=>'<span class="bulb '+c+'">'+c+'</span>'
  const rows=t.bands.map((seq,i)=>'<div><b>'+names[i]+'</b><div>'+Array.from(seq).map(tag).join('')+'</div><div>'+range(3).map(j=>tag(beats[j]===undefined||v.cover===j+1?'·':readAt(seq,beats[j]+1))).join('')+'</div></div>').join('')
  return '<div class="radio"><small>一个循环　　→　　选定的观测</small>'+rows+'</div>'
}
function freight(t,v){
  const rows=t.view==='archive'?[['Small',2],['Medium',3],['Large',4]]:t.specs
  const headings=t.view==='archive'?['规格','张 / 包','包数']:['车型','轮 / 辆','袋 / 辆','单价 ¥','辆数']
  return '<table class="truck"><thead><tr>'+headings.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map((row,i)=>'<tr>'+[...row,v['abcd'[i]]].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function tide(t,v){
  const row=(n,i)=>{
    const shift=range(13).map(x=>[26+x*39,154-t.pos(x,v)[i]*3.4])
    const c=i?'#cb4733':'#207e99'
    return stroke('M'+shift.map(pt=>pt.join(' ')).join('L'),c,3)+dot(...shift[v.time],6,c,ink,2)
  }
  return svg('0 0 524 186',box(26,14,156,140,0,'#fbe2a4')+box(182,14,312,140,0,'#d1e9dd')+
    label(100,12,ink,12,'East →')+label(334,12,ink,12,'← West')+
    range(13).map(i=>stroke('M'+(26+39*i)+' 16v138','#fff6d5',1.5)+label(26+39*i,171,ink,13,i)).join('')+
    range(7).map(i=>label(12,158-i*20.4,ink,12,i*6)).join('')+row(0,0)+row(1,1),'diagram')+
    '<small>横轴 · min　纵轴 · 距西岸 m　圆点 · 当前试验</small>'
}
function prints(t,v){
  return '<div class="meadow">'+fig('↑ North',gardenGrid(v.land,4,3,'land',true))+'</div>'
}
function sealed(t,v){
  return '<div class="stones">'+t.samples.map(([a,h],i)=>fig(names[i]+' · '+a+' m² × '+h+' m',
    svg('0 0 85 76',box(42-5*a,70-12*h,10*a,12*h,3,'#c59978',ink,2)+
      stroke('M3 52h79','#3379a6',2,'stroke-dasharray="4 3"'),'diagram'))).join('')+'</div><small>蓝色虚线 · 原实验末水位</small>'
}
function people(t){
  return '<div class="people">'+t.profiles.map(([name,desc],i)=>fig(name,portrait(['Mia','Leo','Ivy','June','Noah','Rose'][i])+'<b>'+desc+'</b>')).join('')+'</div>'
}
function bio(t,v){
  const pins=[1998,...['a','b','c'].map((k,i)=>t.fields[i].items[v[k]]||'?'),2018]
  return '<div class="charges years">'+pins.map(x=>'<span>'+x+'</span>').join('')+'</div>'
}
function trip(t){
  return '<table class="truck"><thead><tr><th>Trip</th><th>Leave</th><th>Arrive</th><th>¥</th></tr></thead><tbody>'+t.rows.map(([letter,...row],i)=>'<tr><td>'+(i<3?'Bus ':'Boat ')+letter+'</td>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function weather(t,v) {
  const grid=range(19).map(i=>label(23,183-i*9,ink,9,2*i-8)+stroke('M38 '+(180-i*9)+'h367',i===4?ink:'#cad9c5',i===4?2:1)).join('')
  const markings=t.cities.map((city,i)=>{
    const temp=[-8,-2,2,6,9,12,18,26][v['abcd'[i]]]
    return group(86+90*i,144,1,(temp===undefined?'':box(-15,Math.min(0,-temp*4.5),30,Math.abs(temp)*4.5,5,temp>0?'#e57b4b':'#288aa2'))+label(0,59,ink,13,city))
  })
  return svg('0 0 422 213',grid+markings.join(''),'diagram')
}
function frames(t,v){
  return '<div class="frames">'+t.cells.map((cell,i)=>{
    const yes=v.a>=0&&v.b>=0&&i%3>=v.a%3&&i%3<=v.b%3&&Math.floor(i/3)>=Math.floor(v.a/3)&&Math.floor(i/3)<=Math.floor(v.b/3)
    return '<div class="'+(yes?'marked':'')+'"><small>'+t.fields[0].items[i]+'</small>'+cell+'</div>'
  }).join('')+'</div>'
}
export const specialBoards={
  ...changedBoards,
  people:[people],bio:[bio],week:[null],trip:[trip],weather:[weather],festival:[null],frames:[frames],
  channel:[channel],posters:[posters],handoff:[handoff],battery:[battery],wall:[wall],basins:[basins],
  permit:[permit,gates.map(n=>'g'+n).join(' ')],radio:[radio],archive:[freight],convoy:[freight],tide:[tide],
  prints:[prints,'land'],sealed:[sealed]
}
