import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const root=fileURLToPath(new URL('../',import.meta.url))
const folder=resolve(root,'dist')
await mkdir(folder,{recursive:true})
const bundle=async file=>(await build({
  entryPoints:[resolve(root,'game',file)],bundle:true,write:false,format:'iife',
  minify:true,target:['chrome100','firefox100','safari15.4'],legalComments:'inline',charset:'utf8'
})).outputFiles[0].text
let html=await readFile(resolve(root,'game/index.html'),'utf8')
const js=await bundle('app.mjs'),css=await bundle('style.css')
html=html.replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./app.mjs"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
await writeFile(resolve(folder,'sky-post.html'),html)
const receipt={artifact:'dist/sky-post.html',bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex')}
await writeFile(resolve(folder,'build.json'),JSON.stringify(receipt,null,2)+'\n')
console.log(receipt)
