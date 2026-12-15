import {byId, catalog, districts, resolve, available, nextId, main, progress} from './catalog.mjs'
import {initialValues, choices, move, bank, normalise} from './tools.mjs'
import {freshPostcard,restorePostcard} from './maker.mjs'
import {dictionary} from './language.mjs'
import {restoreMarks} from './reading.mjs'
import {emptySketch,loadSketch} from './sketch.mjs'

export const saveKey='sky-post.mail.v1'
export const newState=(seed=1)=>({
  version:1,seed,screen:'home',zone:0,active:'lane',sessions:{},records:{},stars:[],postcard:freshPostcard(),
  settings:{sound:false,listen:false,slow:false},paused:false,message:'',won:false
})
const blank=()=>({events:[],cursor:0,tier:0,marks:{},notes:'',sketch:emptySketch(),pin:null,tries:0})
const blankFrame=t=>({board:initialValues(t.fields),stage:'board',order:[],typing:false,written:null})
const textIs=(x,max)=>typeof x==='string'&&x.length<=max
export const session=s=>s.sessions[s.active]
export const scene=s=>session(s)?.frame
export const publicState=s=>structuredClone({...s,board:scene(s)?.board,stage:scene(s)?.stage,hintTier:session(s)?.tier||0})
export const wordsFor=(frame,t)=>bank(t.reply(frame.board))
export function sentence(frame,t) {
  if(frame.typing) return frame.written??''
  const words=wordsFor(frame,t)
  return frame.order.map(i=>words[i]).join(' ')
}
export function accurate(frame,t) {
  const msg=normalise(sentence(frame,t))
  return t.reply(frame.board).accepted.some(a=>normalise(a.join(' '))===msg)
}

function updateFrame(frame,t,act) {
  if(!textIs(act,400)) return false
  if(frame.stage==='board'){
    if(act==='check') {
      if(t.issue(frame.board)) return false
      frame.stage='reply'
      return true
    }
    return (!t.allow || t.allow(frame.board,act)) && move(t.fields,frame.board,act)
  }
  if(frame.stage!=='reply') return false
  if(act==='edit'){
    frame.stage='board'
    frame.order=[]
    frame.typing=false
    frame.written=null
    return true
  }
  if(act==='typeMode'){
    if(!frame.typing&&frame.written===null) frame.written=sentence(frame,t)
    frame.typing=!frame.typing
    return true
  }
  if(act==='send'){
    if(!accurate(frame,t)) return false
    frame.stage='sent'
    return true
  }
  if(act==='erase'&&(frame.order.length||frame.written)){
    if(frame.typing)frame.written=''
    else frame.order=[]
    return true
  }
  if(act.startsWith('write:')&&textIs(act.slice(6),300)){
    frame.typing=true
    frame.written=act.slice(6)
    return true
  }
  if(frame.typing)return false
  const [kind,key,extra]=act.split(':')
  if(extra!==undefined||!/^\d+$/.test(key)) return false
  const i=Number(key)
  if(kind==='word'&&!frame.order.includes(i)&&i<wordsFor(frame,t).length) {
    frame.order.push(i)
    return true
  }
  if(kind==='drop'&&i<frame.order.length){
    frame.order.splice(i,1)
    return true
  }
  return false
}

// Replay commands rather than accepting cached numbers or a pass flag.
export function replay(t,events,count=events.length) {
  const frame=blankFrame(t)
  if(!Array.isArray(events)||!Number.isInteger(count)||count>events.length||count<0) return null
  for(let i=0;i<count;i++) if(!updateFrame(frame,t,events[i])) return null
  return frame
}
export function openLetter(s,id) {
  if(!Object.hasOwn(byId,id)||!available(s,byId[id])) return false
  const t=resolve(s,id)
  s.active=id
  s.screen='play'
  s.zone=t.zone
  s.message=''
  s.paused=false
  if(!s.sessions[id]) s.sessions[id]={...blank(),frame:blankFrame(t)}
  return true
}
function commit(s,t,d){
  if(s.records[t.id]) return
  s.records[t.id]={events:d.events.slice(0,d.cursor),tier:d.tier,marks:restoreMarks(t.text,d.marks),board:structuredClone(d.frame.board),reply:sentence(d.frame,t)}
  s.won=progress(s)===main.length
}
function jump(d,t,to){
  if(!Number.isInteger(to)||to<0||to>d.events.length) return false
  const candidate=replay(t,d.events,to)
  if(!candidate) return false
  d.cursor=to
  d.frame=candidate
  return true
}

export function act(s,action) {
  if(typeof action!=='string') return false
  if(action==='pause'&&s.screen==='play'){
    s.paused=!s.paused
    return true
  }
  if(s.paused) return false
  s.message=''
  if(['home','album','atlas','maker'].includes(action)){s.screen=action;return true}
  if(action==='start'){
    const id=s.sessions[s.active] ? s.active : 'lane'
    return openLetter(s,id)
  }
  if(action.startsWith('zone:')){
    const zone=Number(action.slice(5))
    if(!Number.isInteger(zone)||!districts[zone]) return false
    s.zone=zone
    s.screen='atlas'
    return true
  }
  if(action.startsWith('go:')) return openLetter(s,action.slice(3))
  if(s.screen!=='play') return false
  const t=resolve(s),d=session(s)
  if(!d||!t) return false
  if(action==='hint'){
    d.tier=Math.min(3,d.tier+1)
    return true
  }
  if(action==='pin'){
    d.pin=d.events.slice(0,d.cursor)
    s.message='已夹好一份副本，可随时打开对照。'
    return true
  }
  if(action==='restart'){
    d.events=[]
    return jump(d,t,0)
  }
  if(action==='undo') return jump(d,t,d.cursor-1)
  if(action==='redo') return jump(d,t,d.cursor+1)
  if(action.startsWith('jump:')) return jump(d,t,Number(action.slice(5)))
  if(action==='next'&&d.frame.stage==='sent'){
    if(t.zone<6&&s.won) s.screen='finish'
    else if(nextId(s)) return openLetter(s,nextId(s))
    else s.screen='atlas'
    return true
  }
  if(action==='check'&&d.frame.stage==='board'){
    const issue=t.issue(d.frame.board)
    if(issue){
      d.tries++
      s.message=issue
      return true
    }
  }
  if(action==='send'&&d.frame.stage==='reply'&&!accurate(d.frame,t)){
    s.message=d.frame.typing?'暂时没匹配到这封信的表达。请核对语意和实际记录，也可以切到词块，打字草稿会保留。':'邮戳还没盖上。读一遍回信，核对意思、时间、单复数和你的实际记录。'
    return true
  }
  if(!updateFrame(d.frame,t,action)) return false
  // Save on every keystroke, but replay one uninterrupted draft as one edit.
  if(action.startsWith('write:')&&d.events[d.cursor-1]?.startsWith('write:')&&d.cursor===d.events.length)d.cursor--
  d.events.splice(d.cursor)
  d.events.push(action)
  d.cursor++
  if(d.frame.stage==='sent') commit(s,t,d)
  return true
}

export function legalActions(s) {
  if(s.paused) return ['pause']
  const nav=['home','start','atlas','album','maker',...districts.map((_,i)=>'zone:'+i),...catalog.filter(t=>available(s,t)).map(t=>'go:'+t.id)]
  if(s.screen!=='play') return nav
  const t=resolve(s),d=session(s),{stage,board,order}=d.frame
  const items=['pause','hint','restart','pin',...nav]
  if(d.cursor) items.push('undo')
  if(d.cursor<d.events.length) items.push('redo')
  if(stage==='sent') items.push('next')
  if(stage==='reply') {
    items.push('edit','send','typeMode')
    if(!d.frame.typing) items.push(...wordsFor(d.frame,t).flatMap((_,i)=>order.includes(i)?[]:['word:'+i]),...order.map((_,i)=>'drop:'+i))
    if(sentence(d.frame,t)) items.push('erase')
  }
  if(stage==='board'){
    items.push('check')
    for(const f of t.fields) {
      for(const key of choices(f,board)){
        const a=f.id+':'+key
        if((!t.allow || t.allow(board,a))&&key!==board[f.id]) items.push(a)
      }
    }
  }
  return items
}

export function pack(s){
  const strip=({frame,board,reply,...rest})=>rest
  const clean=collection=>Object.fromEntries(Object.entries(collection).map(([id,d])=>[id,strip(d)]))
  return {...s,paused:false,message:'',sessions:clean(s.sessions),records:clean(s.records)}
}
const bounded=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0
export function restore(raw) {
  if(!raw||raw.version!==1) return newState()
  const s=newState(Number.isInteger(raw.seed)?raw.seed:1)
  s.zone=bounded(raw.zone,districts.length-1)
  for(const key of Object.keys(s.settings)) s.settings[key]=raw.settings?.[key]===true
  if(Array.isArray(raw.stars)) s.stars=[...new Set(raw.stars.filter(x=>textIs(x,70)&&Object.hasOwn(dictionary,x)))].slice(0,600)
  for(const item of catalog){
    const {id}=item,t=resolve(s,id)
    if(!t) continue
    const old=raw.records?.[id]
    if(Array.isArray(old?.events)){
      const f=replay(t,old.events)
      if(f?.stage==='sent'){
        commit(s,t,{...old,frame:f,cursor:old.events.length,tier:bounded(old.tier,3)})
      }
    }
    const original=raw.sessions?.[id]
    if(!original && !s.records[id]) continue
    const d=blank()
    d.tier=bounded(original?.tier,3)
    d.marks=restoreMarks(t.text,original?.marks??s.records[id]?.marks)
    d.notes=textIs(original?.notes,2000)?original.notes:''
    d.sketch=loadSketch(original?.sketch)
    d.tries=bounded(original?.tries,1e6)
    if(Array.isArray(original?.pin)&&replay(t,original.pin)) d.pin=original.pin
    const events=original?.events
    const valid=Array.isArray(events)&&replay(t,events)
    if(valid&&(valid.stage!=='sent'||s.records[id])){
      d.events=events.slice()
      d.cursor=bounded(original.cursor,d.events.length)
    } else if(s.records[id]){
      d.events=s.records[id].events.slice()
      d.cursor=d.events.length
    }
    d.frame=replay(t,d.events,d.cursor)
    s.sessions[id]=d
  }
  if(Object.hasOwn(s.sessions,raw.active)) s.active=raw.active
  s.postcard=restorePostcard(raw.postcard)
  if(['atlas','album','maker'].includes(raw.screen)) s.screen=raw.screen
  if(raw.screen==='play'&&session(s)) openLetter(s,s.active)
  if(raw.screen==='finish'&&s.won) s.screen='finish'
  return s
}
