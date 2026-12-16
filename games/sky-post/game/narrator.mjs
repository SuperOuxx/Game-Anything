import {clips} from './speech.mjs'
import {sentences} from './reading.mjs'
let playing

// All tracks are raw, identically encoded MP3 frames. Reuse the individual
// takes for the whole letter, without storing a second audio library.
export function clipFor(text){
  if(Object.hasOwn(clips,text))return clips[text]
  const parts=sentences(text)
  if(parts.length<2||!parts.every(line=>Object.hasOwn(clips,line)))return null
  return btoa(parts.map(line=>atob(clips[line])).join(''))
}
export function narrate(text,slow,done) {
  const data=clipFor(text)
  if(!data)return false
  const audio=new Audio('data:audio/mpeg;base64,'+data)
  playing=audio
  audio.playbackRate=slow?.78:1
  audio.onended=()=>{if(playing===audio){playing=null;done(true)}}
  audio.play().catch(()=>{if(playing===audio){playing=null;done(false)}})
  return true
}
export function stopRecording(){
  if(playing)playing.pause()
  playing=null
}
