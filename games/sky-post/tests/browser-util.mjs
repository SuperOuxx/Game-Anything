import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

const executablePath=process.env.GA_BROWSER_EXECUTABLE||[chromium.executablePath(),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
export const launch=()=>chromium.launch({headless:true,executablePath})
export const file=new URL('../dist/sky-post.html',import.meta.url).href
export const qa=fileURLToPath(new URL('../qa/',import.meta.url))
await mkdir(qa,{recursive:true})
export const selector=a=>'[data-ga-action="'+a+'"]'
export const shot=(p,name,fullPage=true)=>p.screenshot({path:qa+name+'.png',animations:'disabled',fullPage})
