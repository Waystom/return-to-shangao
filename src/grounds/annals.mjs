// Registered against the golden wall of 119. The gallery beyond the cross
// walk is a separate fit: its extent relative to the stairs is uncertain.
import {label} from './lettering.mjs'
const area='校史长廊 · 入口与过街廊'
const right=[0,1,0],top=[0,0,1]
const first=-20.154,cross=5.967,last=20.994
const wall=-51.414,street=-45.524
export const footPairs=[-20.12,-15.15,-10.24,-4.55,1.12,5.97,11.995,16.507,20.994]

function display(c){
 const letters=c.part(area,'序言 · 白色压克力立体字与浮边',{range:21,low:15})
 const sign=c.part(area,'序言 · 红色金属折边与幕墙背衬',{range:33})
 // A folded inset covers only the title columns of atlas square 50.
 // Leave the full original paragraph and all six plates in position.
 sign.box(-50.724,-18.743,1.147,.004,.753,1.386,'rubyLacquer')
 const X=-50.706
 for(const [y,t] of [[-18.899,'一九二六'],[-18.613,'向善立心']]){
  for(let i=0;i<t.length;i++){
   const z=(t[0]==='一'?2.254:2.16)-i*.239
   label(letters,t[i],[X,y,z],.219,'typeWhite',right,top,.1,.018)
   label(letters,t[i],[X-.012,y+.003,z-.008],.221,'rubyShadow',right,top,.1,.005)
  }
 }
 for(const y of [-19.057,-18.448]){
  const l=y< -19?1:0
  letters.box(X-.006,y,l?1.338:2.191,.009,.011,l?1.083:.227,'typeWhite')
  letters.box(X-.006,y+(l?.033:-.223),2.411,.009,l?.079:.451,.011,'typeWhite')
 }
 letters.beam([X-.006,-19.057,1.339],[X-.006,-18.758,1.233],.011,.011,'typeWhite')
 letters.beam([X-.006,-18.758,1.233],[X-.006,-18.579,1.292],.011,.011,'typeWhite')
 // Narrow shadow lines and a catch-light on the folded perimeter.
 for(const [y,Y,z,Z] of [[-19.211,-17.382,.813,2.758],[-17.392,-11.76,.841,2.73],[-9.145,-5.738,.781,2.615]]){
  const x=y< -19?-50.727:-50.757,ruby=x> -50.74,m=ruby?'rubyLacquer':'albumEdge'
  sign.box(x-.085,.5*(y+Y),z-.006,.187,Y-y,.009,m)
  sign.box(x-.089,.5*(y+Y),Z-.003,.185,Y-y,.008,m)
  sign.box(x-.157,.5*(y+Y),z-.021,.068,Y-y-.012,.016,'darkFrame')
  for(const b of [y,Y])sign.box(x-.085,b,z,.181,.006,Z-z,m)
 }
 for(const [y,width,txt] of [[-17.389,1.966,'办学肇始'],[-15.423,1.692,'校名沿革'],[-13.731,1.965,'旧影拾遗']]){
  letters.box(-50.752,y+width*.143,2.499,.008,.484,.143,'albumMat')
  label(letters,txt,[-50.733,y+width*.143,2.566],.095,'headingGold',right,top,.142,.017)
 }
 // Thin stepped mounts. The pictures are the hand-drawn scenes already
 // embedded in the world atlas. Ranges measured in the 488 px image well.
 const frame=c.part(area,'展墙 · 图绘周边相框与压条',{range:15,low:9})
 const matte=(u,v,i,j)=>{
  const y=-17.389+1.966*(u-1)/488,Y=-17.389+1.966*(v+2)/488
  const z=2.722-1.873*(j+2)/488,Z=2.722-1.873*(i-1)/488
  for(const h of [Z,z])frame.box(-50.749,(y+Y)*.5,h-.002,.015,Y-y+.008,.006,'albumEdge')
  for(const b of [y,Y])frame.box(-50.75,b,z,.012,.006,Z-z,'albumEdge')
  frame.box(-50.754,(y+Y)*.5,z-.008,.01,Y-y,.006,'albumShadow')
 }
 for(const [a,b] of [[19,144],[156,303],[317,465]])matte(a,b,76,164)
 for(const [a,b] of [[19,220],[233,465]])matte(a,b,213,322)
 for(const [a,b] of [[19,154],[170,306],[322,460]])matte(a,b,370,445)
}
function room(c){
 const liner=c.part(area,'展板两端 · 立向窄木条与暗缝',{range:36,low:29})
 for(const y of [-19.713,-11.585,-9.819,-5.882,1.569,4.693]){
  for(let i=0;i<7;i++){
   const v=y+i*.134
   liner.box(-50.881,v,.184,.126,.065,3.013,'slatBack')
   liner.box(-50.826,v,.182,.073,.042,3.018,'slatGold')
  }
 }
 const foot=c.part(area,'方柱 · 湖蓝金属踢脚与两道折边',{range:69,low:57})
 foot.box(0,0,.136,.841,.83,.303,'pillarBlue')
 foot.box(0,0,.138,.845,.832,.031,'pillarBase')
 foot.box(0,0,.427,.846,.833,.012,'pillarShine')
 foot.box(0,0,.44,.834,.824,.012,'albumEdge')
 for(const x of [wall,street])for(const y of footPairs)foot.put(x,y,0,0)
 // The first section is already present. Continue across three exposed
 // bays, with clean joints at the older cross-passage to the east.
 const ceiling=c.part(area,'过街廊至二号楼 · 木格栅与灯槽（长度待核）',{range:49,low:35})
 const dy=last-cross,cy=(last+cross)*.5
 ceiling.box(-48.46,cy,3.196,5.861,dy,.047,'slatBack')
 ceiling.box(-50.54,cy,3.13,1.742,dy,.068,'paper')
 ceiling.box(-45.82,cy,3.128,.533,dy,.07,'paper')
 for(const y of [cross+.011,last-.011])ceiling.box(-48.46,y,3.124,5.856,.024,.161,'bronzeLip')
 for(let i=0;i<123;i++){
  const y=cross+dy*(i+.5)/123
  ceiling.box(-47.856,y,3.111,3.607,.053,.096,'slatBrown')
  ceiling.box(-47.856,y,3.105,3.608,.053,.019,'slatGold')
 }
 ceiling.box(-50.076,cy,3.108,.052,dy,.038,'iron')
 const lamps=c.part(area,'过街廊 · 两侧轨道灯与嵌入灯排',{range:36,low:27})
 for(let i=0;i<13;i++){
  const y=cross+.476+1.175*i
  lamps.box(-50.076,y,3.054,.065,.111,.057,'milk')
  lamps.pipe([-50.076,y,2.993],[-50.076,y,3.067],.017,'iron',7)
  lamps.pipe([-50.038,y,3.026],[-50.163,y,2.855],.057,'milk',9,.062)
  lamps.pipe([-50.16,y,2.86],[-50.17,y,2.845],.063,'steel',9)
  lamps.pipe([-50.168,y,2.85],[-50.174,y,2.839],.055,'lum',9)
 }
 for(let i=9;i<14;i++){
  const y=first+(cross-first)*(i*24+6.5)/214
  lamps.box(-47.962,y,3.084,1.581,.148,.072,'milk')
  lamps.box(-47.962,y,3.079,1.49,.116,.022,'lum')
 }
 ceiling.box(-48.515,cy,.123,5.661,dy,.014,'polishedAsh')
 for(const x of [wall+.495,street-.426])ceiling.box(x,cy,.132,.026,dy,.004,'zinc')
}
export function annals(c){
 for(const d of [
  ['pillarBlue','校史长廊 · 湖蓝金属包脚','1687d1',0,.31,.17],
  ['pillarBase','校史长廊 · 收底','1169ac',0,.37,.11],
  ['pillarShine','校史长廊 · 踢脚线亮边','489ad5',0,.29,.16],
  ['albumMat','图绘 · 象牙白衬纸','f4eee1',0,.62],
  ['albumEdge','图绘 · 银白压条','e7dfd1',0,.36,.39],
  ['albumShadow','图绘 · 纸板厚边','9b8a78',0,.67],
  ['darkFrame','图绘 · 墙后阴缝','52331d'],
  ['typeWhite','序言 · 白色字面','fff8ea',0,.36],
  ['headingGold','标题 · 黄铜字','bd8c47',0,.296,.423],
  ['rubyLacquer','序言 · 缎面漆','b60b21',145,.36,.18],
  ['rubyShadow','序言 · 字脚','650819',0,.46],
  ['slatBack','格栅 · 阴角','4f3017',0],
  ['slatBrown','格栅 · 侧面','91542a',123],
  ['slatGold','格栅 · 底面','c98f4e',123],
  ['bronzeLip','格栅 · 端头','946634',0,.36,.27],
  ['polishedAsh','一层 · 水磨石','dfd9cd',129,.34]
 ])c.paint(...d)
 display(c);room(c)
}
