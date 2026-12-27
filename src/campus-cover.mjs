// Conservative software occlusion for the *current* perspective camera.
// Never approximate a window, a gap between walls or a painted sign as
// solid. Accept only complete axis-aligned quads from immutable, double
// sided, opaque batches. Packed data retains a reference to its owner.
const {abs,min,max,ceil,floor}=Math
export function opaquePanels(p){
 const list=[]
 for(let i=0;i+17<p.length;i+=9){
  const x=p[i],y=p[i+1],z=p[i+2]
  let a,b
  if(x===p[i+3]&&x===p[i+6]){
   if(x!==p[i+9]||x!==p[i+12]||x!==p[i+15])continue
   a=1;b=2
  }else if(y===p[i+4]&&y===p[i+7]){
   if(y!==p[i+10]||y!==p[i+13]||y!==p[i+16])continue
   a=0;b=2
  }else if(z===p[i+5]&&z===p[i+8]){
   if(z!==p[i+11]||z!==p[i+14]||z!==p[i+17])continue
   a=0;b=1
  }else continue
  const u=min(p[i+a],p[i+3+a],p[i+6+a])
  const U=max(p[i+a],p[i+3+a],p[i+6+a])
  if(U-u<.76)continue
  const v=min(p[i+b],p[i+3+b],p[i+6+b])
  const V=max(p[i+b],p[i+3+b],p[i+6+b])
  if(V-v<.76||(U-u)*(V-v)<3)continue
  let code=0
  for(let j=i;j<i+18;j+=3){
   const s=p[j+a],t=p[j+b]
   if((s!==u&&s!==U)||(t!==v&&t!==V)){code=0;break}
   code|=1<<((s===U?1:0)+(t===V?2:0)+(j>=i+9?4:0))
  }
  if(code!==0x7e&&code!==0xe7&&code!==0xbd&&code!==0xdb)continue
  list.push(a===0?u:x,a===1?u:b===1?v:y,b===2?v:z,4*a,4*b,U-u,V-v)
  i+=9
 }
 return new Float64Array(list)
}


// Each cell holds a lower bound on 1 / view depth over its WHOLE area.
// An unknown cell has depth zero. The outer edges are eroded, never filled
// from neighbouring samples. A rectangle that touches the near plane gets
// clipped in homogeneous space. No test relies on last frame's projection.
export function visibilityMap(res=160){
 let W=0,H=0,M,near,far,halfX,halfY,grid
 const P=new Float64Array(12)
 const X=new Float64Array(6),Y=new Float64Array(6),Z=new Float64Array(6)
 const left=new Float64Array(res),right=new Float64Array(res)
 const A=new Float64Array(16)
 const begin=(matrix,n,f,aspect)=>{
  M=matrix.elements
  for(let i=0;i<16;i++)A[i]=abs(M[i])
  near=max(.12,n+.028);far=f-.16
  const h=aspect<1?res:max(42,Math.round(res/aspect))
  const w=aspect>=1?res:max(42,Math.round(res*aspect))
  if(h!==H||w!==W)grid=new Float32Array(h*w)
  else grid.fill(0)
  W=w;H=h;halfX=W*.5;halfY=H*.5
 }
 function cover(x,y,z,dx,dy,dz,ex,ey,ez,clip){
  P[0]=x;P[1]=y;P[2]=z
  P[3]=x+dx;P[4]=y+dy;P[5]=z+dz
  P[6]=x+dx+ex;P[7]=y+dy+ey;P[8]=z+dz+ez
  P[9]=x+ex;P[10]=y+ey;P[11]=z+ez
  let n=0
  for(let i=0,j=9;i<12;j=i,i+=3){
   const w=P[i+2]
   if(clip){
    const q=P[j+2]
    if((w>near)!==(q>near)){
     const t=(near-q)/(w-q)
     X[n]=halfX*(1+(P[j]+t*(P[i]-P[j]))/near)
     Y[n]=halfY*(1+(P[j+1]+t*(P[i+1]-P[j+1]))/near)
     Z[n++]=1/near
    }
    if(w<=near)continue
   }
   X[n]=halfX*(1+P[i]/w);Y[n]=halfY*(1+P[i+1]/w);Z[n++]=1/w
  }
  if(n<3)return
  let a=W,b=0,c=H,d=0
  for(let i=0;i<n;i++){
   a=min(a,X[i]);b=max(b,X[i]);c=min(c,Y[i]);d=max(d,Y[i])
  }
  a=max(0,ceil(a));c=max(0,ceil(c));b=min(W,floor(b))-1;d=min(H,floor(d))-1
  if(b<a||d<c)return
  const x1=X[1]-X[0],x2=X[2]-X[0],y1=Y[1]-Y[0],y2=Y[2]-Y[0]
  const area=x1*y2-x2*y1
  if(abs(area)<.01)return
  const sign=area<0?-1:1
  left.fill(a,c,d+1);right.fill(b,c,d+1)
  for(let i=0,j=n-1;i<n;j=i++){
   const u=sign*(Y[j]-Y[i]),v=sign*(X[i]-X[j])
   const k=u*(.5-X[j])+v*(.5-Y[j])-.548*(abs(u)+abs(v))
   if(abs(u)<1e-10){
    if(abs(v)<1e-10)return
    if(v>0)c=max(c,ceil((-k+1e-6)/v))
    else d=min(d,floor((-k+1e-6)/v))
    if(c>d)return
    continue
   }
   const f=-v/u,h=-k/u
   if(u>0)for(let r=c;r<=d;r++)left[r]=max(left[r],r*f+h)
   else for(let r=c;r<=d;r++)right[r]=min(right[r],r*f+h)
  }
  // Reciprocal view depth is affine in screen space for a plane. Its
  // minimum over each cell is at one of the four outside corners.
  const z1=Z[1]-Z[0],z2=Z[2]-Z[0]
  const ux=(z1*y2-z2*y1)/area,uy=(z2*x1-z1*x2)/area
  const base=Z[0]+(.5-X[0])*ux+(.5-Y[0])*uy-.51*(abs(ux)+abs(uy))-.000002
  for(let r=c;r<=d;r++){
   const lo=ceil(left[r]),hi=floor(right[r])
   for(let s=lo,t=r*W+lo;s<=hi;s++,t++){
    const depth=base+ux*s+uy*r
    if(depth>grid[t])grid[t]=depth
   }
  }
 }
 function add(p){
  for(let i=0;i<p.length;i+=7){
   const a=p[i],b=p[i+1],c=p[i+2],u=p[i+3],v=p[i+4],s=p[i+5],t=p[i+6]
   const z=a*M[3]+b*M[7]+c*M[11]+M[15],dz=s*M[u+3],ez=t*M[v+3]
   const hi=z+max(0,dz)+max(0,ez)
   if(hi<=near||hi>=far)continue
   const x=a*M[0]+b*M[4]+c*M[8]+M[12],dx=s*M[u],ex=t*M[v]
   if(x+max(0,dx)+max(0,ex)<-hi||x+min(0,dx)+min(0,ex)>hi)continue
   const y=a*M[1]+b*M[5]+c*M[9]+M[13],dy=s*M[u+1],ey=t*M[v+1]
   if(y+max(0,dy)+max(0,ey)<-hi||y+min(0,dy)+min(0,ey)>hi)continue
   const lo=z+min(0,dz)+min(0,ez)
   if(lo>near&&((abs(dx)+abs(ex)+hi-lo)*halfX<lo||(abs(dy)+abs(ey)+hi-lo)*halfY<lo))continue
   cover(x,y,z,dx,dy,dz,ex,ey,ez,lo<=near)
  }
 }
 function hidden(x,y,z,u,v,w){
  const d=x*M[3]+y*M[7]+z*M[11]+M[15]
  const radius=u*A[3]+v*A[7]+w*A[11]
  const l=d-radius
  if(l<=near+.15)return false
  const nearScale=1/l,farScale=1/(d+radius)
  const p=x*M[0]+y*M[4]+z*M[8]+M[12],pu=u*A[0]+v*A[4]+w*A[8]
  const q=x*M[1]+y*M[5]+z*M[9]+M[13],qv=u*A[1]+v*A[5]+w*A[9]
  const a=max(0,floor(halfX*(1+(p-pu)*(p<pu?nearScale:farScale))-.013))
  const b=min(W-1,floor(halfX*(1+(p+pu)*(p>-pu?nearScale:farScale))+.013))
  const c=max(0,floor(halfY*(1+(q-qv)*(q<qv?nearScale:farScale))-.013))
  const e=min(H-1,floor(halfY*(1+(q+qv)*(q>-qv?nearScale:farScale))+.013))
  if(b<a||e<c)return false
  const front=1/(l-.082)
  if(grid[c*W+a]<=front||grid[c*W+b]<=front||grid[e*W+b]<=front||grid[e*W+a]<=front)return false
  for(let r=c;r<=e;r++){
   const end=r*W+b
   for(let j=r*W+a;j<=end;j++)if(grid[j]<=front)return false
  }
  return true
 }
 function box({min:a,max:b}){
  return hidden(.5*(a.x+b.x),.5*(a.y+b.y),.5*(a.z+b.z),.5*(b.x-a.x)+.02,.5*(b.y-a.y)+.02,.5*(b.z-a.z)+.02)
 }
 return {begin,add,hidden,box,read:()=>({grid,W,H})}
}
