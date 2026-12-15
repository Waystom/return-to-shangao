import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
const offline=process.argv.includes('--offline')
await import('./bake-district.mjs')
const read=path=>readFileSync(path,'utf8')
const album=JSON.parse(read('src/album.json'))
const bundle=await build({
 entryPoints:['src/main.js'],target:'chrome114',minify:true,
 bundle:true,write:false,legalComments:'inline',charset:'utf8'
})
const script=bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html=read('src/template.html')
 .replace('COVER',()=>album[0][1])
 .replace('PICTURES',()=>JSON.stringify(album))
 .replace('WORLD','')
 .replace('JSCODE',()=>script)
 .replace('</body>',()=>'<\!--\n'+read('THREE-LICENSE.txt')+'\n-->\n</body>')
writeFileSync('docs/index.html',html)
if(offline){
 const dst='dist/return-to-shangao-offline'
 mkdirSync(dst,{recursive:true})
 cpSync('docs',dst+'/site',{recursive:true})
 cpSync('tools/serve-preview.py',dst+'/serve-preview.py')
 cpSync('REFERENCES.md',dst+'/REFERENCES.md')
 writeFileSync(dst+'/Launch-Linux-macOS.sh','#\x21/usr/bin/env sh\ncd -- "$(dirname -- "$0")"\nexec python3 serve-preview.py\n',{mode:0o755})
 writeFileSync(dst+'/Launch-Windows.cmd','@echo off\r\ncd /d "%~dp0"\r\npy -3 serve-preview.py\r\nif errorlevel 1 pause\r\n')
 console.log('Built',dst)
}else console.log('Built docs/index.html')
