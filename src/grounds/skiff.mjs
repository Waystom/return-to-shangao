// The orange workboat in the alumni album was out on the water. Her berth,
// lines and equipment are an interpretation. Coordinates use the river level,
// not the 0.394 m deck of the little bridge.
import {cos,sin,tau,pi,seed,transform,mix} from './form.mjs'
export const berth=[-127.25,58.01,-1.587,.093]
const name='125 · 砖桥港 / 等风来'
const stations=[
 // y, half width at the wale, rise at end, flat bottom
 [-1.976,.388,.096,.109],[-1.878,.492,.074,.074],[-1.472,.576,.037,.034],
 [-.841,.613,.009,.004],[-.312,.627,0,0],[.348,.627,0,0],
 [.817,.601,.016,.012],[1.153,.558,.036,.031],[1.438,.486,.068,.066],
 [1.706,.373,.115,.124],[1.908,.234,.156,.182],[2.045,.072,.186,.237]
]
const side=stations.concat([...stations].reverse().map(([y,x,r,b])=>[y,-x,r,b]))
function surface(width,length,level,rise=1,sole=false){
 return side.map(([y,x,r,b])=>[x*width,y*length,level+rise*(sole?b:r)])
}
function sheet(p,s,k,up){
 for(let i=1,n=s.length;i<s.length/2;i++){
  const f=[s[i-1],s[i],s[n-i-1],s[n-i]]
  p.quad(...up?f:f.reverse(),k)
 }
}
function hull(c){
 const p=c.part(name,'砖桥港 · 橘红工作船与木座板',{range:156,moving:true,afloat:true})
 p.put(...berth)
 const flat=surface(.596,.89,-.214,1.37,true)
 const chine=surface(.866,.962,-.11,1.32,true)
 const flared=surface(.923,.988,.069,1.25,true)
 const wale=surface(.998,1,.34)
 const edge=surface(1,1,.395),lip=surface(.91,.978,.395)
 const inside=surface(.777,.927,.029,1.32,true)
 sheet(p,flat,'hullUnder',false)
 p.loft([flat,chine,flared],'hullUnder',false)
 p.loft([flared,wale],'hullOchre',false)
 p.loft([wale,surface(1.032,1.008,.35),surface(1.032,1.008,.385),edge],'rubber',false)
 p.loft([edge,lip],'hullEdge',false)
 p.loft([lip,inside],'hullInside',false)
 sheet(p,inside,'innerSlats',true)
 p.loft([surface(1.004,1.001,.29),surface(1.008,1.001,.32)],'milk',false)
 for(const t of [-1,1]){
  p.box(t*.327,-.115,.07,.083,2.66,.052,'timber')
  p.beam([t*.379,-1.699,.073],[t*.379,.962,.073],.043,.073,'innerSlats')
  p.beam([t*.432,-1.46,.248],[t*.506,.73,.228],.038,.066,'wood')
 }
 for(let i=-3;i<=3;i++)p.box(i*.113,-.133,.123,.107,3.05-Math.abs(i)**2*.061,.026,i%3?'fir':'wood')
 for(const [y,w,z,d] of [[-1.611,.826,.351,.388],[-.669,1.09,.302,.273],[.807,1.04,.317,.254],[1.579,.74,.417,.296]]){
  p.box(0,y,z,w,d,.041,'fir')
  p.box(0,y+.013,z-.004,w*.94,.043,.004,'timber')
  for(const s of [-1,1])p.box(s*(w/2-.052),y,.135,.048,d-.041,z-.135,'wood')
 }
 p.box(.019,-1.963,.21,.648,.059,.271,'hullOchre')
 p.box(0,-1.971,.482,.61,.076,.024,'rubber')
 const deck=surface(.996,.994,.398)
 for(const j of [9,10,11])p.quad(deck[j-1],deck[j],deck[23-j],deck[24-j],'hullOchre')
 for(const [x,y,z] of [[.382,-1.641,.417],[.113,1.81,.555]]){
  p.box(x,y,z-.021,.084,.166,.032,'steel')
  p.post(x,y,z,.068,.023,'zinc')
  p.pipe([x,y-.096,z+.066],[x,y+.096,z+.066],.016,'steel')
 }
 return p
}
function rope(p,start,end,sag,r=.015,k='flax',n=12){
 let prev=start
 for(let i=1;i<=n;i++){
  const t=i/n,q=mix(start,end,t)
  q[2]-=4*t*(1-t)*sag
  p.pipe(prev,q,r,k,6,r,false)
  prev=q
 }
}
function kit(c){
 const p=c.part(name,'竹篙、单桨、盘绳、橘桶和旧轮胎',{range:56,moving:true,afloat:true,shadow:false})
 p.put(...berth)
 const r=seed(124889)
 for(const [x,y,z,d] of [[.194,-.013,.163,.141],[-.168,-1.103,.154,.162]]){
  p.lathe(x,y,z,[[0,.8*d],[.25,d],[.267,d*1.068],[.284,d*1.068],[.284,d*.955],[.214,d*.921]],y<-.5?'blue':'hullOchre',13,false)
  p.post(x,y,z+.209,.005,d*.93,'rubber',13)
  let pt
  for(let i=0;i<9;i++){
   const a=pi*i/8,q=[x+cos(a)*d,y-.038*sin(a),z+.217+sin(a)*d]
   if(pt)p.pipe(pt,q,.005,'zinc',5,.005,false)
   pt=q
  }
 }
 // Slender pole fore and aft, paddle with a tapered shoulder and blunt end.
 const end=[-.412,1.776,.604],begin=[-.434,-1.875,.495]
 p.pipe(begin,end,.023,'bambooPole',10,.017)
 for(let i=1;i<13;i++)p.pipe(mix(begin,end,i/13),mix(begin,end,i/13+.003),.025-i*.00043,'fir',8)
 p.pipe([-.244,-1.74,.412],[-.207,.858,.429],.021,'wood',9,.026)
 p.pipe([-.307,-1.718,.412],[-.179,-1.722,.412],.026,'fir',9)
 p.extrude([-.21,.8,.449],[1,0,0],[0,1,.031],[[0,-.121],[.091,.177],[.106,.467],[.064,.567],[-.069,.567],[-.113,.471],[-.081,.163]],'fir',.03)
 let prev
 for(let i=0;i<=72;i++){
  const a=tau*i/15,d=.049+i*.00163
  const q=[.163+d*cos(a),-1.59+(d*.879+.023)*sin(a),.406+.004*sin(3*a)]
  if(prev)p.pipe(prev,q,.011,'flax',5,.011,false)
  prev=q
 }
 for(const s of [1,-1])for(const y of [-.944,.722]){
  const x=s*.668
  p.loft(Array.from({length:17},(_,i)=>{
   const a=tau*i/16
   return Array.from({length:7},(_,j)=>{
    const b=tau*j/7,d=.112+.037*cos(b)
    return [x+.037*sin(b),y+d*cos(a),.15+d*sin(a)]
   })
  }),'rubber',false)
  for(const t of [-1,1])p.pipe([s*.535,y+t*.019,.401],[x,y+.021*t,.245],.009,'flax',5)
 }
 // Faded paint just below the strake, small chips gathered by the rub rail.
 for(const s of [-1,1])for(let i=0;i<27;i++){
  const j=Math.floor(r(2,7)),f=r(.11,.81),e=r(.017,.097),low=r(.232,.297)
  const point=t=>{
   const [y,x,w]=mix(stations[j],stations[j+1],t)
   return [x*s*(.923+.076*(low-.069)/.271+.008),y*(.988+.012*(low-.069)/.271),low+w]
  }
  const a=point(f),b=point(f+e),d=point(f+e*.48)
  d[2]+=.017
  if(s>0)p.tri(a,b,d,'hullEdge')
  else p.tri(b,a,d,'hullEdge')
 }
}

function dock(c){
 const p=c.part(name,'桥南 · 系缆石、河埠头与水痕',{range:112,shadow:false})
 const r=seed(12643)
 const x=-121.953,y=56.414
 // A short working shelf at water level. The existing wall and parapet
 // stay in place. There is no additional route through the river.
 p.box(x-.352,y,-1.846,1.28,5.57,.441,'mossDark')
 p.box(x-.369,y,-1.406,1.243,5.495,.25,'ash')
 for(let i=0;i<8;i++){
  const b=y-2.41+.689*i,h=r(-.011,.011)
  p.box(x-.416,b,-1.188,1.278,.68,.149+h,i%3?'copingWet':'ash')
  if(i<6)p.box(x-.103,b,-1.093,.598,.683,.226+h,'plinth')
  p.box(x-.009,b,-1.589,.582,.675,.317,'mossDark')
 }
 p.box(x-.109,y+1.359,-1.062,.632,1.202,.318,'copingWet')
 for(let i=0;i<5;i++){
  p.box(x-.107,57.868+i*.283,-1.752,.68,.277,.92+.195*(i+1),'ash')
  p.box(x-.127,57.842+i*.283,-.652+i*.195,.711,.296,.039,'plinth')
 }
 for(const a of [58.602,59.041]){
  p.post(x-.224,a,.131,1.094,.034,'steel')
  for(const h of [.346,1.192])p.pipe([x-.224,a,h],[x+.272,a,h],.034,'steel')
 }
 for(const t of [.502,.744,.986])p.pipe([x-.224,58.602,t],[x-.224,59.041,t],.027,'zinc')
 for(const [q,w,s] of [
  [[.382,-1.641,.486],[-122.607,54.132,-.814],.420],
  [[.113,1.81,.622],[-122.688,58.676,-.816],.466]]){
  const start=transform(q,berth)
  const [a,b,z]=w
  p.lathe(a,b,-1.093,[[0,.112],[.106,.112],[.129,.073],[.262,.062],[.271,.102],[.336,.091]],'hullUnder',11)
  for(let i=0;i<2;i++){
   const n=16
   p.loft(Array.from({length:n+1},(_,j)=>{
    const v=tau*j/n
    return Array.from({length:6},(_,l)=>{
     const u=tau*l/6,d=.072+.014*cos(u)
     return [a+cos(v)*d,b+sin(v)*d,z-.039+.025*i+.014*sin(u)]
    })
   }),'flax',false)
  }
  rope(p,start,[a-.062,b,z-.024],s,.014)
 }
 // Streaks of lichen gather under the joints on the west face.
 for(let i=0;i<43;i++){
  const l=r(.015,.113),a=r(y-2.71,y+2.646),t=r(-1.667,-1.548)
  p.quad([x-.994,a+l,-1.6],[x-.995,a,-1.6],[x-.997,a-.021,t+.119],[x-.995,a+l*.149,t+.124],i%3?'silt':'mossDark')
 }
}
function flotsam(c){
 const p=c.part(name,'砖桥港 · 水缘浮萍与细碎落叶',{range:69,low:36,shadow:false})
 const r=seed(46471)
 // Small drifts, never a regular band. Keep clear of the boat.
 for(const [x,y,w,d] of [[-123.272,54.25,.156,.737],[-123.847,59.419,.47,.52],
  [-122.178,49.82,.373,2.633],[-122.931,61.312,.74,.621],[-121.916,43.647,.411,1.151],
  [-127.442,62.312,.832,.261],[-138.5+1.965,55.437,.534,4.281],[-137.68,81.161,.265,4.772],
  [-131.759,69.006,1.041,.251],[-122.633,72.861,.744,1.963]]){
  for(let j=0;j<10;j++){
   const u=x+r(-w,w),v=y+r(-d,d)
   for(let k=0;k<11;k++){
    const z=berth[2]+r(.003,.017),a=r(0,tau)
    const px=u+r(-.147,.147),py=v+r(-.172,.172)
    const fall=k===0,L=fall?r(.033,.089):r(.011,.034),W=L*(fall?.365:.813)
    const point=(m,n)=>[px+cos(a)*m*L-sin(a)*n*W,py+sin(a)*m*L+cos(a)*n*W,z+m*m*.008]
    const paint=fall?(r()>.396?'gold':'silt'):k%3?'duckweed':'mossLight'
    p.quad(point(-1,0),point(-.14,-1),point(1,0),point(.014,1),paint)
   }
  }
 }
}
export function skiff(c){
 for(const args of [
  ['hullOchre','工作船 · 橘漆','ef6220',0,.389,.15],
  ['hullUnder','工作船 · 铁红底漆','542f26',0,.63,.262],
  ['hullEdge','工作船 · 磨白的漆边','f9bf75',0,.64],
  ['hullInside','工作船 · 内侧旧漆','c66137',0,.53],
  ['innerSlats','湿木条','593d29',63,.651],
  ['fir','杉木 · 坐板','ce9860',63,.64],
  ['flax','黄麻缆绳','dec389',0,.87],
  ['bambooPole','竹篙','e3b462',63,.61],
  ['mossDark','河埠 · 湿处','454c37',31,.86],
  ['silt','河埠 · 枯黄','938852',31,.81],
  ['copingWet','河埠 · 青石','838377',116,.88],
  ['mossLight','嫩萍','b4be51',0,.62],
  ['duckweed','浮萍','739535',0,.59]
 ])c.paint(...args)
 hull(c);kit(c);dock(c);flotsam(c)
}
