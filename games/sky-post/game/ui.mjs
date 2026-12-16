import {svg,stroke,round,dot,path,box,ink,gold,cream,mail,group,oval} from './art.mjs'
import {range, pad} from './tools.mjs'

const strokes={
  home:'M3 10L12 3l9 7v11h-7v-7h-4v7H3Z',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
  book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2Zm0 1v14',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.5 7.5L14 14l-6.5 2.5L10 10Z',
  arrow:'M4 12h15m-6-7 7 7-7 7',back:'M20 12H4m7 7-7-7 7-7',
  next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',down:'M5 9l7 7 7-7',
  stamp:'M4 21h16M3 18v-2c0-3 5-2 5-5 0-1-2-3-2-5a6 5 0 0 1 12 0c0 2-2 4-2 5 0 3 5 2 5 5v2Z',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5',
  ear:'M4 10C4 0 20 0 20 10c0 6-5 5-6 9-.9 4-7 4-7-2M8 10c0-5 8-5 8 0 0 3-4 2-4 5',
  bulb:'M8 16c-1-2-4-3-4-7a8 7 0 0 1 16 0c0 4-3 5-4 7ZM9 19h6m-5 3h4M9 9l3 3 3-3m-3 3v4',
  undo:'M8 4L2 10l6 6M3 10h10q8 0 8 6v3',
  redo:'M16 4l6 6-6 6m5-6H11q-8 0-8 6v3',
  reset:'M4 7a9 9 0 1 1-1 8M3 2v7h7',
  tween:'M4 3v18m16-18v18M4 12h16M11 9v6m4-7v8',
  pen:'M4 16L17 3q3-2 5 3L8 20l-6 2ZM14 6l5 5M4 16l4 4',
  note:'M14 4H4q-2 0-2 3v13q0 2 2 2h13q2 0 2-2v-7M8 13L18 3q3-2 4 3L12 16l-5 1Z',
  mail:'M4 5h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM3 6l9 7 9-7',
  send:'M2 11l20-9-7 20-4-8ZM11 14L22 2',
  box:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M8 5l9 5',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  lock:'M6 10H5q-2 0-2 2v8q0 2 2 2h14q2 0 2-2v-8q0-2-2-2ZM7 10V7a5 5 0 1 1 10 0v3M12 15v2',
  check:'M4 12l5 5L20 6', close:'M5 5l14 14M5 19L19 5',
  pin:'M8 3h8v7l3 5H5l3-5ZM12 15v7',
  compare:'M3 5h7v14H3Zm11 0h7v14h-7Z',
  play:'M6 4l14 8-14 8Z', pause:'M6 5h3v14H6Zm9 0h3v14h-3Z',
  trophy:'M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 6 7M18 5h4q0 7-6 7M12 15v5M7 21h10',
  tools:'M3 6h18M3 12h18M3 18h18',
  time:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 6v6l4 2',
  settings:'M3 6h10m5 0h3M3 12h3m5 0h10M3 18h11m5 0h2M13 4h5v4h-5ZM6 10h5v4H6ZM14 16h5v4h-5Z',
  flag:'M5 22V3M5 4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
  help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM9 9c0-4 7-4 7 0 0 3-4 2-4 5M12 17v.5',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16'
}
export const icon=(name,size=20)=>svg('0 0 24 24',round(stroke(strokes[name]||strokes.mail,'currentColor',2.1)),'ico s'+size)
const faces=['#ffd89b','#f7b595','#c57c52','#f9b986','#f9ca90','#e69975','#ebaf7c','#ecac82']
const hats=['#316682','#d74537','#367770','#e96b35','#526cac','#9a5486','#21798a','#ce6244']
export function portrait(who) {
  const index=['Pip','Mia','Noah','Ivy','Leo','June','Finn','Rose'].indexOf(who)
  const i=Math.max(0,index)
  const hair=i===0?'#fffbee':i%3===0?'#583743':'#5e3d2e'
  const head=dot(32,32,30,'#ffdc8c')+oval(32,57,17,6,hats[i])+oval(32,32,22,23,hair)+
    oval(32,35,19,18,i===0?'#fffdf2':faces[i])+
    (i!==0?path('M13 33 Q19 27 27 21 Q35 30 47 26 L49 37 53 25 48 14 23 12Z',hair):path('M28 39l4-5 5 5-5 3Z',gold,'#9d552c',1))+
    oval(25,34,2,3,ink)+oval(40,34,2,3,ink)+oval(19,40,3.7,2,'#ee8872')+oval(45,40,3.7,2,'#ee8872')+
    (i===0?'':stroke('M28 42 Q32 46 36 42',ink,2))+
    ((i===2||i===4)?stroke('M17 31h13v7H17ZM33 31h13v7H33ZM30 33h3',ink,1.7):'')+
    group(32,21,1,path('M-22 3 Q-20 -16 0 -16 Q21 -16 22 3Z',hats[i],ink,1.6)+box(-23,-2,46,6,3,i===0?ink:cream,ink,1.5)+dot(0,-8,4,gold),-9)
  return svg('0 0 64 64',round(head),'portrait')
}
export const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const button=(a,body,cls='',title='',disabled=false,other='')=>'<button type="button" class="'+cls+'" data-ga-action="'+esc(a)+'"'+(title?' aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+(disabled?' disabled':'')+' '+other+'>'+body+'</button>'
export const tool=(a,ic,title,cls='',disabled=false)=>button(a,icon(ic),cls+' tool',title,disabled)
export const pill=(a,ic,title,cls='',disabled=false)=>button(a,icon(ic)+'<span>'+esc(title)+'</span>','pill '+cls,'',disabled)
export function seal(zone,index,done=true){
  const c=['#257d83','#ce673e','#609044','#4476a4','#8d659a','#c24239','#a27d35','#ae5036','#288781','#a64d44'][zone]||jadeColor
  const inside=dot(40,40,36,'#fff9df',c,2)+dot(40,40,29,'none',c,1.6)+
    range(30).map(i=>group(40,40,1,stroke('M0 -30v-4',c,1.6),i*12)).join('')+
    group(27,22,1.1,stroke(strokes[['map','box','flag','compass','star','trophy','mail','send','book','pen'][zone]],c,2))+
    '<text x="40" y="60" font-size="12" font-weight="900" text-anchor="middle" fill="'+c+'">'+(done?pad(index+1):'?')+'</text>'
  return svg('0 0 80 80',round(inside),'seal')
}
const jadeColor='#288781'
