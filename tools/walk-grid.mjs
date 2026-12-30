// Offline: instantiate the shipped walk functions from the original mesh.
// Dynamic classroom doors open against their jambs in a round, regardless of
// the state of the 104 door panels in the persistent public campus.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {grounds} from '../src/grounds/site.mjs'
import geometry from './block-input.cjs'
import {collectBoom} from '../src/live/classroom-boom.mjs'
import {splitDynamic,swing,panelDistance2} from '../src/live/classroom.mjs'
import {fixtures} from '../shared/fixtures.mjs'
import {standColors,obsoleteDormBedding} from '../src/vendor/district117.mjs'

export function walkGrid(inspect){
 const src=readFileSync('src/main.js','utf8')
 const data=gunzipSync(readFileSync('docs/assets/world.bin'))
 function movable(meta){
  splitDynamic(meta)
  const panels=fixtures.filter(f=>f.kind==='door').map(swing)
  for(const d of panels)inspect?.(d.hx*1000,d.hy*1000,d.f.z*1000,d.hx*1000,(d.hy+1.194)*1000,d.f.z*1000,d.hx*1000,d.hy*1000,(d.f.z+8)*1000,true)
  return {blocks(x,y,u){
   if(x< -99||x> -61||!((y> -29.5&&y< -27.45)||(y>11.6&&y<13.65)||(y>50.24&&y<52.28)))return false
   return panels.some(d=>d.f.u===u&&Math.abs(d.f.x-x)<1.46&&Math.abs(d.f.y-y)<1.57&&panelDistance2(d,x,y)<.275**2)
  }}
 }
 const section=geometry(src).replace(' const meta=feed.meta,geos={}', ' const meta=feed.meta,geos={},vision=watch(meta)')
 const begin=src.indexOf('const locs='),end=src.indexOf('const lights=')
 const body=[
  'const pi=Math.PI,{cos,sin,abs,hypot}=Math,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))',
  src.slice(begin,end),section,
  ' vision.block(group,data)',
  '}',
  'const rooms=movable(meta)',
  'fixedFurniture(meta)',
  'for(const edge of barriers)line(...edge)',
  'for(const [name,rows] of Object.entries(meta.plants))for(const m of rows)if(!/黄杨|女贞|红叶/.test(name)){line(m[3]-.16,m[7],m[3]+.16,m[7]);line(m[3],m[7]-.16,m[3],m[7]+.16)}',
  'return {locs,can,height,move,pos(x,y,u){px=x;py=y;up=u;flight=-1;lowerStand=false},',
  'walk(x,y){return can(x,y)&&westStep(x,y,up)===null&&!stair(x,y)&&!steps(x,y)&&!labStair(x,y)&&!pathStair(x,y,up)},',
  'get:()=>({x:px,y:py,z:height(px,py),u:up}),meta}'
 ].join('\n')
 return new Function('barriers','bytes','standColors','obsoleteDormBedding','movable','watch',body)(
  grounds().barriers,data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),standColors,obsoleteDormBedding,
  movable,meta=>inspect?collectBoom(meta,inspect):{block(){}})
}
