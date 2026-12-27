import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {asLens} from '../shared/moment.mjs'
import {pointLens,angle,fovFor,inscribe} from '../src/live/framing.mjs'
import {localPlayers,look} from './lan-test.mjs'
import {spawn} from '../server/validate.mjs'

const lens=pointLens({yaw:-Math.PI+.00003,pitch:.98127},1,295)
for(const wrong of [null,0,'',{},[],{zoom:60},{zoom:0},{zoom:301},{zoom:'100'},{yaw:100},{pitch:2},{pitch:'0'},{frame:1.5},{frame:3},{yaw:Infinity},{pitch:NaN}]){
 assert.equal(asLens(wrong&&Object.keys(wrong).length?{...lens,...wrong}:wrong),null)
}
let n=0
for(const f of [0,1,2])for(let zoom=70;zoom<=300;zoom+=5)for(const [w,h] of [[568,320],[390,844],[1,12],[12,1],[1920,1080],[300,300]]){
 const q=pointLens({yaw:3152*Math.PI+1,pitch:-Math.PI},f,zoom),[a,b]=inscribe(w,h,q)
 assert.ok(a<=w+.00001&&b<=h+.00001&&Math.abs(q.yaw-1)<1e-5&&q.pitch===-1.46)
 assert.ok(fovFor(q,w/h)<100&&fovFor(q,w/h)>16)
 assert.equal(angle(0),0)
 n++
}
await localPlayers(async({connect,restart})=>{
 const a=await connect({t:'register',name:'昨夜',password:randomUUID(),look})
 const b=await connect()
 a.move({...spawn(),x:15,y:-45})
 const story={t:'story',visibility:'public',title:'我的镜头',text:'冬日的行道树'}
 const tell=l=>({...story,moment:{time:1,sky:'snow',seated:true,lens:l}})
 assert.match(await a.denied(tell({...lens,zoom:20})),/取景/)
 assert.match(await a.denied(tell({...lens,pitch:90})),/取景/)
 a.send(tell({...lens,file:'discard',poster:'ignore',x:0,z:100,place:'机密'}))
 const {story:record}=await b.take('story')
 assert.deepEqual(record.pose.moment,{time:1,sky:'snow',seated:false,lens})
 assert.equal(record.pose.x,15)
 assert.equal(record.pose.y,-45)
 const id=record.id
 a.send({...story,visibility:'private',moment:{time:2,sky:'live',lens}})
 const privateStory=(await a.take('story',m=>m.story.visibility==='private')).story
 assert.ok(await b.denied({t:'read',id:privateStory.id}))
 await a.close();await b.close();await restart()
 const reader=await connect()
 assert.equal(reader.welcome.stories.length,1)
 assert.equal(reader.welcome.stories[0].id,id)
 assert.deepEqual(reader.welcome.stories[0].pose,record.pose)
})
console.log('✓',n,'camera projections, server sanitisation, privacy and restored poses')
