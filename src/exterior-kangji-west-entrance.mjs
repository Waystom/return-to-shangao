// Kangji Riverside Park (west parcel) frontage, not a new path.
// The first straight portion of ENDPOINT_PARK_PATHS[0] already exists at y=873.
// References are online only; all patch vertices/colours below are original.
export const KANGJI_WEST_ENTRANCE = Object.freeze({
 capture:'2022-12',
 pano:['0902450012221221114920049AI','0902450012221221115726058AI'],
 heading:289.36,pitch:-.42,parkWay:480247331,
 scope:[-403.35,-393.25,873],sameIn2025:null,
 limits:'施家南路桥南相邻两视角：西园已建步路的可见前场，灰铺地与桥侧矮石缘。只校原折线首段质感；铺缝和尺寸估建，不补宽便道、说明文字、亭廊、施工后外观或西向续接。'
});

export function paintKangjiWestEntrance({polygon}, path) {
 const [[x0,y0],[x1,y1]] = path;
 const [a,z,y]=KANGJI_WEST_ENTRANCE.scope;
 // Leave the path unchanged if a later version moves either end of this
 // exact section. Trim both ends to stay outside the vertex joint and C.
 if(Math.abs(y0-y)>1e-5||Math.abs(y1-y)>1e-5||x1>a-.9||x0<z+.9)return;
 const rect=(p,q,s,t,h,c) => polygon([[p,y+s],[q,y+s],[q,y+t],[p,y+t]],h,c);
 const existingTop=.066;
 rect(a,z,-1.514,1.514,existingTop+.00055,0xa6a39a);
 // Varied muted blocks; the centimetre seams are just colour, not grooves.
 const paving=[0xb2b0a6,0xaaa99f,0xb4b3a9,0xadaaa0,0xafafa6];
 for(let j=0;j<6;j++){
  const s=-1.511+j*(3.022/6),t=s+(3.022/6);
  const size=1.08,shift=(j%2)*size*.5;
  for(let k=-1; a+shift+k*size<z;k++){
   const start=a+shift+k*size;
   const l=Math.max(a+.002,start+.008),r=Math.min(z-.002,start+size-.008);
   if(r-l>.008)rect(l,r,s+.007,t-.007,existingTop+.00144,paving[(j*11+(k+1)*7)%paving.length]);
  }
 }
 // The +y side faces the bridge. All stones stay inside the old 3.44 m
 // support band, at least 0.27 m outside the permissive walk centre radius.
 // Low stone coloration, not a fabricated enclosing rail or extra step.
 rect(a,z,1.56,1.705,.0578,0x9f9d95);
 for(let k=0;k<16;k++){
  const p=a+k*.65,q=Math.min(z,p+.632);
  if(q-p>.025)rect(p+.006,q,1.57,1.70,.0673,k%3===0?0xbab7ab:0xb2afa3);
 }
}
