import {cameraHash,frameLink} from '../shared/camera-place.mjs'
import {skies,asLens} from '../shared/moment.mjs'
import assert from 'node:assert/strict'
let count=0,high=0
for(const [zone,x,y] of [['campus',-.4124,-121.01],['campus',-112.12224,63.121],['street',-849.219,582.123],['street',650,2100]])
for(const u of [0,.5,1,2.5,4,8])
for(const yaw of [-Math.PI,0,3.14])
for(const pitch of [-1.46,.02508,1.46])
for(const frame of [0,1,2])
for(const zoom of [70,150,285,300])
for(const time of [0,1,2])
for(const [sky] of skies.slice(1)){
 const lens=asLens({frame,zoom,yaw,pitch})
 const p={x,y,z:u*3.775,action:u?'idle':'sit',u,zone,name:'不带昵称',moment:{lens,time,sky,seated:u===0}}
 const hash=cameraHash(p)
 assert.ok(hash&&!hash.includes('昵称'))
 high=Math.max(high,hash.length)
 const q=frameLink(hash)
 assert.equal(q.action,p.action)
 assert.equal(q.zone,zone)
 assert.ok(Math.hypot(q.x-x,q.y-y,q.z-p.z,q.u-u)<.0001)
 assert.deepEqual(q.moment,p.moment)
 assert.equal(cameraHash(q),hash)
 count++
}
const value={zone:'campus',x:0,y:0,z:0,u:0,moment:{lens:{yaw:0,pitch:0,frame:1,zoom:100},sky:'clear',time:1}}
const good=cameraHash(value)
assert.ok(frameLink(good))
for(const p of [{...value,zone:'here'},{...value,x:Infinity},{...value,u:9},{...value,y:750},{...value,moment:{...value.moment,time:-1}}])assert.equal(cameraHash(p),'')
for(const v of ['',good+'#',good+'&sky=mist',good+'.0',good.replace('=1','=0'),good.replace('=1.0','=1.3'),good.replace('=1.0','=1.-0'),null,{},'https://site/'+good])assert.equal(frameLink(v),null)
console.log('✓',count,'view positions, maximum hash length',high,'no identity, URLs, text, unsupported coordinates or parameters')
