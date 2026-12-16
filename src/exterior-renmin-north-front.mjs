// View-only frontage. The active exterior scene has no OSM district tile
// at this point; don't add this proxy to district overview mode. © OSM
// contributors (ODbL 1.0), 1301941059 is the footprint reference only.
export const RENMIN_NORTH_FRONT_PASS27=Object.freeze({
 x:Object.freeze([-390,-344]),footprint:1301941059,axis:207625282,
 reference:Object.freeze(['0902450012221221163342243AI','0902450012221221163340259AI']),
 date:'2022-12',sameIn2025:null,northStop:11761438712,mode:'exterior backdrop only',
 limits:'只复现北侧首段公开临街轮廓；浅景在轮廓内保守后退以保留旧树列，不是实测墙位。不猜店名、全楼/私有细节与出入口。路幅和原通行不变；北站位置与现车道模型未对齐，暂不画棚。'
});

export function makeRenminNorthBackdropPass27(T){
 const dx=63.65,dy=13.85,c=dx/Math.hypot(dx,dy),s=dy/Math.hypot(dx,dy);
 const start=-389.30,stop=-343.93,len=(stop-start)/c;
 const y0=-176.91+(start+406.55)*dy/dx;
 const pos=[],normals=[],colors=[],box=new T.BoxGeometry().toNonIndexed();
 const p=box.attributes.position,n=box.attributes.normal;
 function tuck(u,h,d,w,t,height,color){
  // Keep the scene's existing public trees in front. The backing is drawn
  // ~2.1 m inside the mapped footprint (not a claimed survey setback).
  const out=d-2.12,xc=start+c*u+s*out,yc=y0+s*u-c*out,q=new T.Color(color);
  for(let i=0;i<p.count;i++){
   const a=p.getX(i)*w,b=p.getZ(i)*t;
   pos.push(xc+c*a+s*b,h+p.getY(i)*height,-yc-s*a+c*b);
   normals.push(c*n.getX(i)+s*n.getZ(i),n.getY(i),-s*n.getX(i)+c*n.getZ(i));
   colors.push(q.r,q.g,q.b);
  }
 }
 // A shallow shadow-receiving shell, never a second building volume. No
 // other face/floor/individual retail information was reconstructed.
 tuck(len/2,6.86,-.34,len,.68,13.56,0xc8c2b0);
 tuck(len/2,13.73,-.31,len,.68,.22,0x979286);
 tuck(len/2,3.22,.071,len-.1,.14,.35,0xafab9e);
 tuck(len/2,3.48,.070,len-.1,.14,.11,0xd2cfc0);
 const N=11,step=len/N;
 for(let i=0;i<N;i++){
  const u=(i+.5)*step;
  // Recess effect is all opaque paint/trim. No holes that look enterable.
  tuck(u,1.62,.018,step-.36,.036,2.53,[0x535551,0x494f4d,0x565850,0x535954][i%4]);
  tuck(u,.39,.043,step-.40,.041,.31,0x68675e);
  tuck(u,2.68,.043,step-.41,.048,.42,[0xa89c77,0x9b8e69,0x8e8a72,0xaaa18a][i%4]);
  tuck(u-.49,1.48,.053,.065,.048,2.19,0x86877d);
  for(const [j,h] of [5.35,7.82,10.27,12.62].entries()){
   const shift=(i%3===0?.19:-.12)+(j%2===0?.04:0);
   tuck(u+shift,h,.025,step-.89,.054,j===3?1.31:1.78,0xdcdbcd);
   tuck(u+shift-.55,h,.054,1.06,.049,j===3?1.06:1.46,0x5e6b68);
   tuck(u+shift+.51,h,.054,.93,.049,j===3?1.06:1.46,0x53615f);
   if(i%3!==0&&j!==3)tuck(u+shift,h-.84,.093,step-1.02,.18,.12,0xb29e83);
  }
  if(i%3===1||i===6)tuck(u,14.20,-.28,step*.73,.64,.77,0xa9a391);
 }
 box.dispose();
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.92}));
 m.name='Pass27 · Renmin north historical frontage';m.receiveShadow=true;m.castShadow=false;
 m.userData.evidence=RENMIN_NORTH_FRONT_PASS27;
 return m;
}
