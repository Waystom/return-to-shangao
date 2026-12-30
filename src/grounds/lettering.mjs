import {strokes} from './outlines.mjs'
import {axis,mul} from './form.mjs'

const letters=new Map()
function contains([x,y],ring){
 let result=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[u,v]=ring[j]
  if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)result=!result
 }
 return result
}
function glyph(ch){
 if(letters.has(ch))return letters.get(ch)
 if(ch===' ')return {em:.52,shapes:[]}
 if(!strokes[ch])throw Error('校内字牌缺字 '+ch)
 const data=atob(strokes[ch]),read=i=>data.charCodeAt(i)
 const em=read(0)/224,parts=[]
 let i=1
 while(i<data.length){
  const n=read(i++),line=[]
  for(let j=0;j<n;j++)line.push([(read(i++)-9)/224,(read(i++)-37)/224-.385])
  let area=0
  for(let j=0;j<n;j++)area+=line[j][0]*line[(j+1)%n][1]-line[(j+1)%n][0]*line[j][1]
  parts.push({line,area:Math.abs(area),cutouts:[],hole:false})
 }
 parts.sort((a,b)=>b.area-a.area)
 for(let i=1;i<parts.length;i++){
  const shape=parts[i]
  for(let j=i-1;j>=0;j--){
   const other=parts[j]
   if(!contains(shape.line[0],other.line))continue
   if(!other.hole){shape.hole=true;other.cutouts.push(shape.line)}
   break
  }
 }
 const record={em,shapes:parts.filter(v=>!v.hole)}
 letters.set(ch,record)
 return record
}
// Position is the centre of the line. Vectors specify reading direction
// and up. Thin lettering can be printed flush or given a return.
export function label(p,text,at,size,k='paper',right=[1,0,0],up=[0,0,1],space=.092,depth=0){
 const run=Array.from(String(text),glyph)
 let x=-(run.reduce((v,g)=>v+g.em+space,0)-space)*size/2
 for(const {em,shapes} of run){
  const point=axis(at,right,x)
  for(const {line,cutouts} of shapes)p.extrude(point,mul(right,size),mul(up,size),line,k,depth,cutouts)
  x+=(em+space)*size
 }
 return p
}
