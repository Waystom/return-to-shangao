import assert from 'node:assert/strict'
import {walkGrid} from '../tools/walk-grid.mjs'
import {rainCover,roofAt} from '../src/live/weather-cover.mjs'
const test=rainCover(),start=performance.now()
const world=walkGrid(test.add)
test.finish()
console.log('Mesh test incl. all navigation',Math.round(performance.now()-start),'ms')
if(process.argv.includes('--show'))for(const [i,[name,x,y,,,u]]of world.locs.entries()){
 world.pos(x,y,u||0)
 console.log(i,name,x,y,world.height(x,y).toFixed(2),test.sample(x,y))
}
for(const [x,y] of [[-69.2,141.1],[-130.8,65.7],[.39,-99.09],[32,145],[-50.6,143]])assert.ok(roofAt(x,y)<.64,[x,y,roofAt(x,y)])
for(const [x,y] of [[-48.5,11.96],[-67,55],[-67,16],[-67,-24],[-67,-66],[-69,181]])assert.ok(roofAt(x,y)>7,[x,y,roofAt(x,y)])
assert.equal(roofAt(999,-3),0)
console.log('✓ Skylight and direct exposure are separate, all covered teaching wings, passage, canteen, open bridge, entrance, courts and field')
