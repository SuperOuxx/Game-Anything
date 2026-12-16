import {range,choices,names,fieldValue} from '../tools.mjs'
import {button,tool,icon,pill,esc} from '../ui.mjs'
import {svg,mail,pine,box,label} from '../art.mjs'
import {townBoard,stampBoard,triangle,dial,gardens,gardenGrid,fig} from './town.mjs'
import {cargo,rolls,balance,schedule,flow,field,store,cube,bar,depth,lift,bridges,motion,lights,circles,tower,mosaic} from './models.mjs'
import {specialBoards} from './special.mjs'
import {fromMask} from '../letters/express.mjs'

function trees(t,v){
  const tree=svg('0 0 50 73',pine(24,69,.61),'tiny-tree')
  const banks=['pine','lake'].map((id,i)=>fig(t.fields[i].label,'<div class="tree-bank">'+range(13).map(n=>button(id+':'+n,
    (v[id].includes(n)?tree:'')+'<span>'+n+'</span>',v[id].includes(n)?'planted':'',t.fields[i].label+' '+n+' 米')).join('')+'</div>')).join('')
  const ring=range(12).map(n=>{
    const a=n*Math.PI/6
    return button('ring:'+n,(v.ring.includes(n)?tree:'')+n,v.ring.includes(n)?'planted':'','环路 '+n+' 米',false,'style="left:'+(50+45*Math.sin(a))+'%;top:'+(50-45*Math.cos(a))+'%"')
  }).join('')
  return '<div class="banks">'+banks+'<div class="loop"><b>Round path</b><small>Gate · 0</small>'+ring+'</div></div>'
}
function tickets(t,v){
  const codes=['CN','CA','AU','UK']
  const heads=['To →',...codes].map(s=>'<b>'+s+'</b>').join('')
  const matrix=codes.map((k,i)=>'<b>'+k+'</b>'+codes.map((z,j)=>{
    const n=i*4+j,hit=v.mail.includes(n)
    return button('mail:'+n,i===j?'×':hit?icon('mail'):'',hit?'selected':'','From '+t.countries[i]+' to '+t.countries[j],i===j)
  }).join('')).join('')
  return '<div class="key">CN · China　CA · Canada　AU · Australia　UK · the UK</div><div class="matrix">'+heads+matrix+'</div>'
}
function strategy(t,v) {
  const chips=n=>range(n).map(i=>'<b class="token">'+(i+1)+'</b>').join('')
  const left=v.open<0?t.total:t.total-t.moves[v.open]
  return '<div class="stamps">'+chips(left)+'</div><div class="responses">'+t.moves.map((move,i)=>{
    const a=v['abc'[i]],n=left-move-t.moves[a]
    return fig('对手 −'+move,'<span>你 '+(a<0?'?':'−'+t.moves[a])+'</span><b>余 '+(a<0?'—':n)+'</b>')
  }).join('')+'</div>'
}
function fleet(t,v) {
  return '<div class="fleet">'+t.specs.map(([tag,seats,cost],i)=>'<div><b>'+tag+'</b><span>'+seats+' 座</span><span>¥'+cost+' / 辆</span><strong>× '+v['abcd'[i]]+'</strong></div>').join('')+'</div>'
}
function offers(){
  return '<div class="receipts"><div><b>Star Shop</b><strong>¥25</strong><span>20% off</span><small>+ ¥12 per order</small></div><div><b>Cloud Shop</b><strong>¥23</strong><span>per box</span><small>Free delivery</small></div></div>'
}
const boardTypes={
  town:[townBoard,'path'],stamp:[stampBoard,'right'],calendar:[null],triangle:[triangle],compass:[dial],cargo:[cargo],farm:[cargo],
  ribbon:[rolls],balance:[balance],schedule:[schedule,'a b c d'],log:[flow],field:[field],store:[store],bars:[bar],
  meadow:[gardens,'land'],fence:[gardens,'land'],patrol:[gardens,'two all'],trees:[trees,'pine lake ring'],
  lift:[lift],bridges:[(t,v)=>bridges(t,v),'road start'],motion:[motion,'t'],lights:[lights],depth:[depth,'a b c'],circles:[circles],
  tower:[tower],offers:[offers],tickets:[tickets,'mail'],strategy:[strategy],cube:[cube],
  mosaic:[mosaic,'p0 p1 p2 p3 r0 r1 r2 r3'],night:[null],fleet:[fleet],...specialBoards
}
function numberBox(f,v){
  const x=v[f.id]
  return '<div class="number-box"><label for="f-'+f.id+'">'+esc(f.label)+'</label><div class="stepper">'+
    tool(f.id+':'+(x-f.step),'minus','减少 '+f.label,'',x<=f.min)+
    '<input id="f-'+f.id+'" type="number" data-number="'+f.id+'" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+x+'" inputmode="'+(f.min<0||f.step<1?'decimal':'numeric')+'" aria-label="'+esc(f.label)+'">'+
    '<span>'+esc(f.unit)+'</span>'+tool(f.id+':'+(x+f.step),'plus','增加 '+f.label,'',x>=f.max)+'</div></div>'
}
export function ledgerBox(f,v,fields){
  const names=f.columns.map(k=>fields.find(x=>x.id===k).label)
  if(f.pack){
    const masks=v[f.id].map(([mask],i)=>{
      const values=fromMask(mask)
      return '<div class="saved-row">'+(f.id==='saved'?'<b>'+values.map(n=>n+1).join(' / ')+'</b>':gardenGrid(values,4,3,null))+tool(f.id+':'+i,'close','移除第 '+(i+1)+' 份')+'</div>'
    }).join('')
    return '<div class="ledger"><div>'+pill(f.id+':keep','pin',f.label,'',!choices(f,v).includes('keep'))+'<small>已存 '+v[f.id].length+' 份</small></div><div class="ledger-rows">'+masks+'</div></div>'
  }
  const item=(row,i)=>'<div class="saved-row"><b>'+row.map((x,j)=>{
    const col=fields.find(a=>a.id===f.columns[j])
    return esc(col.items?col.items[x]:x)
  }).join(' / ')+'</b>'+tool(f.id+':'+i,'close','移除第 '+(i+1)+' 份')+'</div>'
  return '<div class="ledger"><div>'+pill(f.id+':keep','pin',f.label,'',!choices(f,v).includes('keep'))+'<small>'+names.map(esc).join(' / ')+'</small></div>'+
    '<div class="ledger-rows">'+v[f.id].map(item).join('')+'</div></div>'
}
function pickBox(f,v,t){
  const multi=f.kind==='many',list=v[f.id]
  const n=f.items.length
  const options=f.items.map((x,i)=>{
    const picked=multi?list.includes(i):list===i
    const key=f.id+':'+i
    return button(key,esc(x),'pick '+(picked?'selected':''),'',t.allow&&!t.allow(v,key),'aria-pressed="'+picked+'" aria-label="'+esc(f.label+' '+x)+'"')
  }).join('')
  return '<div class="picker '+(n>=9?'wide':'')+'" data-field="'+f.id+'"><b>'+esc(f.label)+'</b><div class="pick-list n'+n+'">'+options+'</div></div>'
}
function pathBox(f,v,t){
  const possible=choices(f,v)
  return '<div class="path-box"><b>'+esc(f.label)+'</b><div class="pick-list">'+f.items.map((x,i)=>
    button(f.id+':'+i,esc(x),'pick','',!possible.includes(i)||t.allow&&!t.allow(v,f.id+':'+i))).join('')+
    tool(f.id+':back','undo','退一步','',!v[f.id].length)+tool(f.id+':clear','reset','清空这行','',!v[f.id].length)+'</div></div>'
}
export function controls(t,v,skip=''){
  return '<div class="controls">'+t.fields.filter(f=>!skip.split(' ').includes(f.id)).map(f=>{
    if(f.kind==='num') return numberBox(f,v)
    if(f.kind==='path') return pathBox(f,v,t)
    if(f.kind==='ledger') return ledgerBox(f,v,t.fields)
    return pickBox(f,v,t)
  }).join('')+'</div>'
}

export function board(t,v,ui={}){
  const [draw,skip]=boardTypes[t.view]
  return '<div class="model view-'+t.view+'">'+(draw?'<div class="visual">'+draw(t,v,ui)+'</div>':'')+controls(t,v,skip)+'</div>'
}

function still(t,v,events){
  const [draw]=boardTypes[t.view]
  const last=events.slice().reverse()
  const permit=last.find(a=>/^g\d+:/.test(a))?.split(':')[0].slice(1)
  const piece=last.find(a=>/^[pr]\d:/.test(a))?.[1]
  const proposal=last.find(a=>/^link\d:/.test(a))?.[4]
  const art=draw?draw(t,v,{permit:Number(permit),piece:Number(piece),proposal:proposal?Number(proposal):-1}):controls(t,v)
  // Keep the same scale and symbols, but never duplicate active controls/IDs.
  const readOnly=art.replace(/\s(?:id|for|data-[a-z-]+)="[^"]*"/g,'')
  return '<div inert aria-hidden="true" class="still view-'+t.view+'"><div class="visual">'+readOnly+'</div></div>'
}
export function summary(t,frame,events=[]) {
  const v=frame.board
  const lines=t.fields.filter(f=>f.kind!=='path'||v[f.id].length).map(f=>'<div><dt>'+esc(f.label)+'</dt><dd>'+esc(fieldValue(f,v,t.fields))+'</dd></div>').join('')
  return '<div class="snapshot">'+still(t,v,events)+'<strong>'+esc(t.facts(v))+'</strong><dl>'+lines+'</dl></div>'
}
