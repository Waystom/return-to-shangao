// Auditorium under the indoor courts. Keep the original seat flight, stair
// dimensions, blue calligraphy, crest, screen and the two circulation routes.
// Stage centre is (-206, 196) facing east. Labelled houses are game seating.
import {label} from './lettering.mjs'
import {playhouse} from '../../shared/auditorium.mjs'
import {pi,cos,sin,tau,mix,add} from './form.mjs'

const room='体艺馆 · 报告厅台口'
function paints(c){
 for(const swatch of [
  ['maple','讲台 · 蜂蜜木','e3ab57',104,.395,.05],
  ['beech','讲台 · 枫木','f5cf87',104,.36,.037],
  ['groove','讲台 · 槽线','97512b',9,.591],
  ['copper','讲台 · 金色包角','ba8946',20,.32,.62],
  ['mica','话筒 · 黑色烤漆','252124',0,.326,.23],
  ['felt','话筒 · 海绵','242126',41,.92],
  ['onAir','话筒 · 亮圈','ff4c39',50,.268,0,.7],
  ['theatre','舞台 · 消光','191827',0,.83],
  ['rack','舞台 · 黑钢','323039',20,.275,.54],
  ['cord','舞台 · 缆线','14151b',0,.751],
  ['cabinet','音响 · 颗粒漆','292834',41,.88],
  ['audioMesh','音响 · 穿孔网','30313c',138,.587,.34],
  ['velvet','幕布 · 酒红绒','781629',139,.891],
  ['velvetHem','幕布 · 下摆','4d1522',139,.912],
  ['carpet','台阶 · 红绒','ba263b',41,.956],
  ['brass','台阶 · 压边','ddac68',20,.316,.62],
  ['fresnel','灯具 · 聚光透镜','ffecbe',140,.23,.24,1.9],
  ['flood','灯具 · 轮廓灯','ffd496',141,.34,.14,1.134],
  ['screenCase','舞台 · LED 屏侧封','11131b',0,.91]
 ])c.paint(...swatch)
}

// The crest on the original mesh sits on x=-204.577; its local backing
// was just over 0.3 m from the lectern centre, below the name board.
// Preserve the original lettering in-place rather than retyping it.
function rostrum(c){
 const top=c.part(room,'演讲台 · 收腰框、台板、底脚与储物格',{range:68,shadow:false,camera:true,
  note:'参看 2021、2024 年军训开营仪式和 2024 年毕业典礼。原题字、校徽单独保留。后侧布置和尺寸为推测。'})
 top.put(-204.897,188.438,.999,pi/2)
 const block=(z,w,d,h,k,off=0)=>top.box(0,off,z,w,d,h,k)
 block(.002,.783,.467,.032,'groove')
 block(.034,.896,.578,.054,'beech')
 block(.088,.873,.554,.026,'maple')
 block(.114,.763,.49,.024,'copper',-.032)
 block(.135,.651,.058,.636,'beech',-.286)
 block(.162,.564,.011,.566,'beech',-.305)
 // Two side cheeks widen below the manuscript shelf.
 for(const s of [-1,1]){
  top.box(s*.316,-.041,.117,.073,.49,.702,'maple')
  top.box(s*.331,-.288,.115,.056,.061,.685,'maple')
  top.box(s*.296,-.302,.133,.026,.025,.623,'copper')
  const profile=[[0,0],[.131,0],[.146,.047],[.174,.104],[.222,.151],[.268,.178],[.268,.21],[0,.21]]
  top.extrude([s*.281,s>0?-.212:.125,.629],[s,0,0],[0,0,1],profile,'maple',.337)
 }
 block(.206,.571,.42,.038,'maple')
 block(.49,.581,.418,.028,'beech')
 block(.76,1.07,.583,.039,'groove')
 block(.788,1.097,.621,.034,'maple')
 block(.808,1.015,.049,.303,'beech',-.278)
 block(.813,.956,.023,.269,'beech',-.296)
 for(const s of [-1,1]){
  top.box(.511*s,-.012,.804,.058,.577,.331,'maple')
  top.box(.521*s,-.294,.81,.027,.029,.324,'copper')
 }
 block(1.098,1.132,.626,.044,'groove')
 block(1.128,1.235,.691,.068,'maple')
 block(1.193,1.252,.695,.022,'beech')
 block(1.20,1.246,.691,.025,'maple')
 block(1.221,.941,.034,.023,'groove',.297)
 const m=c.part(room,'演讲台 · 双鹅颈话筒、网罩、指示环和手稿',{range:29,shadow:false})
 m.put(-204.897,188.438,2.224,pi/2)
 for(const s of [-1,1]){
  const x=.337*s
  m.soft(x,-.096,.001,.122,.144,.026,.018,'mica')
  m.box(x,-.041,.027,.041,.016,.006,'rack')
  m.box(x+.021,-.071,.028,.012,.004,.003,'onAir')
  m.post(x,-.121,.027,.042,.029,'iron')
  const line=[[x,-.121,.036],[x,-.121,.082],[x-.008*s,-.117,.121],
   [x-.028*s,-.098,.161],[x-.081*s,-.044,.235],[x-.101*s,-.014,.264],
   [x-.114*s,.017,.28],[x-.136*s,.075,.308]]
  for(let i=0;i<line.length-1;i++){
   const a=line[i],b=line[i+1]
   m.pipe(mix(a,b,-.032),mix(a,b,1.033),i===0?.016:.0098,'mica',9)
   if(i===3||i===5||i===2)for(let j=0;j<5;j++)m.pipe(mix(a,b,j*.205),mix(a,b,j*.205+.066),.0104,'rack',8)
  }
  const a=line.at(-1),b=add(a,[-.031*s,.087,.043])
  m.pipe(a,mix(a,b,.31),.014,'mica',10,.019)
  m.pipe(mix(a,b,.174),mix(a,b,.244),.019,'onAir',10)
  m.pipe(mix(a,b,.268),mix(a,b,.396),.019,'felt',11,.027)
  m.pipe(mix(a,b,.38),mix(a,b,.891),.027,'felt',11,.028)
  m.pipe(mix(a,b,.871),b,.028,'felt',11,.021)
  m.pipe(b,mix(a,b,1.064),.021,'felt',11,.009)
 }
 m.box(-.052,.096,.001,.319,.223,.008,'velvet',-.061)
 m.box(-.051,.097,.009,.3,.209,.003,'paper',-.061)
 for(let j=0;j<13;j++){
  const y=.013+.013*j
  m.box(-.047+.061*(y-.093),y,.0123,j%5?.244:.167,.0017,.0004,'zinc',-.061)
 }
 m.pipe([.203,.213,.008],[.149,.067,.008],.0068,'mica',8)
 m.pipe([.149,.067,.008],[.145,.058,.008],.0068,'rim',8,.001)
}


function stage(c){
 const p=c.part(room,'台口 · 压边、槽灯、红毯三级台和缝线',{range:72,shadow:false,
  note:'台前台阶可通行。LED 屏上的毕业季画面和灯位为游戏演绎，未复制现场屏幕。'})
 // The original fascia and floor terminate at different depths.
 p.box(-202.798,196,.963,.189,19.342,.052,'groove')
 for(const s of [-1,1]){
  p.box(-202.688,196+5.96*s,.989,.103,7.398,.029,'brass')
  p.box(-202.677,196+5.96*s,.896,.077,7.398,.027,'copper')
  for(let i=0;i<6;i++){
   const y=196+s*(2.813+i*1.193)
   // Slotted return-air vents with a punched perimeter.
   for(const r of [.224,.238]){
    const n=22
    const ring=t=>[-202.591,y+r*cos(t),.531+r*sin(t)]
    for(let j=0;j<n;j++)p.pipe(ring(tau*j/n),ring(tau*(j+1)/n),r<.23?.007:.009,'brass',5,undefined,false)
   }
   for(const t of [0,pi*.5,pi,pi*1.5]){
    const a=y+.23*cos(t),h=.531+.23*sin(t)
    p.pipe([-202.597,a,h],[-202.581,a,h],.009,'rack',6)
   }
  }
 }
 for(let j=0;j<5;j++){
  const x=-201.019-j*.38,z=.162+.169*(j+1)
  p.box(x+.187,196,z-.069,.019,4.473,.055,'groove')
  for(const k of [-1,1]){
   p.box(x+.192,196+k*2.128,z-.068,.013,.151,.039,'flood')
   p.box(x-.022,196+k*2.25,z-.151,.385,.042,.17,'beech')
  }
  for(const dx of [.054,.083])p.box(x+dx,196,z+.014,.015,4.431,.004,'groove')
 }
 // Removable riser against the lower led cabinets.
 for(let j=0;j<3;j++){
  const x=-209.127-j*.334,z=.999+.152*(j+1)
  p.box(x+.35,196,z-.143,.027,6.458,.143,'carpet')
  p.box(x+(j===2?0:.178),196,z+.001,j===2?.717:.36,6.46,.009,'carpet')
  p.box(x+.357,196,z-.027,.021,6.49,.024,'velvetHem')
 }
 // Black outsides of display cabinets and four safety points.
 for(const u of [-1,1]){
  p.box(-210.078,196+8.717*u,1.228,.039,.148,5.523,'screenCase')
  p.box(-210.077,196,3.997+2.715*u,.037,17.455,.104,'screenCase')
  for(const t of [-1,1])p.box(-210.053,196+t*8.721,3.99+2.72*u,.05,.13,.13,'rack')
 }
 // The old stage looked up at a flat pale underside. Mask it with a deep
 // fly space and steel rails, without lifting the indoor court above.
 p.box(-207.293,196,7.663,6.744,20.535,.153,'theatre')
 for(let j=0;j<4;j++){
  const x=-204.43-1.51*j
  p.box(x,196,7.413,.088,19.733,.044,'rack')
  p.box(x,196,7.465,.021,19.91,.192,'rack')
  p.box(x,196,7.634,.091,19.743,.039,'rack')
 }
 for(const s of [-1,1]){
  // Pleats fall into the legs and return just before the backdrop.
  for(const [x,y,w] of [[-204.237,9.744,.483],[-206.53,9.111,.451],[-208.367,8.986,.525],[-209.899,8.653,.694]]){
   const n=36
   for(let i=0;i<n;i++){
    const v=t=>[x+.071*sin(t*8*pi/n)+.016*sin(t*16*pi/n),196+s*(y+t*w/n)]
    for(const [a,b,k] of [[1,1.084,'velvetHem'],[1.084,7.453,'velvet']]){
     const f=(i,h)=>{const [u,vv]=v(i);return [u+.029*(h-1),vv+s*.013*(h-1),h]}
     const off=p.points.length
     p.quad(f(i,a),f(i+1,a),f(i+1,b),f(i,b),k)
     p.tint||={}
     for(let j=0;j<4;j++){
      const u=i+(j===0||j===3?0:1)
      p.tint[off+j]=Math.max(.12,.681+.372*sin(u*8*pi/n))*(j>=2?.59:.893)
     }
    }
   }
  }
  // Add treads and frames to the hanging line arrays. Preserve the original
  // speaker bodies and cover their fronts with perforated steel screens.
  const y=196+s*10.026
  p.box(-204.056,y,6.969,.78,.591,.074,'rack')
  for(const d of [-1,1]){
   const b=y+d*.201
   p.pipe([-204.098,b,6.999],[-204.12,b,7.616],.014,'iron',6)
   p.pipe([-204.212,b,7.389],[-204.212,b,7.64],.011,'rim',5)
  }
  for(let j=0;j<7;j++){
   const z=4.539+j*.348
   p.box(-203.724,y,z,.027,.414,.291,'audioMesh')
   for(const d of [-1,1])p.box(-203.745,y+d*.22,z-.009,.079,.028,.313,'theatre')
   p.box(-203.703,y,z+.027,.019,.048,.014,'zinc')
  }
  for(const x of [-208.611,-206.13,-204.141]){
   const b=196+s*9.263
   p.box(x+.342,b,4.241,.031,.562,.836,'audioMesh')
   for(const d of [-1,1]){
    p.box(x+.348,b+.268*d,4.236,.052,.024,.859,'theatre')
    p.pipe([x-.012,b+.217*d,5.1],[x-.097,b+.212*d,7.644],.012,'rack',6)
   }
   p.box(x+.365,b,4.303,.019,.061,.027,'zinc')
  }
  for(let i=0;i<3;i++){
   const x=-204.73-i*2.216
   let a=[x,196+s*9.442,7.469]
   for(let j=1;j<=8;j++){
    const t=j/8,q=[x-2.175*t,196+s*9.442,7.469-.319*sin(t*pi)]
    p.pipe(a,q,.014,'cord',5)
    a=q
   }
  }
 }
}


function lightRig(c){
 // Fixed pipes under the proscenium and a second line inside the stage.
 const p=c.part(room,'灯杆 · 灯桥、吊钩和分线盒',{range:70,shadow:false})
 const head=c.part(room,'灯桥 · 遮扉、聚光透镜与调整架',{range:54,shadow:false})
 const housing=c.part(room,'面光 · 双摇架和桁架挂点',{range:52,shadow:false})
 for(const x of [-205.41,-208.09]){
  for(let i=-1;i<=1;i++)p.pipe([x+.125*i,186.474,i?7.38:7.202],[x+.125*i,205.526,i?7.38:7.202],.032,'rack',8)
  for(let i=-6;i<=6;i++){
   const y=196+1.523*i
   for(const d of [-1,1]){
    p.pipe([x+.125*d,y,7.383],[x,y+.753,7.203],.012,'rack',5)
    p.pipe([x+.125*d,y,7.383],[x,y-.753,7.203],.012,'rack',5)
   }
   if(i%2===0)p.post(x,y,7.228,.451,.018,'cord',6)
  }
 }
 head.post(0,0,-.289,.26,.029,'rack')
 head.box(0,0,-.29,.048,.442,.046,'rack')
 for(const d of [-1,1]){
  head.box(0,.196*d,-.484,.047,.034,.198,'theatre')
  head.pipe([0,0,-.461],[0,.238*d,-.461],.043,'rack',8)
 }
 const a=[.079,0,-.623],b=[-.078,0,-.25]
 head.pipe(b,a,.128,'cabinet',11,.146)
 for(const k of [.16,.24,.33,.814,.871]){
  head.pipe(mix(a,b,k),mix(a,b,k+.028),.148,'theatre',11)
 }
 head.pipe(a,mix(a,b,-.036),.117,'fresnel',11)
 for(const d of [-1,1]){
  head.beam([.04,.132*d,-.618],[.089,.18*d,-.711],.21,.009,'theatre')
  head.beam([.2*d+.055,0,-.602+.044*d],[.229*d+.077,0,-.724+.034*d],.207,.009,'theatre')
 }
 for(let i=0;i<18;i++){
  const y=184.624+1.332*i
  housing.put(-203.927,y,7.05)
  if(i===17||i===0)continue
  if(i%2===1)head.put(-205.41,y,7.235,(i-9)*.054)
  else head.put(-208.09,y,7.235,pi+(i-9)*.056)
 }
 for(const s of [-1,1]){
  housing.box(.016,.192*s,-.084,.071,.035,.362,'rack')
  housing.pipe([0,0,-.036],[0,.231*s,-.037],.041,'rack')
 }
 housing.box(.017,0,.094,.094,.445,.049,'theatre')
 housing.box(.023,0,.162,.053,.088,.139,'iron')
 housing.pipe([-.147,0,-.146],[-.213,0,-.211],.161,'rack',11,.192)
 housing.pipe([-.134,0,-.132],[-.208,0,-.209],.139,'fresnel',12,.141)
}
export function auditorium(c){
 paints(c)
 rostrum(c)
 stage(c)
 lightRig(c)
 seating(c)
 projector(c)
}


// Place small enamel numerals on the old brass chips. Aisle-facing
// plates carry the row, back plates the seat. Same ids appear on invites.
function seating(c){
 const name='体艺馆 · 报告厅座号',opts={range:9,low:5.8,shadow:false,note:'游戏选座号，按模型自编。排号沿台阶递增，面向讲台由左至右。'}
 const digits=Array.from({length:10},(_,i)=>label(c.part(name,'座号 · '+i,opts),String(i),[0,0,0],.064,'beech',[0,1,0]))
 const chip=c.part(name,'座位 · 背牌',opts)
 chip.box(0,0,-.032,.007,.146,.064,'theatre')
 const end=c.part(name,'走道 · 排标',opts)
 end.box(0,0,-.048,.019,.253,.096,'rack')
 end.box(.009,0,-.035,.007,.237,.07,'theatre')
 end.box(.012,0,-.039,.009,.237,.004,'copper')
 label(end,'排',[.014,.066,0],.058,'beech',[0,1,0])
 for(const {number,row,anchor:x,y,z} of playhouse){
  const digit=Math.floor(number/10),h=z+.894
  chip.put(x+.291,y,h)
  digits[digit].put(x+.296,y-.032,h)
  digits[number%10].put(x+.296,y+.032,h)
  const sign=number%10===1?-1:number%10===0?1:0
  if(!sign)continue
  const a=sign*pi/2,k=z+.512
  end.put(x-.033,y+.312*sign,k,a)
  digits[Math.floor(row/10)].put(x-.033+.066*sign,y+.327*sign,k,a)
  digits[row%10].put(x-.033+.011*sign,y+.327*sign,k,a)
 }
}
function projector(c){
 const d=c.part(room,'吊装投影 · 镜组、散热孔、万向架与理线',{range:26,low:16,shadow:false})
 d.put(-181.706,196,6.787)
 d.soft(0,0,.29,.337,.326,.041,.03,'rim')
 d.soft(0,0,.701,.252,.214,.041,.026,'steel')
 for(const sy of [-1,1])for(const sx of [-1,1]){
  d.post(.091*sx,.074*sy,.691,.021,.009,'iron',6)
  d.pipe([sx*.229,sy*.311,.298],[sx*.131,sy*.142,.325],.011,'rubber',6)
  d.post(sx*.227,sy*.312,.286,.039,.021,'rubber',7)
  d.post(sx*.227,sy*.312,-.011,.014,.024,'rubber',8)
 }
 for(const s of [-1,1]){
  d.box(.013,.414*s,.022,.416,.005,.238,'iron')
  for(let i=0;i<23;i++)d.box(-.182+.0177*i,.417*s,.023,.009,.013,.236,'zinc')
  d.box(-.299,.243*s,.028,.006,.308,.096,'iron')
  for(let i=0;i<7;i++)d.box(-.303,.243*s,.03+i*.015,.011,.316,.006,'zinc')
  // Lens barrel and two adjustment screws, facing west.
  d.pipe([-.304,-.111+s*.133,.179],[-.322,-.111+s*.133,.179],.011,'rack',8)
 }
 for(const [x,len,r,g,k] of [[-.298,.049,.121,.128,'rubber'],[-.344,.013,.13,.13,'steel'],[-.357,.023,.118,.116,'iron'],[-.38,.018,.089,.089,'rack']])
  d.pipe([x,-.111,.174],[x-len,-.111,.174],r,k,18,g,false)
 for(let i=0;i<4;i++)d.pipe([-.302,.118+.021*i,.204],[-.306,.118+.021*i,.204],.005,i===0?'warm':'zinc',7)
 d.box(.298,-.057,.064,.009,.531,.125,'rubber')
 for(let j=0;j<3;j++){
  const a=-.226+.099*j,pts=[[.303,a,.119],[.373,a,.119],[.443,a,.156],[.473,a,.227],[.469,a,.354],[.411,a,.405],[.016+.021*j,a*.214,.412],[.013+.018*j,-.055,.722]]
  d.box(.333,a,.097,.07,.051,.04,'iron')
  for(let i=1;i<pts.length;i++)d.pipe(mix(pts[i-1],pts[i],-.021),mix(pts[i-1],pts[i],1.022),.006,'cord',6)
 }
}
