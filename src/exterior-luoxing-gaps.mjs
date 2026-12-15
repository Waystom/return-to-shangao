// Dated exterior sightlines for one covered and one open interval.
// No modelled connection is added to the walk, nor any source image included.
export const LUOXING_GAPS=Object.freeze({
  date:'2022-12', ways:[1333418176,1333418184,1333418187],
  open:{bounds:[480,492],pano:'0902450012221221115514231AI',heading:285},
  link:{bounds:[554,573],pano:'0902450012221221115520200AI',heading:270},
  limits:'只有北间隔有后退高连桥；南间隔露天空。连接位置、尺寸、材质和2025状态为估建，游戏不开放走入。'
});
export function luoxingGapFaces(id,y,by,strip,len,h){
 const southEnd=id===1333418176&&Math.min(y,by)>=475&&Math.max(y,by)<480;
 const middleSouth=id===1333418184&&((Math.max(y,by)<494&&Math.min(y,by)>=490)||(Math.max(y,by)<555&&Math.min(y,by)>=553));
 const northEnd=id===1333418187&&Math.min(y,by)>=570&&Math.max(y,by)<575;
 if(!southEnd&&!middleSouth&&!northEnd)return false;
 const trim=northEnd?0x666e71:0xcac6b8,glass=northEnd?0x394c55:0x536c78;
 strip(len/2,.07,1.68,len-.10,2.80,.16,0x334549);
 strip(len/2,.10,3.35,len-.07,.44,.25,trim);
 const z0=3.84,levels=Math.max(2,Math.round((h-z0)/3.20)),step=(h-z0)/levels;
 for(let j=0;j<levels;j++){
  const z=z0+(j+.53)*step;
  strip(len/2,.078,z,len-.16,step*.62,.16,glass);
  strip(len/2,.084,z+step*.40,len-.13,.14,.20,trim);
 }
 const n=Math.max(1,Math.round(len/(northEnd?1.3:2.12)));
 for(let i=1;i<n;i++){
  strip(i*len/n,.171,1.68,.09,2.88,.08,trim);
  strip(i*len/n,.144,(z0+h)/2,northEnd?.093:.055,h-z0-.22,.095,trim);
 }
 return true;
}
export function buildLuoxingGapLink({box}){
 const yaw=Math.PI/2,x=-382.6,a=553.45,b=573.35,y=(a+b)/2,len=b-a;
 box(x,y,4.86,len,.44,3.55,0xbcbeb8,yaw);
 box(x+1.78,y,5.05,len,.22,.14,0xb1b5b1,yaw);
 box(x+1.72,y,5.93,len,.065,.09,0x4d5456,yaw);
 box(x+1.72,y,5.32,len,.044,.065,0x52595b,yaw);
 for(let i=0;i<=20;i++)box(x+1.72,a+i*len/20,5.59,.048,.70,.049,0x51585a,yaw);
 for(const [px,py,w] of [[-375.9,556.0,2.1],[-375.9,570.9,2.1]]){
  box(px,py,.20,w,.26,.94,0x9ca098);
  box(px,py,.43,w-.16,.26,.80,0x566c42);
 }
}
