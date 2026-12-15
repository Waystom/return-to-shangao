import {MARKET_NORTH_EVIDENCE,marketNorthStart,marketNorthAllowed,marketNorthLocation,paintMarketNorth} from './exterior-market-north.mjs';
import { MARKET_FRONT, MARKET_HALL, MARKET_SOURCE, marketPhotoModel } from './district-market.mjs';

export const MARKET_LINK_EVIDENCE={
 north:MARKET_NORTH_EVIDENCE,bridgeWay:1269578312,waterWay:480247337,buildings:[MARKET_FRONT,MARKET_HALL],mapLicense:'https://www.openstreetmap.org/copyright',
 pano:['0902450012221221114754087AI','0902450012221221114752215AI','0902450012221221114750637AI','0902450012221221114747824AI'],
 date:'2022-12',market:MARKET_SOURCE,
 limits:'桥西与市场外灰色人行带和栏杆参考历史全景。2025 地图核实道路与桥位，不核实外观、宽高或坡度。'
};
const axis=[[-418.3,1333.2],[-426.5,1393],[-429.7,1413.5],[-439,1480]];
export function marketLinkAxis(y){
 for(let i=1;i<axis.length;i++)if(y<=axis[i][1]){
  const [[a,b],[c,d]]=axis.slice(i-1,i+1);return a+(c-a)*(y-b)/(d-b);
 }
 return axis.at(-1)[0];
}
const ramp=[[1393,0],[1395,.025],[1397,.063],[1399,.099],[1401,.128],[1403,.140],[1405,.140],[1407,.131],[1409,.112],[1411,.086],[1413.5,.057],[1415,.037],[1417,.014],[1419,0]];
const rise=y=>{
 if(y<=ramp[0][0]||y>=ramp.at(-1)[0])return 0;
 for(let i=1;i<ramp.length;i++)if(y<=ramp[i][0]){
  const [[a,b],[c,d]]=ramp.slice(i-1,i+1);return b+(d-b)*(y-a)/(c-a);
 }
 return 0;
};
const clamp=v=>Math.max(0,Math.min(v,1));
const marketWall=y=>-445.5-10*(y-1434.3)/68.1;
const front=(x,y)=>y>=1465.8&&y<=1468.2&&x>=marketWall(y)+.61&&x<=marketLinkAxis(y)-7.2;
export const MARKET_LINK_ROUTE=[
 ...[1350.7,1351,1357,1374,1393,1403,1413.5,1426,1447,1467].map(y=>[marketLinkAxis(y)-6.8,y]),[-448.7,1467],
];
export function marketLinkAllowed(x,y){
 if(y>marketNorthStart)return marketNorthAllowed(x,y,marketLinkAxis);
 if(!Number.isFinite(x)||!Number.isFinite(y)||y<1350.7||y>marketNorthStart)return false;
 const west=marketLinkAxis(y)-x;
 return west>=5.8&&west<=7.22+.58*clamp((y-1353)/4)||front(x,y);
}
export const marketLinkFloor=(x,y)=>marketLinkAllowed(x,y)?.11+rise(y):null;
export const marketLinkLocation=(x,y)=>y>marketNorthStart?marketNorthLocation(y):y>=1457.5&&y<=1468.2?'施家路农贸市场 · 门前':y>=1393&&y<=1413.5?'施家路桥 · 西步道':'施家北路 · 西人行道';
const channelWest=-450,channelEast=-416,centerY=x=>1394.5+(x+447.9)*(9.7/27.5),halfWidth=3.35;
const bank=(x,side)=>centerY(x)+side*halfWidth;
const rect=(b,l,s,r,n,h,c)=>b.polygon([[l,s],[r,s],[r,n],[l,n]],h,c);
export function cutMarketBackdrop(b){
 const [l,s,r,n]=[-630,1049.98,-160,1450],h=-.036,c=0x958f7f,w=channelWest,e=channelEast;
 rect(b,l,s,w,n,h,c);rect(b,e,s,r,n,h,c);
 b.polygon([[w,s],[e,s],[e,bank(e,-1)],[w,bank(w,-1)]],h,c);
 b.polygon([[w,bank(w,1)],[e,bank(e,1)],[e,n],[w,n]],h,c);
}
function marketCanal(b){
 const w=channelWest,e=channelEast,h=-.77;
 b.polygon([[w,bank(w,-1)],[e,bank(e,-1)],[e,bank(e,1)],[w,bank(w,1)]],h,0x768781);
 for(const s of [-1,1]){
  const p=[w,bank(w,s),h],q=[e,bank(e,s),h],a=[w,bank(w,s),-.036],z=[e,bank(e,s),-.036];
  b.face(s===1?[p,a,z,q]:[q,z,a,p],0x8d8c81);
 }
}
export function makeMarketLinkGeometry(b){
 marketCanal(b);
 const S=(y,d)=>marketLinkAxis(y)+d,Q=(y,d,h)=>[S(y,d),y,h+rise(y)];
 const rib=(a,z,l,r,h,c)=>b.face([Q(a,l,h),Q(a,r,h),Q(z,r,h),Q(z,l,h)],c);
 const ys=[...ramp.map(row=>row[0]),1426,1442,1451,1467,1471.4];
 for(let i=1;i<ys.length;i++){
  const a=ys[i-1],z=ys[i],bridge=z<=1413.5;
  rib(a,z,-5.45,5.45,.003,0x494d50);
  for(const s of [-1,1]){
   const l=Math.min(s*5.45,s*8.15),r=Math.max(s*5.45,s*8.15),d=s*5.45;
   rib(a,z,l,r,.103,bridge?0xa7aaa5:0xb5afa1);
   rib(a,z,Math.min(d,s*5.56),Math.max(d,s*5.56),.111,bridge?0xba9b55:0xa69d8f);
   const v=[Q(a,d,.003),Q(z,d,.003),Q(z,d,.104),Q(a,d,.104)];
   b.face(s<0?v:v.reverse(),bridge?0xc2a052:0x928a7a);
   if(bridge)for(let y=a+.35;y<z-.1;y+=.8){
    const x=S(y,l+.13),r=S(y,Math.max(s*5.45,s*8.15)-.13);
    b.box((x+r)/2,y,.104+rise(y),r-x,.015,.003,0x949b96);
   }
   if(a<1419){
    const d=s*8.15,p=Q(a,d,.103),q=Q(z,d,.103),u=[p[0],a,-.38],v=[q[0],z,-.38];
    b.face(s<0?[p,u,v,q]:[q,v,u,p],0x8b8b81);
   }
  }
 }
 const start=1393.15,end=1413.35,N=8,bay=(end-start)/N,az=Math.atan2(20.5,-3.2);
 for(const s of [-1,1])for(let i=0;i<=N;i++){
  const y=start+i*bay,d=s*8.19,x=S(y,d);
  b.box(x,y,.58+rise(y),.27,.26,.95,0x8e9b9f,az);
  b.box(x,y,1.081+rise(y),.31,.28,.069,0xa1aaa8,az);
  if(i===N)continue;
  for(let j=0;j<5;j++){
   const y2=y+.14+(bay-.28)*(j+.5)/5,h=.56+.061*Math.sin(Math.PI*(j+.5)/5);
   b.box(S(y2,d),y2,.276+rise(y2)+h/2,(bay-.28)/5*Math.hypot(1,.156)+.002,.15,h,0x8e9b9f,az);
  }
 }
 const l=y=>marketWall(y)+.53,r=y=>S(y,-7.55),a=1465.4,z=1468.6;
 b.polygon([[l(a),a],[r(a),a],[r(z),z],[l(z),z]],.103,0x9a9e95);
 rect(b,-522,1450,-403,1516,-.036,0x958f7f); // background beneath mapped footprints only; not a walking surface
 paintMarketNorth(b,marketLinkAxis);
 // Street-level frames show a row of trees, not measured individual positions.
 for(const [i,y] of [1426,1438,1454].entries()){
  const x=S(y,-10.25);
  b.tree(x,y,.79+i*.05,21+i);
  b.box(x,y,.37,.24,.26,.66,0xd6d6c9);
 }

}
export function attachMarketLinkBuildings(group){
 // Exact two 2025 OSM shapes from docs/assets/district/-2_3.json.
 // Use the same dated facade as overview; no duplicate mass in either mode.
 const shapes=[
  [MARKET_FRONT,13,[[-513.5,1483.6],[-474.6,1494.5],[-467.4,1490.8],[-458.2,1432],[-445.5,1434.3],[-455.5,1502.4],[-457.8,1509],[-461.2,1510.2],[-466.9,1509.9],[-516.7,1495.9]]],
  [MARKET_HALL,10,[[-504.4,1421.3],[-459.9,1433.2],[-469,1489.2],[-489.1,1488.1],[-514.1,1482.2]]],
 ];
 for(const [id,h,p] of shapes)group.add(marketPhotoModel(id,p,h));
}
