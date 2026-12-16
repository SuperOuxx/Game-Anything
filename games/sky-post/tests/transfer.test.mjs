import {test} from 'node:test'
import assert from 'node:assert/strict'
import {catalog,byId,resolve,districts} from '../game/catalog.mjs'
import {newState,act,restore,pack,scene,replay} from '../game/engine.mjs'
import {normalise,range} from '../game/tools.mjs'
import {plans,solve,alternate} from './plans.mjs'
import {extraPlans} from './extra-plans.mjs'
import {dictionary} from '../game/language.mjs'
import {sources} from '../game/sources.mjs'
import {discoveries} from '../game/discoveries.mjs'
import {screen} from '../game/screens.mjs'
import {readFileSync} from 'node:fs'
import {proposals} from '../game/letters/changes.mjs'

function run(other={}){
  const s=newState()
  for(const t of catalog)solve(s,t.id,other[t.id]||plans[t.id]||extraPlans[t.id])
  return s
}
const s=run(),variant=run(alternate)
const submit=(id,values)=>resolve(s,id).issue({...s.records[id].board,...values})
test('English triggers are tied to every discovery and every cited teaching unit exists',()=>{
  for(const t of catalog){
    const task=resolve(s,t.id),r=s.records[t.id]
    const hidden=screen({...s,screen:'play',active:t.id,sessions:{...s.sessions,[t.id]:{...s.sessions[t.id],frame:replay(task,[])}}},{})
    assert(!hidden.includes(task.lesson),t.id)
    assert(task.text.length>=30&&task.text.length<600)
    assert(!/[\u3400-\u9fff]/.test(task.text))
    assert(!/[\u3400-\u9fff]/.test(r.reply))
    for(const key of task.words.split('|'))assert(Object.hasOwn(dictionary,key),key)
    const d=discoveries[t.id]
    assert(d?.math&&d?.english&&d?.evidence&&byId[d.transfer])
    assert.notEqual(d.transfer,t.id)
    for(const k of [...t.books,...t.context])assert(sources[k],k)
    assert(t.books.length>0)
    const journal=screen({...s,screen:'album'},{modal:'journal',id:t.id})
    assert(journal.includes(d.math)&&journal.includes(d.english),t.id)
    assert(journal.includes('对照英语教材'))
  }
  const sourcesUsed=new Set(catalog.flatMap(t=>t.books))
  assert.equal(sourcesUsed.size,41)
  for(const [code,ref] of Object.entries(sources)){
    assert(sourcesUsed.has(code),code)
    for(const id of ref.letters)assert(byId[id].books.includes(code),code+' → '+id)
  }
})
test('original directions and concepts, including resource prerequisites, are preserved',()=>{
  const map=JSON.parse(readFileSync(new URL('../design/knowledge.json',import.meta.url)))
  const original=JSON.parse(readFileSync(new URL('../../math-islands/design/knowledge.json',import.meta.url)))
  assert.equal(map.rules.length,18)
  assert.equal(map.methods.length,8)
  assert.equal(map.anchors.length,8)
  assert.equal(map.activities.length,45)
  assert(map.activities.every(a=>a.letters.length||a.openPlay))
  assert.deepEqual(map.activities.filter(a=>a.openPlay).map(a=>a.openPlay.stage),['make','guest'])
  assert.equal(map.letters.length,catalog.length)
  assert.equal(Object.keys(map.sources).length,41)
  for(const rule of map.rules){
    const src=original.rules.find(k=>k.id===rule.id)
    for(const name of ['dependsOn','resourceDependsOn','relatedTo','transferTo','statement'])assert.deepEqual(rule[name],src[name])
    assert(rule.letters.length,rule.id)
  }
  for(const method of map.methods)assert(method.letters.length)
  assert.deepEqual(map.routes.find(r=>r.id==='space').layers,[['K9'],['K12','K14'],['K18']])
  assert.deepEqual(map.rules.find(r=>r.id==='K11').dependsOn,['K12'])
  assert.deepEqual(map.rules.find(r=>r.id==='K11').resourceDependsOn,['K10'])
  for(const task of map.letters)assert.deepEqual(task.incoming.map(e=>e.from),byId[task.id].requires)
})
test('common typed variants have strict semantic boundaries and preserve numeric decimals',()=>{
  for(const [a,b] of [['I can’t.','i cannot'],['9.00 yuan','9 yuan'],['7.80 yuan','7.8 yuan'],['Two metres','2 meters'],['NORTH EAST','northeast'],['colours','colors'],["We'll go!",'we will go']])assert.equal(normalise(a),normalise(b))
  for(const [a,b] of [['7.80','780'],['7.80','7.08'],['we can','we cannot'],['left','right'],['6','sixth'],['after','before'],['went','go']])assert.notEqual(normalise(a),normalise(b))
  for(const t of catalog){
    const trial=resolve(s,t.id),record=s.records[t.id],events=record.events
    const start=events.slice(0,events.indexOf('check')+1)
    for(const accepted of trial.reply(record.board).accepted){
      assert.equal(replay(trial,[...start,'write:'+accepted.join(' '),'send'])?.stage,'sent')
    }
    assert(!replay(trial,[...start,'write:'+record.reply.replace(/\S+ /,''),'send']))
    assert(!replay(trial,[...start,'write:'+record.reply+' times','send']))
  }
})
test('new envelopes are unopened until proof, and are separate from the ending',()=>{
  const blank=newState()
  for(const t of districts[9].list)assert(!act(blank,'go:'+t.id))
  assert.deepEqual(restore(pack(s)),s)
  const old=structuredClone(pack(s))
  for(const t of districts[9].list){
    delete old.sessions[t.id]
    delete old.records[t.id]
  }
  const previous=restore(old)
  assert(previous.won)
  assert.equal(Object.keys(previous.records).length,60)
  assert(act(previous,'go:rise'))
  assert.equal(scene(previous).stage,'board')
})
test('before / only after changes the shortest path despite identical start and destination',()=>{
  const paths=[]
  function step(at,visited){
    if(at===2){
      if(visited.includes(4)&&visited.includes(5))paths.push(visited)
      return
    }
    if(visited.length>=8)return
    for(let n=0;n<12;n++){
      if(n===8||n===6||visited.includes(n))continue
      if(Math.abs(n%4-at%4)+Math.abs(Math.floor(at/4)-Math.floor(n/4))===1)step(n,[...visited,n])
    }
  }
  step(8,[])
  const first=(p,x,y)=>p.indexOf(x)<p.indexOf(y)
  const a=paths.filter(p=>first(p,4,5)),b=paths.filter(p=>first(p,5,4))
  const min=rows=>Math.min(...rows.map(p=>p.length))
  assert.deepEqual([min(a),min(b)],[4,6])
  for(const routeA of a)for(const routeB of b){
    assert.equal(!submit('redirect',{routeA,routeB}),routeA.length===4&&routeB.length===6)
    assert(submit('redirect',{routeA:routeB,routeB:routeA}))
  }
})
test('yesterday’s legal fruit order changes the number of new choices and the English reply',()=>{
  for(const progress of [s,variant]){
    const {a,b}=progress.records.picnic.board
    const rows=[]
    for(let x=1;x<=9;x++)for(let y=x+1;y<=9;y++){
      if(2*x+4*y===22&&x+y+a+b<=15)rows.push([x,y])
    }
    const expected=progress.records.exchange
    assert.deepEqual(expected.board.rows,rows)
    assert.equal(expected.board.free,15-a-b-Math.min(...rows.map(([x,y])=>x+y)))
    assert(expected.reply.includes(rows.length===1?'one choice.':'two choices.'))
  }
  assert(resolve(s,'exchange').issue(variant.records.exchange.board))
  assert(resolve(variant,'exchange').issue(s.records.exchange.board))
})
test('a strict arrival cutoff invalidates the former minimum and the two corresponding tickets',()=>{
  const before=s.records.trip.board,after=s.records.deadline.board
  assert.equal(before.rows.length-after.rows.length,2)
  assert.equal(after.fare-before.cost,8)
  assert(submit('deadline',{rows:before.rows}))
  assert(submit('deadline',{extra:after.fare}))
})
test('equivalent signs are valid for every quantity, a match on one order does not suffice',()=>{
  const prices=n=>[.8*25*n+12,.2*25*n+12,(25-5)*n+12,25*n+12-20]
  const keep=range(4).filter(i=>range(20,1).every(n=>prices(n)[i]===20*n+12))
  assert.deepEqual(keep,[0,2])
  assert.equal(prices(4)[0],prices(4)[3])
  const [a,b,c,d]=prices(3)
  assert(!submit('discount',{same:keep,a,b,c,d}))
  assert(submit('discount',{same:[...keep,3]}))
})
test('all permitted one-person five-minute changes are classified',()=>{
  const plans=[]
  for(const [m,b] of [[3,3],[5,3],[4,2],[4,4]])for(let i=0;i<7;i++){
    if(Math.min(m,b)<i&&i<Math.max(m,b))plans.push([m,b,i])
  }
  assert.equal(plans.length,2)
  assert(!submit('gather',{rows:plans}))
  assert(submit('gather',{rows:[plans[0]]}))
  assert(submit('gather',{possible:0}))
})
test('at least includes the old triple intersection, specific teams exclude it',()=>{
  const before=s.records.patrol.board,after=s.records.report.board
  assert.deepEqual(after.two,[...before.two,...before.all].sort((a,b)=>a-b))
  assert(before.all.every(i=>!after.all.includes(i)))
  assert(submit('report',{two:before.two}))
  assert(submit('report',{all:before.all}))
})
test('rose by and rose to share a test but are not interchangeable',()=>{
  const A=[],B=[]
  for(let start=0;start<=10;start++){
    const end=range(13).find(after=>12*after-4*Math.min(6,after)===12*start)
    if(end-start===2)A.push(start)
    if(end===6)B.push(start)
  }
  assert.deepEqual(B,[4])
  assert.equal(A.length,7)
  for(const start of A)assert.equal(!submit('rise',{a:A,b:B,start:start/2,end:start/2+1}),!B.includes(start))
  assert(submit('rise',{a:B,b:A}))
})
test('a disconnected chart needs both connection and a legal start, not just any cross-link',()=>{
  const original=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3]]
  function fullRoutes(edges,at=1,path=[]){
    if(path.length===edges.length)return [path]
    return edges.flatMap(([a,b],index)=>!path.includes(index)&&(a===at||b===at)
      ?fullRoutes(edges,a===at?b:a,[...path,index]):[])
  }
  assert.equal(fullRoutes(original).length,0)
  const good=[]
  for(const [i,bridge] of proposals.entries()){
    const valid=fullRoutes([...original,bridge])
    if(!valid.length)continue
    good.push(i)
    for(const route of valid)assert(!submit('islets',{['link'+i]:route}))
    assert(submit('islets',{['link'+i]:[]}))
    assert(submit('islets',{['link'+i]:[0,1,2,3,4,5,6]}))
    assert(submit('islets',{['link'+i]:Array(7).fill(0)}))
    const first=s.records.islets.events.slice(0,s.records.islets.events.indexOf('check'))
    const prefix=first.slice(0,first.indexOf('link'+i+':'+s.records.islets.board['link'+i][0]))
    assert.equal(replay(resolve(s,'islets'),[...prefix,'link'+i+':4']),null)
  }
  assert.deepEqual(good,[1,4])
  assert(submit('islets',{group:[0,1,2,3]}))
})
