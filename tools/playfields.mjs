// Regenerate after art edits with node tools/playfields.mjs --write.
// The walk mask is physical clearance. The sight mask comes from a horizontal
// section of the building at 1.37 m, so legs of a desk do not hide a student.
import {walkGrid} from './walk-grid.mjs'
import {grounds} from '../shared/playgrounds.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {round,min,max,abs,hypot}=Math
const places=grounds.map(g=>{
 const [x,y,r,t]=g.rect.map(n=>round(n*10))
 const w=r-x+1,h=t-y+1
 const tiles=new Uint8Array(w*h)
 return {g,x,y,r,t,w,h,tiles,level:g.z*1000+1370}
})
const env=walkGrid((ax,ay,az,bx,by,bz,cx,cy,cz,door)=>{
 const low=min(az,bz,cz),high=max(az,bz,cz)
 for(const field of places){
  const {tiles,w,h,x,y,r,t,level,g}=field
  if(low>level||high<=level||max(ax,bx,cx)<100*x||min(ax,bx,cx)>100*r||max(ay,by,cy)<100*y||min(ay,by,cy)>100*t)continue
  if(door&&abs(az-g.z*1000)>.1)continue
  const hits=[]
  function cross(a,b,c,d,e,f){
   if((c>level)===(f>level))return
   const k=(level-c)/(f-c)
   hits.push([(a+(d-a)*k)*.01-x,(b+(e-b)*k)*.01-y])
  }
  if(door)hits.push([ax*.01-x,ay*.01-y],[bx*.01-x,by*.01-y])
  else{cross(ax,ay,az,bx,by,bz);cross(bx,by,bz,cx,cy,cz);cross(cx,cy,cz,ax,ay,az)}
  if(hits.length!==2)continue
  const [[a,b],[d,e]]=hits,N=Math.ceil(hypot(a-d,b-e)*3)||1
  for(let k=0;k<=N;k++){
   const i=round(a+(d-a)*k/N),j=round(b+(e-b)*k/N)
   if(i>=0&&i<w&&j>=0&&j<h)tiles[j*w+i]=2
  }
 }
})
function bake({g,w,h,x,y,tiles}){
 const [px,py]=g.start
 env.pos(px,py,g.u)
 const cells=new Uint8Array(w*h)
 const start=(round(py*10)-y)*w+round(px*10)-x
 for(let j=0,n=0;j<h;j++)for(let i=0;i<w;i++,n++){
  const a=(x+i)*.1,b=(y+j)*.1
  if(!tiles[n]&&env.walk(a,b)&&abs(env.height(a,b)-g.z)<.045)cells[n]=1
 }
 assert.equal(cells[start],1,'Blocked starting point '+g.id)
 const q=[start]
 for(let k=0;k<q.length;k++){
  const n=q[k]
  if(cells[n]!==1)continue
  cells[n]=2
  tiles[n]|=1
  if(n%w&&cells[n-1]===1)q.push(n-1)
  if(n%w<w-1&&cells[n+1]===1)q.push(n+1)
  if(cells[n-w]===1)q.push(n-w)
  if(cells[n+w]===1)q.push(n+w)
 }
 const data=[]
 let last=-1,reps=0
 function emit(){if(reps)data.push((reps-1)*4+last)}
 for(let i=0;i<tiles.length;i++){
  const v=tiles[i]^(tiles[i-w]||0)
  if(last!==v||reps===64){emit();last=v;reps=0}
  reps++
 }
 emit()
 const n=cells.filter(x=>x===2).length
 console.log(g.id,'m²',n/100,'isolated',cells.filter(x=>x===1).length/100,'walk/sight overlap',tiles.filter(v=>v===3).length,'of',n,'RLE',data.length)
 if(process.argv.includes('--plot')){
  const scale=+process.env.PLOT||5
  for(let row=h-1;row>=0;row-=scale){
   let s=''
   for(let col=0;col<w;col+=scale){
    let b=0,a=0,lit=0,o=0
    for(let i=col;i<min(col+scale,w);i++)for(let j=row;j>max(row-scale,-1);j--){
     const k=j*w+i
     lit+=(tiles[k]>>1);a+=(tiles[k]&1);b++;o+=+(cells[k]===1)
    }
    s+=Math.abs((x+col)-px*10)<scale*.5&&Math.abs(y+row-py*10)<scale*.5?'S':lit?'#':a/b>.77?' ':a?'.':o?'+':'░'
   }
   console.log(((y+row)/10).toFixed(1).padStart(6),s)
  }
  console.log('       '+Array.from({length:Math.ceil(w/scale/10)},(_,k)=>((x+k*scale*10)/10).toString().padEnd(10)).join(''))
 }
 return {x,y,w,h,field:Buffer.from(data).toString('base64')}
}
const output=Object.fromEntries(places.map(f=>[f.g.id,bake(f)]))
const path='shared/playfields.mjs'
const source='// Generated from the campus walk and eye-height geometry by tools/playfields.mjs.\nexport const fields='+JSON.stringify(output,null,1)+'\n'
if(process.argv.includes('--write'))writeFileSync(path,source)
else if(!process.argv.includes('--plot'))assert.ok(source===readFileSync(path,'utf8'),'校园变化后，请重新生成各场地的通行和视线数据')
