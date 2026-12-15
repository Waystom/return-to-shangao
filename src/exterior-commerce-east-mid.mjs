// Existing eastern public pavement between the southern arch and north
// columned building; see round24-sources-pass21.md. No boxes or edge shifts.
export const COMMERCE_EAST_MID=Object.freeze({
 way:1344086062,axis:31215317,capture:'2022-12',sameIn2025:null,
 y:Object.freeze([512,550]),
 pano:Object.freeze(['0902450012221221115520200AI','0902450012221221115519169AI',
  '0902450012221221115517497AI','0902450012221221115515372AI','0902450012221221115514231AI']),
 limits:'既有东人行面及原矮缘顶部，仅复现冷灰长矩形铺石、偏暖浅灰缘色。分缝、横宽估建；不复现停车、花槽、招牌，不改过街或出入口。'
});

export function paintCommerceEastMid({face},at){
 const [lo,hi]=COMMERCE_EAST_MID.y;
 const rect=(p,q,l,r,h,c)=>face([at(p,l),at(p,r),at(q,r),at(q,l)],h,c);
 const walk=.103,curb=.144;
 const palette=[0xb1b2ad,0xb5b5b0,0xb2b4af,0xaeb1ad];
 // Keep clear of the original guide d=11.38..11.73 (top .110) and cap
 // only the middle of the existing d=7.93..8.15 curb. This adds no volume.
 rect(lo,hi,7.962,8.124,curb+.00114,0xaaa497);
 function stone(l,r,rows,phase){
  rect(lo,hi,l,r,walk+.00055,0xa4a7a2);
  for(let j=0;j<rows;j++){
   const left=l+(r-l)*j/rows+.004,right=l+(r-l)*(j+1)/rows-.004;
   const step=1.26;
   for(let k=-1;lo+k*step<hi;k++){
    const a=lo+(k+((j+phase)%2)*.5)*step;
    const p=Math.max(lo+.006,a+.005),q=Math.min(hi-.006,a+step-.005);
    if(q-p>.024)rect(p,q,left,right,walk+.00134,palette[(j*3+k+phase+1)%palette.length]);
   }
  }
 }
 stone(8.17,11.362,3,0);
 stone(11.748,13.768,2,1);
}
