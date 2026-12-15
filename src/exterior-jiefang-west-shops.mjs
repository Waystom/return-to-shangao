// Two independent two-storey fronts west of the road bridge. Dated evidence
// supports the low street-side eaves, windows and bays; heights, reverse roof
// slope and dimensions est. No labels, doors into buildings or passages.
const plans={
 1376403522:[[-763.8,1258.8],[-748.1,1261.5],[-749.4,1269],[-765.1,1266.3]],
 1376403523:[[-746.1,1262.7],[-733.6,1262.4],[-733.4,1270],[-745.9,1270.3]]
};
export const JIEFANG_WEST_SHOPS=Object.freeze({
 ways:Object.freeze([1376403522,1376403523]),capture:'2022-12',sameIn2025:null,
 pano:Object.freeze(['0902450012221221121552434AI','0902450012221221121554231AI','0902450012221221121555997AI']),
 limits:'解放东路跨日晖桥港公路桥西侧两栋，保留楼间窄缝。只画外壳，商招和店门不复刻；未核2025、背坡和实测层高。'
});
export function drawRihuiWestShop({box,face,polygon},id,p){
 const expected=Object.hasOwn(plans,id)&&plans[id];
 if(!expected||p.length!==4||!p.every(([x,y],i)=>x===expected[i][0]&&y===expected[i][1]))return false;
 const east=id===1376403523,e=east?5.33:5.48,r=east?6.10:6.21;
 const c=east?0x8a887c:0xa5a69b;
 polygon(p,e,c,-.14);
 const raised=(q,h)=>[q[0],q[1],h],mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const b0=raised(p[0],e),b1=raised(p[1],e),a0=raised(p[2],e),a1=raised(p[3],e);
 const rW=raised(mid(p[0],p[3]),r),rE=raised(mid(p[1],p[2]),r);
 face([a0,a1,rW,rE],0x666861);face([b0,b1,rE,rW],0x77796d);
 face([a1,b0,rW],c);face([b1,a0,rE],c);
 const a=p[2],b=p[3],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,angle=Math.atan2(ty,tx);
 const at=(u,o,h)=>[a[0]+u*tx+o*ty,a[1]+u*ty-o*tx,h];
 function band(i,j,o,low,high,col){face([at(i,o,low),at(j,o,low),at(j,o,high),at(i,o,high)],col);}
 if(east){
  band(0,l*.31,.018,3.15,e-.12,0xa0a49a);
  for(let i=0;i<5;i++){const h=3.32+i*.31;band(0,l*.31,.023,h,h+.018,0x8f9187)}
 }else{
  for(let i=0;i<7;i++){const h=3.05+i*.32;band(.025,l-.025,.011,h,h+.016,0x93958a)}
 }
 band(.015,l-.015,.069,e-.10,e-.016,0x676a63);
 const count=east?3:4,n=l/count;
 for(let j=0;j<count;j++){
  const u=(j+.5)*n,glazed=(j===(east?0:1)||(!east&&j===2)),w=Math.min(1.58,n*.44),ink=east&&j>0?0x49433a:0xb9beb6;
  box(...at(u,.025,4.21),w,.055,1.43,ink,angle);
  box(...at(u,.056,4.21),w-.15,.031,1.27,0x46534f,angle);
  box(...at(u,.074,4.21),.05,.021,1.29,ink,angle);
  band(u-n*.405,u+n*.405,.039,.19,2.43,glazed?0x4e6060:(j%2?0x3e6456:0x43586b));
  if(glazed)band(u-.029,u+.029,.050,.19,2.43,0xb1b8af);
  else for(const h of [.54,1.18,1.81])band(u-n*.394,u+n*.394,.047,h,h+.019,0x596365);
 }
 return true;
}
