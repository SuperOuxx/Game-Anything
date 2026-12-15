// No save injection or calls to step(). All play uses actual browser input.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {file,qa,shot,selector,launch} from './browser-util.mjs'
import {freshPostcard,makePuzzle} from '../game/maker.mjs'
import {replyActions,plans} from './plans.mjs'

const browser=await launch()
const checks=[],faults=[],net=[]
function record(name){checks.push(name);console.log('PASS',name)}
async function setup(width=1280,disabled=false){
  const touch=width<800
  const p=await browser.newPage({viewport:{width,height:850},offline:true,hasTouch:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(4500)
  p.on('pageerror',e=>faults.push(String(e)))
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
  if(disabled)await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('private mode')}}))
  await p.goto(file)
  const state=()=>p.evaluate(()=>window.__GA__.state())
  const tap=async(...events)=>{
    for(const cmd of events){
      const el=p.locator(selector(cmd)).filter({visible:true}).last()
      await (touch?el.tap():el.click())
    }
  }
  return {p,state,tap}
}
async function firstDelivery(width){
  const {p,state,tap}=await setup(width)
  const path=async()=> (await state()).board.path
  try{
    if(width>800)await p.keyboard.press('Enter')
    else await tap('start')
    assert.equal((await state()).active,'lane')
    await tap('reader')
    assert.equal(await p.locator('.read-word[aria-pressed=true]').count(),0)
    await tap('pencil:2','underline:4','underline:0','underline:0')
    assert.equal(await p.locator('.modal .read-word.mark-2').innerText(),'before')
    assert(await p.locator('.modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await shot(p,width+'-reader')
    await tap('close')
    await p.reload()
    assert.equal(await p.locator('.paper mark.mark-2').innerText(),'before')
    assert.equal((await state()).hintTier,0)
    assert.deepEqual(await path(),[])
    await tap('path:9','path:10','check')
    assert.equal((await state()).stage,'board')
    assert.deepEqual(await path(),[9,10])
    assert.equal(await p.locator('.modal').count(),0)
    await tap('pin','hintbox')
    assert.equal(await p.locator('.hint').count(),0)
    for(let n=1;n<=3;n++){
      await tap('hint')
      assert.equal(await p.locator('.hint').count(),n)
      assert.deepEqual(await path(),[9,10])
    }
    await tap('close','undo','redo','history','earlier')
    assert.equal(await p.locator('#timeline').inputValue(),'1')
    assert.equal(await p.locator('.still [data-ga-action]').count(),0)
    await tap('jump:1','path:5','compare')
    assert.equal(await p.locator('.still .town-board').count(),2)
    assert.deepEqual(await path(),[9,5])
    await shot(p,width+'-comparison')
    await tap('close','pause')
    assert((await state()).paused)
    assert(await p.locator('.page').evaluate(el=>el.inert))
    await tap('pause')
    assert(!(await state()).paused)
    await tap('notes','sketch:paper:1','sketch:ink:2')
    await p.locator('#notes').fill('Remember who walks first.  <div> is just text')
    const pad=p.locator('#sketch-pad')
    const rect=await pad.boundingBox()
    if(width>800){
      await p.mouse.move(rect.x+10,rect.y+20)
      await p.mouse.down()
      await p.mouse.move(rect.x+131,rect.y+62,{steps:9})
      await p.mouse.up()
    }else await pad.tap({position:{x:30,y:31}})
    await tap('sketch:line')
    await pad[width>800?'click':'tap']({position:{x:61,y:49}})
    assert.equal(await pad.locator('polyline').count(),2)
    await tap('sketch:undo')
    assert.equal(await pad.locator('polyline').count(),1)
    await tap('sketch:redo')
    await shot(p,width+'-sketch')
    await p.reload()
    await tap('notes')
    assert.match(await p.locator('#notes').inputValue(),/<div>/)
    assert.equal(await pad.locator('polyline').count(),2)
    assert.equal(await p.locator('.modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
    await tap('close','lexicon','lookup:before','star:before','close')
    assert.deepEqual((await state()).stars,['before'])
    await tap('home','album','wordcard:before','close','home','start')
    assert.deepEqual(await path(),[9,5])
    await tap('restartPrompt','restart')
    assert.equal((await state()).hintTier,3)
    assert.deepEqual(await path(),[])
    await tap(...plans.lane.path.map(i=>'path:'+i),'check')
    assert.equal((await state()).stage,'reply')
    await tap('word:0','send')
    assert.equal((await state()).stage,'reply')
    await tap('typeMode')
    const textarea=p.locator('#type')
    await textarea.fill('I first went west')
    await p.reload()
    assert.equal(await textarea.inputValue(),'I first went west')
    await tap('send','typeMode')
    assert.equal(await p.locator('.picked').count(),1)
    await tap('typeMode')
    assert.equal(await textarea.inputValue(),'I first went west')
    await textarea.fill('I first went north and arrived at the park.')
    await tap('send')
    assert.equal((await state()).stage,'sent')
    await tap('alternate','receipt','earlier','later')
    assert.match(await p.locator('.modal').innerText(),/first went north/)
    await shot(p,width+'-receipt')
    await tap('close','reader','pencil:1','underline:4','close')
    assert.equal(await p.locator('.paper mark.mark-1').innerText(),'before')
    await tap('go:redirect','reader')
    assert.equal(await p.locator('.modal .past-letter mark.mark-2').innerText(),'before')
    assert.equal(await p.locator('.modal .read-word[aria-pressed=true]').count(),0)
    await shot(p,width+'-compare-letters')
    await tap('close','atlas','zone:0','go:lane','next')
    assert.equal((await state()).active,'stamp')
    assert.equal(await p.evaluate(()=>scrollY),0,'next delivery opens at the letter, including on a phone')
    if(width>800){
      await p.keyboard.press('h')
      await p.keyboard.press('Escape')
      await p.keyboard.press('Escape')
      assert((await state()).paused)
      await p.keyboard.press('r')
      assert.equal((await state()).screen,'home')
      await tap('start')
    }
    await tap('atlas','zone:2','lock:share','lockgo:store','lockgo:field')
    assert.equal((await state()).active,'field')
    await tap('atlas','zone:0','go:picnic')
    const fill=async(id,val)=>p.locator('#f-'+id).fill(String(val))
    await fill('a',5)
    await fill('b',3)
    await tap('check')
    assert.equal((await state()).stage,'reply','first Check tap after typing')
    await tap('edit')
    assert.deepEqual((await state()).board,{a:5,b:3})
    await fill('a',7)
    await fill('b',2)
    await p.reload()
    assert.deepEqual((await state()).board,{a:7,b:2})
    record(width+' hints, mistakes, branch, notes, pause, pin, draft reload, alternate phrasing, lock, numeric tap')
  }catch(e){await shot(p,width+'-interaction-failure');throw e}
  finally{await p.close()}
}
async function friends(width){
  const {p,state,tap}=await setup(width)
  const paths=[[4,0,1,5,9,10,6,2],[4,5,9,10,6,2]]
  try{
    await tap('maker')
    await p.locator('[data-make=link]').selectOption('1')
    assert.equal((await state()).postcard.spec.link,1)
    await p.locator('[data-make=link]').selectOption('0')
    await tap('make:hand')
    assert.equal((await state()).postcard.stage,'make')
    await tap('make:path:9','make:path:back')
    assert.deepEqual((await state()).postcard.proof,[])
    await tap(...paths[0].map(i=>'make:path:'+i))
    await p.reload()
    assert.deepEqual((await state()).postcard.proof,paths[0])
    await tap('make:hand')
    assert.equal((await state()).postcard.stage,'guest')
    assert.equal(await p.locator('.town-stop.here').innerText(),'Post Office')
    assert.deepEqual((await state()).postcard.path,[])
    await shot(p,width+'-friend')
    await tap(...paths[1].map(i=>'make:path:'+i),'make:solve','make:deliver')
    assert.equal((await state()).postcard.stage,'reply')
    const words=replyActions(makePuzzle(freshPostcard().spec).output).map(a=>a.replace('word:','make:add:'))
    await tap(words[0])
    await p.reload()
    await tap(...words.slice(1),'make:deliver')
    assert.equal((await state()).postcard.stage,'done')
    assert.deepEqual((await state()).records,{})
    await p.reload()
    assert.equal((await state()).postcard.stage,'done')
    await tap('make:guest','make:again')
    assert.equal((await state()).postcard.stage,'guest')
    await tap('make:again')
    assert.equal((await state()).postcard.stage,'make')
    record(width+' create, verify, hand over, solve by a different path, reply and replay')
  }catch(e){await shot(p,width+'-friend-failure');throw e}
  finally{await p.close()}
}
async function extra(){
  const {p,state,tap}=await setup(320)
  try{
    await tap('atlas','zone:8','go:rest')
    await p.locator('[data-start=b]').selectOption('1')
    assert.equal((await state()).board.b,1)
    await tap('atlas','zone:3','go:bridges','start:1','cross:road:0')
    assert.deepEqual((await state()).board.road,[0])
    await tap('atlas','zone:3','go:meet','animate')
    await p.waitForFunction(()=>window.__GA__.state().board.t>=1)
    await tap('pause')
    const where=(await state()).board.t
    await p.waitForTimeout(650)
    assert.equal((await state()).board.t,where)
    await tap('pause','animate')
    await p.waitForFunction(n=>window.__GA__.state().board.t>n,where)
    await tap('animate','pin','history','close','atlas','zone:7','go:prints')
    await tap(...[0,1,2,4,5,6].map(i=>'land:'+i),'full:keep','pin','land:2','compare')
    assert.match(await p.locator('.snapshot dd').nth(1).innerText(),/A1 \/ A2 \/ A3 \/ B1/)
    assert(await p.locator('.modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await tap('close','atlas','zone:5','go:last','open:0','a:0','b:0','c:0','check')
    assert.match((await state()).message,/对方拿/)
    record('320 alternative controls, pausable simulation, readable evidence, opponent counterexample')
  }catch(e){await shot(p,'other-failure');throw e}
  finally{await p.close()}
}
async function noStorage(){
  const {p,state,tap}=await setup(380,true)
  await tap('start','path:4','path:5')
  assert.equal(await p.locator('.save-warning').count(),1)
  assert.deepEqual((await state()).board.path,[4,5])
  await p.close()
  record('no localStorage still playable, visible warning')
}
try{
  for(const width of [1280,390]){
    await firstDelivery(width)
    await friends(width)
  }
  await extra()
  await noStorage()
  assert.deepEqual(faults,[])
  assert.deepEqual(net,[])
}finally{
  await writeFile(qa+'interaction-results.json',JSON.stringify({checks,faults,net},null,2))
  await browser.close()
}
