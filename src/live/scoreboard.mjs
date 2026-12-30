import {T} from '../vendor/district117.mjs'
import {byCourt} from '../../shared/shot.mjs'

// No names, private warm-ups or local replays on the wall. In free walk
// everyone sees the same public match, with precedence for a duel on
// the main court. While focused on a game the board follows that game.
export function gymGame(s,current){
 let best=null,weight=0
 for(const g of s.courts.values()){
  const c=byCourt.get(g.id)
  if(c?.u!==1||!g.scores||g.private||g.ids.some(id=>s.blocked(id))||g.reason==='left')continue
  if(g.id===current)return g
  const priority=({duel:60,solo:24,done:45,open:10}[g.kind]||0)+(c.dx?5:0)
  if(priority>weight||priority===weight&&g.id<best?.id){
   weight=priority;best=g
  }
 }
 return best
}

export function displayInfo(g,now){
 if(!g)return {a:'主 队',b:'客 队',home:0,away:0,main:'体 艺 馆',sub:'篮 球',turn:-1}
 const score=[...g.scores],solo=g.kind==='solo',s=g.shot
 const active=g.kind==='duel'||solo
 // The server settles when the ball reaches the ground. A made basket
 // can light up earlier, but never before it passes through the hoop.
 const inBasket=s?.made>0&&s.points>0&&now>=s.at+1000*s.made
 if(inBasket)score[g.turn]+=s.points
 const seq=g.seq||0
 const sub=byCourt.get(g.id).name.split(' · ')[1].replace('练习架','墙篮')
 let main='约 球 中'
 if(active){
  if(inBasket)main='命中  +'+s.points
  else if(solo)main='练 习'
  else if(seq>=6)main='加 时'
  else main='第 '+(1+Math.floor(seq/2))+' 轮'
 }else if(g.kind==='done'){
  main=score[0]===score[1]?'平 局':score[0]>score[1]?'主队胜':'客队胜'
 }
 return {a:solo?'得 分':'主 队',b:solo?'出 手':'客 队',home:score[0],
  away:solo?seq+Number(!!inBasket):score[1]||0,main,sub,turn:active&&!solo?g.turn:-1}
}
const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
const bars=[
 [0,0,0],[63,0,1],[63,71,1],[0,142,0],[0,71,1],[0,0,1],[0,71,0]
]
function digits(g,cx,top,value){
 const seq=String(Math.min(9999,value)).padStart(2,'0')
 const scale=Math.min(1,2.68/seq.length)
 g.save();g.translate(cx,top+71);g.scale(scale,scale)
 for(let i=0;i<seq.length;i++){
  const dx=(i+.5-seq.length*.5)*97-31.5
  for(const [j,[x,y,v]] of bars.entries()){
   const on=segments[+seq[i]].includes('abcdefg'[j])
   g.save()
   g.translate(x+dx,y-71)
   if(v)g.rotate(Math.PI*.5)
   const w=v?71:63
   g.beginPath()
   for(const [a,b] of [[3,0],[11,-8],[w-11,-8],[w-3,0],[w-11,8],[11,8]])g.lineTo(a,b)
   g.closePath()
   if(on){g.shadowColor='#ff321a';g.shadowBlur=13}
   g.fillStyle=on?'#ff8a53':'#431f1b';g.fill()
   g.restore()
  }
 }
 g.restore()
}
export function paintScores(g,score){
 const {a,b,main,sub,home,away,turn}=score
 const bg=g.createLinearGradient(0,0,0,262)
 bg.addColorStop(0,'#192025');bg.addColorStop(.5,'#0e1114');bg.addColorStop(1,'#181e22')
 g.fillStyle=bg;g.fillRect(0,0,1024,262)
 g.textAlign='center';g.textBaseline='middle'
 function type(x,y,str,sz,color,limit){
  g.font=`bold ${sz}px "Noto Sans CJK SC","Microsoft YaHei",sans-serif`
  g.shadowColor=color;g.shadowBlur=3;g.fillStyle=color
  g.fillText(str,x,y,limit)
  g.shadowBlur=0
 }
 for(const [j,x] of [174,850].entries()){
  const on=j===turn
  if(on){
   g.beginPath();g.arc(x-87,42,9.2,0,2*Math.PI)
   g.fillStyle='#fdc858';g.fill()
  }
  type(x,41,j?b:a,40,on?'#ffcd61':'#f7ead1',205)
  digits(g,x,88,j?away:home)
 }
 g.fillStyle='#3c4143'
 for(const x of [333,687])g.fillRect(x,31,2,201)
 type(512,91,sub,43,'#fde7bf',316)
 type(512,173,main,56,'#ffd149',314)
 g.fillStyle='rgba(5,8,11,.18)'
 for(let j=0;j<262;j+=4)g.fillRect(0,j,1024,1)
 for(let j=0;j<1024;j+=4)g.fillRect(j,0,1,262)
}

export function gymScoreboard(scene,s){
 let mesh,canvas,last=''
 function build(){
  canvas=document.createElement('canvas');canvas.width=1024;canvas.height=262
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshBasicMaterial({map,toneMapped:false})
  mesh=new T.Mesh(new T.PlaneGeometry(5.026,1.289),mat)
  mesh.name='体艺馆 · 现场计分'
  mesh.rotation.y=-Math.PI*.5
  mesh.position.set(-169.49,12.8075,-196.681)
  scene.add(mesh)
 }
 function step(here,current,now,clip){
  if(here.u!==1||here.x> -154||here.x< -221||Math.abs(here.y-196)>26)return hide()
  const game=clip?.game||gymGame(s,current)
  if(clip)now=clip.game.shot.at+1000*clip.elapsed
  if(!mesh)build()
  mesh.visible=true
  const info=displayInfo(game,now)
  const key=JSON.stringify(info)
  if(last===key)return
  last=key
  mesh.userData.info=info
  paintScores(canvas.getContext('2d'),info)
  mesh.material.map.needsUpdate=true
 }
 function hide(){if(mesh)mesh.visible=false}
 return {step,hide}
}
