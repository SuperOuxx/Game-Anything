// The same field descriptions drive the controls, event validation and replay.
export const range = (n, start = 0) => Array.from({length:n}, (_, i) => i + start)
export const sum = list => list.reduce((a, b) => a + b, 0)
export const equal = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
export const sameSet = (a, b) => equal([...new Set(a)].sort(), [...new Set(b)].sort()) && a.length === b.length
export const money = cents => '¥' + (cents / 100).toFixed(2)
export const pad = n => String(n).padStart(2,'0')
export const unique = arr => [...new Set(arr)]
export const names = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const num = (id, label, max, unit='', min=0, initial=min, step=1) =>
  ({kind:'num', id, label, min, max, initial, step, unit})
export const one = (id, label, items) => ({kind:'one', id, label, items, initial:-1})
export const many = (id, label, items) => ({kind:'many', id, label, items, initial:[]})
export const path = (id, label, items, limit, allow=()=>true) => ({kind:'path', id, label, items, limit, allow, initial:[]})
export const ledger = (id, label, columns, cap=24) => ({kind:'ledger', id, label, columns, cap, initial:[]})
export const firstIssue = (...conditions) => conditions.find(Boolean) || ''
export function combos(list, n) {
  if (n===0) return [[]]
  if (list.length<n) return []
  const [head,...tail] = list
  return [...combos(tail,n-1).map(row => [head,...row]), ...combos(tail,n)]
}

// Text is chunked at natural phrase boundaries. Distractors have the same
// grammatical role or carry a different claim about the experiment.
export function reply(goal, message, distractors, alternatives=[]) {
  const answer=message.split('|')
  const accepted=[answer,...alternatives.map(x=>x.split('|'))]
  return {goal, answer, accepted, distractors:distractors.split('|').filter(Boolean)}
}

export function bank(r) {
  const words = [...r.answer, ...r.distractors]
  // Stable order across reloads, including repeated words.
  let seed=Array.from(r.goal).reduce((x,c) => (x*31+c.codePointAt(0))>>>0,11)
  for (let i=words.length-1;i>0;i--) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const j=seed%(i+1)
    ;[words[i],words[j]]=[words[j],words[i]]
  }
  return words
}

const numberWords='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
const contractions={"can't":'cannot',"couldn't":'could not',"won't":'will not',"don't":'do not',"doesn't":'does not',"we'll":'we will',"i'll":'i will',"they'll":'they will',"you'll":'you will',"we're":'we are'}
export function normalise(text) {
  // Strip sentence punctuation, retaining the decimal point in prices.
  return text.toLowerCase().replace(/[’‘]/g,"'").replace(/[，。！？,!?]|\.(?!\d)/g,' ')
    .replace(/\b(met|centimet)er(s?)\b/g,'$1re$2').replace(/\bcolor(s?)\b/g,'colour$1')
    .replace(/\b(north|south)[ -](east|west)\b/g,'$1$2')
    .trim().split(/\s+/).map(word=>{
      if(Object.hasOwn(contractions,word))return contractions[word]
      if(/^\d+\.\d+$/.test(word))return word.replace(/0+$/,'').replace(/\.$/,'')
      const n=numberWords.indexOf(word)
      return n<0?word:String(n)
    }).join(' ')
}

export const initialValues = fields => Object.fromEntries(fields.map(f=>[f.id,structuredClone(f.initial)]))
export function rowFor(field, v) { return field.pack?field.pack(v):field.columns.map(id => v[id]) }

export function choices(field, v) {
  const current=v[field.id]
  if (field.kind==='num') {
    return range(1+Math.floor((field.max-field.min)/field.step)).map(i=>field.min+i*field.step)
  }
  if (field.kind==='ledger') {
    const row=rowFor(field,v)
    const keep=current.length<field.cap && (!field.ready||field.ready(v)) && row.every(n=>n>=0) && !current.some(r=>equal(r,row))
    return [...(keep?['keep']:[]), ...range(current.length)]
  }
  const values=range(field.items.length)
  if (field.kind==='path') {
    const next=current.length<field.limit ? values.filter(i=>field.allow(v,i)) : []
    return current.length ? [...next,'back','clear'] : next
  }
  return values
}

export function move(fields, v, act) {
  const [id, raw, more] = act.split(':')
  if (more!==undefined) return false
  const f=fields.find(x=>x.id===id)
  if (!f) return false
  const value=choices(f,v).find(x=>String(x)===raw)
  if (value===undefined) return false
  const before=v[id]
  switch (f.kind) {
    case 'one':
    case 'num':
      if (before===value) return false
      v[id]=value
      break
    case 'many':
      v[id]=before.includes(value) ? before.filter(x=>x!==value) : [...before,value]
      break
    case 'path':
      if(value==='back') before.pop()
      else if(value==='clear') v[id]=[]
      else before.push(value)
      break
    case 'ledger':
      if(value==='keep') before.push(rowFor(f,v))
      else before.splice(value,1)
      break
    default: return false
  }
  return true
}

export function fieldValue(f,v,fields=[]) {
  const x=v[f.id]
  if(f.kind==='num') return x + f.unit
  if(f.kind==='one') return f.items[x]??'—'
  if(f.kind==='ledger'){
    const columns=f.columns.map(id=>fields.find(c=>c.id===id))
    return x.map(row=>{
      const names=f.pack?columns[0].items.filter((_,i)=>(row[0]>>i)&1):
        row.map((value,j)=>columns[j]?.items?.[value]??value)
      return '('+names.join(' / ')+')'
    }).join('  ')||'—'
  }
  return x.map(i=>f.items[i]).join(f.kind==='path'?' → ':' · ') || '—'
}
