// Pass15 · two edges of the **解放东路** roadway crossing over 日晖桥港.
// NOT the small namesake walking bridge near the JiaShanTang. 2022-12 only.
// Pure visual skin: existing base, bridge head, canal and route are untouched.
export const JIEFANG_ROAD_BRIDGE=Object.freeze({
  span:[-746.6,-692.2],capture:'2022-12',
  north:{pano:'0902450012221221121551340AI',heading:345.46,pitch:0},
  south:{pano:'0902450012221221121550137AI',heading:167.97,pitch:.05},
  axisView:{pano:'0902450012221221121551340AI',heading:112.09,pitch:-.09},
  limits:'解放东路公路桥，仅两侧可见的浅色竖栏、暖灰铺面、黄立缘。尺寸、材料和2025外观未证。'
});
const [start,end]=JIEFANG_ROAD_BRIDGE.span;
const slabs=[[0xaaa494,0xaaa795,0xb0a796,0xb3ab97],[0xa6a18f,0xada795,0xb0ab98,0xb2a998]];
const palette=[[0xb2b8b5,0xc6cbc8,0xd0d3ce,0xbdc2be],[0xaeb7b3,0xc1c6bf,0xc9cec5,0xb7bdb6]];

export function jiefangRoadBridgeSkin({polygon,span},axis,inner,outer){
 const N=Math.ceil((end-start)/2.63);
 for(const s of [-1,1]){
  const i=s>0?0:1,at=(x,d)=>axis(x,s*d);
  const strip=(l,r,d,e,h,c,lo=null)=>polygon([at(l,d),at(r,d),at(r,e),at(l,e)],h,c,lo);
  // Color-only layer just above the existing .155 deck. Full backing
  // remains continuous through the tile seams and keeps original heads.
  const a=inner+.232,b=outer-.483;
  strip(start,end,a,b,.1562,slabs[i][0]);
  const rows=4,tile=.933,cols=Math.ceil((end-start)/tile)+1;
  for(let j=0;j<rows;j++){
   const d=a+(b-a)*j/rows+.012,e=a+(b-a)*(j+1)/rows-.015;
   for(let k=-1;k<cols;k++){
    const l=Math.max(start+.013,start+k*tile+.024+(j%2)*.423),r=Math.min(end-.013,start+(k+1)*tile-.010+(j%2)*.423);
    if(r<=l+.055)continue;
    strip(l,r,d,e,.1574,slabs[i][(j*3+k+400)%4]);
   }
  }
  // Lay the yellow only on the existing raised kerb, outside the driving
  // surface (d<=inner) and below/inboard of the legal sidewalk swath.
  for(let k=0;k<N;k++){
   const l=start+(end-start)*k/N,r=start+(end-start)*(k+1)/N;
   strip(l,r,inner+.002,inner+.206,.1715,k%3===0?0xc4a350:0xc9ab59,.127);
  }
  const near=outer-.286,far=outer-.061,mid=(near+far)/2;
  const [base,vertical,cap,post]=palette[i];
  const bars=(l,r,d,e,hi,c,lo)=>span(at(l,(d+e)/2),at(r,(d+e)/2),(hi+lo)/2,e-d,hi-lo,c);
  // Dense slim square vertical bars with open slots. Keep all three
  // parts beyond the max legal foot d=9.52; no separate horizontal inner rails.
  strip(start,end,near+.012,far-.013,.334,base,.166);
  strip(start,end,near+.022,far-.022,1.106,cap,1.004);
  for(let k=0;k<N;k++){
   const l=start+(end-start)*k/N,r=start+(end-start)*(k+1)/N;
   const midRail=(l+r)/2;
   // One main module joint; no decorative wide bollard or cap stone.
   const width=(k===0?.116:.100);
   const lp=k===0?start:l-width/2;
   bars(lp,lp+width,near,far,1.111,post,.242);
   const n=Math.max(6,Math.round((r-l)/.247));
   const low=l+.135,high=r-.128,delta=(high-low)/n;
   for(let v=0;v<n;v++){
    const x=low+(v+.5)*delta, half=(v%3===1?.040:.036);
    bars(x-half,x+half,mid-.054,mid+.055,1.018,vertical,.320);
   }
   // Subtle broad cap joints, geometrically non-occupying, no advertisements.
   if(k%2===1)strip(midRail-.018,midRail+.018,near+.03,far-.028,1.108,post);
  }
  bars(end-.115,end,near,far,1.111,post,.242);
 }
}
