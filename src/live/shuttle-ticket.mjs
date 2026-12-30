import {gameNames,metrics,headline} from './shuttle-menu.mjs'
import {invitationCode} from './postcard.mjs'
const cream='#fbf5df',green='#0c393d',yellow='#ffdd7a',earth='#963e1f'
export function birdLink(style,code=''){
 return location.origin+location.pathname+'#bird='+(code?code+'&style='+style:style)
}
// Print only this player's tally. The QR is a fresh mode picker, never a private room.
export function birdTicket(g){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 c.width=1080;c.height=1400
 function text(t,x,y,size,ink=green,weight=500,serif=false){
  ctx.fillStyle=ink;ctx.font=weight+' '+size+'px '+(serif?'"Noto Serif CJK SC",serif':'"Noto Sans CJK SC",sans-serif')
  ctx.fillText(t,x,y)
 }
 function rect(x,y,w,h,color,r=0){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
 rect(0,0,1080,1400,cream);rect(0,0,1080,280,green)
 text('嘉 善 高 级 中 学   /   北 校 区',62,74,28,yellow)
 text('课间羽毛球',54,202,85,cream,700,true)
 ctx.textAlign='right';text(gameNames[g.style],1010,197,44,yellow,700);ctx.textAlign='left'
 text(headline(g),59,372,52,green,700,true)
 metrics(g).forEach(([n,label],j)=>{
  const x=60+j*326
  rect(x,423,306,150,'#e4e8d3',17)
  text(n,x+23,495,54,green,700);text(label,x+23,542,26)
 })
 text('我的回球分布',60,648,36,earth,700)
 const values=g.chart[g.me],max=Math.max(1,...values)
 for(let j=0;j<3;j++){
  for(let i=0;i<3;i++){
   const n=values[(2-j)*3+i],x=i*246+60,y=690+109*j
   rect(x,y,232,96,!n?'#e1e8d5':n===max?'#c87b32':'#296259',12)
   ctx.textAlign='center';text(n||'·',x+116,y+63,39,n?cream:'#73958b',700);ctx.textAlign='left'
  }
  text(['后场','中场','前场'][j],823,751+109*j,31)
 }
 rect(60,1032,957,2,'#b5c4ac')
 text('食堂前的球网还在。',60,1155,43,green,700,true)
 text('扫码来打一局',60,1223,34,earth,700)
 text('重返善高   /   放学别走',60,1312,28)
 const qr=invitationCode(birdLink(g.style)),q=qr.width/10*6
 ctx.imageSmoothingEnabled=false;ctx.drawImage(qr,1012-q,1214-q/2,q,q)
 return c
}
