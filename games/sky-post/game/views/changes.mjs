import {range,names,choices} from '../tools.mjs'
import {button,pill,esc} from '../ui.mjs'
import {townBoard,fig} from './town.mjs'
import {cross} from '../letters/lake.mjs'
import {islandNet,proposals} from '../letters/changes.mjs'
import {svg,stroke,dot,label,ink,cream} from '../art.mjs'

function doubleTown(t,v){
  return ['routeA','routeB'].map((key,i)=>{
    const grid=townBoard(t.maps[i],{path:v[key]}).replaceAll('data-ga-action="path:', 'data-ga-action="'+key+':')
    return '<div class="view-town"><b>Trip '+names[i]+' · '+v[key].length+' blocks</b>'+grid+'</div>'
  }).join('')
}
function discount(t){
  return '<div class="offer-signs">'+t.signs.map((text,i)=>'<div lang="en"><b>'+names[i]+'</b>'+esc(text)+'</div>').join('')+'</div>'
}
function gather(t,v){
  const scale=t.clock.map(x=>'<small>'+x+'</small>').join('')
  const line=(who,ids)=>'<b>'+who+'</b><div class="roll-call">'+t.clock.map((_,i)=>{
    const letters=ids.flatMap((id,j)=>v[id]===i?['MBI'[j]]:[])
    return '<span class="'+(letters.length?'arrived':'')+'">'+letters.join('')+'</span>'
  }).join('')+'</div>'
  return '<div class="roster"><div class="roll-call">'+scale+'</div>'+line('Today',['ma','be'])+line('New plan',['a','b','c'])+
    '<small>M · Mia　B · Ben　I · Ivy</small></div>'
}
function waterNote(t,v){
  const tank=(level,solid)=>{
    const wall=stroke('M16 12V164H110V12',ink,3)
    const water='<rect x="16" y="'+(164-level*25)+'" width="94" height="'+(level*25)+'" fill="#7bcbd9"/>'
    const block=solid?'<rect x="46" y="89" width="34" height="75" fill="#9a8077" stroke="'+ink+'" stroke-width="2"/>':''
    return svg('0 0 140 198',water+block+wall+range(7).map(i=>label(124,168-i*25,ink,11,i)).join('')+label(65,189,ink,14,level+' m'),'diagram')
  }
  return '<div class="water-notes">'+fig('Before',tank(v.start,false))+fig('After',tank(v.end,true))+'</div>'
}
function islets(t,v,ui){
  const current=ui.proposal??-1,key='link'+current
  const net=current<0?t.original:islandNet(current)
  const road=v[key]||[],where=cross(1,road,net)
  const places=[[39,166],[130,58],[219,166],[357,166],[446,58],[537,166]]
  let bridges=''
  for(const [i,[a,b]] of net.entries()){
    const [x,y]=places[a],[u,w]=places[b]
    // Separate parallel bridges and keep the B–F arch clear of dock E and its approaches.
    const draft=i===6?current:-1
    const cx=(x+u)/2,cy=(y+w)/2
    const control=draft===2?[264,53]:[cx,cy+([0,3,5].includes(draft)?116:0)]
    const mid=draft===4?[386,-6]:[(cx+control[0])/2,(cy+control[1])/2]
    const bend=draft===4?'C255 -32 551 -60 ':'Q'+control.join(' ')+' '
    const edge='M'+x+' '+y+bend+u+' '+w
    const c=road.includes(i)?'#236f65':i===6?'#d36030':'#83582a'
    bridges+=stroke(edge,c,10)+stroke(edge,cream,3,'stroke-dasharray="3 5"')+
      dot(mid[0],mid[1],17,c)+label(mid[0],mid[1]+6,cream,17,i+1)
  }
  const nodes=places.map(([x,y],i)=>dot(x,y,23,i===where?'#bd3c24':'#2b6380',cream,3)+label(x,y+7,cream,20,names[i])).join('')
  const nav=['原图',...t.labels].map((name,i)=>button('proposal:'+(i-1),name+(v['link'+(i-1)]?.length?' · '+v['link'+(i-1)].length:''),'pick '+(current===i-1?'selected':''))).join('')
  const map=svg('0 -32 580 278',bridges+nodes,'diagram')
  if(current<0)return '<div class="pick-list">'+nav+'</div>'+map+'<small>选上方提案，预览和试走。新桥编号为 7。</small>'
  const allowed=choices(t.fields.find(f=>f.id===key),v)
  const buttons=net.map(([a,b],i)=>button(key+':'+i,'<b>'+(i+1)+'</b> '+names[a]+'–'+names[b],'pick '+(road.includes(i)?'selected':''),'走 '+(i+1)+' 号桥',!allowed.includes(i))).join('')
  return '<div class="pick-list">'+nav+'</div>'+map+'<div class="pick-list">'+buttons+'</div>'+
    '<div class="route-key"><span>桥号 '+road.map(i=>i+1).join(' → ')+'</span>'+pill(key+':back','undo','退一步','',!road.length)+pill(key+':clear','reset','清空','',!road.length)+'</div>'
}
export const changedBoards={
  doubleTown:[doubleTown,'routeA routeB'],discount:[discount],gather:[gather],rise:[waterNote],
  islets:[islets,proposals.map((_,i)=>'link'+i).join(' ')]
}
