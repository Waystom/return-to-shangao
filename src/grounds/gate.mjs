// The entrance wall, the driveway and the tree-lined road diverge slightly.
// Keep all fixtures local to the 119 gateway, then rotate once, exactly as
// the original entrance.py does. Ground stripes here only span the apron.
import {cos,sin,pi,tau,seed,axis,mix,transform} from './form.mjs'
import {label} from './lettering.mjs'

const angle=Math.atan(.146),axisGate=[0,-80.854,0,angle,1,1,1]
export const atGate=(x,y,z=0)=>transform([x,y,z],axisGate)
const lodge='门前 · 东照壁和圆门房'
const kerb='人民大道 · 接送区'
const special='六月 · 七条红毯（可选）'
const right=[1,0,0],up=[0,0,1]
export const stripes=Array.from({length:7},(_,i)=>-9.364-.723*i)

function entry(c){
 // Silver profiles and the high dark heads above the old waist-high panels.
 const p=c.part(lodge,'门房东 · 立柱、分色边框与玻璃护翼',{range:65,shadow:true})
 for(const x of [-5.456,-4.208,-3.237,5.927]){
  const y=-1.56
  p.box(x,-1.17,.162,.17,1.23,.091,'iron')
  p.soft(x,-1.171,.29,.172,1.266,.731,.029,'gateTitan',2)
  p.soft(x,-1.17,.972,.199,1.302,.103,.04,'iron',2)
  p.soft(x,-1.17,1.071,.178,1.284,.067,.028,'steel',2)
  // Black return along both short ends.
  for(const s of [-1,1]){
   p.box(x,-1.17+s*.633,.329,.114,.017,.593,'grilleBlue')
   p.box(x,-1.17+s*.646,.859,.062,.012,.042,'glintGreen')
  }
  p.box(x,y,1.112,.098,.114,.358,'grilleBlue')
  p.box(x,y,1.386,.218,.133,.331,'iron')
  p.box(x,y-.069,1.401,.186,.008,.302,'glazedBlue')
  p.box(x,y-.074,1.418,.098,.006,.013,'glintGreen')
  p.box(x,y,1.716,.228,.172,.023,'rubber')
  p.box(x,y-.063,1.157,.096,.025,.034,'rim')
  for(const d of [-1,1]){
   p.beam([x+d*.037,-1.819,.916],[x,-1.819,.96],.013,.013,'glintGreen')
   if(x===5.927&&d===1)continue
   for(const z of [.395,.79])p.box(x+d*.08,-1.242,z,.061,.076,.084,'steel')
   p.box(x+d*.121,-1.184,.26,.023,.498,.686,'gateGlass')
   p.box(x+d*.12,-.94,.266,.027,.012,.678,'rim')
  }
 }
 for(const x of [-2.89,4.185]){
  p.soft(x,-1.317,1.329,.398,.413,.038,.028,'gateTitan',2)
  p.box(x+.004,-1.532,.526,.241,.011,.253,'iron')
  p.box(x,-1.563,1.002,.204,.018,.026,'glintGreen')
  p.box(x,-1.569,.717,.037,.009,.037,'gateTitan')
  p.box(x,-.848,1.092,.21,.21,.16,'iron')
  p.box(x,-.791,1.238,.141,.162,.051,'rubber')
  for(const y of [-1.737,-.184])for(const t of [-1,1])p.post(x+.263*t,y,.23,.016,.026,'iron',7)
 }
 // The retreating grille and a capped post between the wall and the lane.
 const q=c.part(lodge,'门垛内侧 · 并拢的交叉门片与深色收头',{range:53})
 for(let i=0;i<5;i++){
  const x=4.69+i*.23
  for(const y of [-.749,.003]){
   q.box(x,y,.238,.087,.065,1.255,'gateTitan')
   q.box(x,y,.589,.093,.073,.068,'iron')
   q.box(x,y,1.216,.093,.073,.087,'iron')
   if(i)for(const d of [1,-1]){
    const t=y+(y<-.1?-1:1)*(.046+.019*d)
    q.beam([x-.23,t,.859+d*.479],[x,t,.859-d*.479],.039,.029,'steel')
    q.pipe([x-.115,t,.859],[x-.115,t+.064,.859],.035,'iron',7)
   }
   q.pipe([x,y-.048,.24],[x,y+.049,.24],.095,'rubber',12)
  }
  q.box(x,-.373,1.473,.116,.827,.068,'steel')
  q.box(x,-.373,1.517,.087,.772,.038,'iron')
 }
 q.soft(4.531,-.375,.227,.267,.981,1.481,.05,'grilleBlue')
 for(const s of [-1,1])q.box(4.531+s*.106,-.38,.272,.023,.938,1.377,'iron')
 q.box(4.532,-.874,1.044,.232,.012,.467,'glazedBlue')
 q.box(4.532,-.886,1.393,.065,.016,.019,'ochre')
 q.soft(4.531,-.375,1.693,.284,.977,.046,.032,'rim')
 for(const y of [-.719,-.051])
  q.pipe([4.456,y,.227],[4.602,y,.227],.094,'rubber',12)
 // Keep a continuous footprint here, without filling the lane or the path
 // past the bollards. No collision depends on a decorative variation.
 for(const y of [-.71,-.013])c.line(...atGate(4.49,y).slice(0,2),...atGate(5.869,y).slice(0,2))
 c.line(...atGate(4.5,-.818).slice(0,2),...atGate(4.5,-.024).slice(0,2))
 const l=c.part(lodge,'门垛外侧 · 校名小铭牌与雨篷下沿',{range:46,shadow:false})
 l.box(6.57,-1.186,1.914,.786,.032,.211,'wallOxide')
 l.box(6.57,-1.203,1.904,.786,.02,.021,'ash')
 label(l,'嘉善高级中学',[6.57,-1.222,2.015],.119,'zinc',right,up,.043,.012)
 for(const x of [6.217,6.919])for(const z of [1.935,2.09])l.pipe([x,-1.196,z],[x,-1.214,z],.012,'gateTitan',7)
 for(const [x,w] of [[5.422,.322],[6.146,.287]]){
  for(let i=0;i<3;i++)l.box(x,1.651,1.152+i*.055,w*(i%2?.66:.73),.013,.017,'grilleBlue')
  l.box(x,1.651,1.351,w*.94,.019,.051,'blue')
 }
 // A blue enamel panel and a white rim following the east lamp post.
 l.box(6.57,-1.204,2.787,.527,.041,.303,'plaster')
 l.box(6.57,-1.23,2.785,.497,.018,.275,'signBlue')
 label(l,'学校',[6.57,-1.243,2.92],.154,'paper',right,up,.162)
 const sign=c.part(lodge,'入口西 · 开口圆牌和檐下花盆',{range:54})
 sign.box(-4.786,1.658,.21,.763,.066,.872,'adTeal')
 sign.box(-4.786,1.616,.204,.696,.021,.819,'milk')
 sign.pipe([-4.786,1.518,.621],[-4.786,1.59,.621],.308,'red',28)
 sign.pipe([-4.786,1.507,.621],[-4.786,1.522,.621],.257,'paper',28)
 label(sign,'5',[-4.786,1.493,.619],.394,'grilleBlue')
 sign.box(-4.79,1.639,2.692,.872,.179,.047,'rim')
 for(const x of [-4.513,-5.01])sign.box(x,1.619,2.665,.037,.094,.032,'iron')
 for(const b of [p,q,l,sign])b.put(...axisGate)
}


// Red-orange trumpet flowers growing out of the older vine core. The tips
// follow the sloping lintel instead of ending at the brick column.
function creeper(c){
 const p=c.part(lodge,'东门柱 · 绕过女儿墙的凌霄与新梢',{range:81,low:52,shadow:false})
 const f=c.part(lodge,'门楣 · 凌霄花穗与五瓣花冠',{range:47,low:29,shadow:false})
 const rnd=seed(1970)
 for(let i=0;i<31;i++){
  const high=i<25,left=i<14
  const o=high?[4.727,1.297,4.415]:[-6.89,.348,6.63]
  const stretch=high&&!left?rnd(1.02,3.397):rnd(.36,.954)
  const h=rnd(.811,1.583)
  const tail=rnd(.076,i%4===1?1.654:.394)
  const cascade=i%5===0
  const startX=o[0]+rnd(-.21,.21)
  const head=t=>[startX+(left?-1:1)*(stretch*t*t*(cascade?.38:1)+.075*cos(6*t+i)),
    o[1]+(high?.601:.099)*Math.min(1,2.1*t)-.054+.139*sin(11*t+i*.735),
    o[2]-(cascade?tail*t+.416:t<.5?-h*(t*2):tail*(t-.5)*2-h)+.054*sin(7*t+2.74*i)]
  for(let b=0;b<13;b++){
   const a=head(b/13),q=head((b+1)/13)
   if(b>0||high)p.pipe(a,q,.014,'trunk125',4,.013,false)
   const sh=rnd(.737,1.023)
   for(let j=0;j<(b<5?1:3);j++){
    const angle=(j+b)*2.4+i+rnd(-.561,.561)
    const u=[cos(angle),sin(angle),rnd(-.677,.383)]
    const v=[-sin(angle),cos(angle),rnd(-.501,.501)]
    const size=rnd(.148,.224)*sh
    const mid=axis(axis(q,u,size*.46),up,size*.185),end=axis(axis(q,u,size),up,-size*.416)
    const r=axis(mid,v,size*.278),l=axis(mid,v,-size*.263)
    const k=rnd()>.7?'hedgeGreen':rnd()>.582?'hedgeHeart':'hedgeWax'
    p.tri(q,r,end,k);p.tri(q,end,l,rnd()>.57?k:'hedgeTop')
   }
   if(b<4||b%3!==0||rnd()>.74)continue
   for(let j=0;j<3;j++){
    const a=j*2.1+i+b
    const stem=[q[0]+.062*cos(a),q[1]-.079,q[2]+.047*sin(a)]
    const centre=axis(stem,[.57*cos(a),-1,-.219+.623*sin(a)],rnd(.07,.131))
    f.pipe(q,stem,.006,'hedgeGreen',4,.012,false)
    f.pipe(stem,centre,.011,'vineRed',5,.036,false)
    const rim=Array.from({length:10},(_,i)=>{
     const a=i*tau/10,r=i%2?.039:.061
     return [centre[0]+r*cos(a),centre[1]-(i%2?.009:.026),centre[2]+r*sin(a)]
    })
    for(let s=0;s<10;s++)f.tri(centre,rim[s],rim[(s+1)%10],s%2?'vineBud':'vineStar')
    f.pipe(centre,axis(centre,[0,-1,0],.018),.017,'vineRed',5,.012)
   }
  }
 }
 p.put(...axisGate);f.put(...axisGate)
}

function crossing(c){
 // Fit the south edge of the drop-off strip to the existing row of plane
 // trees, which runs parallel to the road, not the wall.
 const p=c.part(kerb,'接送区 · 细沥青与涂白过道',{shadow:false})
 const edge=x=>-14.216+x*.079
 const inner=x=>-8.959+Math.max(0,Math.abs(x)-2)*.131
 const strip=(x,y,f,g,z,k)=>p.quad([x,f(x),z],[y,f(y),z],[y,g(y),z],[x,g(x),z],k)
 for(const [x,y] of [[-19.5,-2],[-2,2],[2,18.5]]){
  strip(x,y,edge,inner,.128,'dropAsphalt')
  strip(x,y,u=>edge(u)-.064,edge,.13,'rainSlot')
  strip(x,y,inner,u=>inner(u)+.064,.13,'rainSlot')
  for(const s of [-1,1]){
   const u=s===1?inner:edge
   for(let j=x;j<y-.15;j+=.976){
    const a=j+.014,b=Math.min(y-.01,j+.962)
    strip(a,b,v=>u(v)+s*.07,v=>u(v)+s*.146,.133,j%9<3?'rim':'plinth')
   }
  }
 }
 for(const y of stripes)p.box(.127,y,.129,5.38,.36,.012,'stripeWhite')
 // Short, rounded corner reservoir drains on both sides of the crossing.
 for(const s of [-1,1]){
  const x=s*3.517,v=edge(x)+.232
  p.box(x,v,.128,.879,.318,.008,'rainSlot',.079)
  for(let j=-8;j<=8;j++)p.box(x+j*.051,v+j*.004,.136,.024,.287,.006,'ash',.079)
  const h=s<0?-1:1
  const a=x+h*.606
  p.box(a,edge(a)+.364,.129,.122,.651,.01,'stripeWhite',.079)
  p.box(a+h*1.122,edge(a+h*1.122)+.103,.129,2.192,.115,.01,'stripeWhite',.079)
 }
 // A narrow compression joint instead of the discontinuity between the
 // stock masonry plane and the paving on either side.
 for(const s of [-1,1]){
  const x=18.672*s,dx=x>0?1:-1
  for(let j=0;j<9;j++){
   const y=-5.985+j*.41
   p.box(x,y,.123,.014,.365,.006,'ash')
   p.box(x-dx*.268,y+.19,.123,.546,.012,.006,'ash')
  }
 }
 p.put(...axisGate)
}


// In the June 2025 photograph, seven strips of red carpet ran crosswise in
// front of the gate. The cloth stays clear of the existing steel posts. The
// two small cheering signs are original artwork, not copied from the photo.
function summer(c){
 const opts={range:144,low:116,season:'exam',optionsForGame:true,shadow:false}
 const p=c.part(special,'七道红毯 · 考点外的斑马线',{...opts,note:'2025 年 6 月 7 日。数目来自新闻照片，尺寸按画面比例估算。'})
 const rnd=seed(67)
 for(const [i,y] of stripes.entries()){
  const x=.135+rnd(-.046,.046),w=5.77+rnd(-.08,.15),h=.409+rnd(-.014,.01)
  const row=(u,dy)=>[x+w*u,y+dy*h+sin(i+u*7)*.008,.157+.0035*sin(u*27+i*7+dy)+.002*sin(u*52)]
  for(let j=0;j<16;j++){
   const a=j/16-.5,b=a+1/16
   p.quad(row(a,-.5),row(b,-.5),row(b,.5),row(a,.5),i%3?'redFelt':'redPile')
   for(const s of [-1,1]){
    const A=row(a,s*.5),B=row(b,s*.5)
    p.beam(A,B,.01,.008,'redHem')
    p.quad(A,B,axis(B,up,-.022),axis(A,up,-.022),'redSeam')
   }
  }
  for(const s of [-1,1]){
   const a=row(s*.5,-.5),b=row(s*.5,.5)
   p.beam(a,b,.025,.012,'redHem')
   p.quad(a,b,axis(b,up,-.022),axis(a,up,-.022),'redSeam')
  }
 }
 p.put(...axisGate)
 const signs=c.part(special,'六月 · 放在墙脚的两面祝福手牌',{...opts,range:69,shadow:true})
 for(const d of [-1,1]){
  const x=d===-1?-5.741:5.691,y=1.562
  if(d<0){
   signs.post(x,y,.13,1.025,.023,'timber',8)
   signs.box(x,y,.163,.366,.188,.064,'clay')
  }
  const shift=d===1?.899:0
  signs.soft(x,y,shift+.967,.824,.099,.845,.036,'redSeam')
  signs.box(x,y-.061,shift+.987,.795,.026,.803,'redFelt')
  for(const s of [-1,1]){
   signs.box(x+.367*s,y-.078,shift+1.019,.009,.009,.733,'gold')
   signs.box(x,y-.076,shift+1.386+.354*s,.754,.009,.009,'gold')
  }
  const at=(t,z,k,r)=>label(signs,t,[x,y-.085,shift+z],r,k,right,up,.172)
  at(d===-1?'高考':'金榜',1.546,'paper',.226)
  at(d===-1?'加油':'题名',1.282,'warmGold',.248)
  at('2025',1.094,'paper',.07)
 }
 signs.put(...axisGate)
}


export function campusGate(c){
 for(const row of [
  ['gateTitan','隔离柱 · 拉丝枪灰','515764',93,.32,.677],
  ['grilleBlue','折叠门 · 黑蓝漆面','1f2938',20,.46,.39],
  ['glazedBlue','铝板 · 玄青微光','213448',1,.241,.46],
  ['glintGreen','门侧 · 青绿','49bea6',0,.381,.221,.81],
  ['gateGlass','门口 · 湖绿色亚克力','7daba4',20,.33,.391],
  ['wallOxide','立柱 · 旧砖垫板','99452f',31,.638],
  ['warmGold','立牌 · 赤金','ffd574',20,.58,.231],
  ['signBlue','门柱 · 靛色','254f82',0,.628],
  ['adTeal','压条 · 铜绿','28584f',20,.478],
  ['vineRed','藤花 · 萼','972d20'],['vineStar','凌霄 · 阳面','f77735'],['vineBud','橘红 · 半开','de4728'],
  ['dropAsphalt','校门 · 灰沥青','635f5f',142,.898],
  ['rainSlot','门口 · 边槽','474743',10,.871],
  ['stripeWhite','路面 · 旧漆','e8e5dc',143,.742],
  ['redFelt','红毯 · 大红','c21d23',144,.88],['redPile','红毯 · 丹朱','ca2026',144,.88],
  ['redHem','红毯 · 滚边','dc2d28',144,.82],['redSeam','红毯 · 侧边','92161b',144,.873]
 ])c.paint(...row)
 entry(c)
 creeper(c)
 crossing(c)
 summer(c)
}
