import {run} from './basic.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {cyclePose} from '../shared/bike.mjs'
const wide=process.argv.includes('--wide')
const save=process.argv.includes('--write')
const cameras=[[8,-1,3.65,-1.66,1.04,32],[12,-1,3.13,2.54,1.23,28],[105,1,4.33,-2.62,1.04,28],[140,1,3.22,2.82,.86,27],[156,1,4.02,2.37,1.24,27],[55,-1,2.94,-1.91,1.17,33],[197,1,2.8,-2.94,.78,28]]
const best=Number(process.argv.find(a=>a.startsWith('--pick='))?.split('=')[1]||0)
await run(async a=>{
 await a.setViewportSize(wide?{width:1568,height:882}:{width:1196,height:826})
 await a.click('#start');await a.play()
 await a.evaluate(()=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  if(q.live.motion.third)q.live.motion.action('view')
  q.live.session.huntActors=[]
  if(!q.get().exteriorActive)q.toggleExterior()
 })
 for(const [i,[at,dir,ahead,right,h,fov]] of cameras.entries()){
  if(save&&i!==best)continue
  const pair=[cyclePose(at,0,dir,5.2,3.9),cyclePose(at+.38*dir,1,dir,4.87,2.59)]
  const data=await a.evaluate(async({pair,h,fov,ahead,right,save,wide})=>{
   const q=__qa
   q.live.motion.weather.choose(1);q.live.motion.weather.chooseSky('clear')
   const roles=new Map(),scene=q.scene(),models=[]
   const profiles=[{hair:6,stature:4,trim:0,uniform:0,bag:2},{hair:1,stature:2,trim:3,shape:1,uniform:1,bag:4}]
   for(const [i,p] of pair.entries()){
    const doll=q.createStudent(profiles[i],false,true)
    doll.group.position.set(p.x,p.z,-p.y);doll.group.rotation.y=-p.yaw
    doll.animate({...p,t:3.1})
    models.push(doll);scene.add(doll.group)
   }
   const p=pair[0],b=pair[1],u=(p.x+b.x)/2,v=(p.y+b.y)/2
   const ca=Math.cos(p.yaw),sa=Math.sin(p.yaw)
   const x=u+sa*ahead+ca*right,y=v+ca*ahead-sa*right
   q.getStreet().userData.prepareAt(x,y)
   q.pos(x,y,Math.atan2(u-x,v-y),Math.atan2(1.185-h,Math.hypot(u-x,v-y)),0,p.z+h,fov)
   for(let j=0;j<5;j++){q.draw();await new Promise(requestAnimationFrame)}
   q.draw();q.settle()
   const out=document.createElement('canvas')
   out.width=save?800:436;out.height=save?552:301
   if(wide){out.width=1280;out.height=720}
   const c=out.getContext('2d');c.imageSmoothingQuality='high'
   c.drawImage(q.renderer().domElement,0,0,out.width,out.height)
   models.forEach(r=>{r.group.removeFromParent();r.dispose()})
   return out.toDataURL(save?'image/webp':'image/jpeg',save?.866:.92).split(',')[1]
  },{pair,h,fov,ahead,right,save,wide})
  const folder=save?(wide?'docs/assets/break/full':'docs/assets/break'):'qa/stills'
  mkdirSync(folder,{recursive:true})
  const path=save?folder+'/bike.webp':'qa/stills/bikeArt'+i+'.jpg'
  writeFileSync(path,Buffer.from(data,'base64'))
  console.log(path,Math.round(data.length*.75))
 }
})
