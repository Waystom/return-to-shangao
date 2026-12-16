// Two old rectangular bank prisms ran uninterrupted through the new brick
// canal bridge carriageway. Keep their original rendering in campus mode.
// In exterior mode, at the road only, substitute signed banks with a cut at
// the existing curb on each side. Do not change collision or the world data.
export const BRICK_BRIDGE_BANKS=Object.freeze([
 Object.freeze([36,48,0x6bff5bd5]),Object.freeze([41532,41544,0x9113a155]),
]);
export function prepareExteriorBrickBridgeBanks(T,geo,block,raw,roadY,material){
 if(block!==37||geo.index!==null||raw.length!==2495160)return;
 const verts=geo.getAttribute('position'),color=geo.getAttribute('color'),kind=geo.getAttribute('kind');
 const count=verts?.count??0;
 if(count<249516*3||count%3||color?.itemSize!==3||kind?.itemSize!==1||
    count!==color.count||count!==kind.count)return;
 for(const [a,b,want] of BRICK_BRIDGE_BANKS){
  let h=2166136261;
  for(let n=a*10;n<b*10;n++)h=Math.imul(h^raw[n],16777619);
  if((h>>>0)!==want)return;
 }
 const points=[],colors=[],kinds=[];
 for(const [a,b] of BRICK_BRIDGE_BANKS)for(const s of [-1,1]){
  for(let face=a;face<b;face++)for(let v=0;v<3;v++){
   const i=face*10+v*3,j=face*3+v,x=raw[i]/1000,h=raw[i+2]/1000;
   // Reuse the old faces, heights and materials. Only the inner cap moves.
   const y=raw[i+1]===(s<0?-300000:520000)?raw[i+1]/1000:roadY(x)+s*16.4;
   points.push(x,h,-y);
   colors.push(color.array[j*3],color.array[j*3+1],color.array[j*3+2]);kinds.push(kind.array[j]);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geometry.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));
 geometry.setAttribute('kind',new T.Uint8BufferAttribute(kinds,1));
 geometry.computeVertexNormals();
 const banks=new T.Mesh(geometry,material);
 banks.castShadow=banks.receiveShadow=true;
 banks.name='砖桥港 · 原岸线在桥面下断开';
 banks.visible=false;
 // Compose with the independently signed park groups, if there are any.
 // Scalar material still draws the full original in campus mode.
 const hidden=BRICK_BRIDGE_BANKS.map(([a,b])=>[3*a,3*b]);
 const current=geo.groups.length?geo.groups.slice():[{start:0,count,materialIndex:0}];
 geo.clearGroups();
 for(const {start,count:len,materialIndex} of current){
  const end=start+len;let p=start;
  for(const [a,b] of hidden){
   if(a>=end||b<=p)continue;
   if(a>p)geo.addGroup(p,a-p,materialIndex);
   p=Math.min(end,b);
  }
  if(p<end)geo.addGroup(p,end-p,materialIndex);
 }
 return banks;
}
