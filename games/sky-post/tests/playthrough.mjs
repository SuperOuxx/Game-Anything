import {launch,file,qa,shot,selector} from './browser-util.mjs'
import {newState,scene,act} from '../game/engine.mjs'
import {catalog,resolve} from '../game/catalog.mjs'
import {discoveries} from '../game/discoveries.mjs'
import {citation} from '../game/sources.mjs'
import {plans,actions,replyActions} from './plans.mjs'
import {extraPlans} from './extra-plans.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser=await launch()
const sizes=process.argv.slice(2).map(Number)
const run=async width=>{
  const touch=width<=830
  const page=await browser.newPage({viewport:{width,height:width===1440?900:width===768?1024:844},hasTouch:touch,offline:true,reducedMotion:'reduce'})
  const state=newState(), faults=[],net=[],items=[],layout=[]
  page.on('pageerror',e=>faults.push(e.stack))
  page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
  page.setDefaultTimeout(3500)
  const get=()=>page.evaluate(()=>window.__GA__.state())
  const draw=async (t,key,save=false)=>{
    const errors=await page.evaluate(()=>{
      const clip=el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+4
      const issues=Array.from(document.querySelectorAll('main,button,.workbench,.visual,.picker,.mail-title,.paper,.stepper,.chip,.letter-copy,.stamp-board,.grid,.kit,.top')).filter(clip).map(el=>[el.className,el.clientWidth,el.scrollWidth,el.textContent.slice(0,40)])
      if(document.documentElement.scrollWidth>innerWidth+1)issues.push(['page',innerWidth,document.documentElement.scrollWidth])
      return issues
    })
    if(errors.length)layout.push([t.id,key,errors])
    if(save)await shot(page,width+'-'+t.id+'-'+key)
  }
  let last=''
  const click=async a=>{
    last=a
    const node=page.locator(selector(a)).first()
    await (touch?node.tap():node.click())
  }
  const play=async(t,a)=>{
    const [id,value]=a.split(':')
    const f=t.fields.find(f=>f.id===id)
    const v=scene(state).board
    if(f?.kind==='num'){
      if(v[id]===+value)return
      const el=page.locator('[data-number="'+id+'"]')
      last='fill '+a
      await el.fill(value)
      await el.press('Enter')
    }else if(t.view==='islets'&&/^link/.test(id)){
      if(!await page.locator(selector(a)).count())await click('proposal:'+id.slice(4))
      await click(a)
    }else if(t.view==='permit'&&/^g\d/.test(id)){
      if(!await page.locator(selector(a)).count())await click('permit:'+id.slice(1))
      await click(a)
    }else if(t.view==='mosaic'&&/^[rp][0-3]$/.test(id)){
      const i=Number(id[1])
      await click('piece:'+i)
      if(id[0]==='p') await click(a)
      else{
        while(v[id]!==+value){
          const op=id+':'+(v[id]+1)%4
          await click(op)
          assert(act(state,op))
        }
        return
      }
    }else if(await page.locator('[data-scale="'+id+'"]').count()){
      last='slider '+a
      const el=page.locator('[data-scale="'+id+'"]')
      const min=Number(await el.getAttribute('min')),max=Number(await el.getAttribute('max'))
      const rect=await el.boundingBox()
      const x=8+(rect.width-16)*(Number(value)-min)/(max-min)
      if(touch) await el.tap({position:{x,y:rect.height/2}})
      else await el.click({position:{x,y:rect.height/2}})
      let current=+(await el.inputValue())
      let count=0
      while(+value!==current&&count++<max+2){
        await el.press(current<+value?'ArrowRight':'ArrowLeft')
        current=+(await el.inputValue())
      }
    }else{
      if(f?.kind==='one'&&v[id]===+value)return
      await click(a)
    }
    act(state,a)
  }
  try{
    await page.goto(file)
    await shot(page,'home-'+width)
    await click('atlas')
    await shot(page,'atlas-'+width)
    for(const item of catalog){
      const id=item.id,plan=plans[id]||extraPlans[id]
      await click('zone:'+item.zone)
      await click('go:'+id)
      assert(act(state,'go:'+id))
      const t=resolve(state)
      await draw(t,'start',true)
      const steps=actions(t,plan)
      for(const step of steps) await play(t,step)
      await draw(t,'board',true)
      const data=await get()
      assert.deepEqual(data.board,scene(state).board,id+' board')
      await click('check')
      act(state,'check')
      const checked=await get()
      assert.equal(checked.stage,'reply',id+' · '+checked.message)
      await draw(t,'reply',id==='lane'||id==='share')
      const words=replyActions(t.reply(scene(state).board))
      for(const w of words)await click(w)
      await click('send')
      for(const w of words)act(state,w)
      assert(act(state,'send'))
      const done=await get()
      assert.equal(done.stage,'sent',id+' · '+done.message)
      assert.deepEqual(done.records[id].board,scene(state).board)
      await draw(t,'sent',id==='lane'||id==='parade')
      items.push({id,events:done.records[id].events.length})
      if(items.length%6===0||items.length===catalog.length)console.log(width,'PASS',items.length,id)
      if(id==='parade'){
        await click('next')
        await shot(page,width+'-finish')
        await click('home')
        await click('atlas')
      } else await click('atlas')
    }
    await page.reload()
    const loaded=await get()
    assert.equal(Object.keys(loaded.records).length,catalog.length)
    assert.equal(loaded.won,true)
    assert.equal(loaded.screen,'atlas')
    assert.equal(await page.locator('.zone-tab').count(),10)
    await draw({id:'atlas'},'all',true)
    await click('album')
    assert.equal(await page.locator('.journal-list .journal').count(),catalog.length)
    assert.equal(await page.locator('.trail').count(),3)
    await draw({id:'album'},'all')
    const method=page.locator('#filter-method'),unit=page.locator('#filter-unit')
    assert.equal(await method.locator('option').count(),9)
    assert.equal(await unit.locator('option').count(),42)
    await method.selectOption('逻辑与举证')
    await unit.selectOption('4B1')
    const reference=page.locator('.review-unit')
    assert.equal(await reference.locator('b').innerText(),citation('4B1'))
    assert(await reference.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    const clippedOptions=await unit.evaluate(el=>{
      const ctx=document.createElement('canvas').getContext('2d')
      const css=getComputedStyle(el)
      ctx.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily
      const room=el.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)-20
      return Array.from(el.options,o=>o.text).filter(text=>ctx.measureText(text).width>room)
    })
    assert.deepEqual(clippedOptions,[],'English unit names fit the closed selector')
    assert.deepEqual(await page.locator('.journal-list button').evaluateAll(nodes=>nodes.map(x=>x.dataset.gaAction)),
      ['journal:lane','journal:homing','journal:redirect'])
    await draw({id:'album'},'filter',true)
    await click('journal:redirect')
    await click('close')
    assert.equal(await unit.inputValue(),'4B1')
    await method.selectOption('逆向还原')
    assert.equal(await page.locator('.journal').count(),0)
    await click('clearFilters')
    assert.equal(await page.locator('.journal').count(),catalog.length)
    assert.equal(await reference.count(),0)
    for(const id of ['share','trip','islets']){
      const t=resolve(state,id)
      await click('journal:'+id)
      const modal=page.locator('.modal')
      const open=modal.locator('.connections summary')
      await (touch?open.tap():open.click())
      const actual=await modal.innerText()
      for(const code of t.books)assert(actual.includes(citation(code)),code)
      assert.equal(await modal.locator('#timeline').inputValue(),String(loaded.records[id].events.length))
      assert.equal(await modal.locator('.still [data-ga-action]').count(),0)
      await draw(t,'journal')
      assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+2),id+' journal width')
      const target=discoveries[id].transfer
      const cross=modal.locator(selector('journal:'+target)).last()
      await (touch?cross.tap():cross.click())
      assert((await modal.innerText()).includes('首份记录 · '+resolve(state,target).title))
      await click('close')
    }
    await click('atlas')
    assert.deepEqual((await get()).records,loaded.records)
    assert.equal(net.length,0)
    assert.equal(faults.length,0)
    console.log('LAYOUT',width,JSON.stringify(layout.slice(0,6)),layout.length)
    assert.equal(layout.length,0)
  }catch(e){
    await shot(page,width+'-error').catch(()=>{})
    console.error('FAIL',width,state.active,last,JSON.stringify(faults.slice(0,2)),e.stack)
    process.exitCode=1
  }finally{
    await writeFile(qa+'browser-'+width+'.json',JSON.stringify({width,touch,items,faults,net,layout},null,2))
    await page.close()
  }
}
try{
  const widths=sizes.length?sizes:[1440,390,768,320]
  for(let i=0;i<widths.length;i+=2) await Promise.all(widths.slice(i,i+2).map(run))
}finally{await browser.close()}
