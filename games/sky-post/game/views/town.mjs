import {svg,ink,red,cream,gold,jade,box,path,stroke,dot,oval,round,group,mail,pine,mailbox,label} from '../art.mjs'
import {button,esc,pill} from '../ui.mjs'
import {range,choices} from '../tools.mjs'
import {stops} from '../letters/common.mjs'

function landmark(i) {
  const roof=['#398092','#e46739','#87a44c','#d95e3e','#688ba7','#527991','#c5463a','#4c9390','#dd462c','#995f7d','#5fa550','#27867d'][i]
  const wall=i===4?'#ffe2a6':'#fff1bf'
  const lines=(n,x,y,w,c)=>range(n).map(j=>box(x+12*j,y,w,15,1,c,ink,1.3)+stroke('M'+(x+12*j)+' '+(y+6)+'h'+w,cream,2)).join('')
  const tree=(x,y,k)=>group(x,y,k,box(-2,-19,4,19,1,'#96552f')+oval(0,-21,13,16,'#479060','#276953',1.5)+oval(-3,-26,9,10,'#80b94e'))
  const shadow=oval(0,1,44,8,'#60975e')
  const arch=(x,y,w,h,c)=>path('M'+x+' '+y+'v-'+(h-w/2)+'a'+w/2+' '+w/2+' 0 0 1 '+w+' 0 v'+(h-w/2)+'Z',c,ink,1.7)
  const door=arch(-7,0,14,23,'#427b7b')+stroke('M0 -17V0','#ffe2a0',1.5)
  const awning=range(8).map(j=>box(-32+8*j,-32,8.3,12,3,j%2?cream:roof,'#875b42',.9)).join('')
  let body=box(-28,-39,56,39,1,wall,ink,1.7)+
    path('M-35 -35 L-25 -54 H24 L35 -35Z',roof,ink,1.8)+
    lines(2,-24,-17,8,'#57a8ae')+lines(1,13,-17,8,'#57a8ae')+door
  if([0,3,5].includes(i)){
    body=box(-32,-44,64,41,2,wall,ink,1.5)+door+
      range(4).map(j=>box(-29+[0,13,39,52][j],-38,7,36,2,'#fff3d0','#986841',1.4)).join('')+
      box(-35,-5,70,5,1,'#d59b5c',ink,1.5)+
      path('M-38 -40L0 -62 38 -40Z',roof,ink,2)+dot(0,-48,6,'#ffda7e',ink,1.2)+
      (i===0?box(-12,-31,24,10,1,jade)+stroke('M-9 -28h7m4 0h7M0 -30v8',cream,1.5):i===3?stroke('M0 -62v-13l14 4-12 3',red,3):label(0,-45,ink,8,'$'))
  }
  if(i===2) body=tree(-20,0,1.35)+tree(20,1,1.6)+pine(3,-11,.55)+
    box(-16,-14,34,7,1,'#c37238',ink,1.5)+box(-18,-7,38,5,1,'#eca446',ink,1.5)+stroke('M-12 -3v6 M14 -3v6',ink,2)
  if(i===1||i===8) body+=box(-12,-52,24,26,1,cream,ink,2)+path('M-17 -50 L0 -66 17 -50Z',roof,ink,1.7)+
    (i===1?dot(0,-39,7,'#fee79e',ink,1.7)+stroke('M0 -44v6h4',ink,1.3)+stroke('M0 -67v-10l14 4-14 2',red,2):mail(0,-39,.17)+mailbox(29,4,.38))
  if(i===4) body=box(-26,-62,52,61,2,wall,ink,2)+lines(4,-22,-56,8,'#5e96af')+lines(4,-22,-36,8,'#5e96af')+box(-31,-66,62,8,2,roof,ink,1.8)+door+box(-19,-26,38,9,2,red)+label(0,-19,cream,8,'HOTEL')
  if([6,7,10].includes(i)) body+=awning+box(-15,-50,30,15,3,cream,ink,1.4)+
    (i===6?path('M-7 -46h12v4a5 4 0 0 1-10 0z',roof)+stroke('M5 -45q7 1 0 5',roof,1.8):i===7?stroke('M-8 -47l8 2 8-2v8l-8 2-8-2ZM0 -45v7',jade,1.8):dot(0,-42,5,red)+stroke('M1 -47l5 -3',jade,2))
  if(i===9) body+=box(-32,-48,64,24,2,'#d84a36',ink,1.5)+label(0,-32,cream,12,'FILM')+range(7).map(x=>dot(x*9-27,-44,1.5,gold)+dot(x*9-27,-27,1.5,gold)).join('')
  if(i===11) body+=box(-32,-22,64,22,5,'#377b84',ink,2)+box(-29,-19,58,10,3,'#ffe49c')+
    stroke('M-10 -19v10M9 -19v10',ink,2)+dot(-21,0,4,ink)+dot(22,0,4,ink)
  return round(shadow+body)
}

export function townBoard(t,v) {
  const xs=i=>83+162*(i%4),ys=i=>87+130*Math.floor(i/4)
  const track=[t.start,...v.path],last=track.at(-1)
  const allowed=choices(t.fields[0],v)
  const lawn=box(0,0,652,414,23,'#c3dda6')+range(12).map(i=>box(xs(i)-59,ys(i)-58,119,85,25,i%4===2?'#a0cb83':'#afd18d')).join('')+
    range(36).map(i=>pine(13+(i*171)%625,33+(i*47)%365,.13+(i%4)*.045,i%2?'#519664':'#6eab61','#49885e')).join('')
  const roads=range(3).map(i=>'M24 '+ys(i*4)+'h604').join('')+range(4).map(i=>'M'+xs(i)+' 31v342').join('')
  const trail='M'+track.map(i=>xs(i)+' '+ys(i)).join('L')
  const map=svg('0 0 652 414',round(lawn+stroke(roads,'#e7c587',28)+stroke(roads,'#fff3ca',22)+stroke(roads,'#caa87c',2,'stroke-dasharray="7 8"')+
    (track.length>1?stroke(trail,'#fff4cc',13)+stroke(trail,'#c4432c',7,'stroke-dasharray="10 8"'):'')+
    stops.map((_,i)=>group(xs(i),ys(i),1.02,landmark(i))).join('')+
    range(12).map(i=>track.includes(i)?dot(xs(i)-42,ys(i)-32,14,i===last?red:jade,cream,3)+label(xs(i)-42,ys(i)-27,cream,14,track.indexOf(i)||'S'):'').join('')+
    '<g class="carrier">'+group(xs(last)+40,ys(last)-37,.32,mail(),12)+'</g>'+label(630,25,ink,15,'N')+path('M631 30l-6 17 6-4 5 4Z',ink)),'town-svg')
  const places=stops.map((name,i)=>button('path:'+i,'<span>'+name+'</span>','town-stop '+(i===last?'here':''),name,!allowed.includes(i),
    'style="left:'+xs(i)/6.52+'%;top:'+ys(i)/4.14+'%"')).join('')
  return '<div class="town-board">'+map+places+'</div><div class="route-key"><span><b>S</b> 出发 · '+stops[t.start]+'</span><span>每一段 = 1 block</span>'+pill('path:back','undo','退一站','',!v.path.length)+'</div>'
}

export function stampBoard(t,v){
  const tag=range(30).map(i=>{
    const j=Math.floor(i/6)*3+i%3
    const left=i%6<3
    const selected=(left?t.left:v.right).includes(j)
    const cls='stamp-cell '+(selected?'blue':'')+(i%6===2?' seam':'')
    return left?'<div class="'+cls+'"></div>':button('right:'+j,'',cls,'第 '+(1+Math.floor(i/6))+' 行，右半第 '+(1+i%3)+' 列',false,'aria-pressed="'+selected+'"')
  }).join('')
  return '<div class="stamp-board">'+tag+v.stars.map(i=>'<i class="stamp-star corner-'+i+'">★</i>').join('')+'</div>'
}
export function triangle(t,v){
  const a=v.a,b=v.b,c=v.c
  const k=28
  const x=(a*a-b*b+c*c)/(2*c)
  const height=Math.sqrt(Math.max(0,a*a-x*x))
  const ok=height>0
  const left=165-k*c/2,right=165+k*c/2,topY=240-height*k
  const peg=(x,y)=>dot(x,y,5,'#ffc96e',ink,1.5)
  const beams=(d,c)=>stroke(d,ink,12)+stroke(d,c,8)
  const centre=left+x*k
  const rods=beams('M'+left+' 240H'+right,'#edb654')+
    (ok?beams('M'+left+' 240 L'+centre+' '+topY,'#4aa89b')+beams('M'+right+' 240 L'+centre+' '+topY,'#e67152')+peg(centre,topY)+
       label((left+centre)/2-14,(240+topY)/2,ink,14,a)+label((right+centre)/2+14,(240+topY)/2,ink,14,b)
       :beams('M'+left+' 198h'+a*k,'#4aa89b')+beams('M'+right+' 157h-'+b*k,'#e67152')+
       label(165,100,ink,16,'未撑开 · 分行平放'))+peg(left,240)+peg(right,240)+label(165,263,ink,15,c+' cm')
  return svg('-12 -18 354 291',round(rods),'diagram triangle')
}
export function dial(t,v){
  const place=i=>[166+109*Math.sin(Math.PI*i/4),145-109*Math.cos(Math.PI*i/4)]
  const disk=dot(166,145,131,'#ffefc8','#b17842',6)+dot(166,145,118,'#fcf7db','#d5a967',2)+
    range(8).map(i=>group(166,145,1,path('M0 -92L15 -15 0 0 -15 -15Z',i%2?'#a4c6bd':'#77a4a2')+path('M0 -92L0 0 15 -15Z','#468484'),45*i)+
      label(...[place(i)[0],place(i)[1]+5],ink,15,t.fields[0].items[i])).join('')
  const needles=['start','first','last'].map((k,i)=>v[k]<0?'':group(166,145,1,stroke('M0 0V-'+(53+i*16),[gold,jade,red][i],6)+path('M0 -'+(62+i*16)+' l-9 13h18Z',[gold,jade,red][i]),v[k]*45)).join('')
  return svg('0 0 332 290',disk+needles+dot(166,145,7,ink),'diagram dial')
}
export function gardenGrid(cells,w=5,h=4,f='land',fence=false,custom=null) {
  const active=!!f
  return '<div class="garden-grid '+(fence?'fenced':'')+'" style="--cols:'+w+'">'+range(w*h).map(i=>{
    const here=cells.includes(i)
    const style=fence&&here?['top','right','bottom','left'].map((side,k)=>[i<w,i%w===w-1,i>=(h-1)*w,i%w===0][k]||!cells.includes(i+[-w,1,w,-1][k])?'border-'+side+'-color:#a0472c;':'').join(''):''
    const content=custom?custom(i):here?'✿':''
    const cls='plot '+(here?'green':'')
    return active?button(f+':'+i,content,cls,'第 '+(1+Math.floor(i/w))+' 行第 '+(i%w+1)+' 列',false,'style="'+style+'" aria-pressed="'+here+'"'):'<div class="'+cls+'" style="'+style+'">'+content+'</div>'
  }).join('')+'</div>'
}
export const fig=(title,body)=>'<figure><figcaption>'+esc(title)+'</figcaption>'+body+'</figure>'
export function gardens(t,v) {
  if(t.view==='meadow') return '<div class="meadow">'+fig('↑ North',gardenGrid(v.land))+'<strong>▥　Gate　▥</strong></div>'
  if(t.view==='fence') return '<div class="gardens">'+fig('A · 原图',gardenGrid(t.original,5,4,null,true))+fig('B · 可以移动',gardenGrid(v.land,5,4,'land',true))+'</div>'
  return '<div class="gardens patrol">'+fig('观察图层',gardenGrid(t.original,5,4,null,false,i=>t.teams.map((a,j)=>a.includes(i)&&v.layers.includes(j)?'<b>'+'BIM'[j]+'</b>':'').join('')))+
    fig(t.captions?.[0]||'Exactly two',gardenGrid(v.two,5,4,'two'))+fig(t.captions?.[1]||'All three',gardenGrid(v.all,5,4,'all'))+'</div>'
}
