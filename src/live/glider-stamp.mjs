import {task,styles,folds,circuits,X,Y} from '../../shared/glider.mjs'
const paper='#fcf6df',ink='#17383c',green='#226c63',red='#be4730',dim='#47635d'
const fill=(ctx,color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
const serif='"Noto Serif CJK SC","Songti SC","SimSun",serif'
const sans='"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif'
function draw(c,text,x,y,size,color=ink,weight=600,font=sans,align='left'){
 c.fillStyle=color;c.font=weight+' '+size+'px '+font;c.textAlign=align;c.fillText(text,x,y)
}
function outline(c,pts,color,width=0,close=false){
 c.beginPath()
 for(const [x,y] of pts)c.lineTo(x,y)
 if(close)c.closePath()
 if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
function circle(c,x,y,r,color,width=0){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2)
 if(width>0){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function paperDart(c,x,y,scale,k){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(-.406)
 const accent=[red,'#246291','#297c6b'][k]
 const tip=[124,0],end=[-85,5]
 outline(c,[tip,[-98,103],end],green)
 outline(c,[tip,[-98,-103],end],ink)
 outline(c,[tip,end,[-77,57]],'#82a8a0')
 outline(c,[[18,23],[-98,103],[-60,65]],accent)
 outline(c,[[-61,15],[-96,22],[-97,55],[-58,42]],'#fff1ce')
 outline(c,[[-63,12],[-94,15],[-95,28],[-62,26]],accent)
 c.restore()
}
// A plan and a longitudinal section of the actual throw, without a public
// link, account, peer name or a captured frame containing another visitor.
export function flightCard(g,f){
 const c=document.createElement('canvas')
 c.width=1080;c.height=1416
 const a=c.getContext('2d'),w=task(g.course),r=g.result,k=g.p
 const hit=r.outcome==='caught'
 const n='0'+(g.course+1)
 fill(a,paper,0,0,c.width,c.height)
 for(let y=3;y<1416;y+=42)fill(a,'#557c6820',0,y,1080,2)
 fill(a,'#bf433449',57,4,2,1412)
 fill(a,'#bf433439',64,4,2,1412)
 fill(a,green,0,0,1080,24)
 draw(a,'嘉善高级中学　/　田径场西看台',99,100,30,green,700)
 draw(a,'第 '+n+' 站   /   0'+circuits.length,996,100,27,dim,600,sans,'right')
 draw(a,hit?'有人接住了。':'那架纸飞机。',90,226,88,ink,700,serif)
 draw(a,w.name+'  ·  '+styles[k.style]+'  /  '+folds[k.fold],99,305,35,dim)
 paperDart(a,871,221,.892,k.style)
 fill(a,'#1c554e',94,362,896,515)
 a.save()
 a.beginPath();a.rect(94,362,896,515);a.clip()
 const dx=12.2,dy=8.139
 const u=(x)=>127+(x-X)*dx,v=y=>618-(y-Y)*dy
 for(let i=-5;i<=5;i++)fill(a,'#ffffff0e',u(4),v(Y+i*6.2),912,3.1*dy)
 fill(a,'#8d5e48',94,362,u(-4.08)-94,515)
 fill(a,'#504d44',94,362,u(-13)-94,515)
 for(let i=0;i<9;i++)fill(a,'#fff7d44f',u(-4.08-i*1.22),362,2,515)
 fill(a,'#eaf8d483',u(32.42),362,2,515)
 fill(a,'#eaf8d483',u(-.76),362,2,515)
 a.beginPath();a.ellipse(u(32.42),v(141.17),9.15*dx,9.15*dy,0,0,Math.PI*2)
 a.lineWidth=2;a.strokeStyle='#eaf8d483';a.stroke()
 circle(a,u(w.x),v(w.y),w.ring*10,'#fea285',6)
 circle(a,u(w.hoop.x),v(w.hoop.y),25,'#ffd66c',6)
 const track=f.points.filter((p,i)=>i%4===0)
 const route=track.map(p=>[u(p.x),v(p.y)])
 a.setLineDash([13,7]);outline(a,route,'#fffdf1',6);a.setLineDash([])
 circle(a,u(X),v(Y),10,paper)
 circle(a,u(f.stop.x),v(f.stop.y),13,paper);circle(a,u(f.stop.x),v(f.stop.y),7,red)
 if(hit){circle(a,u(f.goal.x),v(f.goal.y),18,'#81efca');circle(a,u(f.goal.x),v(f.goal.y),8,green)}
 a.restore()
 draw(a,'飞行路线    /    北 ↑',128,416,22,paper)
 draw(a,hit?'绿色为接住的位置，虚线延至预计落点':'金环  /  橙色落点圈  /  红点是落地处',126,841,23,paper,500)
 outline(a,track.map(p=>[u(p.x),1011-p.z*11]),ink,4)
 fill(a,green,94,1011,896,2)
 draw(a,'侧影',990,956,24,dim,600,sans,'right')
 const metrics=[[r.points+' 分','试飞成绩'],[(r.dist/10).toFixed(1)+' 米',hit?'预计距离':'滑翔距离'],[(r.best/10).toFixed(1)+' 米','最大高度']]
 for(const [i,[m,title]] of metrics.entries()){
  const x=101+i*311
  draw(a,m,x,1109,51,ink,700,serif)
  draw(a,title,x+2,1160,28,dim)
 }
 draw(a,'方向 '+(k.angle===0?'正前':(k.angle<0?'左':'右')+Math.abs(k.angle)+'°')+'　仰角 '+k.tilt+'°　力道 '+k.power+'%',102,1253,31,green)
 fill(a,green,96,1290,893,2)
 draw(a,'重返善高  /  纸飞机试飞记录',100,1351,26,dim)
 draw(a,(r.pass?'穿环  ✓':'穿环  –')+'      '+(r.goal?'落圈  ✓':'落圈  –'),987,1353,27,red,700,sans,'right')
 return c
}
