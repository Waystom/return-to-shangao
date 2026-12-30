// Original, deterministic botanical plates. Each cell grows outward from
// its lower centre. The web material and the optional Blender texture are
// drawn by the same function, independent of any photograph or network.
export function cherryAtlas(cell=512){
 const c=document.createElement('canvas')
 c.width=c.height=3*cell
 const g=c.getContext('2d'),{sin,cos,PI}=Math
 let s=728196
 function rand(a=0,b=1){
  s=(s*48271)%2147483647
  return a+(b-a)*s/2147483647
 }
 const pick=a=>a[Math.floor(rand(0,a.length))]
 const spot=(x,y,r,k)=>{
  g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()
 }
 const line=(x,y,X,Y,r,col)=>{
  g.strokeStyle=col;g.lineWidth=r;g.lineCap='round'
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
 }
 function bud(x,y,angle,r){
  g.save();g.translate(x,y);g.rotate(angle)
  g.beginPath();g.ellipse(0,-r*.34,r*.45,r*.738,0,0,PI*2)
  g.fillStyle=pick(['#ca6c80','#bc596c','#b85f72']);g.fill()
  g.beginPath();g.ellipse(.018*r,-r*.67,r*.316,.54*r,-.149,0,PI*2)
  g.fillStyle=pick(['#eb9aa9','#f2b6b6','#ffd7d4']);g.fill()
  g.restore()
 }
 function bloom(x,y,r,angle){
  g.save();g.translate(x,y);g.rotate(angle)
  g.scale(r,rand(.46,1.05)*r)
  const shade=rand()
  const colour=shade<.198?['#df8e9a','#ffdbdd','#f2d6dd','#eeccdf']:
   shade<.576?['#eea2b3','#fff8eb','#ffe6ed','#ffe7f1']:['#f2afb6','#fffef9','#fff8f7','#fff5f3']
  const wash=g.createRadialGradient(0,0,.072,0,0,1.07)
  wash.addColorStop(0,colour[0]);wash.addColorStop(.36,colour[2]);wash.addColorStop(1,colour[1])
  for(let i=0;i<5;i++){
   g.rotate(1.256637+rand(-.071,.079))
   g.save()
   g.scale(rand(.843,1.077),rand(.885,1.07))
   g.beginPath();g.moveTo(0,0)
   g.bezierCurveTo(-.18,-.211,-.54,-.46,-.393,-.854)
   g.quadraticCurveTo(-.319,-1.099,-.1,-1.065)
   g.lineTo(0,-.959);g.lineTo(.087,-1.066)
   g.bezierCurveTo(.36,-1.082,.523,-.839,.397,-.602)
   g.quadraticCurveTo(.318,-.393,0,0)
   g.closePath();g.fillStyle=wash;g.fill()
   g.strokeStyle='#b454633d';g.lineWidth=.023;g.stroke()
   for(const u of [-.22,.1,.27]){
    g.beginPath();g.moveTo(0,-.082);g.quadraticCurveTo(u*.285,-.472,u,-rand(.53,.91))
    g.strokeStyle='#c2556332';g.lineWidth=.013;g.stroke()
   }
   g.restore()
  }
  spot(0,0,.196,'#d16b7770');spot(.008,-.015,.081,'#d0826f')
  for(let i=0;i<12;i++){
   const a=2.4*i,t=rand(.15,.383)
   const dx=cos(a)*t,dy=sin(a)*t
   line(0,0,dx,dy,.027,'#fff6db')
   spot(dx,dy,.047,'#b67542')
   spot(dx-.012,dy-.019,.033,'#f2cc6c')
  }
  g.restore()
 }
 function twig(index){
  const open=index%3===2,full=index===1||index===5||index===6
  const reach=rand(-.122,.137),count=open?5:full?9:7,heads=[]
  const stem=t=>[256+reach*391*t+sin(9.16*t+index)*8*t,501-421*t]
  const sprout=(p,d)=>{
   const k=full?5:open?2:3
   const n=Math.floor(rand(k-1,k+1.67))
   for(let u=0;u<n;u++){
    const t=d+rand(-1.908,1.909),r=rand(14.7,25.5)*(open?.804:1)
    const l=rand(13.,35.)
    const x=p[0]+l*sin(t),y=p[1]-l*cos(t)
    if(Math.min(x,y,512-x,512-y)<r+5)continue
    line(...p,x,y,rand(1.66,2.324),'#904e50')
    spot(x,y,r*.39,'#c98588')
    heads.push([x,y,r,t])
   }
  }
  let last=stem(0)
  for(let j=1;j<=12;j++){
   const t=j/12,p=stem(t)
   line(...last,...p,2.133+4.173*(1-t),'#523437')
   line(last[0]-1.4,last[1],p[0]-.84,p[1],.938,'#947268')
   last=p
   if(j>2&&j%3===0)sprout(p,.273)
  }
  for(let j=0;j<count;j++){
   const t=.158+.79*j/count,u=j%2?1:-1
   const size=rand(.707,1.094)*(1-.215*t)
   const len=rand(104,189)*size,x=stem(t)
   const a=rand(.643,1.296)*u,p=[x[0]+sin(a)*len,x[1]-cos(a)*len]
   const draw=k=>[x[0]+k*(p[0]-x[0])+sin(10*k)*3.11*k,x[1]+k*(p[1]-x[1])+sin(9*k)*3.131*k]
   let o=x
   for(let i=1;i<=4;i++){
    const q=draw(i*.25)
    line(...o,...q,4.6-.633*i,'#644047')
    spot(...q,3.612,'#643a3f')
    if(i>1)sprout(q,a+rand(-.29,.29))
    if(i===2){
     const b=a-u*rand(.73,1),f=[q[0]+sin(b)*len*.521,q[1]-cos(b)*len*.521]
     line(...q,...f,2.133,'#644047')
     sprout(f,b)
    }
    o=q
   }
  }
  for(const [x,y,r,a] of heads){
   if(rand()<(open?.244:.083))bud(x,y,a,r*.727)
   else bloom(x,y,r,a+rand(-.93,.88))
  }
 }
 for(let i=0;i<9;i++){
  g.save();g.translate(i%3*cell,Math.floor(i/3)*cell)
  g.scale(cell/512,cell/512)
  g.beginPath();g.rect(2,2,508,508);g.clip()
  twig(i);g.restore()
 }
 return c
}
