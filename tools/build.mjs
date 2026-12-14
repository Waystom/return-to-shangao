import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const single = process.argv.includes('--offline')
const read = path => readFileSync(path, 'utf8')
const encoded = path => readFileSync('docs/'+path).toString('base64')
const picture = path => single ? 'data:image/jpeg;base64,'+encoded(path) : path
const album = JSON.parse(read('src/album.json')).map(([name,path]) => [name,picture(path)])
const license = read('THREE-LICENSE.txt')
const bundle = await build({
 entryPoints:['src/main.js'],target:'chrome114',minify:true,
 bundle:true,write:false,legalComments:'inline',charset:'utf8'
})
const script=bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
let html=read('src/template.html')
 .replace('COVER',()=>album[0][1])
 .replace('PICTURES',()=>JSON.stringify(album))
 .replace('WORLD',()=>single?encoded('assets/world.bin'):'')
 .replace('JSCODE',()=>script)
 .replace('</body>',()=>'<\!--\n'+license+'\n-->\n</body>')
const out = single ? 'dist/return-to-shangao.html' : 'docs/index.html'
if(single)mkdirSync('dist',{recursive:true})
writeFileSync(out,html)
console.log('Built',out)
