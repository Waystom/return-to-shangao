import * as T from 'three';
// Only this dated visible stretch of the west-facing street front. Retain
// the existing projected ground storeys and do not model any tenant entry.
export const LUOXING_EAST_COLONNADE=Object.freeze({
 way:1344086064,capture:'2022-12',sameIn2025:null,
 y:Object.freeze([626.26,649.94]),
 pano:Object.freeze(['0902450012221221115023178AI','0902450012221221115024225AI','0902450012221221115025335AI']),
 limits:'罗星路东南侧，施家南路临街西立面局部浅色细柱及薄挑檐。不复刻招牌或店内，不改变首层、原占地和通行；柱数和2025沿用未核。'
});
const a=[-334.6,657.8],b=[-326.8,583.2],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
const nx=dy/len,ny=-dx/len;
const ys=[628.4,632.55,636.7,640.85,645,648.8];
const close=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.055;
export function luoxingEastColonnadePoint(y,n=0){
 return [a[0]+(y-a[1])*dx/dy+n*nx,y+n*ny];
}
export function paintLuoxingEastColonnade({box,area},id,polygon){
 if(id!==LUOXING_EAST_COLONNADE.way||!polygon.some((p,i)=>{
  const q=polygon[(i+1)%polygon.length];
  return close(p,a)&&close(q,b)||close(p,b)&&close(q,a);
 }))return false;
 const [lo,hi]=LUOXING_EAST_COLONNADE.y;
 const mid=(lo+hi)/2;
 box(...luoxingEastColonnadePoint(mid,(1.17-.024)/2),3.88,(hi-lo)*len/Math.abs(dy),.18,1.194,0xbdbdb0,Math.atan2(dy,dx));
 const base=.071,top=3.796,r=.138;
 const g=new T.CylinderGeometry(r,r,top-base,12);
 const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0xcbc8b8,roughness:.94}),ys.length);
 m.name='罗星路东南 · 薄檐下细圆柱';
 for(const [i,y] of ys.entries()){
  const [x,z]=luoxingEastColonnadePoint(y,.944);
  m.setMatrixAt(i,new T.Matrix4().makeTranslation(x,(top+base)/2,-z));
 }
 m.castShadow=m.receiveShadow=true;
 m.computeBoundingSphere();
 area(mid).group.add(m);
 return true;
}
