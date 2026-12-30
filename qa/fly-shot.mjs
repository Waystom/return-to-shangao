import {run} from './basic.mjs'
import {writeFileSync} from 'node:fs'
import {X,Y,baseAim} from '../shared/glider.mjs'
const save=process.argv.includes('--write')
const shots={
 rail:[-.29,1.192,-1.16,.517,-.086,-.128,29],
 side:[-.063,.454,-1.364,.211,.22,-.099,27],
 out:[.064,.912,-1.102,.18,-.345,-.02,28],
 letgo:[.121,.721,-.616,.241,-.201,.223,35],
 catch:[.16,.667,.641,.228,-.091,.23,37],
 near:[.19,.661,-.561,.13,0,.333,33],
 throw:[.13,.572,1.17,.475,-.561,.112,28],
 angle:[.24,.756,.955,.161,-.059,.215,26],
 view:[.062,-.966,-.662,.329,.129,.135,23],
 bright:[.21,-.687,-.391,.245,.033,.026,32],
 track:[.6,.35,-.66,.262,.061,.115,26],
 field:[1.26,-.618,-.341,.216,.084,.178,28],
 far:[2.65,.271,-.628,.31,-.059,.079,29],
 gate:[2.73,.416,.536,.236,-.053,.086,31]
}
await run(async p=>{
 await p.setViewportSize(save?{width:1600,height:900}:{width:832,height:468})
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 const me=await p.evaluate(({day,X,Y})=>{
  const q=__qa
  q.live.motion.weather.chooseSky('clear');q.pos(X,Y,Math.PI/2,0,0,6.1,46)
  q.live.motion.sendLocation(true)
  q.recording=true;q.live.motion.weather.choose(day);q.setTime(day)
  const s=q.live.session
  Object.assign(s.players.get(s.id).look,{hair:3,bag:0,trim:0,uniform:0,stature:3})
  return s.id
 },{day:+process.env.SUN||0,X,Y})
 let i=0
 const aim={...baseAim,style:+process.env.STYLE||0}
 for(const [name,v] of Object.entries(shots)){
  if(process.env.SHOTS&&!process.env.SHOTS.split(' ').includes(name))continue
  const [t]=v
  const data={t:'fly',op:'state',game:505,turn:++i,course:0,phase:'flight',group:[{id:me,name:'同学'}],me:0,
   p:aim,pair:false,elapsed:t,controls:[],press:null,paused:true,left:90000,lag:0}
  const jpg=await p.evaluate(async({data,v,save})=>{
   const q=__qa,a=q.live.flyer
   a.event(data)
   const [t,x,y,z,j,k,f]=v
   const p=a.data.v.plane
   const raw=a.camera
   a.camera=c=>{
    raw(c)
    c.position.set(p.x+x,p.z+z,-p.y-y)
    c.lookAt(p.x+j,p.z-.086,-p.y-k)
    c.fov=f;c.updateProjectionMatrix()
    return true
   }
   await new Promise(resolve=>requestAnimationFrame(resolve))
   a.tick(false)
   for(let i=0;i<5;i++)q.draw()
   q.settle()
   const out=document.createElement('canvas')
   function pick(w,h,ratio){
    out.width=w;out.height=h
    const ctx=out.getContext('2d')
    ctx.imageSmoothingQuality='high'
    const {domElement:m}=q.renderer()
    const width=Math.min(m.width,m.height*ratio)
    ctx.drawImage(m,(m.width-width)*.5,0,width,m.height,0,0,w,h)
    return out.toDataURL(save?'image/webp':'image/jpeg',save?.86:.92).split(',')[1]
   }
   a.camera=raw
   return save?[pick(1280,720,16/9),pick(636,474,636/474)]:[pick(832,468,16/9)]
  },{data,v,save})
  const put=(file,k=0)=>writeFileSync(file,Buffer.from(jpg[k],'base64'))
  if(save){
   put('docs/assets/break/full/fly.webp')
   put('docs/assets/break/fly.webp',1)
  }else put('qa/stills/'+(process.env.PREFIX||'')+'air-'+name+'.jpg')
  console.log('camera',name)
 }
})
