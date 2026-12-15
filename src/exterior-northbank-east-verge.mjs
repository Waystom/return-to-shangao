// A 2022-historical surface sample on the existing east main-road walk.
// The endpoint's widths, taper, meshes and movement remain authoritative.
export const NORTHBANK_EAST_VERGE=Object.freeze({
 way:1269578311,southAnchor:4732502436,northAnchor:1360853738,
 capture:'2022-12',sameIn2025:null,span:Object.freeze([995,1024.25]),
 panoramas:Object.freeze(['0902450012221221114905923AI','0902450012221221115742763AI']),
 note:'嘉善塘北岸主路东步面。只用2022相邻机位补暖灰块铺及既有浅路缘；宽度、缝和2025延续未核，不新增物件、通过关系或岸线。'
});

export function paintNorthbankEastVerge({polygon},cx,inner,outer){
 const [start,end]=NORTHBANK_EAST_VERGE.span;
 const curve=1009; // split where the legacy width interpolation changes
 const point=(y,d)=>[cx(y)+d(y),y];
 const paint=(a,b,l,r,z,c)=>{
  if(a<curve&&b>curve){paint(a,curve,l,r,z,c);paint(curve,b,l,r,z,c);return;}
  polygon([point(a,l),point(a,r),point(b,r),point(b,l)],z,c);
 };
 // Chroma only, on top of the old 19 cm wide street edge (top .119).
 // No sides, change of road profile, or new lines.
 paint(start,end,y=>inner(y)+.033,y=>inner(y)+.159,.12006,0xa9a69b);
 const left=y=>inner(y)+.232,right=y=>outer(y)-.547;
 paint(start,end,left,right,.10352,0xa6a49b);
 const face=[0xb2b0a8,0xb8b6ad,0xb0afa7,0xb3b3ac];
 function offset(f,pad=0){return y=>left(y)+(right(y)-left(y))*f+pad;}
 for(let j=0;j<4;j++){
  const a=offset(j*.25,.006),b=offset((j+1)*.25,-.006);
  const length=.915;
  for(let i=-1;start+i*length<end;i++){
   const y=start+(i+(j%2)*.5)*length;
   const p=Math.max(start+.008,y+.007),q=Math.min(end-.008,y+length-.007);
   if(q-p>.019)paint(p,q,a,b,.10426,face[(3*j+i+1)%face.length]);
  }
 }
}
