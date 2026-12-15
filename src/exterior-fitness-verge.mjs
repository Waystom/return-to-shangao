// Photo-supported exterior of the existing east sidewalk at the fitness centre.
// See round24-sources-pass20.md; all paving and planting are original geometry.
export const FITNESS_VERGE=Object.freeze({
 way:1301941056,axis:1347999938,capture:'2022-12',
 pano:['0902450012221221115104214AI','0902450012221221115102761AI','0902450012221221115101729AI','0902450012221221115100682AI'],
 y:[168,222],sameIn2025:null,
 limits:'施家南路东侧、全民健身中心临街公共步面。仅既有窄暖灰砖带、较宽冷灰铺面和场地侧一条低绿篱。宽度与铺缝估建，不改树、浅栏、路口、广场或通行。'
});
const [lo,hi]=FITNESS_VERGE.y;
// Replace existing 10.75 m meadow strips only where they overlap this path.
// Use the original angle/center so all other strips are left pixel-identical.
// Trees are not part of this call and keep their original placement.
export function clipFitnessLegacyBed(box,at,bearing,y){
 const oldLength=10.75, oldOffset=16.55, oldDepth=3.2;
 const a=bearing(y),[x]=at(y,oldOffset);
 const s=Math.sin(a),c=Math.cos(a),half=oldLength*s*.5;
 const p=y-half,q=y+half;
 if(q<=lo||p>=hi){box(x,y,.34,oldLength,.68,oldDepth,0x738e48,a);return}
 const draw=(m,n)=>{
  if(n-m<.04)return;
  const cy=(n+m)*.5,cx=x+(cy-y)*c/s;
  box(cx,cy,.34,(n-m)/s,.68,oldDepth,0x738e48,a);
 };
 // Account for the small transverse-y projection of the rotated box.
 const edge=Math.abs(c)*oldDepth*.5+.007;
 draw(p,Math.min(q,lo-edge));draw(Math.max(p,hi+edge),q);
}
export function paintFitnessVerge({face,box},at,bearing){
 const rect=(a,z,l,r,h,c)=>face([at(a,l),at(a,r),at(z,r),at(z,l)],h,c);
 const warm=[0xb5ac9a,0xb2aa98,0xb6af9e,0xb2a898];
 const cool=[0xafaea8,0xadada8,0xb1b0aa,0xb2b1aa];
 const walk=.103;
 rect(lo,hi,8.16,10.01,walk+.00063,0xa8a299);
 rect(lo,hi,10.01,13.74,walk+.00063,0xa1a19c);
 function bricks(d0,d1,rows,step,colors){
  const width=(d1-d0)/rows;
  for(let j=0;j<rows;j++){
   const l=d0+j*width+.005,r=l+width-.010;
   for(let k=-1;lo+k*step<hi;k++){
    const y=lo+(k+(j%2)*.5)*step,p=Math.max(lo+.004,y+.006),q=Math.min(hi-.004,y+step-.006);
    if(q-p>.014)rect(p,q,l,r,walk+.00138,colors[(j*3+k+1)%colors.length]);
   }
  }
 }
 bricks(8.16,10.01,3,.69,warm);
 bricks(10.01,13.74,3,1.04,cool);
 // One hedge, facing the existing walk but behind its 13.8 m edge. None
 // of the original path/plant boxes listed above remain duplicated here.
 const d=15.04,n=15,step=(hi-lo-1.1)/n;
 for(let i=0;i<n;i++){
  const a=lo+.55+i*step,b=a+step,y=(a+b)*.5,[x]=at(y,d),yaw=bearing(y);
  const [u]=at(a,d),[v]=at(b,d),length=Math.hypot(v-u,b-a);
  box(x,y,.310,length+.018,.525,1.04,i%3===0?0x465a39:0x435735,yaw);
  box(x,y,.616+(i%3)*.008,length+.021,.122,.94,i%5===0?0x5b6b46:0x526441,yaw);
 }
}
