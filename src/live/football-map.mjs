import {cx,cy,halfWidth,goalY,receiver,range,speed,radius,playingArea} from '../../shared/football.mjs'

// South on the left and north on the right, in the same order as the board.
// The only known peers are those already visible in our movement stream.
export function footballMap(hud,s){
 const score=hud.querySelector('header')
 const map=document.createElement('canvas')
 map.id='kickRadar';map.width=468;map.height=312;map.hidden=true
 map.setAttribute('aria-label','球场位置图，白点是同学，黄色是球，箭头是自己')
 const sheet=document.createElement('canvas');sheet.width=map.width;sheet.height=map.height
 const f=sheet.getContext('2d'),g=map.getContext('2d')
 const w=156,h=104,k=(w-20)/(goalY*2)
 const east=halfWidth*k,end=goalY*k
 const x=p=>(p.y-cy)*k+w/2,y=p=>(p.x-cx)*k+h/2
 const circle=(ctx,x,y,r)=>{
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
 }
 f.scale(3,3)
 f.translate(w/2,h/2)
 f.fillStyle='#1f5346';f.fillRect(-end,-east,end*2,east*2)
 for(let i=0;i<10;i+=2){f.fillStyle='#d7e6ad0b';f.fillRect(-end+end*i*.2,-east,end*.2,east*2)}
 f.strokeStyle='#e4efd791';f.lineWidth=.88
 f.strokeRect(-end,-east,end*2,east*2)
 f.beginPath();f.moveTo(0,-east);f.lineTo(0,east);f.stroke()
 circle(f,0,0,9.15*k);f.stroke()
 for(const sign of [-1,1]){
  f.strokeRect(sign*end,-19*k,-sign*16.5*k,38*k)
  f.strokeRect(sign*end,-8*k,-sign*5*k,16*k)
  f.fillStyle='#f9e6ac';f.fillRect(sign*end,-5,sign*3,10)
 }
 g.scale(3,3)
 const compact=matchMedia('(max-height:529px), (max-width:520px) and (max-height:620px)')
 let shown=null,when=0,roster=[],mates=[],last=''
 hud.appendChild(map)
 function toggle(){
  shown=map.hidden
  when=0
 }
 score.tabIndex=0;score.role='button'
 score.title='切换球场位置图 · M'
 score.setAttribute('aria-label','切换球场位置图')
 score.setAttribute('aria-pressed','false')
 score.onclick=()=>{score.blur();toggle()}
 score.onkeydown=e=>{
  if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();toggle()}
 }
 function change(m){
  if(!m?.active){roster=[];mates=[];last='';when=0;return}
  if(m.roster){roster=m.roster;when=0}
 }
 function draw(p,b,near,st,now){
  const display=shown??(!compact.matches&&(st.n>1||range(p,b)>8.5))
  if(display===map.hidden){
   map.hidden=!display
   score.setAttribute('aria-pressed',String(display))
   when=0
  }
  if(!display&&!near)return ''
  if(now<when)return last
  when=now+65
  const others=roster.map(id=>s.players.get(id)).filter(m=>m&&!s.blocked(m.id)&&playingArea(m.pose,4))
  mates=others.map(v=>v.pose)
  const best=near&&speed(b)<=3.1&&b.h<=radius+.1?receiver(p,b,mates)?.q:null
  const found=best&&others.find(v=>v.pose===best)
  last=found?.name?.replace(/^访客·/,'')||''
  if(!display)return last
  g.clearRect(0,0,w,h);g.drawImage(sheet,0,0,w,h)
  g.lineWidth=1.25
  if(best){
   g.beginPath();g.moveTo(x(b),y(b));g.lineTo(x(best),y(best))
   g.setLineDash([2.6,2.3]);g.strokeStyle='#ffda8c';g.stroke();g.setLineDash([])
  }
  for(const q of mates){
   const target=q===best
   circle(g,x(q),y(q),target?4:2.85)
   g.fillStyle=target?'#ffe8ac':'#fffaf4';g.fill()
   g.strokeStyle='#092f23';g.stroke()
   if(target){circle(g,x(q),y(q),6);g.strokeStyle='#ffda8c';g.stroke()}
  }
  g.save();g.translate(x(p),y(p));g.rotate(p.yaw)
  g.beginPath();g.moveTo(7.8,0);g.lineTo(-4.2,4.6);g.lineTo(-2.5,0);g.lineTo(-4.2,-4.6);g.closePath()
  g.fillStyle='#62ffdf';g.fill();g.strokeStyle='#082d25';g.stroke();g.restore()
  if(range(p,b)<2){circle(g,x(p),y(p),7);g.strokeStyle='#ffd978';g.stroke()}
  else{
   circle(g,x(b),y(b),3.6);g.fillStyle='#ffcd56';g.fill()
   g.strokeStyle='#512f0c';g.stroke()
  }
  return last
 }
 return {toggle,change,draw}
}
