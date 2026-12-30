import {T} from '../vendor/district117.mjs'
import {tableLight} from './stone-light.mjs'
import {table,mark,top} from '../../shared/stone.mjs'
import {stoneSet,stand} from '../grounds/stoneset.mjs'
import {campusPlan} from '../grounds/form.mjs'
import {paintSchool} from '../grounds/materials.mjs'
import {makePiece,colorsFor} from '../grounds/realize.mjs'
import {campusIndex} from '../campus-index.mjs'
const {max,min,PI}=Math

function circle(){
 const w=64,data=new Uint8Array(w*w*4)
 for(let y=0,n=0;y<w;y++)for(let x=0;x<w;x++){
  const d=((x-31.5)**2+(y-31.5)**2)/1024
  data[n++]=255;data[n++]=255;data[n++]=255
  data[n++]=Math.round(255*max(0,1-d)**3.5)
 }
 const map=new T.DataTexture(data,w,w)
 map.needsUpdate=true;map.magFilter=map.minFilter=T.LinearFilter
 return map
}
const halfY=top-table.top
const position=(n,height=halfY)=>{
 const {x,y}=mark(n)
 return new T.Vector3(x,height,-y)
}
function drawState(gl){
 const scene=new T.Group(),p=campusPlan()
 scene.name='蒙子桥 · 局中棋'
 scene.position.set(table.x,table.top,-table.y)
 scene.rotation.y=table.angle
 paintSchool(p)
 const {base,props,pieces}=stoneSet(p)
 const palette=colorsFor(p.colors),compact=campusIndex(T)
 const part=m=>makePiece(m,palette,gl.worldmat,compact)
 scene.add(part(base),part(props))
 const bins=pieces.map(m=>{
  const stone=new T.InstancedMesh(part(m).geometry,gl.worldmat,113)
  stone.count=0;stone.name=m.name;stone.frustumCulled=false;stone.receiveShadow=true
  scene.add(stone)
  return stone
 })
 const soft=circle(),plane=new T.PlaneGeometry(1,1).rotateX(-PI/2)
 const shade=new T.MeshBasicMaterial({color:0x201607,map:soft,transparent:true,opacity:.58,depthWrite:false})
 const shadows=new T.InstancedMesh(plane,shade,228)
 shadows.frustumCulled=false
 shadows.name='棋子 · 贴地阴影'
 scene.add(shadows)
 const spots=new T.MeshBasicMaterial({color:0xc34425})
 const ring=new T.Mesh(new T.RingGeometry(.0068,.0095,28).rotateX(-PI/2),spots)
 ring.name='最近一手';ring.visible=false
 scene.add(ring)
 const line=new T.Mesh(new T.BoxGeometry(.006,.001,1),
  new T.MeshBasicMaterial({color:0xee4d2d,transparent:true,opacity:.87,depthWrite:false}))
 line.name='五子连线';line.visible=false;scene.add(line)
 const light=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,blending:T.AdditiveBlending,
  depthWrite:false,color:0xffb857,opacity:.31,toneMapped:false}))
 light.position.set(stand[0],.127,-stand[1])
 light.scale.setScalar(.443);light.visible=false
 scene.add(light);gl.scene.add(scene)
 const m=new T.Matrix4()
 function spot(i,x,y,z,w){
  m.makeScale(w,1,w)
  m.setPosition(x,y,-z)
  shadows.setMatrixAt(i,m)
 }
 spot(0,stand[0],.002,stand[1],.292)
 for(const s of [1,-1])spot(s===1?1:2,.235*s,.002,.423*s,.29)
 let drop=null
 function set(moves,end,now,launch){
  drop=null
  for(const group of bins)group.count=0
  for(let j=0;j<moves.length;j++){
   const b=bins[j%2],index=b.count++,cell=moves[j]
   const v=position(cell)
   m.makeTranslation(v.x,v.y,v.z)
   b.setMatrixAt(index,m)
   spot(j+3,v.x+.001,halfY+.00087,-v.z-.002,.065)
   if(j===moves.length-1&&launch!=null){
    const s=launch===0?1:-1
    const from=new T.Vector3(.399*s,halfY+.107,-.208*s)
    drop={b,index,j,v,from,at:now}
   }
  }
  for(const group of bins)group.instanceMatrix.needsUpdate=true
  shadows.count=moves.length+3
  shadows.instanceMatrix.needsUpdate=true
  ring.visible=!!moves.length&&!drop
  if(moves.length)ring.position.copy(position(moves.at(-1),halfY+.01731))
  line.visible=!!end?.line?.length
  if(line.visible){
   const a=position(end.line[0],halfY+.01774),b=position(end.line.at(-1),halfY+.01774)
   line.position.lerpVectors(a,b,.5)
   line.scale.z=b.distanceTo(a)+.029
   line.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)
   if(drop)line.visible=false
  }
  if(drop)drop.win=!!end?.line?.length
  sync(now)
 }
 const cursor=new T.Vector3()
 function sync(now){
  if(!drop)return false
  const {b,index,v,j,at,from,win}=drop
  const t=min(1,max(0,(now-at-184)/294))
  cursor.lerpVectors(from,v,t*(2-t))
  cursor.y+=Math.sin(PI*t)*.132
  m.makeRotationZ(.221*Math.sin(t*PI))
  m.setPosition(cursor)
  b.setMatrixAt(index,m)
  b.instanceMatrix.needsUpdate=true
  spot(j+3,cursor.x+.001,halfY+.00087,-cursor.z-.002,.034+.031*t)
  shadows.instanceMatrix.needsUpdate=true
  if(t===1){drop=null;ring.visible=true;line.visible=win}
  return true
 }
 return {scene,set,sync,light}
}
// Lazily create the set. A spectator entering mid-game gets a complete
// position immediately. Only an actually observed new move is animated.
export function stoneArt(){
 let gl,art,latest,signature=''
 const quiet=matchMedia('(prefers-reduced-motion:reduce)')
 function apply(active,r,launch=null){
  latest=[active,r]
  if(!gl)return
  if(!active){
   if(art)art.scene.visible=false
   tableLight.value=0
   signature=''
   return
  }
  const key=[r?.id,r?.rev,r?.end?.reason,r?.moves?.length].join('.')
  if(signature===key)return
  signature=key
  art??=drawState(gl)
  tableLight.value=1;art.scene.visible=true
  art.set(r?.moves||[],r?.end,performance.now(),quiet.matches?null:launch)
 }
 function tick(day){
  if(!art?.scene.visible)return false
  art.light.visible=day===2
  return art.sync(performance.now())
 }
 return {
  setup(value){gl=value;if(latest)apply(...latest)},
  apply,tick,
  get board(){return art?.scene}
 }
}
