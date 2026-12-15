// Public west sidewalk along North Shijia Road, not a market entry or crossing.
// The carriageway axis is derived from © OpenStreetMap contributors (ODbL 1.0).
// Camera references are public links only; no imagery or shop text is bundled.
export const MARKET_NORTH_EVIDENCE=Object.freeze({
 source:'https://www.openstreetmap.org/copyright', date:'2022-12',sameIn2025:null,
 way:1281066887,bend:11890640139,junctionWay:210625398,junctionNode:347169705,
 pano:['0902450012221221114746261AI','0902450012221221114744761AI','0902450012221221114742808AI','0902450012221221114740667AI'],
 limits:'施家北路西侧既有人行面；参考2022年双向街景，留在街西、至诸和路前止，路口只作粗背景；宽度、坡度与铺材尺度为估建。未开市场、车位、东侧、诸和路或斑马线。'
});
export const marketNorthStart=1471.4;
export const marketNorthEnd=1514;
export function marketNorthAxis(y,oldAxis){
 if(y<=1480)return oldAxis(y);
 const a=oldAxis(1480);
 return a+(-445.64-a)*(y-1480)/(1525.73-1480);
}
export const marketNorthWaypoints=oldAxis=>
 // Stop the guide slightly inside the hard limit, which remains exactly
 // y1514. Avoid a last-step float rounding rejection or camera overhang.
 [marketNorthStart,1480,1497,marketNorthEnd-.20].map(y=>[marketNorthAxis(y,oldAxis)-6.8,y]);
export function marketNorthAllowed(x,y,oldAxis){
 if(!Number.isFinite(x)||!Number.isFinite(y)||y<=marketNorthStart||y>marketNorthEnd)return false;
 const offset=marketNorthAxis(y,oldAxis)-x;
 return offset>=5.8&&offset<=7.8;
}
export function marketNorthLocation(y){
 return y>=1512.4?'施家北路 · 诸和路前 · 本段终点':'施家北路 · 农贸市场北侧西人行道';
}
export function paintMarketNorth({polygon,face},oldAxis){
 const x= (y,offset)=>marketNorthAxis(y,oldAxis)-offset;
 const q=(a,z,l,r,h,c)=>polygon([[x(a,l),a],[x(a,r),a],[x(z,r),z],[x(z,l),z]],h,c);
 const start=marketNorthStart,end=marketNorthEnd,breaks=[start,1472.1,1480,end];
 // Coarse non-walkable context, not a new route or a replica of traffic
 // markings. Form the known municipal junction instead of showing a walkway
 // into a grass void. All centreline anchors come from the same OSM bake.
 polygon([[-574,1470],[-344,1470],[-344,1576],[-574,1576]],-.039,0x899877);
 q(start,1480,-5.45,5.45,.003,0x494d50);
 q(1480,1525.73,-5.45,5.45,.003,0x494d50);
 polygon([[-451.09,1525.73],[-440.19,1525.73],[-443.35,1547.5],[-454.25,1547.5]],.003,0x494d50);
 const junction=[[-545,1497.90],[-445.64,1525.73],[-344,1554.64]],half=5.08;
 for(let i=1;i<junction.length;i++){
  const [u,w]=junction[i-1],[v,z]=junction[i];
  polygon([[u,w-half],[v,z-half],[v,z+half],[u,w+half]],.005,0x4b4f52);
 }

 for(let i=1;i<breaks.length;i++){
  const a=breaks[i-1],z=breaks[i];
  q(a,z,5.45,8.15,.103,i===1?0xb5afa1:0xa9a79f);
  // Preserve the market link's 0.103 m sidewalk datum and 0.111 m curb-top.
  // Curb width is outside the locomotion envelope, not a blocking instance.
  q(a,z,5.45,5.56,.111,0xa6a18f);
  face([[x(a,5.45),a,-.034],[x(z,5.45),z,-.034],
   [x(z,5.45),z,.111],[x(a,5.45),a,.111]],0x948e81);
  face([[x(z,8.15),z,-.034],[x(a,8.15),a,-.034],
   [x(a,8.15),a,.103],[x(z,8.15),z,.103]],0x9a958a);
 }
 // Gray paving with muted material variation only. Off-road panels clip
 // into each centreline section; individual streaks never change height or access.
 const palette=[0xb3b1a7,0xadaba2,0xb0afa4,0xb7b4aa,0xb1afa6];
 for(const [i,[a,z]] of [[1472.1,1480],[1480,end]].entries()){
  const step=.74,N=Math.ceil((z-a)/step),base=.10435;
  for(let j=0;j<4;j++){
   const l=5.575+j*.641,r=l+.627;
   for(let k=-1;k<N;k++){
    const t=a+k*step+(j%2)*step*.5;
    const p=Math.max(a+.007,t+.009),v=Math.min(z-.006,t+step-.009);
    if(v-p>.022)q(p,v,l,r,base,palette[(i+j*7+(k+1)*3)%palette.length]);
   }
  }
 }
}
