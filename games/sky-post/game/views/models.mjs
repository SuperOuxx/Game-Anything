import {svg,group,path,box,stroke,oval,dot,round,ink,cream,red,gold,jade,mail,label} from '../art.mjs'
import {range, names, choices} from '../tools.mjs'
import {button,esc,pill,icon} from '../ui.mjs'
import {fig} from './town.mjs'
import {cross} from '../letters/lake.mjs'
import {pieceIds,inside,colours} from '../letters/festival.mjs'

const sea='#4fabc4', sun='#f4b849'
const colour=['#187c9b','#dd5b43','#3c935e','#e9a937']
const diagram=(w,h,draw,cls='')=>svg('0 0 '+w+' '+h,round(draw),'diagram '+cls)

function goods(kind){
  if(kind==='apple'||kind==='pear') return (kind==='apple'?dot(-5,0,12,red)+dot(5,0,12,red):oval(0,1,14,16,'#b7d73c','#70893b',1.5))+
    stroke('M0 -9l5 -12','#82523a',3)+oval(-3,-16,7,3,jade)+dot(-6,-4,3,cream)
  if(['star','cloud'].includes(kind)) return box(-19,-14,38,28,4,cream,ink,1.6)+(kind==='star'?label(0,8,red,24,'★'):oval(0,2,13,5,sea)+dot(-1,-2,7,sea))
  if(kind==='duck') return oval(0,6,16,10,gold,ink,1.5)+dot(7,-5,10,'#ffdf72',ink,1.5)+path('M14 -4h10l-9 5Z',red)+dot(10,-6,1.8,ink)
  if(kind==='sheep') return oval(0,1,17,13,cream,ink,1.7)+oval(13,0,8,10,'#684d4c')+dot(13,-3,1.6,cream)+stroke('M-8 13v4 M7 14v4',ink,3)
  if(kind==='red'||kind==='blue') return group(0,0,.32,mail())+dot(0,1,6,kind==='red'?red:sea)
  return box(-15,-13,30,26,4,'#e3a760',ink,2)+stroke('M0 -13v26M-14 0H14',red,3)
}
export function cargo(t,v){
  const kinds=t.goods||['duck','sheep']
  const max=Math.max(v.a,v.b,4),w=Math.max(266,max*42)
  const layers=[v.a,v.b].map((n,i)=>{
    const line=range(n).map(j=>group(24+j*42,31,1,goods(kinds[i]))).join('')
    return fig(t.tags?.[i]??t.fields[i].label,diagram(w,62,
      box(0,2,w,56,8,'#e7dfbf')+box(0,51,w,9,3,'#bb7841')+stroke('M5 53H'+(w-5),'#e9a459',3)+line+
      (!n?label(w/2,38,'#85694d',16,'空货架'):'')))
  })
  return '<div class="shelves">'+layers.join('')+'</div>'
}
export function rolls(t,v) {
  const m=t.metrics(v)
  return '<div class="ribbons">'+m.rolls.map((r,i)=>'<div class="ribbon-row"><strong>卷 '+(i+1)+'</strong><div class="ribbon">'+
    r.map(n=>'<span class="part c'+t.lengths.indexOf(n)+'" style="flex-basis:'+n/t.size*100+'%">'+n+'</span>').join('')+
    (m.lengthsUsed[i]>t.size?'<b class="over">越界</b>':'')+'</div><em>'+(t.size-m.lengthsUsed[i])+' '+(t.unit||'cm')+'</em></div>').join('')+'</div>'
}
export function balance(t,v) {
  const trays=[[2,1,17],[1,3,26]].map(([h,d,kg],i)=>{
    const diff=h*v.a+d*v.b-kg
    const dy=Math.sign(diff)*Math.min(18,Math.abs(diff)*3)
    const pan=(x,y,txt)=>group(x,y,1,stroke('M0 0l-44 50h88Z',ink,2)+path('M-46 49h92q-46 38-92 0Z',gold,ink,2)+box(-41,24,82,24,4,cream,ink,1.4)+label(0,41,ink,12,txt))
    return group(150+300*i,65,1,path('M0 -2l30 93h-60Z','#ae7852',ink,3)+stroke('M-81 '+dy+'L81 '+(-dy),ink,5)+dot(0,0,7,gold,ink,2)+
      pan(-81,dy,h+' H + '+d+' D')+pan(81,-dy,kg+' kg')+label(0,-34,ink,18,'Scale '+names[i]))
  })
  return diagram(602,172,trays.join(''))
}
export function schedule(t,v) {
  const starts=t.jobs.map(([job],i)=>{
    const key='abcd'[i]
    const options=t.fields[i].items.map((n,j)=>'<option value="'+j+'" '+(v[key]===j?'selected':'')+'>'+n+' min</option>').join('')
    return '<label>'+job+'<select id="start-'+key+'" data-start="'+key+'" aria-label="'+job+' 起始时间"><option disabled value="-1" '+(v[key]<0?'selected':'')+'>选起点</option>'+options+'</select></label>'
  }).join('')
  return '<div class="schedule" style="--limit:'+t.limit+'"><div class="sched"><span>min</span>'+range(t.limit).map(i=>'<b>'+i+'</b>').join('')+'</div>'+
    t.jobs.map(([job,len],i)=>{
      const key='abcd'[i],start=v[key]
      return '<div class="sched s'+i+'"><span>'+job+'<small> '+len+' min</small></span>'+range(t.limit).map(j=>button(key+':'+j,start===j?'▶':'',j>=start&&start>=0&&j<start+len?'scheduled':'',job+' 第 '+j+' 分开始',j>t.limit-len)).join('')+'</div>'
    }).join('')+'</div><div class="mobile-starts">'+starts+'</div>'
}
export function flow(t,v){
  const values=t.readings(v)
  return '<div class="flow">'+values.map((n,i)=>(i?'<b>'+icon('arrow')+'<small>'+esc(t.fields[1].items[v.log[i-1]])+'</small></b>':'')+'<span>'+n+'</span>').join('')+'</div>'
}
export function field(t,v){
  const unit=26,base=220,x=40
  const grid=range(17).map(i=>stroke('M'+(i*unit+14)+' 12v260','#bed5bf',1)).join('')+
    range(11).map(i=>stroke('M14 '+(12+i*unit)+'H430','#bed5bf',1)).join('')
  // Intersect the chosen vertical line with the sloping or horizontal top.
  // Even a cut that cannot make a rectangle must produce the correct two pieces.
  const width=v.cut+1
  const meet=[width,v.h*Math.min(1,width/2)],top=[2,v.h]
  const polygon=(pts,c)=>path('M'+pts.map(([a,b])=>[x+a*unit,base-b*unit].join(' ')).join('L')+'Z',c,ink,2)
  const right=polygon([[width,0],meet,...(width<2?[top]:[]),[8,v.h],[6,0]],'#6bac6e')
  const left=polygon([[0,0],...(width>2?[top]:[]),meet,[width,0]],gold)
  const slice=width?group(v.dx*unit,-v.dy*unit,1,left)+
    stroke('M'+(x+unit*width)+' 12V272',red,2.8,'stroke-dasharray="5 5"'):''
  return diagram(444,304,grid+right+slice+stroke('M40 280v6h156v-6',ink,1.4)+
    label(118,301,ink,14,'6 m')+label(390,286,ink,14,'E →'))
}

function iso(x,y,k,w,l,h,fill=sea){
  const u=w*14,d=l*9,z=h*15
  return group(x,y,k,path('M0 0l'+u+' 0v-'+z+'h-'+u+'Z',fill,ink,1.6)+
    path('M'+u+' 0l'+d+' -'+d+'v-'+z+'l-'+d+' '+d+'Z','#387e95',ink,1.6)+
    path('M0 -'+z+'l'+d+' -'+d+'h'+u+'l-'+d+' '+d+'Z','#bce4db',ink,1.6)+
    range(h-1,1).map(i=>stroke('M0 -'+(15*i)+'h'+u+'l'+d+' -'+d,'#e1f5e5',1)).join('')+
    range(w-1,1).map(i=>stroke('M'+(14*i)+' 0v-'+z+'l'+d+' -'+d,ink,1)).join('')+
    range(l-1,1).map(i=>stroke('M'+(9*i)+' -'+(z+9*i)+'h'+u+'v'+z,ink,1)).join(''))
}
export function store(t,v){
  return diagram(365,210,['','b'].map((p,i)=>iso(40+i*172,164,1,v[p+'l'],v[p+'w'],v[p+'h'])+label(79+i*172,194,ink,16,'Tank '+names[i])).join(''))
}
export function cube(t,v){
  return diagram(380,244,iso(85,208,2,4,3,1)+iso(85,178-v.split*68,2,4,3,1,'#f7ae51')+
    (v.split?stroke('M85 110v68M197 110v68M251 56v68',ink,1.5,'stroke-dasharray="5 4"'):'')+
    label(146,233,ink,15,'4 cm')+label(246,193,ink,15,'3 cm'))
}
export function bar(t,v){
  return '<div class="bars">'+t.groups.map(([name,total],i)=>{
    const a=v['ac'[i]],b=v['bd'[i]]
    return fig(name+' · '+total+' m³','<div class="water-bar">'+range(Math.max(a+b,total)).map(j=>'<span class="'+(j<a?'blue':j<a+b?'amber':'')+(j>=total?' excess':'')+'"></span>').join('')+'</div><div class="legend"><i class="blue"></i>'+esc(t.fields[2*i].label)+'　<i class="amber"></i>'+esc(t.fields[2*i+1].label)+'</div>')
  }).join('')+'</div>'
}
export function depth(t,v) {
  return '<div class="tank-row">'+t.starts.map((level,i)=>{
    const key='abc'[i],mark=v[key]/2
    const draw=box(15,20,92,156,0,'#fffcf0')+box(15,176-Math.max(0,mark)*26,92,Math.max(0,mark)*26,0,'#85d3db')+
      box(42,98,34,78,3,'#977c76',ink,2)+stroke('M15 20v156h92V20',ink,3)+
      range(7).map(i=>stroke('M15 '+(176-i*26)+'h9',ink,1.5)+label(119,180-i*26,ink,11,i)).join('')+
      stroke('M16 '+(176-level*26)+'h90',red,2,'stroke-dasharray="5 4"')+label(64,202,ink,14,mark<0?'?':mark+' m')
    return fig(names[i]+' · 原深 '+level+' m',diagram(134,212,draw)+'<input type="range" min="0" max="12" value="'+Math.max(0,v[key])+'" data-scale="'+key+'" aria-label="'+names[i]+' 预测水位">')
  }).join('')+'</div><small>红虚线是原水位，蓝色是预测水位。</small>'
}
export function lift(t,v) {
  const track=t.readings(v),y=n=>145-n*14
  return diagram(382,292,box(0,145,382,147,8,'#a9dfe2')+range(17,-8).map(i=>label(25,y(i)+4,ink,11,i)+stroke('M40 '+y(i)+' h312',i===0?sea:'#cedbb9',i===0?3:1)).join('')+
   label(327,139,ink,12,'Sea level')+stroke('M55 '+y(-5)+track.slice(1).map((n,i)=>' L'+(55+(i+1)*22)+' '+y(n)).join(''),ink,3)+
   track.map((n,i)=>dot(55+i*22,y(n),5,i===track.length-1?red:gold,ink,1.5)).join('')+
   box(311,y(6)-10,54,20,4,jade)+label(338,y(6)+4,cream,12,'Station'))
}
export function bridges(t,v,field='road',first='start'){
  const points=[[68,136],[184,38],[366,38],[490,136],[366,245],[184,245],[270,136]]
  let routes='',handles=''
  const legal=choices(t.fields.find(f=>f.id===field),v)
  const point=cross(v.start,v.road,t.net)
  const pos=([x,y])=>'style="left:'+x/5.58+'%;top:'+y/2.83+'%"'
  for(const [id,[a,b]] of t.net.entries()){
    const [x,y]=points[a],[u,w]=points[b]
    const bow=id===6?-35:id===9?35:0
    const middle=[(x+u)/2,(y+w)/2]
    const curve='M'+x+' '+y+' Q'+middle[0]+' '+(middle[1]+bow*2)+' '+u+' '+w
    const used=v.road.includes(id)
    routes+=stroke(curve,'#976334',15)+stroke(curve,used?'#398572':'#ffdc87',11)+stroke(curve,'#ffefae',8,'stroke-dasharray="2 7"')
    handles+=button(field+':'+id,id+1,'bridge-id '+(used?'used':''),'桥 '+(id+1),!legal.includes(id),pos([middle[0],middle[1]+bow]))
  }
  const dots=points.map(([x,y],i)=>oval(x,y+4,36,28,'#63aa75',ink,1.4)+oval(x,y,35,26,'#acd875')).join('')
  const nodes=points.map((p,i)=>button(first+':'+i,names[i],'dock '+(point===i?'here':''),'码头 '+names[i],!first||!!v.road.length,pos(p))).join('')
  const keys=t.net.map(([a,b],id)=>button('cross:'+field+':'+id,
    '<b>'+(id+1)+'</b><small>'+names[a]+'–'+names[b]+'</small>',v.road.includes(id)?'used':'','走 '+(id+1)+' 号桥',!legal.includes(id))).join('')
  return '<div class="bridge-map">'+diagram(558,283,routes+dots)+handles+nodes+'</div><div class="route-key"><span>桥号　'+v.road.map(i=>i+1).join(' → ')+'</span>'+pill(field+':back','undo','后退','',!v.road.length)+'</div><div class="bridge-keys">'+keys+'</div>'
}
export function motion(t,v) {
  const now=Math.max(0,v.t)/2
  const p=t.pos(now,v)
  const x=n=>26+n/t.length*410
  const boat=(n,i)=>group(x(n),i?114:57,1,path('M-20 0h40l-7 11h-26Z',i?red:jade,ink,2)+stroke('M-3 -24V0',ink,2)+path('M0 -24v20h14Z',cream,ink,1.5)+label(0,27,ink,13,i?'Red':'Blue'))
  return diagram(462,202,box(15,18,432,137,12,'#96dae2')+
    range(12).map(i=>stroke('M'+(i%6*68+44)+' '+(i%3*27+43+i*4)+'q5 5 10 0t10 0','#d1efe7',2)).join('')+
    stroke('M26 18v138M436 18v138','#a37e4d',12)+stroke('M26 170H436',ink,2)+
    range(t.length+1).map(i=>stroke('M'+x(i)+' 170v'+(i%5?3:7),ink,1.5)+(i%5===0&&i<t.length-1||i===t.length?label(x(i),192,ink,12,i):'')).join('')+
    p.map(boat).join('')+stroke('M'+x(v.mark)+' 9V173',red,2,'stroke-dasharray="5 4"')+path('M'+x(v.mark)+' 10l17 6-17 7Z',red))+
    '<div class="timebar">'+pill('animate','play','播放')+'<input type="range" data-scale="t" min="0" max="'+t.until*2+'" value="'+Math.max(v.t,0)+'" aria-label="模拟时间"><b>'+now+' min</b></div>'
}
export function lights(t) {
  return '<div class="bands">'+t.bands.map((line,i)=>'<div><b>'+names[i]+'</b>'+line.map(x=>'<span class="bulb '+x+'">'+x+'</span>').join('')+'</div>').join('')+'</div><small>R · Red　 B · Blue　 Y · Yellow</small>'
}

export function circles(){
  return diagram(390,202,
    dot(111,93,78,'#8ed1cc',ink,3)+dot(296,93,39,'#fcce6d',ink,3)+
    stroke('M111 93h78M296 93h39',ink,2)+dot(111,93,3,ink)+dot(296,93,3,ink)+
    label(149,86,ink,14,'4 m')+label(316,86,ink,14,'?')+label(111,196,ink,14,'Old')+label(296,196,ink,14,'New'))
}
export function tower(t,v){
  const r=14*v.r+3,h=15*v.h+4
  const factor=Math.min(1,62/r,112/h)
  const cone=(height,c)=>path('M-'+r+' 0L0 '+height+' '+r+' 0Z',c,ink,2)+oval(0,0,r,11,cream,ink,2)
  return diagram(430,182,group(71,142,factor,oval(0,0,r,11,'#19799c',ink,2)+box(-r,-h,2*r,h,0,sea,ink,2)+oval(0,-h,r,11,'#ade4e2',ink,2))+
    group(219,28,factor,cone(h,sea))+group(358,28,factor,cone(h/2,red))+
    label(71,175,ink,14,'Cylinder')+label(219,175,ink,14,'Blue × '+v.blue)+label(358,175,ink,14,'Red × '+v.red))
}
export function mosaic(t,v,ui){
  const cs=pieceIds(v)
  const piece=ui.piece||0
  const sample=colours.map((c,i)=>{
    const dots=i<2?[[0,0],[0,1],[1,1]]:[[0,0],[1,0],[2,0]]
    return button('piece:'+i,diagram(60,37,dots.map(([x,y])=>box(4+x*17,2+y*17,16,16,3,colour[i])).join(''))+c,'piece '+(i===piece?'selected':''),c)
  }).join('')
  const cells=range(30).map(i=>{
    const x=i%6,y=Math.floor(i/6)
    const hits=cs.flatMap((dots,k)=>dots.some(([a,b])=>x===a&&y===b)?[k]:[])
    const c=hits.length>1?'#ad2539':colour[hits[0]]||''
    const body=hits.length>1?'×':colours[hits[0]]?.[0]||''
    const cls='piece-cell '+(inside([x,y])?'':'outside')
    if(!inside([x,y]))return '<div aria-hidden="true" class="'+cls+'" style="background:'+c+'">'+body+'</div>'
    return button('p'+piece+':'+(4*y+x),body,cls,'定位至 '+names[y]+(x+1),false,c?'style="background:'+c+'"':'')
  }).join('')
  return '<div class="pieces">'+sample+'</div><div class="mosaic">'+cells+'</div>'+pill('r'+piece+':'+((v['r'+piece]+1)%4),'reset','顺时针旋转 '+colours[piece]+' · '+(v['r'+piece]*90)+'°')
}
