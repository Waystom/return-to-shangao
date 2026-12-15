// Public west footway before Shijia Road Bridge, visual skin only.
// A matched set of north/south-looking images shows gray pavement in 2022,
// but does not resolve the start of the yellow curb or conditions in 2025.
export const SHIJIA_BRIDGE_SOUTH_VERGE=Object.freeze({
 span:Object.freeze([1370,1386]),side:'west',capture:'2022-12',sameIn2025:null,
 axis:1280828533,bridgeSouth:11790802371,publicAnchor:12495843253,
 pano:Object.freeze(['0902450012221221114756978AI','0902450012221221114755353AI',
  '0902450012221221114754087AI']),
 limits:'施家路桥南既有西步面局部灰铺；留原导边、路沿、接缝、坡和走线。铺材和分缝估建，不延伸到桥北或市场。'
});

export function paintShijiaBridgeSouthVerge({polygon},cx,inner,outer){
 const [start,end]=SHIJIA_BRIDGE_SOUTH_VERGE.span;
 // Existing top is .103. Keep clear of the .119 road edge and .108 outer
 // guide. The old .108 transverse joints remain above these faces.
 const lo=y=>inner(y)+.282,hi=y=>outer(y)-.532;
 const between=(y,t)=>cx(y)-lo(y)-(hi(y)-lo(y))*t;
 const face=(a,z,l,r,h,c)=>polygon([
  [between(a,r),a],[between(a,l),a],[between(z,l),z],[between(z,r),z]
 ],h,c);
 face(start,end,0,1,.10343,0x9e9d95);
 const grays=[0xaaa9a1,0xa7a8a0,0xa9a8a1,0xadaaa2,0xa7a69e,0xabaaa2];
 for(let j=0;j<3;j++){
  const l=j/3+.003,r=(j+1)/3-.003,step=.91;
  for(let i=-1;start+i*step<end;i++){
   const y=start+(i+(j%2)*.5)*step,a=Math.max(start+.012,y+.008),z=Math.min(end-.012,y+step-.008);
   if(z-a>.025)face(a,z,l,r,.10418,grays[(j*5+i+1)%grays.length]);
  }
 }
}
