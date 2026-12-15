import { build } from 'esbuild';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {syncDesign} from './sync-design.mjs';
await syncDesign();
const root=fileURLToPath(new URL('../',import.meta.url));
const result=await build({entryPoints:[resolve(root,'game/app.mjs')],bundle:true,format:'iife',target:['chrome100','firefox100','safari15.4'],write:false,minify:true,legalComments:'inline'});
let html=await readFile(resolve(root,'game/index.html'),'utf8');
for(const sheet of ['style.css','labs/expedition.css','labs/challenges.css']){
  const css=await readFile(resolve(root,'game',sheet),'utf8');
  html=html.replace(`<link rel="stylesheet" href="./${sheet}">`,()=>`<style>${css}</style>`);
}
html=html.replace('<script type="module" src="./app.mjs"></script>',()=>`<script>${result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script>`);
await mkdir(resolve(root,'dist'),{recursive:true});
const out=resolve(root,'dist/math-islands.html');await writeFile(out,html);
const receipt={artifact:'dist/math-islands.html',bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex')};
await writeFile(resolve(root,'dist/build.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));
