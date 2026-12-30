import {courts} from '../../shared/courts.mjs'
import {sin,cos,pi,tau} from './form.mjs'

// The two 119 pole kits end in their net triangles. Keep all original
// board and rim polygons, then attach individual woven nets on the rings.
export const oldNets=[
 ['球架 · 侧支座与网圈',2168,728,14],
 ['操场 · 白框篮板与红白篮网',2208,768,9]
]
export function unlace(geo,label,data){
 const rule=oldNets.find(([name])=>label==='@'+name)
 if(!rule)return data
 const [,n,start]=rule
 if(n*10!==data.length||data[10*start-1]!==665)throw Error('球架发生了更改')
 for(let j=start;j<n;j++)if(![663,742].includes(data[10*j+9]))throw Error('篮网已改变')
 for(const a of Object.values(geo.attributes)){
  a.count=start*3;a.array=a.array.subarray(0,a.count*a.itemSize)
 }
 return data.subarray(0,start*10)
}

export const hooks=12,turn=tau/hooks
export const depths=[.003,.062,.127,.197,.263,.331,.397,.445]
const rungs=[0,.205,.186,.162,.148,.136,.118,.102]
const step=(r,j)=>hooks*r+(j+hooks)%hooks
export function knotMesh(radius){
 const nodes=[],cords=[],pairs=[]
 const connect=(a,b)=>{
  const p=nodes[a],q=nodes[b]
  cords.push([a,b,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])])
 }
 for(const [row,h] of depths.entries()){
  const r=row?rungs[row]:radius-.005
  for(let j=0;j<hooks;j++){
   const a=turn*(j+(row%2)*.5)
   const id=nodes.push([r*cos(a),r*sin(a),-h])-1
   if(row){
    connect(id,step(row-1,j))
    connect(id,step(row-1,j+(row%2?1:-1)))
   }
  }
  // Weak, non-rendered bending constraints stop open diamonds at the
  // bottom from folding through one another when the ball rebounds.
  if(row)for(let j=0;j<hooks;j++){
   pairs.push([step(row,j),step(row,j+1),2*r*sin(pi/hooks)])
  }
 }
 return {nodes,cords,pairs}
}
export const indoorSide=c=>c.u===1&&c.dy!==0
export function netting(c){
 c.paint('netCotton','篮网 · 暖白编织线','eee9d9',0,.842)
 c.paint('netRed','篮网 · 朱红编织线','d84332',0,.815)
 c.paint('netDark','篮网 · 暗红结','ab3424',0,.881)
 c.paint('netTie','篮网 · 篮圈挂耳','e75628',20,.39,.28)
 function lace(name,locations,style){
  const p=c.part('球场 · 可摆动的篮网',name,{range:46,low:32,shadow:false,nets:locations.map(v=>v.id),
   note:'12 个固定点，7 层网眼。网页版按球的轨迹计算绳网形变。室内练习架的网色参照 2018 与 2022 年活动照片。'})
  const {nodes,cords}=knotMesh(locations[0].radius)
  const paint=row=>style===1||style===2&&row>3?'netRed':'netCotton'
  for(const [i,j] of cords){
   const row=Math.floor(i/hooks)
   p.pipe(nodes[i],nodes[j],row===1?.0057:.00496,paint(row),5,undefined,false)
  }
  for(const [i,[x,y,z]] of nodes.entries()){
   const row=Math.floor(i/hooks)
   if(!row)p.post(x,y,z-.018,.018,.008,'netTie',6,.0088)
   else p.post(x,y,z-.0059,.0118,.0072,paint(row)==='netRed'?'netDark':'netCotton',5,.0069)
  }
  for(const b of locations)p.put(b.x,b.y,b.z)
 }
 lace('体艺馆 · 墙篮朱红网',courts.filter(indoorSide),1)
 lace('食堂前 · 双拼练习网',courts.filter(b=>b.radius===.232),2)
 lace('体艺馆主场与生活区 · 米色球网',courts.filter(b=>b.radius===.227&&!indoorSide(b)),0)
}
