import {T} from '../vendor/district117.mjs'
import {colorsFor,makePiece} from '../grounds/realize.mjs'
import {campusPlan} from '../grounds/form.mjs'
import {paintSchool} from '../grounds/materials.mjs'
import {blank,foodColours,trayPart,chopsticks,drinkPart,mouthful} from '../grounds/lunchware.mjs'
import {diningSeats} from '../../shared/restaurant.mjs'
import {lunchGrip} from './lunch-grip.mjs'
import {recipe,steelTray,drinkKeys} from '../../shared/lunch.mjs'
import {campusIndex} from '../campus-index.mjs'

export const biteMs=1520
export function eating(meal,now){
 return meal?.start&&now-meal.start<biteMs?Math.max(.0001,(now-meal.start)/biteMs):0
}

function pressedShadow(){
 const side=128,data=new Uint8Array(side*side*4)
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const u=Math.abs(i-63.5)/side,v=Math.abs(j-63.5)/side
  const d=Math.hypot(Math.max(0,u-.306),Math.max(0,v-.255))
  data[(j*side+i)*4+3]=Math.round(167*Math.exp(-d*d*76))
 }
 const map=new T.DataTexture(data,side,side,T.RGBAFormat)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 const shadow=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 const geometry=new T.PlaneGeometry(.53,.397).rotateX(-Math.PI/2)
 return new T.InstancedMesh(geometry,shadow,64)
}

// Share geometry and draw calls between trays. A serving table only needs
// one mesh per unique course; a different meal doesn't rebuild the other
// three parts. Don't allocate any of this during a normal walk to class.
export function lunchArt(root,cam,worldmat){
 const cache=new Map(),enrolled=new Set(),nearby=new T.Group()
 const plan=campusPlan()
 paintSchool(plan);foodColours(plan)
 const swatches=colorsFor(plan.colors),compact=campusIndex(T)
 const pose=new T.Matrix4(),world=new T.Matrix4(),hand=new T.Matrix4()
 const bend=new T.Vector3(1,1,1),shadowMatrix=new T.Matrix4()
 nearby.name='手中 · 刚打好的饭';cam.add(nearby)
 let closeBudget=0,grip=null
 function collection(id,create){
  let item=cache.get(id)
  if(!item){
   item=create()
   item.frustumCulled=false;item.castShadow=false;item.name='食堂 · '+id
   item.instanceMatrix.setUsage(T.DynamicDrawUsage)
   item.count=0
   root.add(item)
   cache.set(id,item)
  }
  return item
 }
 function batch(slot,k,small){
  const key=slot+':'+k+(small?'L':'H')
  return collection(key,()=>{
   const part=slot===-4?chopsticks(blank(),small,.002):
    slot===-5?drinkPart(blank(),drinkKeys[k],small,true):
    slot===-6?mouthful(blank(),k>>3,k&7):
    trayPart(blank(),slot,k,small)
   const single=makePiece(part,swatches,worldmat,compact)
   const copies=new T.InstancedMesh(single.geometry,worldmat,64)
   copies.receiveShadow=true
   return copies
  })
 }
 function put(slot,k,small,own){
  const b=batch(slot,k,small)
  if(own){
   if(!b.userData.front){
    const o=new T.Mesh(b.geometry,b.material)
    o.layers.set(12)
    o.receiveShadow=false
    o.matrixAutoUpdate=false
    o.name='第一人称 · '+b.name
    nearby.add(o)
    b.userData.front=o
   }
   const o=b.userData.front
   o.visible=true;o.matrix.copy(hand);o.matrixWorldNeedsUpdate=true
  }else{
   b.setMatrixAt(b.count++,world)
   enrolled.add(b)
  }
 }
 function begin(){
  closeBudget=matchMedia('(pointer:coarse)').matches?3:6
  for(const item of enrolled){item.count=0;item.visible=false}
  enrolled.clear()
  for(const o of nearby.children)o.visible=false
 }
 function serve(doll,meal,first,d,time,active){
  if(meal.dish<0||d>15.8)return
  const seat=diningSeats.get(meal.seat)
  const own=first&&!seat
  const small=!first&&(d>3.84||closeBudget<1)
  if(!small)closeBudget--
  if(seat){
   // Place by the actual tabletop, not by the avatar's animation or height.
   const at=seat.plate
   world.makeRotationY(-at.yaw).setPosition(at.x,at.z,-at.y)
   if(!small||d<7){
    const shade=collection('餐盘底阴影',pressedShadow)
    shadowMatrix.copy(world)
    shadowMatrix.elements[13]-=.00041
    shade.setMatrixAt(shade.count++,shadowMatrix)
    enrolled.add(shade)
   }
  }else if(own){
   const half=Math.tan(cam.fov*Math.PI/360)*.419
   const scale=Math.min(.709,cam.aspect*half*3.03,half*2.56)
   const x=.009*active*Math.sin(time*4.15)
   const y=-(cam.aspect>.83?.724:.642)*half+.005*active*Math.sin(time*8.32)
   hand.makeRotationX(.159).scale(bend.setScalar(scale)).setPosition(x,y,-.419)
   const look=doll.look
   if(!grip||grip.userData.key!==look.skin+':'+look.uniform+':'+look.trim){
    if(grip){grip.geometry.dispose();grip.material.dispose();grip.removeFromParent()}
    grip=lunchGrip(look)
    nearby.add(grip)
   }
   grip.visible=true;grip.matrix.copy(hand);grip.matrixWorldNeedsUpdate=true
  }else{
   const tray=doll.tray
   if(!tray)return
   const g=doll.group
   g.updateMatrix()
   pose.makeTranslation(tray.x,tray.y,tray.z)
   world.multiplyMatrices(g.matrix,pose)
  }
  const action=seat&&doll.tray?.service
  const moving=!!action&&d<=6
  put(moving?-3:-1,+steelTray(meal.dish),small,own)
  const menu=recipe(meal.dish)
  for(let i=0;i<3;i++){
   if(i===2&&moving&&action.drink)continue
   if(meal.bites&(1<<i)){
    if(meal.slot!==i||!(meal.eating>0&&meal.eating<.652))continue
   }
   put(i,menu[i],small,own)
  }
  if(moving){
   const {tip,dir,bite,drink}=action
   const g=doll.group
   g.updateMatrix()
   const place=(slot,key,m)=>{
    world.multiplyMatrices(g.matrix,m)
    put(slot,key,small,false)
   }
   const right=dir.clone().cross(bend.set(0,1,0)).normalize()
   const up=right.clone().cross(dir).normalize()
   const centre=tip.clone().addScaledVector(dir,-.121)
   place(-4,0,pose.makeBasis(dir,up,right).setPosition(centre))
   if(bite&&bite.size>0){
    place(-6,bite.slot*8+bite.choice,pose.makeScale(bite.size,bite.size,bite.size).setPosition(tip))
   }
   if(drink)place(-5,menu[2],pose.makeRotationFromQuaternion(drink.q).setPosition(drink.position))
  }
 }
 function end(){
  for(const b of enrolled){
   b.visible=true;b.instanceMatrix.needsUpdate=true
  }
 }
 return {begin,serve,end}
}
