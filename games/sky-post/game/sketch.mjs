import {button,pill,tool} from './ui.mjs'
import {range} from './tools.mjs'

const inks=['#195e70','#ba462b','#397338']
const width=540,height=300
const pages=['方格','空表','白纸']
const maxStrokes=180, maxPoints=640
export const emptySketch=()=>({paper:0,strokes:[],cursor:0})
export function loadSketch(value){
  if(!Array.isArray(value?.strokes)) return emptySketch()
  const strokes=value.strokes.slice(0,maxStrokes).filter(line=>
    Number.isInteger(line?.ink)&&inks[line.ink]&&Array.isArray(line.points)&&
    line.points.length>=2&&line.points.length<=maxPoints&&line.points.length%2===0&&
    line.points.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=(i%2?height:width))
  ).map(({ink,points})=>({ink,points:points.slice()}))
  const cursor=Number.isInteger(value.cursor)&&value.cursor>=0?Math.min(strokes.length,value.cursor):strokes.length
  return {paper:Number.isInteger(value.paper)&&pages[value.paper]?value.paper:0,strokes,cursor}
}
function pencil({ink,points}){
  const coords=points.length>2?points:[...points,...points]
  return '<polyline fill="none" stroke="'+inks[ink]+'" stroke-width="3.25" stroke-linejoin="round" stroke-linecap="round" points="'+coords.join(' ')+'"/>'
}
function lines(paper){
  if(paper===2)return ''
  const grid=paper===0?[20,20]:[90,50]
  const paths=range(width/grid[0]-1,1).map(i=>'M'+(grid[0]*i)+' 0V300')
    .concat(range(height/grid[1]-1,1).map(i=>'M0 '+(grid[1]*i)+'H540'))
  return '<path d="'+paths.join('')+'" stroke="#bfd8cf" stroke-width="'+(paper===0?.9:1.8)+'"/>'
}
export function sketchPane(sketch,ui){
  const {paper,strokes,cursor}=sketch
  const item=(act,name,chosen)=>button('sketch:'+act,name,'pick '+(chosen?'selected':''),'',false,'aria-pressed="'+chosen+'"')
  return '<div class="drawing-kit"><div>'+pages.map((name,i)=>item('paper:'+i,name,paper===i)).join('')+'</div>'+
    '<div>'+item('line',ui.straight?'直线':'手绘',!!ui.straight)+tool('sketch:undo','undo','撤销画笔','',cursor===0)+tool('sketch:redo','redo','重做画笔','',cursor>=strokes.length)+'</div></div>'+
    '<svg id="sketch-pad" viewBox="0 0 540 300" role="img" aria-label="可用手指或鼠标画图的草稿纸">'+lines(paper)+strokes.slice(0,cursor).map(pencil).join('')+'</svg>'+
    '<div class="drawing-kit"><div>'+inks.map((c,i)=>button('sketch:ink:'+i,(ui.ink||0)===i?'✓':'','ink-btn',['蓝笔','橙笔','绿笔'][i],false,'style="background:'+c+'" aria-pressed="'+((ui.ink||0)===i)+'"')).join('')+'</div>'+
    '<small>可画线、圈点或填表</small>'+pill('sketch:clear','reset','清空画纸')+'</div>'
}

export function sketchAction(sketch,ui,action){
  const [op,arg]=action.split(':')
  if(op==='line')ui.straight=!ui.straight
  if(op==='ink'&&inks[+arg])ui.ink=+arg
  if(op==='paper'&&pages[+arg])sketch.paper=+arg
  if(op==='undo'&&sketch.cursor)sketch.cursor--
  if(op==='redo'&&sketch.cursor<sketch.strokes.length)sketch.cursor++
  // Clearing keeps a redo path until the next stroke.
  if(op==='clear')sketch.cursor=0
}
export function bindPad(root,getPage,save,toast){
  let stroke=null
  function append(event){
    if(!stroke||event.pointerId!==stroke.id)return
    const {pad,line,straight,element}=stroke
    const bounds=pad.getBoundingClientRect()
    const x=Math.round(Math.max(0,Math.min(width,width*(event.clientX-bounds.left)/bounds.width)))
    const y=Math.round(Math.max(0,Math.min(height,height*(event.clientY-bounds.top)/bounds.height)))
    const arr=line.points
    if(straight)arr.splice(2)
    if(arr.length<maxPoints&&(x!==arr.at(-2)||y!==arr.at(-1)))arr.push(x,y)
    element.setAttribute('points',(arr.length===2?[...arr,...arr]:arr).join(' '))
  }
  root.addEventListener('pointerdown',event=>{
    const pad=event.target.closest('#sketch-pad')
    if(!pad||event.button!==0||!event.isPrimary)return
    const {sketch,ui}=getPage()
    if(sketch.cursor>=maxStrokes){toast('这页画满了，可以撤销几笔或清空。');return}
    const line={ink:ui.ink||0,points:[]}
    pad.insertAdjacentHTML('beforeend',pencil(line))
    stroke={pad,line,sketch,straight:ui.straight,element:pad.lastElementChild,id:event.pointerId}
    pad.setPointerCapture(event.pointerId)
    append(event)
  })
  root.addEventListener('pointermove',append)
  function finish(event){
    if(!stroke||event.pointerId!==stroke.id)return
    if(event.type==='pointerup')append(event)
    const {line,sketch}=stroke
    sketch.strokes.splice(sketch.cursor)
    sketch.strokes.push(line)
    sketch.cursor++
    stroke=null
    root.querySelector('[data-ga-action="sketch:undo"]').disabled=false
    root.querySelector('[data-ga-action="sketch:redo"]').disabled=true
    save()
  }
  root.addEventListener('pointerup',finish)
  root.addEventListener('pointercancel',finish)
}
