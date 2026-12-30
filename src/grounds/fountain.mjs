import {soloMS,duoMS} from '../../shared/fountain.mjs'
import {sin,cos} from './form.mjs'
export const waterLevel=.249
export const heads=Array.from({length:12},(_,i)=>{
 const s=i%2?1:-1,n=(i>>1)-1
 return [s*3.32,n<0?-17.079:-18.38-5.846*n,s,n]
})
const area='泮池与喷泉'
export function fountain(c){
 for(const row of [
  ['nozzle','泮池 · 旧黄铜喷嘴','ad8a57',20,.38,.55],
  ['nozzleDark','泮池 · 水垢','554b36',20,.46,.41],
  ['nozzleHead','泮池 · 铜嘴压圈','d4c29a',20,.39,.52],
  ['deepWater','泮池 · 水下黑色面砖','314148',0,.31],
  ['fineWater','泮池 · 喷流','dbefee',38,.12,.21,.255]
 ])c.paint(...row)
 const p=c.part(area,'泮池 · 十只铜嘴与两个出水口',{range:51,low:35})
 p.lathe(0,0,0,[[.13,.074],[.22,.068],[.24,.051],[.25,.051],[.268,.039]],'nozzleDark')
 p.lathe(0,0,0,[[.251,.043],[.268,.044],[.286,.031],[.291,.023],[.301,.023]],'nozzle')
 p.lathe(0,0,0,[[.295,.024],[.306,.024],[.309,.021]],'nozzleHead')
 p.post(0,0,.308,.003,.015,'rubber',8)
 for(const [x,y] of heads)p.put(x,y)
}
export function fountainStill(c){
 // Two quiet arcs in the Blender scene. The web client uses the same head
 // coordinates, but integrates a live envelope and wind across the pool.
 const p=c.part(area,'泮池 · 池头的两束细水')
 for(const [x,y] of heads.slice(0,2)){
  let last=[x,y,.31]
  for(let j=1;j<=32;j++){
   const t=j/32,q=[x,y-1.301*t,waterLevel+.061*(1-t)+4*.712*t*(1-t)]
   p.pipe(last,q,.012+t*.006,'fineWater',7,.012+(t+.03)*.006,false)
   last=q
  }
  for(let i=0;i<16;i++){
   const a=i*2.399,r=.084+sin(i*1.97)*.055
   const x0=x+r*cos(a),y0=y-1.301+r*sin(a)
   p.pipe([x0,y0,waterLevel],[x0+r*cos(a)*.21,y0+r*sin(a)*.21,waterLevel+.05+.035*sin(a)],.008,'fineWater',5,.002)
  }
 }
}
const ease=(t,d=1)=>{
 t=Math.max(0,Math.min(1,t/d))
 return t*t*(3-2*t)
}
// h is the height component of a ballistic arc with u the normalized
// flight time. delta(x,z) gives its displacement on the ground plane.
export function pressure(j,time,show,reduced=false){
 const [,,s,n]=heads[j]
 if(n<0)return [reduced?0:.021*sin(time*1.269+j),1.301,.714+(reduced?0:.014*sin(time*1.945+j)),.88]
 if(!show)return [0,0,0,0]
 const t=show.age/1000,a=show.answer/1000,paired=a>=0,leader=s===show.side
 if(!paired&&!leader)return [0,0,0,0]
 const u=t-(leader?0:a)-n*.387
 const tail=paired?duoMS/1000+a-t:soloMS/1000-t
 const fade=ease(u,.872)*ease(tail-.19*(4-n),1.07)
 const both=paired?ease(t-a-n*.193,1.9):0
 const curtain=paired?ease(t-a-6.19,2.08):0
 if(fade<.0001)return [0,0,0,0]
 const rhythm=reduced?.5:.5+.5*sin(2.18*t-1.181*n)
 const beat=paired&&reduced?0:.24*sin(1.58*t-.428*n)
 const short=.937+.466*rhythm
 const high=1.889+.275*n+beat
 const height=short*(1-both)+high*both+.775*curtain
 const reach=(1-both)*(1.641+.622*rhythm)+both*(2.459+.117*n)+curtain*(.933-.109*n)
 const depth=(leader?1:-1)*(.677+.143*n)*(1-.89*both)
 return [-s*reach*fade,depth*fade,height*fade,.977*fade]
}
