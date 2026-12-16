// A player can underline any word. No solutions or teacher annotations are
// supplied to the reader. Indices refer to the original, unmodified letter.
// Keep decimal points inside the sentence. A lookahead also works in Safari 15.
export const sentences=text=>text.match(/\S.*?[.!?](?=\s|$)|\S.*$/g)??[]
export const words=text=>text.split(/\s+/)
export const pencils=['橙','蓝','绿']
export const markerName=n=>pencils[n-1]||''

export function restoreMarks(text,raw) {
  const count=words(text).length
  return Object.fromEntries(Object.entries(raw||{}).filter(([key,tone])=>
    /^(0|[1-9]\d*)$/.test(key)&&Number(key)<count&&Number.isInteger(tone)&&markerName(tone)))
}

export function changeMark(marks,text,index,tone) {
  if(!Number.isInteger(index)||index<0||index>=words(text).length||!Number.isInteger(tone)||!markerName(tone))return false
  if(marks[index]===tone)delete marks[index]
  else marks[index]=tone
  return true
}
