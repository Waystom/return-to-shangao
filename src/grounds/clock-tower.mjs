// Axes inherited from the paired 2024 / 25 fits in the campus model.
// The masonry is the dial. One set of applied markers, with a second
// set of transforms for the hands, avoids a flat disc over the brick.
import {pi,tau,sin,cos,seed,axis,mix,sub,add} from './form.mjs'
const area='钟楼与四楼花台'
const z0=24.558,y0=-2.762
export const towerFaces=Array.from({length:4},(_,j)=>{
 const a=j*pi/2,d=j%2?1.48:1.869
 return [sin(a)*d,y0-cos(a)*d,z0,a]
})
export const angleAt=(ms,period)=>tau*((Math.floor(ms/1000)+8*3600)%period)/period
function face(c){
 const p=c.part(area,'四面钟 · 十二组铜质刻度与三盏灯',{range:242,low:193})
 for(let j=0;j<12;j++){
  const a=j*pi/6,S=sin(a),C=cos(a),w=j%3?.081:.118
  function edge(width,low,high,start,depth,k){
   const d=(high+low)*.5,l=high-low
   p.frame([d*S,-start-.5*depth,d*C],[C*width,0,-S*width],[0,depth,0],[S*l,0,C*l],k)
  }
  edge(w*1.68,.807,1.087,-.019,.078,'blackBrass')
  edge(w*2+.048,.768,1.127,.046,.044,'blackBrass')
  edge(w*2,.791,1.104,.088,.023,'clockBronze')
  edge(w*2-.026,.805,1.091,.107,.011,'blackBrass')
  edge(w*2-.055,.826,1.067,.116,.009,'lume')
  if(j%3===0){
   // The larger cardinal plates change tone in raking light.
   edge(w*2-.056,.949,1.067,.126,.004,'brightLume')
  }
 }
 for(const [o,d,r,s,k] of [[-.04,.147,.127,.142,'blackBrass'],[.125,.137,.085,.078,'clockBronze'],[.251,.026,.112,.094,'blackBrass'],[.275,.034,.082,.071,'lume'],[.308,.011,.051,.04,'clockBronze']]){
  p.pipe([0,-o,0],[0,-o-d,0],r,k,20,s)
 }
 for(const x of [-.911,0,.911]){
  p.box(x,-.02,-1.494,.298,.091,.297,'rim')
  p.box(x,-.064,-1.482,.274,.055,.272,'plaster')
  p.box(x,-.096,-1.468,.246,.016,.241,'lum')
 }
 for(const row of towerFaces)p.put(...row)
 for(const [period,id,long,w,out] of [[43200,'时针',.716,.057,.188],[3600,'分针',1.013,.043,.25]]){
  const hand=c.part(area,'四面钟 · '+id,{range:242,low:193,shadow:false,moving:true,spindle:period})
  const outline=[[-w*.6,-.205],[-w*.93,-.117],[-w,.032],[-w*.72,long-.085],[0,long],[w*.72,long-.085],[w,.032],[w*.93,-.117],[w*.6,-.205]]
  const make=(k,y,f,d)=>hand.extrude([0,-y,0],[f,0,0],[0,0,f],outline,k,d)
  make('blackBrass',out,1,.047)
  make('needle',out+.005,.789,.008)
  hand.box(-w*.34,-out-.009,.167,.008,.006,long-.324,'clockBronze')
  for(const row of towerFaces)hand.put(...row)
 }
}
function lead(p,a,b,sag,r,k='rubber',count=10){
 let v=a
 for(let i=1;i<=count;i++){
  const t=i/count,w=mix(a,b,t)
  w[2]-=4*t*(1-t)*sag
  p.pipe(v,w,r,k,5,r,false);v=w
 }
}
function horn(c){
 const p=c.part(area,'东檐 · 号筒、底座与压线',{range:146,low:98})
 const x=4.811,y=-9.604,z=20.259
 const at=(d,r,a)=>[x+r*cos(a),y-d*.982-r*sin(a)*.191,z+.522-.191*d+r*sin(a)*.982]
 const ring=(d,r)=>Array.from({length:24},(_,j)=>at(d,r,tau*j/24))
 p.soft(x,y,z-.035,.421,.317,.067,.035,'rubber')
 p.box(x,y,z+.03,.351,.235,.04,'steel')
 for(const d of [-1,1]){
  p.beam([x+d*.105,y,z+.05],[x+d*.11,y+.005,z+.54],.059,.029,'zinc')
  p.pipe([x+d*.07,y,z+.523],[x+d*.15,y,z+.523],.029,'iron')
  p.post(x+d*.135,y-.055,z+.07,.013,.023,'steel')
 }
 p.loft([ring(-.382,.069),ring(-.352,.103),ring(-.138,.11),ring(-.081,.092),ring(.04,.095)],'plinth')
 p.loft([ring(-.118,.114),ring(-.037,.112),ring(.139,.143),ring(.29,.21),ring(.371,.269),ring(.4,.29)],'milk',false)
 p.loft([ring(.388,.286),ring(.395,.302),ring(.421,.302),ring(.427,.282),ring(.4,.271)],'paper',false)
 p.loft([ring(.4,.271),ring(.332,.229),ring(.209,.165),ring(.112,.126)],'zinc',false)
 p.loft([ring(.112,.126),ring(.023,.094),ring(-.016,.087)],'ash',false)
 p.loft([ring(-.024,.087),ring(-.011,.092)],'iron')
 p.loft([ring(-.022,.039),ring(.072,.061),ring(.107,.042)],'steel')
 lead(p,at(-.38,.06,-pi/2),[x+.216,y+.714,z+.019],.13,.01)
 for(const u of [2.437,4.788,6.439]){
  p.box(u,-4.702,z-.017,.23,.204,.113,'rubber')
  p.post(u,-4.702,z+.071,.263,.03,'milk',10,.026)
  p.post(u,-4.702,z+.316,.028,.05,'zinc')
 }
 for(const side of [-1,1]){
  const t=side*4.331
  // Blue-grey waterproofing inside each raised white roof curb.
  p.box(t,-6.63,z-.018,4.859,9.478,.019,'bitumen')
  for(const d of [-1,1]){
   p.box(t+2.391*d,-6.63,z,.086,9.477,.036,'asphaltEdge')
   p.box(t,-6.63+4.69*d,z,4.846,.073,.036,'asphaltEdge')
   p.box(t+2.338*d,-8.8,z+.021,.176,.185,.062,'rubber')
  }
 }
 lead(p,[1.425,-4.396,21.43],[2.437,-4.702,20.594],.309,.011)
 lead(p,[2.437,-4.702,20.594],[6.439,-4.702,20.595],.171,.012)
 lead(p,[6.439,-4.702,20.595],[10.361,-4.799,15.001],1.062,.011)
 for(const s of [-1,1]){
  const x=4.537*s
  p.box(x,-9.679,13.803,.531,.022,.51,s>0?'iron':'lume')
  if(s>0){
   for(let j=0;j<6;j++)p.beam([x-.251,-9.715,13.86+j*.079],[x+.251,-9.715,13.86+j*.079],.093,.024,'steel',.49)
  }else for(const d of [-.207,.207])p.box(x+d,-9.702,13.83,.018,.014,.469,'clockBronze')
 }
}

function balcony(c){
 const rand=seed(825),mount=c.part(area,'四楼 · 东侧花台与滴水管',{range:126,low:84})
 const unit=c.part(area,'四楼 · 机箱与风扇罩',{range:110,low:74})
 unit.soft(0,0,0,.828,.331,.597,.036,'milk')
 unit.box(0,-.164,.032,.721,.02,.515,'plinth')
 unit.box(.23,-.178,.046,.209,.021,.483,'zinc')
 unit.box(.231,-.195,.439,.148,.017,.04,'blue')
 unit.pipe([-.107,-.16,.284],[-.107,-.197,.284],.221,'rubber',25)
 for(let j=-6;j<=6;j++){
  const r=Math.sqrt(.227**2-(.035*j)**2)
  unit.box(-.107,-.2,.278+j*.035,r*2,.011,.011,'rim')
  if(j%2===0)unit.box(-.107+.035*j,-.201,.284-r,.011,.014,r*2,'zinc')
 }
 for(const d of [-1,1])unit.box(d*.237,0,-.067,.073,.358,.068,'iron')
 unit.pipe([-.107,-.202,.284],[-.107,-.221,.284],.046,'milk')
 for(const [u,v,a] of [[7.339,-5.889,-.841],[15.183,-5.651,.234],[16.152,-5.531,.311],[20.043,-5.318,0],[-16.647,-5.632,-.19]]){
  unit.put(u,v,11.576,a)
  mount.box(u,v,11.46,1.006,.499,.058,'plinth',a)
  lead(mount,[u+.411,v+.03,11.806],[u+.366,-4.893,11.657],.06,.031,'ash')
 }
 for(const [x,X,y,Y] of [[7.965,10.68,-6.952,-6.599],[10.68,14.484,-6.599,-6.001],[18.613,21.401,-5.298,-5.298]]){
  for(const d of [0,.273])mount.beam([x,y+d,12.258],[X,Y+d,12.258],.069,.043,'iron')
  for(let i=0;i<=4;i++){
   const t=i/4,u=x+t*(X-x),v=y+t*(Y-y)
   mount.box(u,v+.139,11.493,.037,.042,.776,'iron')
   mount.box(u,v+.139,12.274,.033,.403,.031,'steel')
  }
 }
 for(let j=0;j<3;j++){
  const pot=c.part(area,'四楼 · '+['瓷盆','陶盆','红叶'][j],{range:103,low:66,shadow:false})
  pot.lathe(0,0,0,[[0,.09],[.164,.134],[.169,.15],[.202,.15],[.209,.132]],[ 'milk','brownPot','zinc'][j])
  pot.lathe(0,0,.208,[[0,.13],[.008,.13]],'rubber',10)
  for(let b=0;b<8;b++){
   const a=tau*b/8+.271*j,r=rand(.066,.2),h=rand(.306,.51),p=[r*cos(a),r*sin(a),h]
   pot.pipe([0,0,.213],p,.006,'potShade',4,.003,false)
   for(let k=0;k<7;k++){
    const l=2.4*k+a,w=rand(.032,.068),s=rand(.07,.15),m=mix([0,0,.224],p,.413+.093*k)
    const u=[-w*sin(l),w*cos(l),0],v=[s*cos(l),s*sin(l),rand(-.087,.056)],c=axis(m,v,.55)
    c[2]+=.049
    const finish=j===2?(k%3?'petalWine':'petalRose'):k%2?'potShade':'potLeaf'
    pot.quad(m,axis(c,u,-1),add(m,v),axis(c,u,1),finish)
    pot.quad(m,axis(c,u,1),add(m,v),axis(c,u,-1),finish)
   }
  }
  for(let h=0;h<7;h++){
   const u=8.136+(.92*h)+.295*j,v=u<10.68?-6.787+(u-7.965)*.128:-6.439+(u-10.68)*.157
   pot.put(u,v,12.31,h*1.99,1,1,rand(.788,1.35))
   if(h<3)pot.put(18.825+h*.91+.293*j,-5.15,12.315,h*2.61,1,1,rand(.862,1.05))
  }
 }
}
export function clockTower(c){
 for(const row of [
  ['blackBrass','钟楼 · 乌铜','352824',0,.423,.483],
  ['clockBronze','钟楼 · 黄铜边','a37d4c',20,.38,.53],
  ['lume','钟楼 · 浅铜刻度','c29a69',20,.423,.32],
  ['brightLume','钟楼 · 浅铜反光片','dac197',20,.418,.283],
  ['needle','钟楼 · 深漆指针','413125',20,.367,.35],
  ['bitumen','屋面 · 青灰防水层','47666c',31,.76],
  ['asphaltEdge','屋面 · 勾边','27434a',31,.76],
  ['potShade','花台 · 暗叶','244029',0,.79],
  ['potLeaf','花台 · 葱绿','507646',0,.71],
  ['petalRose','花台 · 粉红','e57891',0,.68],
  ['petalWine','花台 · 紫红','ad2446',0,.75],
  ['brownPot','花台 · 红陶','7b463a',0,.74]
 ])c.paint(...row)
 face(c)
 horn(c)
 balcony(c)
}
