import {T} from './vendor/district117.mjs'
// Same centre lines as tools/routes.cjs, always projected by the active camera.
// They represent selected walkable segments, not classroom boundaries.
const bays=[-68.1,-31.12,10.05,49.26]
const rowNames=['实验楼','一号楼','二号楼','三号楼']
export function passages(){
 const canvas=document.getElementById('passages'),ctx=canvas.getContext('2d')
 const pt=new T.Vector3(),pieces=[],buttons=[]
 function paint(cam,v){
  canvas.hidden=!v?.cut||!v?.lines
  pieces.length=buttons.length=0
  if(canvas.hidden)return
  let w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,2)
  let width=Math.round(w*dpr),height=Math.round(h*dpr)
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.clearRect(0,0,w,h)
  ctx.lineCap='round';ctx.lineJoin='round'
  const z=(v.cut-1)*3.8+.342
  const project=([x,y])=>{
   pt.set(x,z,-y).project(cam)
   return [(pt.x+1)*.5*w,(1-pt.y)*h*.5,pt.z]
  }
  function segment(seq,color){
   const list=seq.map(project)
   for(let i=1;i<seq.length;i++){
    const a=list[i-1],b=list[i]
    if(Math.max(a[2],b[2])>1)continue
    pieces.push([seq[i-1],seq[i],a,b])
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])
    ctx.strokeStyle='#18291fa3';ctx.lineWidth=5.1;ctx.stroke()
    ctx.strokeStyle=color;ctx.lineWidth=2.8;ctx.stroke()
   }
   for(const [x,y,t] of list){
    if(t>1)continue
    ctx.fillStyle='#fffce4';ctx.strokeStyle='#162c25';ctx.lineWidth=1.2
    ctx.beginPath();ctx.arc(x,y,3.6,0,Math.PI*2);ctx.fill();ctx.stroke()
   }
  }
  const used=[]
  const avoid=['airStudy','airNorth','airTip'].map(id=>document.getElementById(id).getBoundingClientRect()).filter(b=>b.width&&b.height)
  function label(a,text,tone='#143831ec',side=-1,walk=null){
   const [x,y,t]=project(a)
   if(t>1||x<31||y<15||x>w-31||y>h-10)return
   let small=w<650,sz=small?10.5:12.5
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='500 '+sz+'px "Noto Sans CJK SC","Microsoft YaHei",sans-serif'
   const L=ctx.measureText(text).width+(small?13:19),H=sz+12,yy=y+side*(H*.5+10)
   if(avoid.some(b=>x+L*.5+3>b.left&&x-L*.5-3<b.right&&yy+H*.5+2>b.top&&yy-H*.5-2<b.bottom))return
   if(used.some(([xx,cy,l])=>Math.abs(x-xx)<(L+l)*.5+3&&Math.abs(cy-yy)<H+2))return
   used.push([x,yy,L])
   if(walk)buttons.push([x,yy,L,H,walk])
   ctx.beginPath();ctx.roundRect(x-L*.5,yy-H*.5,L,H,6)
   ctx.fillStyle=tone;ctx.fill()
   ctx.fillStyle='#fff6df';ctx.fillText(text,x,yy-.5)
  }
  const main='#fcd16d'
  segment([...bays.map(y=>[-48.52,y]),[-49,60]],main)
  for(const [i,y] of bays.entries())segment([[-48.52,y],[i?-107.56:-106,y]],main)
  // The pupil count starts at the east junction, never at the river.
  // Room labels take the visitor to the corresponding reachable door.
  const wing=({2:1,3:3,5:2,6:3})[v.zone]
  if(wing){
   const y=bays[wing],entry=[-66.01,-29.091,11.99,50.627][wing]
   const north=[-57.10,-20.10,20.9,62.44][wing]
   const door='#176154f6',brass='#794420f5',small=w<600,portrait=w<h
   const upper=v.cut>1
   const marks=upper?[null,'第四间','第三间','第二间','第一间','教师办公室']:[
    null,[null,'教室','教室','教室'][wing],wing===3?'办公室＊':null,wing===3?'教室':null,null,null
   ]
   const stairY=entry+(wing===3?1.85:1.28)
   segment([[-99.99,y],[-99.99,stairY]],'#64f5d0')
   segment([[-104.17,y],[-104.17,entry+1.514]],'#64f5d0')
   label([-105.72,entry+(north-entry)*.64],small?'厕所':'卫生间',door,0,[-106.8,y,.35])
   label([-100.979,entry+(north-entry)*.36],small?'楼梯':'楼梯间',brass,0,[-100.527,y,-.072])
   label([-107.526,y],small?'窗台':'临河窗台',brass,portrait?-1:1,[-105.403,y,-1.496])
   for(let i=1;i<=5;i++){
    const room=marks[i]
    if(!room||v.zone===6&&i>1)continue
    const x=-108.36+i*9.468
    const faculty=room.includes('办公室')
    const X=x+(faculty?8.136:1.332)
    segment([[X,y],[X,entry+1.621]],'#68f6dc')
    label([x+4.734,entry+.644*(north-entry)],small&&faculty?'办公室':room,faculty?brass:door,0,[X,entry+.958,faculty?-.606:.958])
   }
   if(!upper){
    const text=['','校史馆','架空展廊＊','毕业展廊＊'][wing]
    const bx=[0,-62.91,-67.58,-65.31][wing],by=[0,-24.43,14.64,53.88][wing]
    label([-60.04,by],text,door,0,[bx,by,-1.57])
    if(v.zone===2)label([-49.12,-15.8],'校史长廊＊',door,1,[-48.333,-21.175,-.442])
    if(wing===1)label([-79.61,by],'阅览室＊',door,0,[-79.95,-25.99,.024])
   }
   label([-48.52,y],'长廊',brass,portrait?-1:1,[-48.52,y,-1.571])
  }
  if(v.cut===2)segment([[-49,60],[-49,64.22],[-53.78,64.22],[-53.78,91.63],[-82,91.63]],'#68f6dc')
  if(v.cut===1&&v.zone===2)segment([[-36.48,-24.43],[-48.52,-24.43],[-62.91,-24.43]],'#75f7de')
  if(v.zone===0&&w>650){
   for(let j=0;j<4;j++)label([-106,bays[j]],rowNames[j])
   label([-106,96],'综合实践楼')
   if(v.cut===2)label([-53.78,76],'二楼连廊','#14665cec',1)
  }
  if(v.zone===4)label([-53.78,76],v.cut===2?'通往综合实践楼':'本层无连廊',v.cut===2?'#14665cec':'#78391cea',1)
 }
 function hit(x,y,cam,n){
  for(const [u,v,w,h,spot] of buttons)if(Math.abs(x-u)<w*.5+3&&Math.abs(y-v)<h*.5+4)return spot
  const z=(n-1)*3.8+.342
  let p=new T.Vector3(x/innerWidth*2-1,1-y/innerHeight*2,.25).unproject(cam).sub(cam.position)
  if(p.y>-.0001)return
  p.multiplyScalar((z-cam.position.y)/p.y).add(cam.position)
  let best=14,spot=null
  for(const [a,b] of pieces){
   let X=b[0]-a[0],Y=b[1]-a[1],t=T.MathUtils.clamp(((p.x-a[0])*X+(-p.z-a[1])*Y)/(X*X+Y*Y),0,1)
   let cx=a[0]+X*t,cy=a[1]+Y*t
   const q=new T.Vector3(cx,z,-cy).project(cam)
   let dist=Math.hypot((q.x+1)*innerWidth*.5-x,(1-q.y)*innerHeight*.5-y)
   if(dist<best){best=dist;spot=[cx,cy,Math.atan2(X,Y)]}
  }
  return spot
 }
 return {paint,hit}
}
