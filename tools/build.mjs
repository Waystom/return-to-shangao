import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
if(process.argv.includes('--offline'))throw Error('请通过多人服务器打开 123，离线漫游请使用 119。')
const local=process.argv.includes('--dev')
const read=path=>readFileSync(path,'utf8')
const album=JSON.parse(read('src/album.json'))
const files={}
const {boundaries}=await import('./pack-world.mjs')
await import('./lite.mjs')
const manifest={}
for(const name of ['world121.bin','daylight.bin','daylight2.bin','daylight4.bin','contact.bin','contact2.bin','paper.png']){
 const key='assets/'+name,b=readFileSync('docs/'+key)
 manifest[key]={bytes:b.length,hash:createHash('sha256').update(b).digest('hex').slice(0,16)}
}
for(const [day,contact] of [['',''],['2','2'],['4','2']]){
 const total=['daylight'+day+'.bin','contact'+contact+'.bin','world121.bin','paper.png'].reduce((sum,k)=>sum+manifest['assets/'+k].bytes,0)
 console.log('Boot assets',day||'full',total,'bytes')
}
const bundle=await build({
 entryPoints:['src/main.js'],target:'chrome114',minify:!local,
 bundle:true,write:false,legalComments:'inline',charset:'utf8',define:{__LOCAL_TEST__:String(local),__SG_PACK__:JSON.stringify(manifest),__SG_STREAMS__:JSON.stringify(boundaries)}
})
const script=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=read('src/template.html')
 .replace('GUIDEBOOK',()=>read('src/guide.html'))
 .replace('LIVECSS',()=>read('src/live/live.css')+read('src/live/hoops.css')+read('src/live/room-life.css')+read('src/live/memories.css')+read('src/live/find.css'))
 .replace('EDITIONCSS',()=>read('src/edition.css'))
 .replace('COVERPAGE',()=>read('src/cover.html').replace('WORDMARK',()=>read('src/wordmark.svg')))
 .replace('ALBUMVIEW',()=>read('src/album.html'))
 .replace('COVERIMAGE',()=>album[0][1])
 .replace('PICTURES',()=>JSON.stringify(album))
 .replace('WORLD',()=>JSON.stringify(files))
 .replace('JSCODE',()=>script)
 .replace('</body>',()=>'<!--\n'+read('THREE-LICENSE.txt')+'\n'+read('QR-LICENSE.txt')+'\n-->\n</body>')
const path='docs/index.html'
writeFileSync(path,html)
console.log('Built',path,(Buffer.byteLength(html)/1048576).toFixed(1),'MB')
