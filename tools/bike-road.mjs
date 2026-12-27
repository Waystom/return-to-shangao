// Sample the same authored pavement as walking. Keep both wheel tracks clear
// of bus stops and the rows of bollards. Resolve the sideways displacement
// early, instead of dodging abruptly exactly next to a post. Convert the
// result to two compact polylines used in the browser and by the simulation.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {exteriorRoute as points, exteriorAllowed as ok, exteriorFloorHeight as height} from '../src/vendor/district117.mjs'
const {min,max,sqrt,abs,hypot,round}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
let total=0
const R=points.map(([x,y],i)=>[i?(total+=hypot(x-points[i-1][0],y-points[i-1][1])):0,x,y])
function route(s){
 let i=1
 while(i<R.length-1&&R[i][0]<s)i++
 const [a,x,y]=R[i-1],[b,u,v]=R[i],p=(s-a)/(b-a)
 return [x+(u-x)*p,y+(v-y)*p]
}
const N=Math.ceil(total/.09),step=total/N
function smooth(s){
 let a=0,b=0,h=0
 for(let i=-12;i<=12;i++){
  const [x,y]=route(s+.205*i),w=1-(i/13)**2
  a+=x*w;b+=y*w;h+=w
 }
 return [a/h,b/h]
}
const track=[]
let width=8
for(let i=0;i<=N;i++){
 const s=i*step,[x,y]=smooth(s)
 const [a,b]=smooth(s-.28),[u,v]=smooth(s+.28)
 const l=hypot(u-a,v-b),nx=(v-b)/l,ny=(a-u)/l
 const possible=t=>ok(x+nx*t,y+ny*t)
 let left=0,right=0
 if(!possible(0))throw Error('Curve off pavement at '+[s,x,y])
 while(left> -2.5&&possible(left-.025))left-=.025
 while(right<2.5&&possible(right+.025))right+=.025
 width=min(width,right-left)
 const margin=min(.33,max(.035,(right-left-.947)/2))
 const gap=min(1.32,right-left-2*margin)
 track.push({s,x,y,nx,ny,left:left+margin+gap/2,right:right-margin-gap/2,gap})
}
// Propagate constraints on the centre of the pair, then smooth the curve.
const centre=track.map(t=>clamp(0,t.left,t.right)),gap=track.map(t=>t.gap)
for(let k=0;k<2;k++){
 const start=k?N:0,dir=k?-1:1
 for(let j=1;j<=N;j++){
  const i=start+j*dir,t=track[i]
  centre[i]=clamp(clamp(centre[i],centre[i-dir]-step*.089,centre[i-dir]+step*.089),t.left,t.right)
  gap[i]=min(gap[i],gap[i-dir]+step*.09)
 }
}
const rows=track.map(({s,x,y,nx,ny},i)=>{
 let mean=0,spread=0,w=0
 for(let j=-10;j<=10;j++){
  const k=clamp(i+j,0,N),t=1-(j/11)**2
  mean+=centre[k]*t;spread+=gap[k]*t;w+=t
 }
 const row=[s]
 for(const side of [-1,1]){
  const off=(mean+side*spread*.5)/w
  const u=x+off*nx,v=y+off*ny
  row.push(u,v,height(u,v))
 }
 return row
})
const chosen=[0]
function simplify(i,j){
 const a=rows[i],b=rows[j]
 let dist=1,where=-1
 for(let k=i+1;k<j;k++){
  const p=(k-i)/(j-i)
  for(let h=1;h<=6;h++){
   const delta=abs(rows[k][h]-a[h]-(b[h]-a[h])*p)/(h%3===0?.004:.007)
   if(delta>dist){dist=delta;where=k}
  }
 }
 if(where!==-1){simplify(i,where);simplify(where,j)}
 else chosen.push(j)
}
simplify(0,N)
const clean=chosen.map(i=>rows[i].map(v=>round(v*1000)))
const data='// Metres × 1000. Along, west/east lane coordinates x, y, z. Generated with tools/bike-road.mjs.\nexport const marks=[\n'+clean.map(r=>' '+JSON.stringify(r)).join(',\n')+'\n]\n'
const filename='shared/bike-marks.mjs'
let bad=0,slope=0,worst=3,samples=0,deep=0,shortest=1,fastest=1
for(let i=1;i<clean.length;i++){
 const a=clean[i-1],b=clean[i],num=Math.ceil((b[0]-a[0])/23)
 for(let k=0;k<num;k++){
  const [,x,y,z,u,v,h]=a.map((n,j)=>(n+(b[j]-n)*k/num)*.001)
  for(const [xx,yy,zz] of [[x,y,z],[u,v,h]]){
   if(!ok(xx,yy)){
    if(bad<4)console.log('blocked',i,xx,yy)
    bad++
   }
   deep=max(deep,abs(height(xx,yy)-zz));samples++
  }
  worst=min(worst,hypot(x-u,y-v))
 }
 for(const j of [1,4]){
  const d=hypot(b[j]-a[j],b[j+1]-a[j+1]),ratio=d/(b[0]-a[0])
  shortest=min(shortest,ratio);fastest=max(fastest,ratio)
  slope=max(slope,abs(b[j+2]-a[j+2])/d)
 }
}
console.log({points:chosen.length,width,bad,samples,total,slope,worst,shortest,fastest,deep})
assert.ok(bad===0&&slope<=.15&&worst>.78&&deep<.02)
if(process.argv.includes('--write'))writeFileSync(filename,data)
else assert.equal(readFileSync(filename,'utf8'),data)
