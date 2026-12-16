import {changes} from './letters/changes.mjs'
import {penpals} from './letters/penpals.mjs'
import {town} from './letters/town.mjs'
import {market} from './letters/market.mjs'
import {valley} from './letters/valley.mjs'
import {lake} from './letters/lake.mjs'
import {studio} from './letters/studio.mjs'
import {festival} from './letters/festival.mjs'
import {returns} from './letters/return.mjs'
import {advanced} from './letters/express.mjs'

export const districts=[
  ['松风小镇','Pine Town','把风吹散的邀请函送回街角。',town],
  ['纸鸢集市','Kite Market','帮街坊备齐参加风筝展的材料。',market],
  ['花语山谷','Bloom Valley','用有限的水养出窗外的花园。',valley],
  ['星湖港口','Star Lake','在变换的航道上送出信号。',lake],
  ['月光工坊','Moon Studio','把你的图纸交给木工和巡护队。',studio],
  ['极光庆典','Aurora Fair','让远方的朋友在庆典相聚。',festival],
  ['跨区回访','Return Mail','条件变了，旧办法还能用吗？',returns],
  ['特快挑战','Express','信息缺失、并列最优和实验设计。',advanced],
  ['笔友专线','Pen Pals','读懂朋友的周记、见闻和出行计划。',penpals],
  ['改约来信','New Terms','收到新约定，再验一次原来的结论。',changes]
].map(([title,en,description,list],zone)=>({title,en,description,list:list.map((t,index)=>({...t,zone,index}))}))
export const main=districts.slice(0,6).flatMap(d=>d.list)
export const catalog=districts.flatMap(d=>d.list)
export const byId=Object.fromEntries(catalog.map(l=>[l.id,l]))
export const progress=(s,items=main)=>items.filter(l=>s.records[l.id]).length
export const missing=(s,item)=>item.requires.filter(k=>!s.records[k])
export const available=(s,item)=>!!item&&missing(s,item).length===0
export function resolve(s,id=s.active) {
  const item=byId[id]
  if (!available(s,item)) return null
  const input=Object.fromEntries(item.requires.map(k=>[k,structuredClone(s.records[k].board)]))
  return {...item,...item.build(input)}
}
export function nextId(s){
  const list=byId[s.active]?.zone>=6?districts[byId[s.active].zone].list:main
  const at=list.findIndex(t=>t.id===s.active)
  return [...list.slice(at+1),...list.slice(0,at+1)].find(l=>!s.records[l.id]&&available(s,l))?.id
}
