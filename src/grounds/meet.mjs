import {course,offset,tape,bands,turn,targets,breezeWidth} from '../../shared/track.mjs'
import {sin,cos,pi} from './form.mjs'
import {label} from './lettering.mjs'

// Removable meet equipment. No gate or cone changes the ordinary walks,
// and lane numbers stay on the same side of the original painted lines.
const laneColor=i=>'lane'+i
export const timerAt=offset(course(100,100),-2.194,-.14)
export const finish=course(100,100)
function fixture(p,at,s=1){return p.put(at.x,at.y,.111,-at.yaw,s,s,s)}
function cone(p){
 p.soft(0,0,0,.232,.232,.022,.025,'rubber')
 p.soft(0,0,.022,.214,.214,.012,.021,'orange')
 p.lathe(0,0,.031,[[0,.087],[.012,.074],[.283,.029],[.29,.024],[.29,.017],[.267,.018]],'orange',12,false)
 p.lathe(0,0,.147,[[0,.058],[.051,.0495]],'paper',12,false)
}
function placard(o,index){
 const color=laneColor(index),start=.28
 o.soft(0,0,0,.477,.382,.032,.023,'rubber')
 for(const d of [-1,1]){
  const x=.201*d
  o.beam([x,-.151,.027],[x,.028,.411],.031,.031,'milk')
  o.beam([x,.148,.027],[x,.033,.396],.034,.032,'milk')
 }
 o.box(0,.031,.411,.433,.058,.039,'milk')
 const vec=[0,.419,.908]
 function board(w,h,y,k){
  o.frame([0,y,.212],[w,0,0],[0,.908*.017,-.419*.017],vec.map(i=>i*h),k)
 }
 board(.469,.447,-.071,'paper')
 board(.425,.39,-.082,color)
 label(o,String(index+1),[0,-.097,.211],start,'paper',[1,0,0],vec)
}
function spectator(o){
 // Folding clock on a pair of triangular legs with a camera tripod.
 for(const d of [-1,1]){
  const x=d*.634
  for(const k of [-1,1]){
   o.pipe([x,k*.325,.041],[x,-k*.08,.826],.028,'steel',9)
   o.box(x,k*.325,.007,.128,.126,.047,'rubber')
  }
  o.box(x,0,.331,.047,.359,.052,'steel')
 }
 o.box(0,0,.218,1.32,.054,.052,'steel')
 o.box(0,0,.642,1.694,.159,.657,'rubber')
 o.box(0,-.074,.641,1.725,.054,.679,'iron')
 for(const x of [-.858,.858])o.box(x,-.096,.652,.036,.064,.677,'orange')
 o.box(0,-.125,1.312,1.756,.19,.035,'rubber')
 o.box(0,-.101,.522,1.721,.055,.136,'paper')
 label(o,'嘉善高级中学',[0,-.133,.591],.096,'iron',[1,0,0],[0,0,1],.386)
 for(const x of [-.698,.698])o.box(x,-.134,.582,.244,.008,.023,'orange')
 for(let j=0;j<3;j++){
  const a=j*2*pi/3
  const x=-1.55+.38*sin(a),y=.4+.38*cos(a)
  o.pipe([x,y,0],[-1.55,.4,1.23],.016,'iron',8)
  o.post(x,y,0,.064,.029,'rubber',8)
 }
 o.post(-1.55,.4,.961,.501,.028,'iron',10)
 o.box(-1.55,.4,1.426,.371,.201,.168,'iron')
 o.pipe([-1.368,.4,1.5],[-1.203,.4,1.5],.069,'rubber',12)
 o.pipe([-1.204,.4,1.5],[-1.189,.4,1.5],.058,'blue',12)
 o.box(-1.49,.4,1.598,.059,.12,.04,'red')
}
function flag(o,id){
 o.soft(0,0,0,.381,.361,.052,.055,'iron')
 o.post(0,0,0,.654,.047,'zinc',10,.035)
 o.post(0,0,.594,2.516,.023,'milk',9,.016)
 o.post(0,0,3.102,.052,.033,'gold',8,.017)
 // Seamed, slightly wind-filled cloth on a removable pin.
 const p=(s,t)=>[s*.716,.073*sin(s*8+.3*t+id)*s,3.049-t*1.92-s*.114+sin(s*pi*t)*.046]
 for(let j=0;j<8;j++)for(let n=0;n<6;n++){
  const a=j/8,b=(j+1)/8,t=n/6,u=(n+1)/6
  const k=j===0?'paper':n===4?'flagCream':laneColor(id)
  o.quad(p(a,u),p(b,u),p(b,t),p(a,t),k)
  o.quad(p(a,t),p(b,t),p(b,u),p(a,u),k)
 }
}
function flatArrow(p,d,w,a,b,paint){
 const q=(s,t)=>[s,d+t,.006]
 p.quad(q(-w,-a),q(0,b-a),q(0,b),q(-w,0),paint)
 p.quad(q(0,b-a),q(w,-a),q(w,0),q(0,b),paint)
}
export function meet(c){
 const area='运动会 · 计时与临时器具（可单独显示）'
 for(const [i,k] of bands.entries())c.paint(laneColor(i),'分道 · '+(i+1),k.slice(1),0,.66)
 c.paint('flagCream','彩旗 · 亮边','ffe4ae',0,.819)
 const part=(name,opts={})=>c.part(area,name,{optionsForGame:'meet',shadow:false,...opts})
 const timer=part('西直道 · 电子计时车和压线相机')
 spectator(timer);fixture(timer,timerAt)
 const cones=part('西直道 · 反光路锥与叠脚')
 const start=part('西直道 · 起跑发令柱')
 for(let i=0;i<8;i++){
  const lane=part('起点 · 折叠道次牌 '+(i+1))
  placard(lane,i)
  fixture(lane,course(100,-1.963,i))
 }
 cone(cones)
 for(let j=0;j<4;j++){
  const pennant=part('运动会 · 道旁布旗 '+(j+1))
  flag(pennant,[0,1,4,2][j])
  for(let i=0;i<6;i++){
   const q=offset(course(400,((i*4+j)*16.63+4.95)%400),-1.517)
   fixture(pennant,{...q,yaw:q.yaw+pi*.68+sin(i)*.341})
  }
 }
 for(const d of [0,100]){
  const p=course(100,d)
  fixture(cones,offset(p,-.98))
  fixture(cones,offset(p,9.69))
  for(const spread of [-.953,9.496]){
   const x=offset(p,spread,0)
   start.post(x.x,x.y,.117,1.21,.035,'milk',10)
   start.post(x.x,x.y,.108,.096,.173,'iron',10)
   for(let j=0;j<5;j++)start.post(x.x,x.y,.264+.201*j,.098,.036,'red',10)
   start.box(x.x,x.y,1.301,.285,.167,.434,'iron')
   start.box(x.x,x.y,1.724,.291,.196,.021,'steel')
   start.box(x.x,x.y+.082,1.311,.252,.019,.41,d?'orange':'jade')
   const text=d?'终点':'起点'
   for(const [i,ch] of Array.from(text).entries())label(start,ch,[x.x,x.y+.094,1.605-i*.178],.137,'paper',[-1,0,0])
  }
 }
 const flagBases=part('运动会 · 场边风向标与间距牌')
 for(const m of [25,50,75]){
  const q=offset(course(100,m,7),1.31)
  flagBases.box(q.x,q.y,.103,.657,.13,.376,'jade',.202)
  flagBases.box(q.x,q.y,.469,.66,.173,.039,'paper',.202)
  const a=[-cos(.202),-sin(.202),0]
  label(flagBases,m+'米',[q.x-.068*sin(.202),q.y+.068*cos(.202),.296],.206,'paper',a)
 }
 return timer
}
// Course marks and cues are specific to a heat. Invisible in a free walk.
// They are decal geometry at handoff points, not painted over campus textures.
export function pacePieces(c,mode,segments){
 const area='运动会 · 临时引导标线'
 c.paint('mintLine','回气 · 薄荷绿','4fecd1',0,.51)
 c.paint('apricot','交棒 · 黄色','ffe380',0,.51)
 const part=name=>c.part(area,name,{shadow:false,optionsForGame:'meet'})
 const b=part('发力 · 标记'),arrow=part('回气 · 中心箭头')
 const place=(p,f)=>p.put(f.x,f.y,.135,-f.yaw)
 for(const s of [-1,1]){
  b.box(s*.487,0,.002,.059,.646,.001,'mintLine')
  b.box(s*.482,.039,.002,.114,.078,.001,'paper')
 }
 flatArrow(arrow,0,.254,.113,.156,'mintLine')
 for(let n=0;n<mode/100;n++)for(const d of targets){
  for(let i=0;i<breezeWidth;i++){
   const m=course(mode,100*n+d+i+.43,0,mode===100?0:.077)
   place(b,m)
   if(i%3===0)place(arrow,m)
  }
 }
 const arrival=part('压线 · 末端定位')
 for(const s of [-1,1])arrival.box(s*.443,-.075,0,.139,.201,.005,'apricot')
 flatArrow(arrival,0,.311,.123,.196,'apricot')
 place(arrival,course(mode,mode-2))
 if(!segments.length)return {b,arrow,arrival}
 const pass=part('交棒 · 预告')
 pass.box(0,0,.005,1.139,.107,.002,'apricot')
 for(const at of segments){
  place(pass,course(mode,at-11))
  place(pass,course(mode,at-.52))
 }
 const lanes=part('交接区域 · 两条标线')
 for(const x of [-.414,1.214])lanes.box(x,0,0,.066,.725,.004,'apricot')
 for(const at of segments)for(let j=0;j<10;j++)place(lanes,course(mode,at-.875-j))
 return {b,arrow,arrival,pass}
}
