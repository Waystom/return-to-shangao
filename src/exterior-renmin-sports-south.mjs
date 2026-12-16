// December 2022 reference only; dimensions and 2025 appearance are not verified.
// OpenStreetMap platform node 11761438711 (ODbL); walking bounds are estimates.
export const RENMIN_SPORTS_SOUTH=Object.freeze({
 east:-342.3, west:-387.5, inner:-22.40, outer:-18.80, station:-365.6,
 date:'2022-12', platform:11761438711,
 scenes:Object.freeze(['0902450012221221163332289AI','0902450012221221163336008AI','0902450012221221163338180AI'])
});
export function renminSportsSouthAllowed(x,y,roadY){
 const {east,west,inner,outer}=RENMIN_SPORTS_SOUTH;
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<west||x>=east)return false;
 const off=y-roadY(x);
 return off>inner&&off<outer;
}
export function makeRenminSportsSouth(T,parent,roadY){
 // The existing pavement is sampled at .11m. Do not duplicate its surfaces.
 // The player passes behind the shelter, outside the boarding band.
 const {station:cx}=RENMIN_SPORTS_SOUTH;
 const yaw=Math.atan(.227),cs=Math.cos(yaw),sn=Math.sin(yaw);
 const base=new T.BoxGeometry(1,1,1),cube=base.toNonIndexed(),A=cube.getAttribute('position');
 const out=[],cols=[],color=new T.Color();
 function box(u,v,h,w,d,ht,tint){
  color.setHex(tint);
  const qx=cx+cs*u-sn*v,qy=roadY(cx)-17.65+sn*u+cs*v;
  for(let i=0;i<A.count;i++){
   const s=A.getX(i)*w,t=A.getZ(i)*d;
   out.push(qx+cs*s+sn*t,h+A.getY(i)*ht,-qy-sn*s+cs*t);
   cols.push(color.r,color.g,color.b);
  }
 }
 const grey=0x555e5a,trim=0x818885;
 box(0,0,2.43,5.76,1.31,.075,grey);
 box(0,-.640,2.379,5.74,.031,.038,trim);
 box(0,.638,2.379,5.74,.038,.045,trim);
 for(const u of [-2.58,-.99,2.60])box(u,-.39,1.255,.087,.091,2.29,grey);
 box(.76,-.39,1.40,3.42,.086,1.19,trim);
 box(.76,-.444,1.49,3.23,.018,.80,0x6a8390);
 box(.76,-.456,1.04,3.22,.015,.104,0xa9886c);
 box(-1.72,-.382,1.37,1.19,.065,1.46,0x515e61);
 box(-1.72,-.425,1.38,1.03,.016,1.29,0x6a7f85);
 for(let j=0;j<5;j++)box(-1.72,-.436,1.74-j*.12,.82,.008,.014,0x8da6a8);
 box(.65,.065,.546,2.15,.315,.049,trim);
 for(const u of [-.11,1.41])box(u,.06,.31,.086,.13,.44,grey);
 cube.dispose();base.dispose();
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(out,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.87}));
 mesh.name='Renmin Avenue · Sports Center south-side shelter (2022 visual reference)';
 mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
