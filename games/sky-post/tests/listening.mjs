import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {file,qa,shot,selector,launch} from './browser-util.mjs'
import {clips} from '../game/speech.mjs'
import {clipFor} from '../game/narrator.mjs'
import {sentences} from '../game/reading.mjs'
import {catalog,resolve} from '../game/catalog.mjs'
import {newState} from '../game/engine.mjs'
import {dictionary} from '../game/language.mjs'
import {plans,alternate,solve} from './plans.mjs'
import {extraPlans} from './extra-plans.mjs'

const browser=await launch()
const report={attempted:0,decoded:0,totalSeconds:0,network:[],failures:[],playback:[]}
const letters=new Map()
try{
  for(const variants of [{},alternate]){
    const s=newState()
    for(const item of catalog){
      const t=resolve(s,item.id)
      const fragments=sentences(t.text)
      assert(fragments.every(line=>Object.hasOwn(clips,line)),item.id)
      assert(clipFor(t.text),item.id)
      letters.set(t.text,clipFor(t.text))
      solve(s,t.id,variants[t.id]||plans[t.id]||extraPlans[t.id])
      assert(Object.hasOwn(clips,s.records[t.id].reply),item.id)
      for(const word of t.words.split('|'))assert(dictionary[word]&&Object.hasOwn(clips,word),word)
    }
  }
  const p=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url())})
  p.on('pageerror',e=>report.failures.push(String(e)))
  // Observe native media instances. Do not replace play(), the decoder or the audio sink.
  await p.addInitScript(()=>{
    window.audios=[]
    const AudioElement=window.Audio
    window.Audio=class extends AudioElement{
      constructor(src){super(src);window.audios.push(this)}
    }
  })
  p.setDefaultTimeout(7500)
  await p.goto(file)
  const tap=async action=>p.locator(selector(action)).tap()
  await tap('start')
  await tap('help')
  await tap('listening')
  await tap('close')
  assert.equal(await p.locator('.letter-copy p').count(),0)
  for(const rate of [1,.78]){
    if(rate!==1)await tap('speed')
    await tap('read')
    await p.waitForFunction(()=>window.audios.at(-1)?.currentTime>.16)
    const values=await p.evaluate(()=>{
      const a=window.audios.at(-1)
      return {time:a.currentTime,rate:a.playbackRate,duration:a.duration,paused:a.paused,embedded:a.src.startsWith('data:audio/mpeg;base64,')}
    })
    assert.equal(values.rate,rate)
    assert(values.embedded&&!values.paused&&values.duration>3)
    report.playback.push(values)
    await tap('read')
    assert(await p.evaluate(()=>window.audios.at(-1).paused))
  }
  await shot(p,'listen')
  await tap('reader')
  assert.equal(await p.locator('.modal .read-word').count(),0)
  assert.equal(await p.locator('.modal .blind-line').count(),3)
  await p.locator('.modal .tool'+selector('hear:1')).tap()
  await p.waitForFunction(()=>window.audios.at(-1)?.currentTime>.13)
  assert(await p.evaluate(()=>window.audios.at(-1).duration<window.audios[0].duration))
  await p.locator('.modal .tool'+selector('hear:1')).tap()
  assert(await p.evaluate(()=>window.audios.at(-1).paused))
  await shot(p,'listen-sentences')
  await p.locator('.modal '+selector('reveal')).tap()
  assert(await p.locator('.read-word').count()>12)
  await tap('close')
  assert(await p.locator('.letter-copy p').count())
  await tap('lexicon')
  await tap('speak:before')
  await p.waitForFunction(()=>window.audios.at(-1)?.ended)
  await tap('close')
  await p.reload()
  assert.equal(await p.locator('.letter-copy p').count(),0)
  assert.match(await p.locator(selector('speed')).innerText(),/慢速/)
  const entries=Object.entries(clips).concat([...letters])
  report.clips=Object.keys(clips).length
  report.letters=letters.size
  report.sentenceSlots=[...letters.keys()].reduce((n,k)=>n+sentences(k).length,0)
  const duration=new Map()
  for(let i=0;i<entries.length;i+=32){
    const group=entries.slice(i,i+32)
    const metrics=await p.evaluate(async array=>{
      const ctx=new OfflineAudioContext(1,1,22050)
      return Promise.all(array.map(async([key,data])=>{
        try{
          const samples=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
          const block=await ctx.decodeAudioData(samples.buffer)
          let audible=0
          const pcm=block.getChannelData(0)
          for(const n of pcm)if(Math.abs(n)>.005)audible++
          return {key,duration:block.duration,audible}
        }catch(e){return {key,error:String(e)}}
      }))
    },group)
    for(const m of metrics){
      report.attempted++
      if(!m.duration||m.duration<.18||m.audible<200)report.failures.push(m)
      else{
        duration.set(m.key,m.duration)
        report.decoded++
        if(Object.hasOwn(clips,m.key))report.totalSeconds+=m.duration
      }
    }
  }
  for(const text of letters.keys()){
    const individual=sentences(text).reduce((total,line)=>total+duration.get(line),0)
    assert(Math.abs(individual-duration.get(text))<.10,'no dropped or cut off sentences for '+text)
  }
  report.totalSeconds=Number(report.totalSeconds.toFixed(2))
  assert.deepEqual(report.network,[])
  assert.deepEqual(report.failures,[])
  console.log(report)
}finally{
  await writeFile(qa+'listening.json',JSON.stringify(report,null,2))
  await browser.close()
}
