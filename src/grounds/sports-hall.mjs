import {pi,tau,cos,sin,seed} from './form.mjs'
import {courts} from '../../shared/courts.mjs'
import {indoorSide} from './netting.mjs'

const area='体艺馆 · 楼上球场',slab=8.19
const signs=[-1,1]

// Local y=0 is the front face of the backboard used by the shot solver.
// Mount from the two rear ribs and leave the rectangle on the front clear.
function practice(c){
 const p=c.part(area,'挂墙练习架 · 象牙板与浅绿斜撑',{range:94,low:62,
  note:'参照 2018 与 2022 年体育馆活动照片。支座尺寸、节点、护边的细部为推测。'})
 const fix=c.part(area,'篮架 · 锚板、螺母与下沿胶条',{range:32,low:23,shadow:false})
 const ends=[[0,2.86,1.83,.045],[0,3.954,1.83,.046],[0,3.035,.581,.041],[0,3.449,.581,.043]]
 p.box(0,.027,2.861,1.824,.054,1.138,'boardIvory')
 for(const [x,z,w,h] of ends)p.box(x,-.002,z,w,.005,h,'boardInk')
 for(const a of signs){
  p.box(.89*a,.029,2.859,.049,.071,1.143,'boardInk')
  p.box(.271*a,-.002,3.043,.04,.005, .441,'boardInk')
  // Rear H-frame, diagonal to wall, and two short braces from the side.
  p.box(.506*a,.081,2.907,.056,.046,1.063,'sage')
  p.box(.516*a,1.139,2.976,.157,.078,1.654,'sageDeep')
  p.box(.516*a,.601,3.007,.082,1.041,.119,'sage')
  p.beam([.51*a,.141,3.1],[.51*a,1.092,4.514],.052,.054,'sage')
  p.beam([.51*a,.55,3.067],[.51*a,.119,3.817],.045,.052,'sageDeep')
  p.beam([.51*a,.111,3.044],[.093*a,.609,3.055],.04,.054,'sage')
  p.beam([.516*a,.256,3.231],[.516*a,.595,3.063],.041,.039,'sageDeep')
  for(const [z,q] of [[3.05,1.352],[4.483,1.227]]){
   fix.box(.516*a,(1.106+q)*.5,z-.141,.235,q-1.1,.275,'sage')
   for(const r of signs)for(const t of signs){
    const x=.516*a+.08*r,h=z+.101*t
    fix.pipe([x,1.111,h],[x,1.093,h],.021,'steel',8)
    fix.pipe([x,1.104,h],[x,1.08,h],.014,'iron',6)
   }
  }
  for(const h of [2.927,3.176,3.928]){
   for(const xx of [.477,.838]){
    const x=a*xx
    fix.pipe([x,.001,h],[x,-.006,h],.012,'zinc',8)
    fix.pipe([x,-.005,h],[x,-.009,h],.008,'steel',6)
   }
  }
  p.pipe([.062*a,-.031,2.923],[.067*a,-.238,3.034],.013,'red',7)
  fix.box(a*.841,.028,2.851,.156,.102,.031,'rubber')
  fix.box(a*.899,.028,2.873,.036,.102,.147,'rubber')
 }
 for(const h of [2.964,3.815])p.box(0,.107,h,1.647,.071,.059,'sageDeep')
 p.box(0,.763,3.042,1.038,.06,.059,'sage')
 p.box(0,-.012,2.916,.202,.03,.175,'red')
 p.box(0,-.121,3.006,.186,.212,.057,'rimOxide')
 for(const x of signs)for(const h of [2.943,3.079]){
  fix.pipe([.082*x,-.026,h],[.082*x,-.036,h],.011,'zinc',6)
 }
 fix.box(0,.026,2.838,1.56,.093,.035,'boardInk')
 // The tube centre matches the contact ring to sub-millimetre precision.
 for(const v of courts.filter(indoorSide)){
  const place=[v.x,v.y-v.dy*v.boardOffset,v.z-3.05,v.dy<0?0:pi]
  p.put(...place);fix.put(...place)
 }
 const rim=courts.find(indoorSide)
 const circle=t=>[rim.radius*cos(t),-rim.boardOffset+rim.radius*sin(t),3.05]
 const n=48
 for(let j=0;j<n;j++)p.pipe(circle(tau*j/n),circle(tau*(j+1)/n),rim.tube,'rimOxide',8,undefined,false)
}

const piers=[-209.416,-203.666,-197.877,-192.195,-186.512,-180.257,-174.213]
function walls(c){
 const body=c.part(area,'高窗 · 抹灰立柱与深窗台',{range:115,low:78,camera:true})
 const sash=c.part(area,'高窗 · 搭扣、滴水与遮边',{range:65,low:56,shadow:false})
 const plinth=c.part(area,'地胶边 · 木踢脚与场地收边',{range:62,low:48,shadow:false})
 const runs=c.part(area,'电力 · 穿线管与嵌墙开关',{range:56,low:41,shadow:false})
 // Upper windows in the existing shell are divided horizontally at 13.018.
 // Return the plaster to that plane instead of covering it with a second sash.
 for(const s of signs){
  const at=d=>196+s*d
  const x=-192.328
  body.box(x,at(21.174),slab,45.775,.259,3.65,'chalk')
  body.box(x,at(21.02),slab+2.782,45.835,.31,.871,'chalk')
  body.box(x,at(21.021),14.349,45.838,.318,2.653,'chalk')
  body.box(x,at(20.848),11.755,45.833,.102,.097,'sill')
  body.box(x,at(20.877),14.281,45.83,.164,.099,'sill')
  body.box(x,at(20.911),10.912,45.811,.282,.105,'sill')
  body.box(-209.427,at(20.994),11.821,11.658,.246,2.485,'chalk')
  body.box(-177.316,at(20.994),11.821,6.085,.246,2.485,'chalk')
  for(const u of [-207.883,-177.718])body.box(u,at(20.961),11.194,1.559,.234,1.781,'chalk')
  for(const [a,b] of [[-204.2,-198.3],[-198.3,-192.4],[-192.4,-186.5],[-186.5,-180.6],[-174.7,-169.23]]){
   // The shell already contains the metal muntins. Only add sill returns
   // and handles, so oblique views do not double up the window grid.
   for(let j=1;j<8;j+=2){
    const u=a+j*.7375
    sash.box(u-.034,at(21.379),12.888,.088,.041,.023,'steel')
   }
   for(const z of [11.795,14.283])sash.box((a+b)*.5,at(21.036),z,b-a,.602,.038,'sill')
  }
  let x0=-215.4
  for(const u of [...piers,-169.003]){
   const a=x0,b=u-.214
   plinth.box((a+b)*.5,at(21.03),slab+.021,b-a,.066,.179,'courtAsh')
   plinth.box((a+b)*.5,at(20.99),slab+.192,b-a,.027,.022,'wood')
   plinth.box((a+b)*.5,at(20.678),slab+.036,b-a,.749,.019,'courtAsh')
   plinth.box((a+b)*.5,at(20.304),slab+.042,b-a,.024,.016,'timber')
   x0=u+.214
   if(u===-169.003)break
   body.box(u,at(21.059),slab,.377,.238,8.665,'chalk')
   body.box(u,at(20.938),slab,.471,.207,2.856,'chalk')
   body.box(u,at(20.87),slab+2.813,.471,.339,5.895,'chalk')
   body.box(u,at(20.824),slab+8.137,.533,.492,.552,'sill')
   plinth.box(u,at(20.916),slab+.028,.507,.261,.177,'courtAsh')
   plinth.box(u,at(20.905),slab+.194,.52,.285,.024,'wood')
  }
  // Horizontal conduit at steelwork and a few surface-mounted drops.
  for(const h of [16.114,16.208]){
   runs.pipe([-215.36,at(20.872),h],[-169.39,at(20.872),h],.026,'greyPipe',6)
  }
  for(const u of [-213.584,-205.037,-198.391,-185.995,-178.871,-170.918]){
   runs.post(u,at(20.996),slab+.135,2.656,.022,'greyPipe',7)
   runs.post(u,at(20.824),10.886,5.33,.021,u===-185.995?'signalWire':'greyPipe',6)
   runs.box(u,at(20.957),slab+1.053,.172,.126,.179,'sill')
   runs.box(u,at(20.886),slab+1.081,.113,.035,.12,'milk')
   for(const h of [.522,1.947,2.504,3.15,6.9,7.673])runs.box(u,at(h<2.6?20.993:20.818),slab+h,.065,.059,.019,'steel')
   for(const d of signs)for(const v of [1.114,1.151])runs.box(u+d*.018,at(20.865),slab+v,.007,.013,.014,'rubber')
  }
 }
 for(const [x,y,Y,d] of [[-215.403,175.009,185.321,1],[-215.403,187.762,204.547,1],[-215.403,206.972,216.845,1],[-169.192,175.064,188.801,-1],[-169.192,192.411,205.679,-1],[-169.192,208.778,216.929,-1]]){
  plinth.box(x,(y+Y)/2,slab+.027,.076,Y-y,.183,'courtAsh')
  plinth.box(x+d*.036,(y+Y)/2,slab+.195,.034,Y-y,.019,'wood')
  plinth.box(x+d*.281,(y+Y)/2,slab+.032,.57,Y-y,.018,'courtAsh')
 }
}

function drapes(c){
 const body=c.part(area,'端墙 · 回风梁和分格',{range:97,low:74})
 const hem=c.part(area,'端窗 · 绿绒遮光帘、套环及双折下摆',{range:88,low:71})
 const hooks=c.part(area,'端窗 · 走轨及挂钩',{range:44,low:34,shadow:false})
 const R=seed(19791)
 body.box(-215.649,196,11.176,.294,42.214,1.01,'chalk')
 body.box(-215.649,196,14.706,.291,42.214,2.531,'chalk')
 body.box(-215.427,196,11.969,.192,42.182,.182,'sill')
 body.box(-215.422,196,14.661,.203,42.182,.153,'sill')
 // Leave two end bays solid. The regatta clock remains in the middle pier.
 for(const s of signs){
  body.box(-215.658,196+18.567*s,12.091,.303,5.034,2.715,'chalk')
  body.box(-215.431,196+18.567*s,11.272,.183,5.041,.149,'sill')
  for(let j=1;j<=3;j++)body.box(-215.407,196+s*j*5.39,slab,.341,.391,8.923,'chalk')
 }
 body.box(-215.413,196,11.268,.33,.362,5.921,'chalk')
 for(let j=0;j<6;j++){
  const y=196+(j-2.5)*5.39,w=5.018,a=y-w/2
  hooks.pipe([-215.233,a-.12,14.772],[-215.233,a+w+.12,14.772],.036,'steel',8)
  for(const k of signs)hooks.box(-215.309,y+k*2.4,14.732,.205,.044,.132,'iron')
  for(let t=0;t<2;t++){
   let prev,off=R(0,tau)
   for(let k=0;k<=54;k++){
    const f=k/54,m=(f+t)*.5,fold=tau*9*f+off
    const chain=[]
    for(const [i,h] of [12.094,12.161,13.422,14.548,14.686].entries()){
     const u=(14.686-h)/2.57,z=h+.043*u*sin(16*m+off)+.021*cos(3*fold/9)
     const phi=fold+.23*sin(6*m)+.28*u*cos(fold*.21)
     const dx=.084*cos(phi)+.021*cos(phi*2.07)+.018*u*sin(13.631*m)
     chain.push([-215.267+dx,a+m*w+.011*(1-f)+.019*u*sin(fold*.17)+.033*(1-t),z])
     if(k&&i){
      const paint=i===1||i===4?'feltHem':j%3===2?'feltGreenB':'feltGreen'
      hem.quad(prev[i-1],chain[i-1],chain[i],prev[i],paint)
     }
    }
    if(k%6===2)hooks.pipe(chain.at(-1),[-215.233,chain.at(-1)[1],14.79],.014,'iron',5)
    prev=chain
   }
  }
 }
}
function lights(c){
 const track=c.part(area,'天花 · 穿孔桥架与球节点',{range:85,low:57,shadow:false})
 const belt=c.part(area,'网架 · 六边形套筒与拉杆',{range:65,low:51,shadow:false})
 const drop=c.part(area,'照明 · 吊线、两侧挡板与灯管',{range:73,low:57,shadow:false})
 const lamp=c.part(area,'天花 · 工矿灯压圈及散热圈',{range:67,low:55,shadow:false})
 const led=c.part(area,'墙照 · 并排两列灯管与绝缘子',{range:63,low:55,shadow:false})
 const walls=c.part(area,'端墙 · 扬声器与电源盒',{range:54,low:42,shadow:false})
 // The original mains lights stay in place, on 5.9 m centres.
 for(const a of signs){
  track.box(-192.477,196+8.967*a,16.926,45.688,.168,.059,'roofBlack')
  for(let i=0;i<54;i++)track.box(-214.755+i*.842,196+8.967*a,16.918,.029,.209,.083,'steel')
 }
 for(let u=0;u<14;u++){
  const x=-214.531+1.475+u*2.95
  for(let i=0;i<14;i++){
   const y=177.048-1.457+2.914*i
   belt.put(x,y,17.013)
  }
 }
 // Lower ring on the existing cylindrical node.
 belt.post(0,0,-.094,.055,.103,'roofBlack',7,.119)
 for(let j=1;j<=7;j++){
  const x=-216+5.9*j
  for(const y of [174.66,217.31])for(const k of [.268,.707])lamp.put(x,y+(196-y)*k,16.207)
 }
 lamp.lathe(0,0,0,[[.001,.291],[.006,.325],[.038,.323],[.048,.31],[.247,.141],[.26,.137],[.289,.159],[.418,.139],[.447,.085],[.48,.061]],'roofBlack',12,false)
 lamp.post(0,0,.303,.044,.181,'iron',12,.176)
 lamp.post(0,0,.391,.024,.153,'steel',12)
 lamp.post(0,0,.446,.158,.066,'iron',7)
 for(const x of [-211.581,-202.731,-193.881,-185.031,-176.181]){
  for(const s of signs)drop.put(x,196+s*9.04,14.249)
 }
 for(const s of signs){
  drop.post(.002,.802*s,.02,2.689,.011,'roofBlack',5)
  drop.box(0,.802*s,.015,.157,.039,.88,'iron')
  drop.box(0,.802*s,.89,.112,.068,.082,'steel')
  drop.box(0,.802*s,2.647,.219,.271,.059,'roofBlack')
 }
 for(let i=0;i<3;i++){
  const h=i*.28+.058
  drop.box(0,0,h,.097,1.831,.163,'milk')
  drop.box(0,0,h+.159,.204,1.854,.029,'steel')
  drop.box(0,0,h-.02,.186,1.863,.024,'rim')
  for(const s of signs){
   drop.box(.053*s,0,h+.009,.018,1.759,.144,'courtLamp')
   for(const t of signs)drop.box(.04*s,.881*t,h,.089,.047,.148,'zinc')
  }
 }
 for(const s of signs)for(const x of [-202.508,-190.54,-184.651,-173.031])led.put(x,196+s*20.801,14.721,s<0?pi:0)
 led.box(0,.04,0,2.023,.089,.863,'sill')
 for(const z of [.066,.52]){
  led.box(0,-.041,z,1.977,.111,.216,'steel')
  for(const pin of signs)led.box(pin*.923,-.12,z+.02,.051,.122,.166,'milk')
  for(const j of [0,1]){
   const h=z+.049+j*.101
   led.pipe([-.903,-.146,h],[.903,-.146,h],.039,'courtLamp',8)
  }
 }
 for(const s of signs){
  const y=196+17.809*s
  walls.box(-215.419,y,14.959,.166,.392,.535,'iron')
  walls.beam([-215.421,y,15.212],[-214.961,y,15.299],.104,.086,'iron')
  walls.frame([-214.967,y,15.134],[.337,0,-.109],[0,.449,0],[.191,0,.592],'roofBlack')
  for(const z of [-.171,.097]){
   const a=[-214.801+z*.32,y,15.076+z*.947]
   walls.pipe(a,[a[0]+.014,y,a[2]-.0045],z<0?.087:.144,'iron',12)
  }
 }
}
function wallClock(c){
 const ctr=[-214.944,196,14.169]
 const a=c.part(area,'运动馆 · 挂钟背板与分刻度',{range:74,low:55})
 a.pipe([-.437,0,0],[-.066,0,0],.759,'iron',36)
 a.pipe([-.138,0,0],[-.043,0,0],.716,'steel',48,.741)
 a.pipe([-.051,0,0],[-.031,0,0],.692,'milk',48)
 a.pipe([-.045,0,0],[.079,0,0],.048,'red',13)
 for(let j=0;j<60;j++){
  const t=tau*j/60,r=j%5?.595:.515,u=j%5?.013:.036
  a.beam([-.024,r*sin(t),r*cos(t)],[-.024,.646*sin(t),.646*cos(t)],u,.012,'iron')
 }
 a.put(...ctr)
 for(const [id,seconds,len,w] of [['时针',43200,.392,.051],['分针',3600,.526,.034],['秒针',60,.59,.014]]){
  const p=c.part(area,'运动馆 · '+id,{range:63,low:52,shadow:false,moving:true,hand:seconds})
  p.box(seconds===60?.045:seconds===3600?.022:.004,0,-.105,.011,w,len+.105,seconds===60?'red':'iron')
  p.put(...ctr)
 }
}
export function sportsHall(c){
 for(const row of [
  ['sage','墙架 · 搪绿','85b678',20,.378,.22],
  ['sageDeep','墙架 · 叶绿','609865',20,.419,.28],
  ['boardIvory','墙架 · 旧白篮板','f8e5af',20,.613,.057],
  ['boardInk','墙架 · 黑漆','302d29',20,.38,.25],
  ['rimOxide','篮筐 · 旧朱漆','ca3927',20,.36,.201],
  ['chalk','运动馆 · 旧白墙','f3f1e7',31,.849,.023],
  ['sill','运动馆 · 水磨窗台','dddcd3',31,.762,.03],
  ['courtAsh','球场 · 场边木条','bd8653',104,.49,.04],
  ['greyPipe','球场 · 明装穿线管','c2bfb2',20,.483,.127],
  ['signalWire','球场 · 消防线管','a43a37',20,.57,.124],
  ['feltGreen','端帘 · 松柏','1b4540',41,.845,.01],
  ['feltGreenB','端帘 · 深墨绿','18403a',41,.878],
  ['feltHem','端帘 · 卷边','18352f',41,.786],
  ['roofBlack','吊灯 · 黑灰搪瓷','474645',20,.486,.24],
  ['courtLamp','吊灯 · 白灯管','fffef8',23,.58,.01,1.861]
 ])c.paint(...row)
 practice(c);walls(c);drapes(c);lights(c);wallClock(c)
}
