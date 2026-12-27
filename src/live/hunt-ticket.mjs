import {invitationCode} from './postcard.mjs'
import {miniMap} from './hunt-art.mjs'
import {duration,verdict} from './hunt-menu.mjs'
// Only the walker's own path goes on the local souvenir. No nicknames,
// other players' poses, replay keys or private invitation are printed.
const green='#113e38',ink='#103932',red='#aa4025',paper='#fbf6e8'
export function planeLink(id,solo,team=false){
 return location.origin+location.pathname+(solo||team?'#planes=':'#hide=')+id+(team?'&team=1':'')
}
export function matchTicket(v,field,path,events){
 const c=document.createElement('canvas'),ctx=c.getContext('2d'),k=document.createElement('canvas')
 c.width=1080;c.height=1400
 const {g}=field,p=v.group.find(x=>x.n===v.me)
 const solo=v.solo||v.team,score=solo?(v.team?v.found.length:p.score)+' / '+v.total:v.found.length+' 次'
 const title=v.team?'一起找纸飞机':solo?'课间找纸飞机':'校园捉迷藏'
 const text=(t,x,y,size,colour=ink,weight=500,serif=false)=>{
  ctx.fillStyle=colour;ctx.font=weight+' '+size+'px '+(serif?'"Noto Serif CJK SC",serif':'"Noto Sans CJK SC",sans-serif')
  ctx.fillText(t,x,y)
 }
 const rect=(x,y,w,h,f)=>{ctx.fillStyle=f;ctx.fillRect(x,y,w,h)}
 rect(0,0,1080,1400,paper);rect(0,0,1080,271,green)
 text('嘉 善 高 级 中 学    /    北 校 区',60,72,26,'#ffdb9b')
 text(title,54,192,84,paper,800,true)
 text('第 '+String(v.round).padStart(2,'0')+' 局',817,164,40,'#ffdc9a',700)
 text(g.name+'  ·  '+g.zone,59,353,43,ink,700,true)
 ctx.textAlign='right';text('我的足迹',1020,353,28,red);ctx.textAlign='left'
 const map=miniMap(k,field)
 map(field.spawns[v.me],null,0)
 const W=958,H=Math.round(W*k.height/k.width),Y=385+Math.floor((556-H)/2)
 // Blue-green engineering paper.
 rect(60,384,W+2,556,'#e7e9d9')
 for(let i=0;i<956;i+=26)rect(60+i,384,1,556,'#50685f18')
 for(let j=0;j<556;j+=26)rect(60,384+j,959,1,'#50685f18')
 ctx.drawImage(k,61,Y,W,H)
 ctx.save();ctx.beginPath();ctx.rect(61,Y,W,H);ctx.clip()
 const x=a=>61+(a*10-field.x0+.5)*W/field.w
 const y=a=>Y+H-(a*10-field.y0+.5)*H/field.h
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const [col,size] of [['#fff8dc',10],[red,5]]){
  ctx.beginPath()
  for(const p of path)ctx.lineTo(x(p.x),y(p.y))
  ctx.strokeStyle=col;ctx.lineWidth=size;ctx.stroke()
 }
 for(const pt of events){
  ctx.beginPath();ctx.arc(x(pt.x),y(pt.y),9,0,Math.PI*2)
  ctx.fillStyle='#ffca52';ctx.fill();ctx.strokeStyle=green;ctx.lineWidth=3;ctx.stroke()
 }
 ctx.restore()
 text('红线为本局个人路线，金点记录'+(solo?'找到纸飞机的地方。':'抓到或被找到的位置。'),60,988,25)
 ctx.setLineDash([10,10]);ctx.strokeStyle='#ae997a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,1031);ctx.lineTo(1080,1031);ctx.stroke();ctx.setLineDash([])
 text(verdict(v),60,1137,53,green,750,true)
 text(v.team?'全队找到':solo?'已找到':'全场接力',60,1205,27,red)
 text(score,60,1274,45,ink,700)
 text(v.team?'合作时间':solo?'含提示时间':'寻找时间',359,1205,27,red)
 text(duration(v.elapsed+(v.bonus||0)),359,1274,45,ink,700)
 text('扫码来'+g.name+(solo?'找纸飞机':'再约一局'),60,1350,28)
 const qr=invitationCode(planeLink(g.id,solo,v.team))
 ctx.imageSmoothingEnabled=false
 ctx.drawImage(qr,741,1063,305,305)
 return c
}
