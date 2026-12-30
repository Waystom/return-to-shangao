import {coord,turn,legal,stones} from '../../shared/stone.mjs'

const unit=72,size=16*unit
const circle=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.closePath()}
const text=(c,t,x,y,weight,pt,ink,align='center',font='sans-serif')=>{
 c.font=weight+' '+pt+'px '+font;c.textAlign=align;c.fillStyle=ink;c.fillText(t,x,y)
}
function paper(width,height=width){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 return canvas
}
const stops=(g,colors)=>{for(const [t,color] of colors)g.addColorStop(t,color);return g}
function maple(){
 const canvas=paper(size),c=canvas.getContext('2d')
 c.fillStyle=stops(c.createLinearGradient(0,0,size*.91,size),[[0,'#f6d295'],[.41,'#f2c585'],[.87,'#edbc75'],[1,'#eab06a']])
 c.fillRect(0,0,size,size)
 let salt=125
 const rnd=()=>{salt=(Math.imul(salt,1664525)+1013904223)>>>0;return salt/4294967296}
 // Alternating late and early wood, with a little figure near the foot.
 for(let i=0;i<1487;i++){
  const y=rnd()*size,w=.57+rnd()*1.427
  const a=Math.sin(y*.042)*5,b=3.2*Math.sin(y*.019)
  const curve=24*Math.exp(-Math.pow((y-896)/157,2))
  c.beginPath()
  for(let x=-4;x<=size+4;x+=4){
   const grain=a*Math.sin(x*.0108+y*.0017)+b*Math.sin(x*.023)
   const d=Math.exp(-Math.pow((x-348)/184,2))
   c.lineTo(x,y+.161*rnd()+grain+curve*d)
  }
  c.lineWidth=w
  c.strokeStyle=i%3?'rgba(149,76,15,'+(.008+rnd()*.071)+')':'rgba(255,251,213,'+(.055+rnd()*.107)+')'
  c.stroke()
 }
 return canvas
}
let grain
function wood(w){
 const canvas=paper(w),c=canvas.getContext('2d')
 const scale=w/size
 grain??=maple()
 c.imageSmoothingQuality='high'
 c.drawImage(grain,0,0,w,w)
 c.save()
 if(scale<.6&&w%16===0)c.translate(.5,.5)
 c.scale(scale,scale)
 c.strokeStyle='#5b351e';c.lineWidth=Math.max(2.1,1.16/scale);c.lineJoin='round'
 c.strokeRect(unit,unit,14*unit,14*unit)
 for(let j=1;j<=15;j++){
  const xy=unit*j
  if(j>1&&j<15){
   c.beginPath();c.lineWidth=Math.max(1.82,.908/scale)
   c.moveTo(xy,unit);c.lineTo(xy,size-unit);c.moveTo(unit,xy);c.lineTo(size-unit,xy);c.stroke()
  }
  const font='ui-monospace, monospace'
  for(const row of [43,size-21]){
   text(c,'ABCDEFGHJKLMNOP'[j-1],xy,row,600,24,'#7a4b2a','center',font)
   text(c,16-j,row-10,xy+9,600,24,'#7a4b2a','center',font)
  }
 }
 for(const n of [48,56,112,168,176]){
  const [x,y]=point(n)
  circle(c,x,y,7.9);c.fillStyle='#4c2b19';c.fill()
 }
 c.strokeStyle='#a36330';c.lineWidth=2.8;c.strokeRect(9,9,size-18,size-18)
 for(let i=0;i<4;i++){
  c.fillStyle='#9d6338';c.translate(size,0);c.rotate(Math.PI/2)
  c.fillRect(9,9,36,4);c.fillRect(9,9,4,36)
  c.save();c.translate(34,34);c.rotate(Math.PI/4);c.fillRect(-6,-6,12,12);c.restore()
 }
 c.restore()
 return canvas
}
const point=n=>[(n%15+1)*unit,(Math.floor(n/15)+1)*unit]
function piece(white){
 const canvas=paper(96),c=canvas.getContext('2d')
 c.save();c.translate(48,48)
 circle(c,0,0,32.65)
 c.shadowColor='#4f260bba';c.shadowOffsetY=5;c.shadowOffsetX=2;c.shadowBlur=6
 c.fillStyle=white?'#9f8a6c':'#18191b';c.fill()
 c.shadowColor='transparent'
 const ball=c.createRadialGradient(-9,-11,0,0,0,33)
 c.fillStyle=stops(ball,white?
  [[0,'#ffffff'],[.44,'#fffef8'],[.77,'#f6f3eb'],[.92,'#dad6ca'],[1,'#c5beae']]:
  [[0,'#59616c'],[.28,'#3c4450'],[.67,'#202630'],[.9,'#10151c'],[1,'#1f2428']])
 c.fill()
 c.beginPath();c.ellipse(-11,-19,12.5,5.2,-.49,0,Math.PI*2)
 c.fillStyle=white?'#ffffffd9':'#dceef838';c.fill()
 c.restore();return canvas
}
let board,stoneset
export function diagram(canvas,{moves,step=moves.length,numbers=false,line,ghost=-1,selected=-1,forks,failed=-1,hideLast=false}){
 // Rasterize at the physical device resolution. A browser reducing
 // 1152 to 352 CSS pixels can lose every single grid line by phase.
 const ratio=Math.min(3,window.devicePixelRatio||1)
 const w=canvas.isConnected?Math.max(256,Math.min(1728,Math.round(canvas.clientWidth*ratio/16)*16)):size
 if(!board||board.width!==w)board=wood(w)
 stoneset??=[piece(false),piece(true)]
 if(canvas.width!==w||canvas.height!==w)canvas.width=canvas.height=w
 const c=canvas.getContext('2d',{alpha:false})
 c.resetTransform()
 c.drawImage(board,0,0)
 c.scale(w/size,w/size)
 c.imageSmoothingQuality='medium'
 for(let i=0;i<step;i++){
  const n=moves[i],[x,y]=point(n),white=i%2
  c.drawImage(stoneset[white],x-48,y-48)
 }
 const last=moves[step-1]
 if(step===moves.length&&line?.length){
  c.lineWidth=10;c.lineCap='round';c.strokeStyle=numbers?'#dc4d2aab':'#dc4d2a'
  c.beginPath()
  for(const n of line)c.lineTo(...point(n))
  c.stroke()
 }
 if(numbers)for(let i=0;i<step;i++){
  const n=moves[i],[x,y]=point(n),white=i%2
  const h=i<9?35:i<99?30:25
  const color=i===step-1&&!hideLast?(white?'#b73921':'#ffbc83'):(white?'#22272a':'#fffdf7')
  text(c,''+(i+1),x,y+h*.35,670,h,color)
 }else if(legal(last)&&!hideLast){
  const [x,y]=point(last)
  circle(c,x,y,12.5);c.lineWidth=5;c.strokeStyle=step%2?'#fc7945':'#c64024';c.stroke()
 }
 if(forks)for(const n of forks){
  circle(c,...point(n),24);c.lineWidth=6;c.strokeStyle='#267160';c.stroke()
 }
 if(legal(failed)){
  const [x,y]=point(failed)
  c.beginPath()
  for(const i of [1,-1]){c.moveTo(x-16,y-i*16);c.lineTo(x+16,y+i*16)}
  c.strokeStyle='#c34328';c.lineWidth=7;c.stroke()
 }
 const n=legal(selected)?selected:ghost
 if(!legal(n))return
 const [x,y]=point(n)
 c.save()
 c.beginPath();c.moveTo(x,unit-20);c.lineTo(x,size-unit+20);c.moveTo(unit-20,y);c.lineTo(size-unit+20,y)
 c.strokeStyle='#fffae792';c.lineWidth=5.3;c.stroke()
 if(!moves.includes(n)){
  c.globalAlpha=legal(selected)?.85:.58
  c.drawImage(stoneset[turn(moves)],x-48,y-48)
  c.globalAlpha=1
 }
 circle(c,x,y,36.5);c.lineWidth=5.5;c.strokeStyle='#186960';c.stroke()
 c.restore()
}
const endings={line:'五子连成一线',clock:'对方超时',rise:'对方离席',lost:'重连超时',resign:'对方认输',draw:'棋盘已满'}
export const conclusion=end=>end.winner<0?'和棋':stones[end.winner]+'胜'
export const why=end=>endings[end?.reason]||''
export function record(r,caption='蒙子桥边'){
 const canvas=paper(1280,1664),c=canvas.getContext('2d'),ink='#193e36'
 c.fillStyle='#faf5e6';c.fillRect(0,0,1280,1664)
 c.fillStyle=ink;c.fillRect(0,0,1280,227)
 c.save();c.beginPath();c.rect(0,0,1280,227);c.clip()
 c.strokeStyle='#b2d3ab31';c.lineWidth=3
 for(let i=0;i<14;i++){
  c.beginPath();c.moveTo(422,236+i*11)
  c.bezierCurveTo(739,263-i*17,934,-67+i*12,1310,164-i*18);c.stroke()
 }
 c.restore()
 c.fillStyle='#bd502e';circle(c,1110,108,68);c.fill()
 text(c,'善高',1110,125,660,40,'#fff3d5','center','serif')
 text(c,'重返善高    /    '+caption,64,77,550,34,'#efd6a2','left')
 text(c,'桥边五子棋',61,172,730,71,'#fffced','left','serif')
 const grid=paper(size)
 diagram(grid,{moves:r.moves,numbers:true,line:r.end?.line})
 c.drawImage(grid,64,279)
 c.fillStyle='#aa967249';c.fillRect(64,1571,1152,2)
 text(c,(r.end?conclusion(r.end):'未完待续')+'    ·    '+r.moves.length+' 手',64,1520,710,47,ink,'left')
 text(c,r.end?why(r.end):'复盘留念',1216,1517,550,32,'#78624c','right')
 text(c,'嘉善高级中学    /    砖桥港',64,1624,520,29,'#705c44','left')
 text(c,new Date().toLocaleDateString('zh-CN'),1216,1624,530,29,'#705c44','right')
 return canvas
}
