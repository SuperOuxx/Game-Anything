import {newState,saveKey,session,scene,publicState,legalActions,act,restore,pack,sentence} from './engine.mjs'
import {byId,main,progress,resolve,available} from './catalog.mjs'
import {screen} from './screens.mjs'
import {readAloud,dictionary} from './language.mjs'
import {narrate,stopRecording} from './narrator.mjs'
import {makerAction} from './maker.mjs'
import {changeMark,sentences} from './reading.mjs'
import {bindPad,sketchAction} from './sketch.mjs'

const root=document.getElementById('app')
const ui={modal:null,piece:0}
let s=newState()
try { s=restore(JSON.parse(localStorage.getItem(saveKey))) }
catch { ui.storageError=true }
let timer=0,toastTimer=0,voiceToken=0,context=null
window.speechSynthesis?.getVoices()

function persist(){
  try{localStorage.setItem(saveKey,JSON.stringify(pack(s)));ui.storageError=false}
  catch{ui.storageError=true}
}

function tone(kind){
  if(!s.settings.sound) return
  try{
    context??=new AudioContext()
    if(context.state==='suspended') context.resume()
    const notes=kind==='send'?[523,659,784,1047]:kind==='good'?[493,659]:[480]
    for(const [i,hz] of notes.entries()){
      const osc=context.createOscillator(),gain=context.createGain()
      const t=context.currentTime+i*.09
      osc.frequency.value=hz
      gain.gain.setValueAtTime(.0001,t)
      gain.gain.exponentialRampToValueAtTime(.043,t+.008)
      gain.gain.exponentialRampToValueAtTime(.0001,t+.17)
      osc.connect(gain).connect(context.destination)
      osc.start(t);osc.stop(t+.18)
    }
  }catch{}
}

function toast(message){
  const el=document.getElementById('toast')
  el.textContent=message
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>el.textContent='',3500)
}

function silence(){
  voiceToken++
  stopRecording()
  window.speechSynthesis?.cancel()
  ui.audio=false
}
function freeze(){
  clearInterval(timer)
  timer=0
  silence()
}
function speak(text){
  if(!text?.trim())return toast('先写几个词再试听。')
  if(ui.audio===text){silence();return draw()}
  silence()
  const token=voiceToken
  const rate=s.settings.slow
  ui.audio=text
  draw()
  const done=ok=>{
    if(token!==voiceToken) return
    ui.audio=false
    draw()
    if(!ok) toast('这台设备暂时没有可用的本地英语语音。可以查看原文。')
  }
  if(narrate(text,rate,done)) return
  if(!readAloud(text,rate,done)) done(false)
}

function draw(scroll=false,focus=''){
  const el=document.activeElement
  const id=el?.dataset.gaAction
  const existing=root.querySelector('.modal')
  const modalTop=existing?.scrollTop||0
  const selection=el?.id==='type'?[el.selectionStart,el.selectionEnd]:null
  const details=el?.id
  const field=el?.dataset.number||el?.dataset.scale
  root.innerHTML=screen(s,ui)
  document.documentElement.dataset.gaState=s.paused?'paused':s.screen==='home'?'ready':s.screen==='finish'?'ended':'playing'
  const flow=s.paused?{pause:'resume',returnTitle:'reset'}:{start:'start',pause:'pause'}
  for(const [cmd,tag] of Object.entries(flow)){
    const control=root.querySelector((s.paused?'.modal ':'.page ')+'[data-ga-action="'+cmd+'"]')
    if(control)control.dataset.gaUi=tag
  }
  const modal=root.querySelector('.modal')
  const page=root.querySelector('.page')
  page.inert=!!modal
  if(timer){
    const label=root.querySelector('[data-ga-action="animate"] span')
    if(label) label.textContent='暂停'
  }
  if(modal) modal.scrollTop=modalTop
  let target=null
  if(focus) target=root.querySelector(focus)
  if(!target&&modal&&!existing) target=modal.querySelector('button')
  if(!target&&!scroll&&details) target=document.getElementById(details)
  if(!target&&!scroll&&field) target=root.querySelector('[data-number="'+field+'"],[data-scale="'+field+'"]')
  if(!target&&!scroll&&id) target=(modal||root).querySelector('[data-ga-action="'+CSS.escape(id)+'"]')
  if(!target&&modal) target=modal.querySelector('button')
  if(!target&&!modal&&existing&&ui.lastFocus) target=root.querySelector('[data-ga-action="'+CSS.escape(ui.lastFocus)+'"]')
  if(target&&!target.disabled) target.focus({preventScroll:true})
  if(selection&&target?.id==='type') target.setSelectionRange(...selection)
  if(scroll) window.scrollTo({left:0,top:0,behavior:'instant'})
  if(s.screen==='play'&&ui.showText===undefined) ui.showText=false
}
function dialog(mode){
  if(mode&&!ui.modal) ui.lastFocus=document.activeElement?.dataset.gaAction
  ui.modal=mode
  ui.step=null
  ui.word=''
  draw()
  if(mode)root.querySelector('.modal').scrollTop=0
}

function animate(){
  if(timer){clearInterval(timer);timer=0;draw();return}
  const t=resolve(s)
  const next=()=>{
    const last=scene(s).board.t
    const time=(last>=t.until*2?0:last+1)
    act(s,'t:'+time)
    if(time===t.until*2) {clearInterval(timer);timer=0}
    persist()
    draw()
  }
  timer=setInterval(next,500)
  next()
}

function apply(action){
  if(typeof action!=='string') return
  if(action==='wait')return
  if(action==='returnTitle'&&s.paused){act(s,'pause');action='home'}
  if(action==='animate') return animate()
  if(timer) {clearInterval(timer);timer=0}
  const pos=action.indexOf(':')
  const key=pos<0?action:action.slice(0,pos)
  const arg=pos<0?'':action.slice(pos+1)
  if(action==='album'||action==='clearFilters')ui.filters={}
  if(action==='clearFilters')return draw()
  if(['help','hintbox','notes','reader','history','receipt','compare','lexicon','restartPrompt','journal','lock'].includes(key)){
    silence()
    ui.id=arg
    return dialog(key)
  }
  if(action==='close'){silence();return dialog(null)}
  if(key==='sketch'&&ui.modal==='notes'){
    sketchAction(session(s).sketch,ui,arg)
    persist()
    return draw()
  }
  if(ui.modal==='reader'){
    const letter=resolve(s)
    if(key==='hear')return speak(sentences(letter.text)[Number(arg)])
    if(key==='pencil'){ui.pencil=Number(arg);return draw()}
    if(key==='underline'&&(!s.settings.listen||ui.showText)){
      if(changeMark(session(s).marks,letter.text,Number(arg),ui.pencil||1))persist()
      return draw()
    }
  }
  if(key==='wordcard'){dialog('wordcard');ui.word=arg;return draw()}
  if(key==='earlier'||key==='later'){
    const slider=document.getElementById('timeline')
    ui.step=Number(slider.value)+(key==='earlier'?-1:1)
    return draw()
  }
  if(key==='lookup'){ui.word=arg===ui.word?'':arg;return draw()}
  if(key==='star'&&Object.hasOwn(dictionary,arg)){
    s.stars=s.stars.includes(arg)?s.stars.filter(w=>w!==arg):[...s.stars,arg]
    persist()
    return draw()
  }
  if(key==='speak') return speak(arg)
  if(key==='lockgo'){
    if(available(s,byId[arg])) return apply('go:'+arg)
    return apply('lock:'+arg)
  }
  if(action==='read'||action==='readReply'){
    if(ui.audio){silence();return draw()}
    const t=resolve(s)
    if(action==='read')return speak(t.text)
    return speak(sentence(scene(s),t))
  }
  if(['sound','speed','listening'].includes(action)){
    const pref={sound:'sound',speed:'slow',listening:'listen'}[action]
    s.settings[pref]=!s.settings[pref]
    if(action==='speed'||action==='listening') silence()
    if(action==='listening') ui.showText=false
    if(action==='sound')tone()
    persist()
    return draw()
  }
  if(key==='piece'){ui.piece=Number(arg);return draw()}
  if(key==='permit'){ui.permit=Number(arg);return draw()}
  if(key==='proposal'){ui.proposal=Number(arg);return draw()}
  if(key==='cross'&&/^(road|g\d+):\d$/.test(arg))return apply(arg)
  if(action==='alternate'){ui.alternate=true;return draw()}
  if(action==='reveal'){ui.showText=true;return draw()}
  if(key==='make') return makerAction(s,ui,arg,draw,persist)
  if(action==='maker') { ui.makeMessage='';ui.confirmNew=false }
  if(action==='wipe') action='erase'
  const previous=[s.active,s.screen,scene(s)?.stage]
  const priorTier=session(s)?.tier
  const ok=act(s,action)
  if(!ok) return
  const switched=previous[0]!==s.active||previous[1]!==s.screen
  const change=scene(s)?.stage!==previous[2]
  if(switched||change||['pause','restart','jump','go'].includes(key)){
    freeze()
    Object.assign(ui,{piece:0,permit:1,proposal:-1,modal:null,alternate:false})
    if(switched||action==='restart') ui.showText=false
  }
  if(key==='pin') ui.modal=null
  if(action==='hint'&&priorTier!==undefined) ui.modal='hintbox'
  persist()
  tone(action==='send'&&!s.message?'send':change?'good':'touch')
  draw(switched||change||action==='restart',action==='typeMode'&&scene(s).typing?'#type':'')
  if(!switched&&change&&s.screen==='play'&&window.innerWidth<=830){
    root.querySelector('.workbench')?.scrollIntoView({block:'start'})
  }
  if(key==='pin'||(s.message&&ui.modal)) toast(s.message)
}

bindPad(root,()=>({sketch:session(s).sketch,ui}),persist,toast)
root.addEventListener('click',e=>{
  if(e.target.matches('.shade')) return apply(s.paused?'pause':'close')
  const b=e.target.closest('[data-ga-action]')
  if(b&&!b.disabled) apply(b.dataset.gaAction)
})
root.addEventListener('input',e=>{
  const el=e.target
  if(el.id==='notes') {session(s).notes=el.value; persist()}
  if(el.id==='type'&&act(s,'write:'+el.value)){
    persist()
    root.querySelector('.check-row p').textContent=''
  }
  // Keep the focused input and surrounding buttons in place. Replacing them on
  // blur would swallow a tap on Check or on the next field.
  if(el.dataset.number&&el.value&&el.validity.valid&&act(s,el.dataset.number+':'+el.valueAsNumber)){
    if(timer){clearInterval(timer);timer=0}
    persist()
    const fresh=document.createElement('template')
    fresh.innerHTML=screen(s,ui)
    for(const selector of ['.visual','.facts','.work-tools','.check-row p']){
      const node=fresh.content.querySelector(selector)
      if(node)root.querySelector(selector)?.replaceWith(node)
    }
    const controls=root.querySelectorAll('.controls button')
    fresh.content.querySelectorAll('.controls button').forEach((b,i)=>{
      controls[i].disabled=b.disabled
      controls[i].dataset.gaAction=b.dataset.gaAction
    })
  }
})
root.addEventListener('change',e=>{
  const el=e.target
  if(el.dataset.filter){
    ui.filters={...ui.filters,[el.dataset.filter]:el.value}
    return draw()
  }
  if(el.dataset.start)return apply(el.dataset.start+':'+el.value)
  if(el.dataset.make)return apply('make:set:'+el.dataset.make+':'+el.value)
  if(el.id==='timeline'){ ui.step=Number(el.value);draw(false,'#timeline');return }
  const id=el.dataset.scale||el.dataset.number
  if(!id)return
  const value=el.valueAsNumber
  if(!el.value||!el.validity.valid){el.value=scene(s).board[id];toast('范围 '+el.min+' 至 '+el.max+'，每格 '+el.step+'。');return}
  if(scene(s).board[id]!==value)apply(id+':'+value)
})
root.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.dataset.number){e.preventDefault();e.target.blur()}
})
document.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&(s.paused||ui.modal)){
    const items=[...root.querySelectorAll('.modal button:not(:disabled),.modal input,.modal textarea,.modal summary')].filter(el=>!el.closest('[inert]')&&el.getClientRects().length)
    const pos=items.indexOf(document.activeElement)
    if(e.shiftKey&&pos===0){e.preventDefault();items.at(-1).focus()}
    if(!e.shiftKey&&pos===items.length-1){e.preventDefault();items[0].focus()}
    return
  }
  if(e.key==='Escape'){
    if(ui.modal) apply('close')
    else if(s.screen==='play')apply('pause')
    return
  }
  if(s.paused&&e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)return apply('returnTitle')
  if(e.ctrlKey||e.metaKey||e.altKey||s.paused||ui.modal||e.target.closest('input,textarea,select'))return
  if(e.key==='Enter'&&e.target===document.body){
    if(s.screen==='home') return apply('start')
    if(s.screen==='play') return apply({board:'check',reply:'send',sent:'next'}[scene(s).stage])
  }
  if(s.screen==='play'){
    const a={z:'undo',y:'redo',h:'hintbox',o:'wait'}[e.key.toLowerCase()]
    if(a) apply(a)
  }
})

window.addEventListener('pagehide',freeze)
document.addEventListener('visibilitychange',()=>{if(document.hidden){freeze();draw()}})
function gameActions(){
  const visible=new Map()
  const fields=scene(s)?resolve(s).fields:[]
  for(const el of root.querySelectorAll('[data-ga-action]:not(:disabled)')){
    if(!el.closest('[inert]'))visible.set(el.dataset.gaAction,el.getAttribute('aria-label')||el.textContent.trim())
  }
  const actions=legalActions(s).map(id=>{
    const [key,value]=id.split(':')
    const f=fields.find(f=>f.id===key)
    const fallback=f?f.label+' '+(f.items?.[value]??value)+(f.unit||''):key==='go'?byId[value].title:id
    return {id,label:visible.get(id)||fallback}
  })
  return [...actions,{id:'wait',label:'停下观察',idle:true,input:{kind:'key',key:'o'}}]
}
window.__GA__={
  version:1,reset(seed=1){freeze();s=newState(seed);ui.modal=null;draw(true);return this.state()},
  state:()=>publicState(s),status:()=>s.won?'won':'playing',legalActions:gameActions,
  step(a){apply(typeof a==='string'?a:a?.id);return this.state()},
  progress:()=>progress(s)/main.length,snapshot:()=>structuredClone({...pack(s),paused:s.paused,message:s.message}),
  restore(raw){
    freeze()
    s=restore(structuredClone(raw))
    s.paused=raw?.paused===true&&s.screen==='play'
    if(typeof raw?.message==='string')s.message=raw.message.slice(0,500)
    ui.modal=null
    persist()
    draw(true)
    return this.state()
  },
  phase:()=>s.screen==='play'?s.active+'-'+scene(s).stage:s.screen,
  actionTags:a=>['send','check'].includes(a?.id||a)?['content:'+s.active,...byId[s.active].links]:[]
}
draw()
window.__GA_READY__=true
