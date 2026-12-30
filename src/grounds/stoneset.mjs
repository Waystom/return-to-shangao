import {sin,cos,pi,tau,seed} from './form.mjs'
import {table,side,step,flat,mark,relative,top} from '../../shared/stone.mjs'

export const stand=[-.143,.443]
const area='东岸石桌 · 弈具（可单独显示）'
const profile=[[0,.007],[.001,.012],[.004,.0171],[.0071,.01863],
 [.0093,.0187],[.012,.0166],[.0147,.012],[.016,.0065],[.01645,.0025]]
function gameBoard(p,physical){
 // Laminated maple, with a dark lower bevel and flush point marks.
 const r=seed(2095)
 p.soft(0,0,.0006,flat-.019,flat-.019,.0048,.011,'rubber')
 p.soft(0,0,.005,flat-.008,flat-.008,.0071,.009,'chessDark')
 p.soft(0,0,.011,flat,flat,.0141,.008,'cedar')
 p.soft(0,0,.025,flat-.004,flat-.004,.003,.006,'chessLight')
 const d=(side-1)*step
 if(physical)for(let i=0;i<15;i++){
  const x=(i-7)*step,w=i===0||i===14?.00196:.00142
  p.box(x,0,.028041,w,d+.0017,.000235,'gridLine')
  p.box(0,x,.028073,d+.0017,w,.000219,'gridLine')
 }
 if(physical)for(const n of [48,56,112,168,176]){
  const {x,y}=mark(n)
  p.post(x,y,.02828,.00037,.00454,'gridLine',16)
 }
 for(const s of [-1,1]){
  for(const k of [-1,1]){
   // Small brass pins set just inboard of the corners.
   p.post(s*.319,k*.319,.02812,.00031,.004,'play_brass',12)
   p.box(s*.319,k*.319,.02844,.005,.0008,.00016,'timber',r(-1,1))
  }
  for(const y of [-.19,.19])p.box(s*.33548,y,.011,.0014,.039,.009,'play_brass')
 }
}
function bowl(p,s,r){
 const x=s*.235,y=s*.423,k=s>0?'play_bowl':'whiteBowl'
 p.lathe(x,y,.0003,[[0,.048],[.007,.05],[.012,.047],[.027,.059],[.05,.069],
  [.067,.07],[.078,.067],[.091,.057],[.097,.057],[.098,.05],[.091,.049],
  [.083,.052],[.071,.058]],k,24,false)
 p.post(x,y,.066,.009,.057,'chessDark',20)
 p.lathe(x,y,.0003,[[.054,.0697],[.055,.0704],[.057,.0704],[.058,.06987]],'play_brass',24,false)
 // Loose stones in the bowls are inexpensive copies. The pieces on the
 // board have a separate, high-resolution profile and dynamic placement.
 const color=s>0?'play_onyx':'play_porcelain'
 for(let n=0;n<10;n++){
  const a=tau*n*.1922,d=n===9?0:n<5?.038:.028
  p.lathe(x+d*cos(a),y+d*sin(a),n<5?.072:.084+r(-.002,.002),[[0,.013],[.007,.018],[.012,.015],[.016,.006]],color,9)
 }
}
function lamp(p){
 const [x,y]=stand
 // Portable lantern on the river-side corner. Frosted milk glass,
 // ribbed cap, base ring, wire carrying loop and knurled dimmer.
 p.lathe(x,y,.0006,[[0,.063],[.009,.069],[.02,.069],[.031,.061],[.042,.045],[.056,.044]],'play_jadeBody',24)
 p.post(x,y,.018,.004,.0694,'play_brass',24)
 p.lathe(x,y,.0006,[[.047,.047],[.063,.054],[.087,.059],[.167,.059],[.188,.053],[.201,.046]],'play_veil',24)
 p.lathe(x,y,.0006,[[.19,.054],[.194,.065],[.198,.067],[.207,.067],[.218,.047],[.229,.045],[.239,.037],[.242,.029]],'play_jadeBody',24)
 p.post(x,y,.204,.004,.0675,'play_brass',24)
 p.post(x,y,.242,.005,.029,'play_brass',24)
 p.pipe([x,y-.057,.029],[x,y-.069,.029],.012,'play_brass',12,.013)
 for(let i=0;i<6;i++){
  const a=i*pi/3
  p.pipe([x+.058*cos(a),y+.058*sin(a),.036],[x+.058*cos(a),y+.058*sin(a),.196],.0025,'play_brass',6)
 }
 let prev
 for(let i=0;i<=16;i++){
  const a=pi*i/16,q=[x+.074*cos(a),y+.024*sin(a),.222+.107*sin(a)]
  if(prev)p.pipe(prev,q,.0031,'steel',6)
  prev=q
 }
 for(const s of [-1,1])p.pipe([x+s*.039,y,.218],[x+s*.076,y,.222],.006,'play_brass')
}
export function stoneSet(c,preview=false){
 for(const spec of [
  ['chessDark','棋盘 · 层积边','633722',63,.67],
  ['chessLight','棋盘 · 榧木色','e8ae69',143,.52],
  ['gridLine','棋盘 · 印线','3a2318',0,.79],
  ['play_bowl','棋罐 · 乌木','512e24',63,.37],
  ['whiteBowl','棋罐 · 榉木','af6134',63,.43],
  ['play_jadeBody','桌灯 · 墨绿漆','265349',0,.34,.4],
  ['play_veil','桌灯 · 乳白罩','fff3cf',144,.33,.02,1.8],
  ['play_brass','桌灯 · 黄铜','d69852',20,.3,.64],
  ['play_onyx','棋子 · 玄黑','181d26',142,.21,.08],
  ['play_porcelain','棋子 · 乳白','fff7ea',142,.233,.01]
 ])c.paint(...spec)
 const counter=(name,options={})=>c.part(area,name,{optionsForGame:'stone',shadow:false,...options})
 const base=counter('桥边五子棋 · 可收起的棋盘')
 gameBoard(base,preview)
 const props=counter('桥边五子棋 · 两只棋罐和桌灯'),r=seed(63814)
 bowl(props,1,r);bowl(props,-1,r);lamp(props)
 const pieces=[0,1].map(i=>{
  const p=counter(i===0?'桥边五子棋 · 黑子':'桥边五子棋 · 白子')
  p.lathe(0,0,.00053,profile,i?'play_porcelain':'play_onyx',20)
  return p
 })
 if(preview){
  for(const p of [base,props])p.put(table.x,table.y,table.top,table.angle)
  // Optional Blender collection, an example position, never a saved match.
  for(const [i,n] of [112,97,113,111,114,115,127,142,99,143,128,126,144].entries()){
   const local=mark(n),xy=relative(local.x,local.y)
   pieces[i%2].put(xy.x,xy.y,top,table.angle)
  }
 }
 return {base,props,pieces}
}
