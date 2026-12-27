// Only for immutable flat campus batches. Compare all five streams, including
// the two bytes of the printed atlas, signed normals and AO chart seams. A
// collision just misses reuse. Never merge by distance or reorder a face.
// The fixed scratch buffers can be released as soon as the campus is ready.
export function campusIndex(T){
 const slot=new Int32Array(1<<14)
 let sources=new Uint32Array(0),indices=sources
 return function index(g){
  const {position:p,normal:n,color:c,kind:k,surfaceShadow:s}=g.attributes
  if(g.index||!p||!k||!n||!c||p.count<48||Object.keys(g.attributes).length!==(s?5:4))return
  const count=p.count
  if(count>sources.length){
   sources=new Uint32Array(count)
   indices=new Uint32Array(count)
  }
  const pos=new Uint32Array(p.array.buffer,p.array.byteOffset,p.array.length)
  const norm=n.array,color=c.array,kind=k.array,uv=s?new Uint32Array(s.array.buffer,s.array.byteOffset,count):null
  let used=0
  slot.fill(-1)
  for(let i=0,v=0;i<count;i++,v+=3){
   const x=pos[v],y=pos[v+1],z=pos[v+2]
   // Adjacent walls, floor and ceiling often have identical coordinates.
   // Put their different normals and shadow charts in different slots so
   // one surface does not keep evicting the next. Still compare every byte.
   const face=(norm[v]&255)|((norm[v+1]&255)<<8)|((norm[v+2]&255)<<16)|(kind[i]<<24)
   const h=(Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca77)^Math.imul(z,0xc2b2ae3d)^
    Math.imul(face,0x1b873593)^Math.imul(uv?uv[i]:0,0x119de1f3))>>>18
   const j=slot[h],prior=j<0?0:sources[j],u=3*prior
   if(j>=0&&pos[u]===x&&pos[u+1]===y&&pos[u+2]===z&&
      kind[prior]===kind[i]&&(!uv||uv[prior]===uv[i])&&
      color[v]===color[u]&&color[v+1]===color[u+1]&&color[v+2]===color[u+2]&&
      norm[v]===norm[u]&&norm[v+1]===norm[u+1]&&norm[v+2]===norm[u+2]){
    indices[i]=j
    continue
   }
   sources[used]=i
   indices[i]=slot[h]=used++
  }
  // WebGL reserves the largest index for primitive restart.
  const small=used<=65535
  if((count-used)*(s?23:19)<=count*(small?2:4))return
  const idx=small?new Uint16Array(indices.subarray(0,count)):indices.slice(0,count)
  const P=new Float32Array(3*used),N=new Int8Array(3*used),C=new Uint8Array(3*used),K=new Uint8Array(used)
  const U=uv&&new Uint32Array(used),src=p.array
  for(let i=0,t=0;i<used;i++,t+=3){
   const j=sources[i],v=3*j
   P[t]=src[v];P[t+1]=src[v+1];P[t+2]=src[v+2]
   N[t]=norm[v];N[t+1]=norm[v+1];N[t+2]=norm[v+2]
   C[t]=color[v];C[t+1]=color[v+1];C[t+2]=color[v+2]
   K[i]=kind[j]
   if(uv)U[i]=uv[j]
  }
  for(const [a,b] of [[p,P],[n,N],[c,C],[k,K],[s,U&&new Uint16Array(U.buffer)]]){
   if(a){a.array=b;a.count=used}
  }
  g.setIndex(new T.BufferAttribute(idx,1))
 }
}


// Three's generic BufferGeometry path scans the same immutable attributes
// again in visibility setup. Cache both shapes, with Three's exact radius.
export function campusBounds(T,g){
 const a=g.attributes.position.array
 if(!a.length||g.morphAttributes.position)return
 let x=a[0],y=a[1],z=a[2],X=x,Y=y,Z=z
 const {min,max}=Math
 for(let i=3;i<a.length;i+=3){
  const u=a[i],v=a[i+1],w=a[i+2]
  x=min(x,u);y=min(y,v);z=min(z,w)
  X=max(X,u);Y=max(Y,v);Z=max(Z,w)
 }
 g.boundingBox=new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z))
 const center=g.boundingBox.getCenter(new T.Vector3())
 let radius2=0
 for(let i=0;i<a.length;i+=3){
  const dx=a[i]-center.x,dy=a[i+1]-center.y,dz=a[i+2]-center.z
  radius2=max(radius2,dx*dx+dy*dy+dz*dz)
 }
 g.boundingSphere=new T.Sphere(center,Math.sqrt(radius2))
}
