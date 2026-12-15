// Existing west pavement only; 2020 and 2022 have different plantings.
export const JINYANG_WEST_VERGE=Object.freeze({
 way:1301943863,axis:1347999938,capture:['2020-03','2022-12'],sameIn2025:null,
 y:[286,318],
 pano:['0902450012221221115050244AI','0902450012221221115051353AI','0902450012221221115052947AI',
  '0902450012221221115053994AI','0902450012221221115055041AI','0902450012200325170522971HC'],
 limits:'晋阳东路南口外既有西步面，只加原路缘灰顶、偏浅灰块铺和短深灰边带，不新增路权或复制真实车位、非机动车道、植物、隔栏。'
});
export function paintJinyangWestVerge({face},at){
 const [begin,end]=JINYANG_WEST_VERGE.y;
 const slab=(a,b,lo,hi,h,ink)=>face([at(a,lo),at(a,hi),at(b,hi),at(b,lo)],h,ink);
 const base=.103;
 slab(begin,end,-8.125,-7.955,.14513,0xaaa69d); // cap, no curb enlargement
 // Separation by color, not a painted road line or route classification.
 slab(begin,end,-10.42,-9.89,base+.00055,0x898982);
 slab(begin,end,-9.89,-8.17,base+.00055,0x9b988e);
 // Narrow contrast past the existing tree bases, with blocks only outside
 // their reserved depth. The old .110 guide stays entirely clear.
 const palette=[0xb3b1a9,0xb0afa8,0xb6b3aa,0xb3b2ab];
 function stone(lo,hi,n,phase){
  slab(begin,end,lo,hi,base+.00049,0xa6a39a);
  for(let j=0;j<n;j++){
   const a=lo+(hi-lo)*j/n+.006,b=lo+(hi-lo)*(j+1)/n-.006;
   const gap=.76;
   for(let k=-1;begin+k*gap<end;k++){
    const o=begin+(k+((j+phase)%2)*.5)*gap;
    const p=Math.max(o+.006,begin+.008),q=Math.min(o+gap-.006,end-.008);
    if(q-p>.025)slab(p,q,a,b,base+.00132,palette[(j*3+k+phase+1)%4]);
   }
  }
 }
 stone(-11.362,-10.42,1,0);
 stone(-13.765,-11.748,2,1);
}
