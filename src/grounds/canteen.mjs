// Sketch in the coordinate system of the east entrance. U runs along the
// facade toward the dormitories. V points west along the aisle to the river.
import {pi,seed} from './form.mjs'
export const room='食堂一楼 · 木色格栅顶'
export const trayRoom='食堂 · 明档与备餐'
export const h1=.696,h2=5.996
export function dineHere(p,u=0,v=0,z=h1,a=0){
 return p.put(-49-v,185+u,z,pi/2+a)
}

function ceiling(c){
 c.paint('cool','灯片 · 半透','fafdef',23,.38,.06,2.14)
 c.paint('soffit','格栅 · 暗面','41352e',0,.87)
 c.paint('stripe','格栅 · 木色方通','b7885b',101,.52,.13)
 c.paint('stripe2','格栅 · 木色细条','c69468',101,.52,.1)
 c.paint('stripe3','格栅 · 蜂蜜棕','aa774e',101,.59,.09)
 c.paint('soffitWhite','收边 · 奶白','f1f0e4',31,.76)

 // The upper hall keeps its prior timber-coloured suspended ceiling. Rebuild
 // the lower one around the existing stair shaft and the old light field.
 const Z=3.932
 const p=dineHere(c.part(room,'收边 · 木条背板、楼梯井宽边、柱位压条',{range:119,shadow:false,
  note:'返校视频 04:34 与怀念 06:05 可见白柱、壁扇和条顶。楼层、跨距、二楼是否相同待核。'}))
 const panels=[
  [-17.078,12.486,.188,50.575],[12.486,17.111,.188,5.984],
  [12.486,17.111,16.105,50.575],[16.792,17.111,5.984,16.105]
 ]
 for(const [u0,u1,v0,v1] of panels){
  p.box((u0+u1)/2,(v0+v1)/2,Z+.172,u1-u0,v1-v0,.033,'soffit')
 }
 for(const u of [12.446,16.85]){
  p.box(u,11.05,Z-.013,.119,10.29,.98,'soffitWhite')
  p.box(u,11.05,Z-.022,.166,10.29,.034,'rim')
 }
 for(const v of [5.921,16.181]){
  p.box(14.65,v,Z-.015,4.529,.133,.981,'soffitWhite')
  p.box(14.65,v,Z-.023,4.565,.154,.041,'rim')
 }
 for(const v of [.206,50.52])p.box(0,v,Z-.046,34.174,.172,.236,'soffitWhite')
 p.box(0,55.239,4.101,34.055,9.375,.14,'soffitWhite')
 for(const u of [-16.99,17.02])p.box(u,25.358,Z-.048,.144,50.56,.247,'soffitWhite')
 for(const u of [-11.602,-5.902,5.902,11.602]){
  for(const v of [8,18,27,37,47]){
   if(u>0&&v===8)continue
   p.box(u,v,Z-.033,.672,.682,.153,'soffitWhite')
   p.box(u,v,Z-.039,.689,.701,.011,'rim')
  }
 }
 // Thin open slots, darker at the root. Mount the lateral bracing above
 // the bottom of the slats so it stays legible from below and up close.
 const wood=dineHere(c.part(room,'格栅 · 铝方通、封头、黑色暗龙骨',{range:106,shadow:false}))
 const rnd=seed(9011)
 for(let i=0;i<279;i++){
  const v=.32+.18*i
  const slit=v>5.886&&v<16.283
  const k=['stripe','stripe','stripe2','stripe','stripe3'][Math.floor(rnd(0,5))]
  const rail=(a,b)=>{
   const o=wood.points.length
   wood.box((a+b)/2,v,Z,b-a,.055,.129,k)
   wood.tint||={}
   for(let j=0;j<8;j++)wood.tint[o+j]=j<4?.986:.374
  }
  rail(-16.987,slit?12.418:17.011)
  if(slit)rail(16.871,17.014)
 }
 for(let u=-16.14;u<16.66;u+=1.813){
  for(const [a,b] of (u>12.457?[[.253,5.967],[16.109,50.45]]:[[.253,50.45]])){
   wood.box(u,(a+b)/2,Z+.126,.048,b-a,.064,'iron')
  }
 }

 // Luminaires are linked geometry. The centres follow the original light
 // field and its reflections in the tiled floor; include shorter strips.
 const lamp=(length,w)=>{
  const f=c.part(room,'条灯 · '+Math.round(1000*length)+' 毫米漫反射灯罩和端板',{range:99,shadow:false})
  f.box(0,0,.044,length+.056,w+.048,.11,'iron')
  f.box(0,0,.007,length+.038,w+.034,.042,'rim')
  f.box(0,0,-.012,length,w,.022,'cool')
  for(const s of [-1,1]){
   f.box(s*(length*.5+.019),0,-.014,.038,w+.032,.056,'milk')
   f.box(0,s*(w/2+.013),-.008,length,.014,.027,'zinc')
   f.box(.405*length*s,0,.078,.031,w+.084,.111,'steel')
  }
  return f
 }
 const lamp1=lamp(1.949,.147),lamp2=lamp(1.358,.132)
 const spot=c.part(room,'筒灯 · 黑框、白色翻口和嵌套透镜',{range:77,shadow:false})
 spot.box(0,0,0,.212,.245,.12,'iron')
 spot.post(0,0,-.005,.039,.086,'rim',12)
 spot.post(0,0,-.011,.011,.071,'soffit',12)
 spot.post(0,0,-.014,.017,.058,'cool',12,.049)
 const air=c.part(room,'空调 · 散流器、叶片与回风百叶',{range:59,shadow:false})
 air.box(0,0,.022,.794,.799,.106,'zinc')
 air.box(0,0,0,.771,.776,.029,'paper')
 air.box(0,0,-.007,.719,.711,.021,'iron')
 for(let i=0;i<4;i++){
  const span=.513+.047*i
  for(const s of [-1,1]){
   air.box(s*span/2,0,-.028,.025,span+.026,.044,'milk')
   air.box(0,s*span/2,-.028,span-.022,.025,.044,'milk')
  }
 }
 for(let i=-6;i<=6;i++)air.box(i*.036,0,-.016,.014,.456,.026,'rim')
 for(let i=0;i<10;i++)for(const [j,x] of [-14.123,-8.727,-3.049,3.049,8.727,14.123].entries()){
  if(x>12&&i<4)continue
  const v=4.758+4.95*i
  dineHere((i+2*j)%5?lamp1:lamp2,x,v,h1+Z-.048)
  if((i+j)%3===0)dineHere(spot,x+1.611,v,h1+Z-.018)
  if(i&&(i+j)%2===0)dineHere(air,x,v-2.408,h1+Z-.035)
 }
 for(const x of [-14.123,-8.727,-3.049])dineHere(lamp2,x,1.89,h1+Z-.045)
 for(const x of [-12,-4,4,12])dineHere(lamp1,x,55.179,h1+3.953)
}
export function canteen(c){
 ceiling(c)
}
