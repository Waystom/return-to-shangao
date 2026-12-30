import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
if(process.argv.includes('--offline'))throw Error('请通过多人服务器打开 125，离线漫游请使用 119。')
const local=process.argv.includes('--dev')
const read=path=>readFileSync(path,'utf8')
const album=JSON.parse(read('src/album.json'))
const files={}
// --dev --quick is only for iterative UI and gameplay edits with a fixed world.
// Release builds always re-verify every mesh, mask, light field and texture.
const fast=local&&process.argv.includes('--quick')
const cache='qa/last-world.tmp'
let boundaries,leafOffsets
if(!fast){
 await import('./pack-world.mjs')
 const {horizon}=await import('./horizon.mjs')
 horizon(readFileSync('docs/assets/world.bin'))
 await import('./lite.mjs')
 await import('./fields.mjs')
 await import('./atlas.mjs')
 await import('./starter.mjs')
 const {split}=await import('./split-world.mjs')
 boundaries=split.boundaries;leafOffsets=split.leaves
}
const manifest={}
for(const name of ['world125.bin','leaves125.bin','first125.bin','ink125.webp','shade125.bin','shade125s.bin','daylightp.bin','daylightp2.bin','daylightp4.bin','contactp.bin','contactp2.bin','paper.webp','paper2.webp']){
 const key='assets/'+name,b=readFileSync('docs/'+key)
 manifest[key]={bytes:b.length,hash:createHash('sha256').update(b).digest('hex').slice(0,16)}
}
const bytes=keys=>keys.reduce((sum,k)=>sum+manifest['assets/'+k].bytes,0)
const first=bytes(['world125.bin','first125.bin','ink125.webp'])
console.log('Entry (both profiles)',first,'bytes')
for(const [day,suffix,paper] of [['','',''],['2','s','2'],['4','s','2']]){
 const total=bytes(['daylightp'+day+'.bin','shade125'+suffix+'.bin','leaves125.bin','paper'+paper+'.webp'])
 console.log('Later',day||'full',total,'bytes, sum',total+first)
}
const world=manifest['assets/world125.bin'].hash+manifest['assets/leaves125.bin'].hash
if(fast){
 const record=JSON.parse(read(cache))
 if(record.world!==world)throw Error('模型版本有变化，先运行 npm run dev')
 boundaries=record.boundaries;leafOffsets=record.leafOffsets
}else if(local){
 writeFileSync(cache,JSON.stringify({world,boundaries,leafOffsets}))
}
const worker=await build({
 entryPoints:['src/fields.worker.mjs'],target:'chrome114',minify:!local,
 bundle:true,write:false,charset:'utf8'
})
const bundle=await build({
 entryPoints:['src/main.js'],target:'chrome114',minify:!local,
 bundle:true,write:false,legalComments:'inline',charset:'utf8',define:{__SG_FIELD_WORKER__:JSON.stringify(worker.outputFiles[0].text),__LOCAL_TEST__:String(local),__SG_PACK__:JSON.stringify(manifest),__SG_STREAMS__:JSON.stringify(boundaries),__SG_LEAVES__:JSON.stringify(leafOffsets)}
})
const script=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=read('src/template.html')
 .replace('GUIDEBOOK',()=>read('src/guide.html'))
 .replace('LIVECSS',()=>read('src/live/live.css')+read('src/live/wardrobe.css')+read('src/live/lunch.css')+read('src/live/hall.css')+read('src/live/stone.css')+read('src/live/race.css')+read('src/live/glider.css')+read('src/live/hoops.css')+read('src/live/room-life.css')+read('src/live/memories.css')+read('src/live/find.css')+read('src/live/notes.css')+read('src/live/radio.css')+read('src/live/notebook.css')+read('src/live/route.css')+read('src/live/hunt.css')+read('src/live/shuttle.css')+read('src/live/cycle.css')+read('src/live/walk-toolbar.css')+read('src/live/break-list.css')+read('src/live/pickup.css')+read('src/live/signs.css')+read('src/live/mail.css')+read('src/live/film.css')+read('src/live/same-view.css')+read('src/live/story-walk.css')+read('src/live/football.css')+read('src/live/stroll.css'))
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
