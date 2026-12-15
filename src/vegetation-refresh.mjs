// LOD selection and draw order stay unchanged. This only avoids rewriting
// stable instance slots (and uploading unused capacity) when the viewer moves.
const lastSlots=new WeakMap();
export function refreshVegetation(list,meshes,x,y,exclude){
 const counts=[0,0],first=[Infinity,Infinity],last=[-1,-1];
 const slots=meshes.map(mesh=>{
  if(!lastSlots.has(mesh))lastSlots.set(mesh,[]);
  return lastSlots.get(mesh);
 });
 for(const matrix of list){
  const tx=matrix.elements[12],ty=-matrix.elements[14];
  if(exclude?.(tx,ty))continue;
  const distance=(x-tx)**2+(y-ty)**2;
  if(distance>51529)continue;
  const k=distance>49*49?1:0,i=counts[k]++;
  // The original source transforms are immutable after world loading.
  if(slots[k][i]===matrix)continue;
  slots[k][i]=matrix;
  meshes[k].setMatrixAt(i,matrix);
  if(i<first[k])first[k]=i;
  last[k]=i;
 }
 for(let k=0;k<2;k++){
  const mesh=meshes[k];mesh.count=counts[k];
  if(last[k]<0)continue;
  const attr=mesh.instanceMatrix;
  const from=first[k]*16,to=(last[k]+1)*16;
  // A patch can be out of camera while several positions are rebuilt.
  // Coalesce the pending uploads but never drop unconsumed changes.
  // Three removes these ranges after a buffered upload.
  const pending=attr.updateRanges[0];
  if(pending){
   const start=Math.min(pending.start,from),end=Math.max(pending.start+pending.count,to);
   pending.start=start;pending.count=end-start;
  }else attr.addUpdateRange(from,to-from);
  attr.needsUpdate=true;
 }
}
