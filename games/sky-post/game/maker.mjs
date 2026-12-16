import {routeBoard,stops,routesFor} from './letters/common.mjs'
import {range,one,move,reply,bank,equal} from './tools.mjs'
import {button,esc,icon,pill} from './ui.mjs'
import {townBoard} from './views/town.mjs'

const available=range(12).filter(i=>i!==8&&i!==2)
const labels=available.map(i=>stops[i])
const parts=[one('x','地点一',labels),one('link','关系',['before','after']),one('y','地点二',labels),one('closed','不要经过',labels),one('budget','街区上限',[6,8,10])]
export const freshPostcard=()=>({stage:'make',spec:{x:4,y:7,link:0,closed:6,budget:1},proof:[],path:[],order:[]})
export function makePuzzle(spec){
  const a=available[spec.x],b=available[spec.y],avoid=available[spec.closed]
  const limit=parts[4].items[spec.budget]
  const via=spec.link===0?[a,b]:[b,a]
  const config={start:8,end:2,via,closed:[avoid],limit}
  const text='Visit the '+stops[a].toLowerCase()+' '+parts[1].items[spec.link]+' the '+stops[b].toLowerCase()+'. Do not go past the '+stops[avoid].toLowerCase()+'. Finish at the park in '+limit+' blocks or less.'
  const output=reply('用 I 开头，用 before 报告两个指定地点的实际先后，再说在哪里结束。',
    'I|visited|the '+stops[via[0]].toLowerCase()+'|before|the '+stops[via[1]].toLowerCase()+'.|I finished|at the park.',
    'visit|the '+stops[avoid].toLowerCase()+'|after|at the post office.')
  return {...routeBoard(8,2,via,[avoid],limit),text,output,config}
}
const validFields=spec=>!!spec&&parts.every(f=>Number.isInteger(spec[f.id])&&f.items[spec[f.id]]!==undefined)
const distinct=spec=>new Set([spec.x,spec.y,spec.closed]).size===3
function validTrail(t,trail){
  if(!Array.isArray(trail)||trail.length>10)return false
  const v={path:[]}
  for(const n of trail){
    if(!Number.isInteger(n)||!move(t.fields,v,'path:'+n))return false
  }
  return true
}
const sent=(m,t)=>equal(m.order.map(i=>bank(t.output)[i]),t.output.answer)
export function restorePostcard(raw){
  const m=freshPostcard()
  if(!validFields(raw?.spec)||(!distinct(raw.spec)&&raw.stage!=='make'))return m
  const t=makePuzzle(raw.spec)
  m.spec={...raw.spec}
  if(!validTrail(t,raw.proof))return m
  m.proof=raw.proof.slice()
  if(raw.stage==='make'||t.issue({path:m.proof})) return m
  m.stage='guest'
  if(!validTrail(t,raw.path))return m
  m.path=raw.path.slice()
  if(t.issue(m)||!['reply','done'].includes(raw.stage))return m
  m.stage='reply'
  if(Array.isArray(raw.order)&&new Set(raw.order).size===raw.order.length&&raw.order.every(i=>Number.isInteger(i)&&i>=0&&i<bank(t.output).length))m.order=raw.order.slice()
  if(raw.stage==='done'&&sent(m,t))m.stage='done'
  return m
}
function editor(m){
  return '<div class="post-builder">'+parts.map(f=>'<label>'+f.label+'<select data-make="'+f.id+'">'+f.items.map((name,i)=>'<option value="'+i+'" '+(m.spec[f.id]===i?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>').join('')+'</div>'
}
function compose(m,t){
  const words=bank(t.output)
  return '<p>'+esc(t.output.goal)+'</p><div class="reply-line">'+m.order.map((i,j)=>button('make:drop:'+j,words[i],'chip picked')).join('')+'</div><div class="bank">'+words.map((w,i)=>button('make:add:'+i,w,'chip','',m.order.includes(i))).join('')+'</div>'
}
export function makerScreen(s,ui){
  const m=s.postcard,t=makePuzzle(m.spec),author=m.stage==='make',answer=m.stage==='reply',done=m.stage==='done'
  const path=author?m.proof:m.path
  const next=author?'封好交给朋友':answer?'给出题人回信':'检验我的路线'
  const act=author?'hand':answer?'deliver':'solve'
  const title=author?'给朋友出题':done?'回信已送达':'朋友的街区图'
  const map=townBoard(t,{path}).replaceAll('data-ga-action="path:', 'data-ga-action="make:path:')
  const desc=author?'选两个停靠点、一个需要避开的地点和顺序词。每步只走相邻街区，不能重复地点。自己走通后，再把设备交给朋友。改条件会清空试走。':'从邮局出发，每步走一个相邻街区，不能重复地点。朋友可以走自己的路。'
  const message=ui.makeMessage||''
  return '<main class="desk-page maker"><div class="mission"><h1>'+title+'</h1>'+pill('home','home','回邮局')+'</div><div class="workspace">'+
    '<section class="paper"><div class="air-stripe"></div><div class="letter-copy"><p lang="en">'+esc(t.text)+'</p></div>'+
    (author?editor(m):'')+'<div class="brief"><p>'+desc+'</p>'+(author?'':pill('make:again','reset','另出一题'))+'</div></section>'+
    '<section class="workbench"><header class="work-tools"><b>'+icon('map')+(author?'出题人试走':answer?'用英文回信':'送信人的地图')+'</b>'+
    (answer||done?'':pill('make:path:clear','reset','清空路线'))+'</header>'+
    (answer?compose(m,t):'<div class="view-town" '+(done?'inert':'')+'>'+map+'</div>')+
    (done?'<div class="sent-letter">'+t.output.answer.join(' ')+'</div><p>选用 before 或 after 可以改变两个地点的先后。你和朋友不必走同一条路，只要满足同一组条件。</p>':'')+
    '<div class="check-row"><p role="status">'+esc(message)+'</p>'+(done?pill('make:guest','mail','下一位朋友'):button('make:'+act,next+icon('arrow'),'main-btn compact'))+'</div></section></div></main>'
}
export function makerAction(s,ui,arg,draw,persist){
  const m=s.postcard,t=makePuzzle(m.spec)
  const [op,key,value]=arg.split(':'),author=m.stage==='make'
  const trail=author?m.proof:m.path
  ui.makeMessage=''
  if(op==='set'&&author){
    if(!parts.some(f=>f.id===key&&f.items[Number(value)]!==undefined))return
    m.spec[key]=Number(value)
    m.proof=[]
  }else if(op==='path'&&(author||m.stage==='guest')){
    const v={path:trail}
    if(move(t.fields,v,'path:'+key)) m[author?'proof':'path']=v.path
  }else if(op==='hand'&&author){
    if(!distinct(m.spec))ui.makeMessage='两个停靠点和要避开的地方需要互不相同。'
    else if(!routesFor(t.config).length)ui.makeMessage='按这组条件没有合法投递路线。请检查条件后再试。'
    else if(t.issue({path:m.proof}))ui.makeMessage='请先留下你亲自走通的完整路线。'
    else {m.stage='guest';m.path=[];m.order=[];ui.makeMessage='信已封好。地图上不再显示你的试走路线，可以交给朋友了。'}
  }else if(op==='solve'&&m.stage==='guest'){
    ui.makeMessage=t.issue(m)
    if(!ui.makeMessage)m.stage='reply'
  }else if(op==='add'&&m.stage==='reply'&&!m.order.includes(+key)&&bank(t.output)[+key])m.order.push(+key)
  else if(op==='drop'&&m.stage==='reply')m.order.splice(+key,1)
  else if(op==='deliver'&&m.stage==='reply'){
    if(sent(m,t))m.stage='done'
    else ui.makeMessage='再读一遍，检查停靠次序和已经发生的动作。'
  }else if(op==='guest'&&m.stage==='done'){m.stage='guest';m.path=[];m.order=[]}
  else if(op==='again'){
    if(!ui.confirmNew){ui.confirmNew=true;ui.makeMessage='再次点「另出一题」会替换本设备的朋友题。正式邮册不受影响。';draw();return}
    s.postcard=freshPostcard()
  }
  ui.confirmNew=false
  persist()
  draw()
}
