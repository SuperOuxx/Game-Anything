import {test} from 'node:test'
import assert from 'node:assert/strict'
import {act,scene,session,replay,newState,restore,pack,publicState,legalActions} from '../game/engine.mjs'
import {resolve,main,catalog,districts,progress,available,byId} from '../game/catalog.mjs'
import {screen} from '../game/screens.mjs'
import {plans,alternate,actions,solve,replyActions} from './plans.mjs'
import {extraPlans} from './extra-plans.mjs'
import {freshPostcard,makePuzzle,restorePostcard} from '../game/maker.mjs'
import {routesFor} from '../game/letters/common.mjs'
import {emptySketch,loadSketch} from '../game/sketch.mjs'
import {range} from '../game/tools.mjs'
import {sentences,words,restoreMarks,changeMark} from '../game/reading.mjs'

const examples={...plans,...extraPlans}
const fullGame=(variants={})=>{
  const s=newState(234)
  for(const t of catalog)solve(s,t.id,variants[t.id]||examples[t.id])
  return s
}
const actAll=(s,...commands)=>{
  for(const action of commands)assert(act(s,action),s.active+' rejected '+action)
}
const tryBoard=(s,id,plan)=>{
  actAll(s,'go:'+id)
  const t=resolve(s)
  for(const a of actions(t,plan)){
    const [field,val]=a.split(':')
    if(scene(s).board[field]!==Number(val))actAll(s,a)
  }
  actAll(s,'check')
  assert.equal(scene(s).stage,'reply',s.message)
}
test('68 letters have unique IDs, reachable prerequisites and no initially passing boards',()=>{
  assert.equal(catalog.length,68)
  assert.equal(Object.keys(byId).length,catalog.length)
  assert.equal(main.length,36)
  assert.deepEqual(districts.map(x=>x.list.length),[6,6,6,6,6,6,8,8,8,8])
  const s=newState()
  for(const item of catalog){
    const t=resolve(s,item.id)
    assert(t)
    assert(t.issue(replay(t,[]).board),t.id)
    assert(!t.requires.includes(t.id))
    assert(t.requires.every(id=>s.records[id]))
    solve(s,t.id,examples[t.id])
    assert.equal(s.won,progress(s)===main.length)
  }
  assert.equal(progress(s,catalog),68)
  assert.deepEqual(restore(pack(s)),s)
})
test('every operation replays and renders, including alternate upstream inputs',()=>{
  for(const variant of [{},alternate]){
    const s=newState()
    for(const letter of catalog){
      const events=solve(s,letter.id,variant[letter.id]||examples[letter.id])
      const t=resolve(s)
      const d=session(s)
      for(let i=0;i<=events.length;i++){
        const current=replay(t,events,i)
        assert(current,letter.id+' frame '+i)
        d.cursor=i
        d.frame=current
        if(i<events.length)assert(legalActions(s).includes(events[i]),t.id+' '+events[i])
        const html=screen(s,{})
        assert(!/NaN|undefined|Infinity|\[object Object\]/.test(html),t.id+' #'+i)
      }
      const receipt=screen(s,{modal:'receipt'})
      assert(receipt.includes('class="still view-'))
      assert(!receipt.split('class="still view-')[1].split('</div></div><strong>')[0].includes('data-ga-action='))
    }
    const raw=structuredClone(pack(s))
    assert.equal(raw.records.picnic.board,undefined)
    assert.equal(raw.sessions.lane.frame,undefined)
    assert.equal(raw.records.tower.reply,undefined)
    assert.deepEqual(restore(raw),s)
    assert(JSON.stringify(raw).length<150000)
  }
})
test('the album indexes only completed work and keeps settings separate from language practice',()=>{
  const s=newState()
  actAll(s,'album')
  assert(!screen(s,{}).includes('filter-unit'))
  solve(s,'picnic',examples.picnic)
  actAll(s,'album')
  const album=screen(s,{})
  assert(album.includes('value="4A2"'))
  assert(!album.includes('value="5A4"'))
  assert(!album.includes('value="逻辑与举证"'))
  assert(!album.includes('data-ga-action="journal:lane"'))
  const all=fullGame()
  actAll(all,'album')
  const filtered=screen(all,{filters:{method:'逻辑与举证',unit:'4B1'}})
  assert.equal(filtered.match(/class="journal"/g).length,3)
  for(const id of ['lane','homing','redirect'])assert(filtered.includes('data-ga-action="journal:'+id+'"'))
  assert(!screen(all,{filters:{method:'逆向还原',unit:'4B1'}}).includes('class="journal"'))
})
test('listen mode keeps decimal units, punctuation and a final fragment together',()=>{
  assert.deepEqual(sentences('It rose to 1.5 m.  By how much? Read again! Last line'),
    ['It rose to 1.5 m.','By how much?','Read again!','Last line'])
  assert.deepEqual(sentences(''),[])
})
test('underlining is opt-in, independent of hints, and stays with the original receipt',()=>{
  const s=newState()
  for(const item of catalog){
    actAll(s,'go:'+item.id)
    const {text}=resolve(s)
    assert.deepEqual(sentences(text).flatMap(words),words(text))
    assert.equal(sentences(text).join(' '),text)
    const {marks}=session(s)
    assert.deepEqual(marks,{})
    assert(!changeMark(marks,text,-1,2))
    assert(!changeMark(marks,text,1,0))
    assert(changeMark(marks,text,0,2))
    assert(changeMark(marks,text,1,1))
    assert(changeMark(marks,text,1,1))
    assert.deepEqual(marks,{0:2})
    assert.equal(session(s).tier,0)
    assert.deepEqual(session(s).events,[])
    solve(s,item.id,examples[item.id])
    changeMark(session(s).marks,text,0,3)
    assert.deepEqual(s.records[item.id].marks,{0:2})
  }
  assert.deepEqual(restore(pack(s)),s)
  const raw=structuredClone(pack(s))
  delete raw.sessions.lane.marks
  delete raw.records.lane.marks
  const legacy=restore(raw)
  assert.deepEqual(legacy.records.lane.marks,{})
  assert.equal(Object.keys(legacy.records).length,catalog.length)
  assert.deepEqual(restoreMarks('Now or later?',{'-1':3,0:1,1:5,2:'3',3:2,'00':1,foo:1}),{0:1})
})
test('three optional prompts leave the experiment alone, and the method appears after delivery',()=>{
  const s=newState()
  for(const item of catalog){
    actAll(s,'go:'+item.id)
    const t=resolve(s)
    const paper=screen(s,{})
    assert(!paper.includes(t.method),t.id)
    assert(!paper.includes(t.lesson))
    assert.equal(session(s).tier,0)
    assert.equal(t.hints.length,3)
    assert.equal(new Set(t.hints).size,3)
    const frame=structuredClone(scene(s))
    actAll(s,'check')
    assert(s.message)
    assert(!s.message.includes(t.hints[0]))
    assert(!screen(s,{}).includes('class="hint"'))
    for(let tier=0;tier<4;tier++){
      assert.equal(session(s).tier,tier)
      const view=screen(s,{modal:'hintbox'})
      assert.equal(view.match(/class="hint"/g)?.length||0,tier)
      for(const [index,text] of t.hints.entries()){
        assert(!/[0-9=＝×÷°]|答案是|正确路线|先点|选择第/.test(text),text)
        assert.equal(view.includes(text),index<tier)
      }
      actAll(s,'hint')
      assert.deepEqual(scene(s),frame)
    }
    assert.equal(session(s).tier,3)
    solve(s,item.id,examples[item.id])
    assert.equal(s.records[item.id].tier,3)
    assert(screen(s,{}).includes(t.lesson))
    assert(!screen(s,{}).includes(t.another))
    assert(screen(s,{alternate:true}).includes(t.another))
  }
})
test('rejected English never stamps a letter, and accepted typed and word routes both replay',()=>{
  const s=newState()
  for(const item of catalog){
    tryBoard(s,item.id,examples[item.id])
    const t=resolve(s)
    const output=t.reply(scene(s).board)
    const correct=output.answer.join(' ')
    const wrong=output.distractors.join(' ')
    for(const answer of ['',wrong,'???',correct+' not']){
      actAll(s,'write:'+answer,'send')
      assert.equal(scene(s).stage,'reply',t.id)
      assert(!s.records[t.id])
      assert(s.message)
    }
    actAll(s,'write:'+correct.toUpperCase(),'send')
    assert.equal(scene(s).stage,'sent',t.id)
    assert.equal(s.records[t.id].reply,correct.toUpperCase())
    assert.equal(s.records[t.id].events.filter(a=>a.startsWith('write:')).length,1)
    actAll(s,'restart')
    solve(s,item.id,examples[t.id])
    assert.equal(s.records[t.id].reply,correct.toUpperCase())
  }
  assert.deepEqual(restore(pack(s)),s)
})
test('typed and word drafts, edits, retries and pins survive navigating and reload',()=>{
  let s=newState()
  actAll(s,'start','path:4','path:0','pin','check')
  assert.match(s.message,/收件人/)
  assert.deepEqual(scene(s).board.path,[4,0])
  actAll(s,'undo','redo','jump:1','path:5')
  assert(!act(s,'redo'))
  actAll(s,...plans.lane.path.slice(2).map(i=>'path:'+i),'check')
  const sentence=resolve(s).reply(scene(s).board)
  const words=replyActions(sentence)
  actAll(s,words[0],'typeMode','write:I f','write:I first','typeMode')
  assert.equal(scene(s).order.length,1)
  actAll(s,'go:stamp','right:0','go:lane')
  session(s).notes='<b>do not execute</b>'
  session(s).sketch={paper:2,strokes:[{ink:1,points:[22,55,340,3]}],cursor:1}
  s=restore(JSON.parse(JSON.stringify(pack(s))))
  assert.equal(session(s).tries,1)
  assert(!screen(s,{modal:'notes'}).includes('<b>do not execute'))
  assert.deepEqual(replay(resolve(s),session(s).pin).board.path,[4,0])
  actAll(s,'typeMode')
  assert.equal(scene(s).written,'I first')
  actAll(s,'write:I first went north and arrived at the park!','send')
  assert.equal(scene(s).stage,'sent')
  assert(restore(pack(s)).records.lane)
  actAll(s,'undo','erase','typeMode')
  assert.equal(scene(s).order.length,1)
  actAll(s,...words.slice(1),'send')
  assert.equal(scene(s).stage,'sent')
})
test('invalid commands, double clicks, pause and completed stage transitions are bounded',()=>{
  const s=newState()
  for(const a of ['go:fence','go:__proto__','go:constructor','zone:-1','zone:99','send','check','path:4'])assert(!act(s,a))
  actAll(s,'start')
  for(const a of ['path:8','path:11','path:4:5','path:-1','path:4.1','path:back','jump:1','jump:NaN','send','write:wrong',null,{}])assert(!act(s,a),a)
  actAll(s,'path:4','pause')
  const frozen=publicState(s)
  for(const a of ['undo','restart','go:stamp','home','hint','path:5']) assert(!act(s,a))
  assert.deepEqual(s,((({stage,board,hintTier,...rest})=>rest)(frozen)))
  assert.deepEqual(legalActions(s),['pause'])
  actAll(s,'pause','path:back')
  assert(!act(s,'path:back'))
  actAll(s,'restart')
  solve(s,'lane')
  assert(!act(s,'send'))
  assert(!act(s,'path:0'))
  actAll(s,'next')
  assert.equal(s.active,'stamp')
})
test('a second fruit plan never overwrites the first receipt, even after undo and reload',()=>{
  const s=fullGame()
  const locked=structuredClone(s.records)
  const before=['shop','ribbon','journal','parade'].map(id=>resolve(s,id).incoming)
  actAll(s,'go:picnic','restart')
  solve(s,'picnic',alternate.picnic)
  assert.deepEqual(s.records,locked)
  assert.deepEqual(restore(pack(s)).records,locked)
  assert.deepEqual(before,['shop','ribbon','journal','parade'].map(id=>resolve(s,id).incoming))
  const other=fullGame(alternate)
  for(const id of ['shop','ribbon','journal','parade'])assert.notEqual(resolve(s,id).incoming,resolve(other,id).incoming)
  assert.notEqual(s.records.parade.reply,other.records.parade.reply)
  assert.equal(s.records.shop.board.a,6)
  assert.equal(other.records.shop.board.a,5)
})
test('damaged postcards, drawings and receipts are isolated, answer flags alone never unlock',()=>{
  const s=fullGame()
  const raw=structuredClone(pack(s))
  raw.records.picnic={events:['a:4','check','send'],board:{a:5,b:3},tier:7}
  raw.sessions.stamp.events=['right:1234']
  raw.sessions.compass.pin=['hack']
  raw.sessions.compass.sketch={strokes:[{points:[0,'<html>']}],paper:42,cursor:5}
  raw.stars=['before','before','a made up word',null]
  raw.won=true
  raw.screen='play'
  raw.active='shop'
  const r=restore(raw)
  assert(!r.won)
  assert(!r.records.picnic)
  assert(!r.records.shop&&!r.records.parade)
  assert(!r.sessions.ribbon)
  assert(available(r,byId.picnic)&&!available(r,byId.shop))
  assert.deepEqual(r.records.fence,s.records.fence)
  assert.equal(r.sessions.stamp.frame.stage,'sent')
  assert.deepEqual(r.sessions.compass.sketch,emptySketch())
  assert.equal(r.sessions.compass.pin,null)
  assert.deepEqual(r.stars,['before'])
  assert.doesNotThrow(()=>screen(r,{}))
  assert.deepEqual(restore({version:42}),newState())
  assert.deepEqual(loadSketch({paper:4,strokes:[null,{},true]}),emptySketch())
})
test('friend challenges validate the proof, accept another way and replay the independent reply',()=>{
  const m=freshPostcard(),t=makePuzzle(m.spec)
  const paths=routesFor(t.config)
  assert.equal(paths.length,2)
  const order=replyActions(t.output).map(a=>Number(a.split(':')[1]))
  const good={...m,stage:'done',proof:paths[0],path:paths[1],order}
  assert.deepEqual(restorePostcard(good),good)
  assert.equal(restorePostcard({...good,proof:[]}).stage,'make')
  assert.equal(restorePostcard({...good,path:[2]}).stage,'guest')
  assert.equal(restorePostcard({...good,order:[0,0]}).stage,'reply')
  assert.deepEqual(restorePostcard({...good,spec:{...m.spec,x:m.spec.y}}),freshPostcard())
  const draft={...m,spec:{...m.spec,x:m.spec.y}}
  assert.deepEqual(restorePostcard(draft),draft)
  for(const n of range(3)){
    const t=makePuzzle({...m.spec,budget:n})
    for(const path of routesFor(t.config)) assert.equal(t.issue({path}),'')
  }
})
