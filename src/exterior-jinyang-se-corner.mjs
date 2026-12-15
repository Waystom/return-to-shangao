// A separate southeast corner; never copy the northeast former market.
export const JINYANG_SE_CORNER=Object.freeze({
 way:1301943868,edit:'2024-07-17',capture:['2017-11','2020-03','2022-12'],sameIn2025:null,
 pano:['0902450012221221115503105AI','0902450012221221115050244AI',
  '0902450012200325165954614HC','09024500121711040801351635Q'],
 limits:'东南临街三折面依据历史实拍补浅灰弧檐、凹暗窗带与浅柱、长格窗和蓝灰腰带；既有轮廓、高度和一层无字外墙保留。尺寸与2025延续未核，不改过街、路宽、停车或通行。'
});
export const JINYANG_SE_CHAIN=Object.freeze([
 [-312.7,325.9],[-310,333],[-304.2,338],[-299.4,341.5]
].map(Object.freeze));
const equal=([x,y],[a,b])=>Math.hypot(x-a,y-b)<.055;
export const jinyangSoutheastHasFace=(id,a,b)=>id===JINYANG_SE_CORNER.way&&
 JINYANG_SE_CHAIN.slice(1).some((end,i)=>{
  const start=JINYANG_SE_CHAIN[i];
  return equal(start,a)&&equal(end,b)||equal(start,b)&&equal(end,a);
 });
const dot=([x,y],[a,b])=>x*a+y*b;
const plus=([x,y],[a,b],v=1)=>[x+a*v,y+b*v];
const div=([x,y],v)=>[x/v,y/v];
const normal=([x,y],[a,b])=>{const u=a-x,v=b-y;return div([-v,u],Math.hypot(u,v));};
const mix=([x,y],[a,b],q)=>[x+(a-x)*q,y+(b-y)*q];
// Public view from the road is on the left while this chain runs
// southwest→northeast. Miter its existing three corners for a coherent eave
// without interpolating/lengthening the landmark's footprint.
const axes=JINYANG_SE_CHAIN.slice(1).map((point,i)=>normal(JINYANG_SE_CHAIN[i],point));
const bisect=(a,b)=>div(plus(a,b),1+dot(a,b));
const normals=[axes[0],bisect(axes[0],axes[1]),bisect(axes[1],axes[2]),axes[2]];
const off=d=>JINYANG_SE_CHAIN.map((p,i)=>plus(p,normals[i],d));

export function paintJinyangSoutheastCorner({face,box},id,polygon,h){
 if(id!==JINYANG_SE_CORNER.way||h!==13)return false;
 for(let i=1;i<JINYANG_SE_CHAIN.length;i++){
  const a=JINYANG_SE_CHAIN[i-1],b=JINYANG_SE_CHAIN[i];
  if(!polygon.some((p,i)=>{
   const q=polygon[(i+1)%polygon.length];
   return equal(p,a)&&equal(q,b)||equal(p,b)&&equal(q,a);
  }))return false; // no incidental match if the survey footprint changes
 }
 const beam=(a,b,z,w,height,color,adjust=0)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1];
  box((a[0]+b[0])*.5,(a[1]+b[1])*.5,z,Math.hypot(dx,dy)+adjust,height,w,color,Math.atan2(dy,dx));
 };
 const ring=(d,z,w,height,color)=>{
  const p=off(d);
  for(let i=1;i<p.length;i++)beam(p[i-1],p[i],z,w,height,color,.024);
 };
 const panel=(d0,d1,z,color)=>{
  const a=off(d0),b=off(d1);
  for(let i=1;i<a.length;i++)face([a[i-1],b[i-1],b[i],a[i]],z,color);
 };
 // Thin roof lip above a recessed shaded strip. No roof volume extension or
 // rooftop billboard. Paint only above the existing ground floor.
 panel(.016,.647,h+.017,0xbcbdb6);
 panel(.024,.647,h-.350,0x868782);
 ring(.619,h-.166,.088,.356,0xb4b6af);
 ring(.530,h-.364,.112,.063,0x91948f);
 ring(.047,h-1.11,.080,1.49,0x292e32);
 ring(.178,h-1.905,.256,.193,0xb6b8b1);
 ring(.046,9.43,.082,2.74,0xa9b0af);
 ring(.220,7.735,.322,1.305,0x485662);
 ring(.083,6.273,.118,1.50,0x41484d);
 ring(.153,5.495,.222,.143,0x656c6a);

 const shadow=off(.111),staff=off(.181),outer=off(.419);
 for(let i=1;i<shadow.length;i++){
  const q=pos=>mix(shadow[i-1],shadow[i],pos),
   s=pos=>mix(staff[i-1],staff[i],pos),o=pos=>mix(outer[i-1],outer[i],pos);
  const yaw=Math.atan2(shadow[i][1]-shadow[i-1][1],shadow[i][0]-shadow[i-1][0]);
  for(let j=0;j<3;j++){
   const pos=(j+.5)/3;
   box(...o(pos),h-1.125,.169,1.48,.175,0xbfc2bd,yaw);
  }
  for(let j=0;j<3;j++){
   const a=(j+.080)/3,b=(j+.925)/3;
   beam(q(a),q(b),9.532,.059,1.75,(i+j)%3===0?0x606b74:0x6a7476);
   for(const z of [8.633,9.580,10.433])beam(s(a),s(b),z,.075,.058,0x535757);
   for(const k of [0,.33,.67,1])box(...s(a+(b-a)*k),9.534,.056,1.80,.077,0x4d5658,yaw);
  }
  for(let j=0;j<5;j++){
   const a=(j+.06)/5,b=(j+.93)/5;
   beam(s(a),s(b),6.265,.053,1.10,(i+j)%2===0?0x576574:0x4d565d);
  }
 }
 return true;
}
