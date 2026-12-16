import {catalog,resolve} from '../game/catalog.mjs'
import {dictionary} from '../game/language.mjs'
import {extraPlans} from '../tests/extra-plans.mjs'
import {newState} from '../game/engine.mjs'
import {solve,alternate,plans} from '../tests/plans.mjs'
import {range} from '../game/tools.mjs'
import {sentences} from '../game/reading.mjs'
import {lightBands,readAt} from '../game/letters/lake.mjs'

const lines=new Set()
const grab=(message)=>{if(message)lines.add(message)}
for(const variants of [{},alternate]){
  const s=newState()
  for(const l of catalog){
    const t=resolve(s,l.id)
    sentences(t.text).forEach(grab)
    const plan=variants[t.id]||plans[t.id]||extraPlans[t.id]
    solve(s,l.id,plan)
    const v=s.records[l.id].board
    const keep=r=>r.accepted.forEach(row=>grab(row.join(' ')))
    keep(t.reply(v))
    if(t.id==='lights')for(const time of range(8)){
      if(readAt(lightBands[0],time+5)!==readAt(lightBands[2],time+5))keep(t.reply({time}))
    }
    if(t.id==='bridges')keep(t.reply({start:3,road:[...v.road].reverse()}))
    if(t.id==='fence')keep(t.reply({land:t.original.slice(0,1)}))
    if(t.id==='ribbon'&&v.snips!==6)for(const snips of range(5,6))keep(t.reply({...v,snips}))
    if(t.id==='wall')for(const n of range(31,10))grab(s.records[l.id].reply.replace(/\d+ yuan/,n*3+' yuan'))
  }
}
for(const key of Object.keys(dictionary))grab(key)
process.stdout.write(JSON.stringify([...lines]))
