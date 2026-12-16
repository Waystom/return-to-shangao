import {SHIJIA_BRIDGE_SOUTH_VERGE,paintShijiaBridgeSouthVerge} from './exterior-shijia-bridge-south-verge.mjs';
import {JINGYUN_EAST_VERGE,paintJingyunEastVerge} from './exterior-jingyun-east-verge.mjs';
import {NORTHBANK_EAST_VERGE,paintNorthbankEastVerge} from './exterior-northbank-east-verge.mjs';
import {KANGJI_EAST_RAIL,paintKangjiEastRail} from './exterior-kangji-east-rail.mjs';
import {commerceCenterX} from './exterior-commerce.mjs';
import {KANGJI_WEST_ENTRANCE,paintKangjiWestEntrance} from './exterior-kangji-west-entrance.mjs';
import {LEANAN_NORTH_GAP,leanAnNorthGapSkin,leanAnNorthGapVerge} from './exterior-leanan-north-gap.mjs';
import {LUOXING_EAST_EVIDENCE,luoxingEastShelter} from './exterior-luoxing-east.mjs';
import {LUOXING_WEST_EVIDENCE,luoxingWestShelter,luoxingWestGreenFascia,luoxingWestMuteFront} from './exterior-luoxing-west.mjs';
import {MIDDLE_SHOPFRONT,middleShopUpper,middleShopVerge,middleShopFrontage} from './exterior-middle-shopfront.mjs';
import {leanNorthCoversPaint,leanNorthPaint,leanNorthVerge,leanNorthSkin} from './exterior-lean-north.mjs';
import {violetWays,buildVioletFrontage,violetSuppressRoadTree} from './exterior-ziwei.mjs';
import {cutMarketBackdrop,makeMarketLinkGeometry,attachMarketLinkBuildings} from './exterior-market-link.mjs';
import * as T from 'three';
import { RIHUI_ROUTE,RIHUI_CLEAR,RIHUI_EVIDENCE,makeRihui } from './exterior-rihui.mjs';
import { QINGLONG_ROUTE,QINGLONG_CLEAR,QINGLONG_EVIDENCE,makeQinglong } from './exterior-qinglong.mjs';
import { JIEFANG_EVIDENCE,JIEFANG_ROAD_EAST_JOIN,jiefangAllowed,jiefangLocation,makeJiefang } from './exterior-jiefang.mjs';
import { KANGJI_STREETVIEW,JUEWEI_STREETVIEW,kangjiStone,kangjiPaving,historicTurn } from './exterior-historic-d.mjs';

/*
 * 施家南路·嘉善塘 → 解放东路 → 施家北路.
 * Original geometry, with metre coordinates from tools/district08.py.
 * Derived map data © OpenStreetMap contributors, ODbL 1.0:
 * https://www.openstreetmap.org/copyright  (IDs below are OSM ways unless noted).
 * Timestamps refer to OSM edits, not to photography. No panorama imagery is bundled.
 */
const axis=[[-365.3,748.1],[-381.3,897.6],[-386.4,966.2],[-387.8,983.5],
 [-395.2,1075.3],[-397.3,1100.9],[-399.3,1124.7],[-402.5,1164.4],
 [-406.2,1210],[-416.1,1315],[-416.6,1321.1],[-418.3,1333.2],[-426.5,1393]];
const shopLot=1350656528;
export const ENDPOINT_EVIDENCE={
 northBankEastVerge:NORTHBANK_EAST_VERGE,
 jingyunEastVerge:JINGYUN_EAST_VERGE,
 shijiaBridgeSouthVerge:SHIJIA_BRIDGE_SOUTH_VERGE,
 source:'https://www.openstreetmap.org/copyright',license:'ODbL 1.0',
 northGap:LEANAN_NORTH_GAP,luoxingEast:LUOXING_EAST_EVIDENCE,luoxingWest:LUOXING_WEST_EVIDENCE,middle:MIDDLE_SHOPFRONT,rihui:RIHUI_EVIDENCE,qinglong:QINGLONG_EVIDENCE,jiefang:JIEFANG_EVIDENCE,
 park:{name:'康济滨河公园',westEntrance:KANGJI_WEST_ENTRANCE,eastRail:KANGJI_EAST_RAIL,ways:[480247331,1333418230],edited:'2024-11-13',confidence:'map-boundaries',
  eastProject:'https://www.jiashan.gov.cn/module/download/downfile.jsp?classid=0&filename=f8d507ccad8a46318a96fb3bbae05474.pdf#page=17',
  completion:'https://static.sse.com.cn/disclosure/bond/announcement/company/c/2021-10-29/4329022765545811781553040.pdf#page=154',
  routeEvidence:'两岸园区界线不代表桥口或园内连续路径；没有可据以测线的足量资料。原估建路径保留，2017 年园内廊架不移植。'},
 bridge:{name:KANGJI_STREETVIEW.name,streetview:KANGJI_STREETVIEW,way:209268016,edited:'2025-05-04',riverWay:396728392,shoreWay:209268014,shoreVersion:20,shoreEdited:'2025-05-28',confidence:'map-axis'},
 junction:{name:'解放东路 × 施家南路 / 施家北路',ways:[1269578311,1354411812,1280828533,31215336,1280828534,1354411810,1354411811],
  center:[-416.35,1318.05],northRoadEdited:'2026-02-02',confidence:'map-intersection'},
 shop:{name:'绝味鸭脖',node:12495843251,way:shopLot,edited:'2025-01-12',xy:[-431.9,1341],
  changeset:161272794,confidence:'map-poi-inside-retail-footprint + 2022 street-view',branchName:null,streetview:JUEWEI_STREETVIEW},
 estimates:'康济桥石栏参考 2019 年街景；绝味招牌与街角参考 2022 年街景。其他绿道、街景、铺装尺寸、桥栏浮雕纹样和立面均为估建；均不代表 2025 年初夏外观或营业。'
};
// OSM footprints, not rectangular approximations. Dated after June 2025 only where noted above.
const plans={
 480247331:[[-678.7,847.4],[-394.9,902.5],[-389.0,816.2],[-548.7,800.7],[-555.5,825.9],[-678.6,807.6]],
 1333418230:[[-371.8,907.0],[-303.4,920.3],[-295.0,909.1],[-269.5,911.8],[-264.2,919.8],[-245.0,927.3],[-150.8,925.7],[-139.8,916.7],[-134.8,888.3],[-141.7,877.4],[-367.5,855.6]],
 1350656528:[[-453.3,1324.7],[-443.2,1325.8],[-435.5,1329.5],[-429.9,1335.7],[-428.1,1341.3],[-428.8,1350.3],[-440.7,1349.3],[-440.2,1342.6],[-455.4,1340.8]],
 1350656527:[[-488.4,1321.7],[-456.7,1324.5],[-458.0,1339.4],[-489.7,1336.6]],
 1350656525:[[-447.5,1363.6],[-432.6,1365.0],[-434.0,1380.2],[-448.9,1378.8]],
 1350656522:[[-492.2,1357.4],[-450.0,1361.1],[-451.4,1376.7],[-493.5,1373.1]],
 1353393266:[[-520.4,1276.9],[-471.5,1281.6],[-473.1,1298.0],[-522.0,1293.2]],
 1353393270:[[-467.9,1283.9],[-430.3,1288.8],[-432.2,1303.3],[-469.7,1298.4]],
 1353393278:[[-494.6,1204.3],[-454.9,1208.0],[-456.2,1221.9],[-495.8,1218.3]],
 1353393279:[[-493.9,1181.4],[-454.2,1185.1],[-455.5,1199.0],[-495.2,1195.4]],
 1353393280:[[-490.5,1161.3],[-450.9,1165.0],[-452.1,1179.0],[-491.8,1175.3]],
 1353393281:[[-489.2,1138.5],[-449.5,1142.1],[-450.8,1156.1],[-490.4,1152.5]],
 1353393311:[[-486.7,1255.4],[-457.0,1258.2],[-458.3,1272.1],[-488.0,1269.3]],
 1353393312:[[-454.3,1258.7],[-424.6,1261.4],[-425.9,1275.4],[-455.6,1272.6]],
 1353393313:[[-452.9,1233.4],[-423.2,1236.2],[-424.5,1250.1],[-454.2,1247.3]],
 1353393314:[[-452.1,1209.3],[-422.5,1212.1],[-423.8,1226.0],[-453.4,1223.2]],
 1353393315:[[-449.8,1186.0],[-420.1,1188.8],[-421.4,1202.7],[-451.1,1199.9]],
 1353393316:[[-447.7,1165.8],[-418.1,1168.6],[-419.4,1182.6],[-449.0,1179.8]],
 1353393317:[[-446.9,1142.2],[-417.2,1145.0],[-418.5,1159.0],[-448.2,1156.2]],
 1353393319:[[-479.6,1117.7],[-415.4,1123.3],[-416.5,1136.7],[-480.7,1131.1]],
 1353393320:[[-477.2,1092.7],[-413.0,1098.3],[-414.2,1111.8],[-478.4,1106.1]],
 1353393322:[[-480.1,1231.1],[-458.2,1232.8],[-459.3,1246.6],[-481.1,1244.9]],
 1353393325:[[-502.7,1062.0],[-456.8,1065.8],[-457.9,1079.5],[-503.8,1075.7]],
 1353393326:[[-453.2,1066.4],[-407.3,1070.1],[-408.4,1083.9],[-454.3,1080.1]],
 1353393327:[[-500.5,1034.2],[-454.6,1038.0],[-455.7,1051.7],[-501.6,1048.0]],
 1353393328:[[-449.9,1039.2],[-404.0,1042.9],[-405.1,1056.7],[-451.0,1052.9]],
 1353393329:[[-484.9,1009.4],[-451.9,1012.1],[-453.1,1026.1],[-486.0,1023.4]],
 1353393330:[[-442.3,1013.2],[-409.4,1015.9],[-410.5,1029.9],[-443.5,1027.2]],
 1353393331:[[-474.3,986.5],[-452.4,988.1],[-453.2,999.5],[-475.1,997.9]],
 1360853700:[[-395.3,1291.5],[-355.3,1296.0],[-356.6,1307.5],[-385.6,1304.3],[-385.3,1302.3],[-391.3,1301.6],[-390.7,1296.5],[-395.8,1295.9]],
 1360853701:[[-393.2,1264.3],[-352.2,1268.9],[-353.6,1281.8],[-394.7,1277.2]],
 1360853702:[[-390.2,1232.9],[-349.2,1237.5],[-350.6,1250.5],[-391.7,1245.9]],
 1360853703:[[-369.5,1191.2],[-339.1,1195.7],[-340.9,1208.1],[-371.3,1203.6]],
 1360853704:[[-365.5,1164.6],[-335.0,1169.1],[-336.8,1181.5],[-367.3,1177.0]],
 1360853705:[[-367.0,1137.6],[-326.0,1142.3],[-327.4,1155.2],[-368.4,1150.6]],
 1360853706:[[-364.6,1109.4],[-323.6,1114.1],[-325.1,1127.0],[-366.1,1122.4]],
 1360853717:[[-343.7,1296.5],[-290.8,1302.3],[-292.1,1314.8],[-345.0,1308.9]],
 1360853718:[[-342.0,1270.3],[-289.1,1276.1],[-290.4,1288.6],[-343.3,1282.7]],
 1360853719:[[-339.8,1240.8],[-286.9,1246.7],[-288.3,1259.1],[-341.2,1253.3]],
 1360853722:[[-357.8,1082.1],[-305.0,1089.4],[-306.7,1101.7],[-359.4,1094.5]],
 1360853725:[[-388.5,1188.8],[-372.8,1191.2],[-374.7,1203.8],[-390.4,1201.4]],
 1360853726:[[-385.8,1160.3],[-370.0,1162.7],[-372.0,1175.3],[-387.7,1172.9]],
 1360853727:[[-385.0,1132.6],[-369.3,1135.0],[-371.2,1147.6],[-387.0,1145.2]],
 1360853728:[[-383.0,1105.1],[-367.2,1107.5],[-369.2,1120.1],[-384.9,1117.7]],
 1360853729:[[-379.5,1079.5],[-363.8,1081.9],[-365.7,1094.5],[-381.5,1092.1]],
 1360853738:[[-377.1,1041.8],[-365.4,1043.7],[-367.4,1055.8],[-350.4,1058.6],[-352.6,1072.3],[-372.7,1069.0],[-380.0,1059.7]],
 1360853739:[[-396.0,1217.4],[-371.6,1220.9],[-372.5,1227.4],[-396.9,1223.9]],
 1360853747:[[-409.9,1361.7],[-366.4,1366.1],[-367.8,1379.4],[-411.2,1375.0]],
 1360853748:[[-411.2,1388.5],[-374.0,1392.1],[-375.1,1403.3],[-412.3,1399.6]],
 1360853749:[[-364.7,1366.0],[-327.5,1369.7],[-328.6,1380.9],[-365.8,1377.2]],
 1360853750:[[-408.0,1352.1],[-390.1,1353.7],[-389.8,1349.3],[-387.8,1349.7],[-387.4,1348.1],[-359.2,1350.6],[-357.3,1336.6],[-391.6,1332.8],[-392.0,1336.9],[-399.3,1336.4],[-407.1,1343.1]],
 1360853757:[[-355.2,1337.9],[-314.1,1342.4],[-315.5,1355.0],[-356.6,1350.4]],
 1360853758:[[-308.7,1343.6],[-267.6,1348.2],[-268.9,1360.8],[-310.1,1356.2]],
};
export const ENDPOINT_FOOTPRINT=plans[shopLot];
const bridgeStart=897.6, end=1351, jY=1318.05;
const interpolated=(samples,y,column=0)=>{
 for(let i=1;i<samples.length;i++){
  const [a,b]=[samples[i-1],samples[i]];
  if(y<=b[1])return a[column]+(y-a[1])/(b[1]-a[1])*(b[column]-a[column]);
 }
 return samples.at(-1)[column];
};
const widths=[[8,bridgeStart,13.8],[8,966.2,13.8],[6.3,1009,10.95],
 [6.3,1278,10.95],[5.45,1302,8.15],[5.45,1393,8.15]];
const cx=y=>interpolated(axis,y), inner=y=>interpolated(widths,y),outer=y=>interpolated(widths,y,2);
const sidewalk=(y,side=-1)=>[cx(y)+side*(inner(y)+outer(y))*.5,y];
const sectionY=[897.6,966.2,983.5,1009,1075.3,1100.9,1124.7,1164.4,1210,1278,1302,1315,1321.1,1333.2,1341];
export const ENDPOINT_ROUTE=sectionY.map(y=>sidewalk(y));
export const ENDPOINT_EAST_ROUTE=sectionY.map(y=>sidewalk(y,1));
// Walkable *estimated* park paths. Their endpoints overlap C's pavement, not the carriageway.
export const ENDPOINT_PARK_PATHS=[
 [[cx(873)-13.2,873],[-405,873],[-418,881],[-429,889],[-450,884.9],[-469,876.5],[-484,878],[-504,874.6],[-531,866],[-557,864.2]],
 [[cx(878)+13.2,878],[-357,878],[-347,886],[-343,901],[-325,905],[-303,906.2],[-285,898],[-261,901],[-232,910]]
];
const dist2=([ax,ay],[bx,by],x,y)=>{
 const dx=bx-ax,dy=by-ay;
 const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
 return (x-ax-t*dx)**2+(y-ay-t*dy)**2;
};
const nearPath=(p,x,y,r)=>p.some((q,i)=>i>0&&dist2(p[i-1],q,x,y)<=r*r);
const crossing=(x,y)=>y-.112*(x+416.35)-jY;
const onNorthBank=(x,y)=>x< -395&&y<980&&y>883&&nearPath(RIHUI_ROUTE,x,y,RIHUI_CLEAR);
const onEastBank=(x,y)=>x> -378&&x<22&&y>981&&y<1038&&nearPath(QINGLONG_ROUTE,x,y,QINGLONG_CLEAR);
export function endpointPositionAllowed(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||y<862||y>end)return false;
 if(onNorthBank(x,y)||onEastBank(x,y)||jiefangAllowed(x,y))return true;
 if(y<912 && ENDPOINT_PARK_PATHS.some(p=>nearPath(p,x,y,1.29)))return true;
 if(y<bridgeStart)return false;
 const d=Math.abs(x-cx(y));
 if(d>outer(y)-.35)return false;
 // Retail lot 1360853739 pushes into the east verge; at the northwest corner
 // the chamfer of 1350656528 constrains usable space near the shop window.
 if(x>cx(y)&&y>1216&&y<1224.9&&d>9.82)return false;
 if(x<cx(y)&&y>1331&&d>7.22)return false;
 if(d>=inner(y)+.35)return true;
 // No access to river, shop interiors, or traffic lanes except at indicated crossings.
 return Math.abs(y-990-.074*(x-cx(990)))<1.85 || Math.abs(Math.abs(crossing(x,y))-11.8)<1.85;
}
export function endpointLocation(x,y){
 if(jiefangAllowed(x,y)&&x<-425)return jiefangLocation(x,y);
 if(onEastBank(x,y)){
  if(x>14)return '青龙花苑外侧 · 本段终点，请沿原路返回';
  if(x> -103)return '青龙花苑外侧 · 嘉善塘北岸（局部估建）';
  if(x> -142)return '青龙桥港 · 嘉善塘北岸（桥型估建）';
  return '嘉善塘北岸 · 青龙桥港支路（铺装估建）';
 }
 if(x< -400&&onNorthBank(x,y)){
  if(x> -677)return '嘉善塘北岸 · 日晖桥支路（铺装估建）';
  if(x> -703)return '日晖桥 · 日晖桥港（桥型估建）';
  if(x< -782)return '日晖桥西侧 · 本段终点，请沿原路返回';
  return '嘉善塘北岸 · 日晖桥西侧（铺装估建）';
 }
 if(y<bridgeStart||(y<912&&Math.abs(x-cx(y))>17))return '康济滨河公园 · 滨水步道（估建）';
 if(y<=966.2)return '康济桥 · 嘉善塘（石栏参考 2019 街景）';
 if(y>=1333&&x<cx(y))return '施家北路 · 绝味鸭脖（门面参考 2022 街景）';
 if(y>=1333)return '施家北路 · 解放东路北侧';
 if(y>=1301)return '解放东路 × 施家路';
 if(y>=1264.7)return '施家南路北段 · 2022 外观参考';
 if(y>=1020&&y<=1084)return '施家南路 · 紫薇园街段（外观参考 2022）';
 return y<1090?'施家南路 · 净云路口一带':'施家南路 · 乐安里街段';
}

// Strict convex quads have the same decomposition as Three's Earcut call.
// Leave nearly-collinear turns and all other polygons on the general path.
function convexQuadWinding(shape){
 if(shape.length!==4)return 0;
 let turn=0;
 for(let i=0;i<4;i++){
  const a=shape[i],b=shape[(i+1)&3],c=shape[(i+2)&3];
  const cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
  if(!Number.isFinite(cross)||Math.abs(cross)<1e-9)return 0;
  const sign=Math.sign(cross);
  if(turn&&turn!==sign)return 0;
  turn=sign;
 }
 return turn;
}
// Per-section instancing; no texture fetches, no mesh per window or railing.
const palette=[0x405747,0x667b43,0x788b48,0x516944,0x6b8049];
function batch(group,name){
 const objects=new T.Group();objects.name=name;group.add(objects);
 const blocks=[],crowns=[],pts=[],rgb=[],labels=[];
 const mat=new T.MeshLambertMaterial();
 const box=(x,y,h,w,d,t,c,angle=0)=>blocks.push([x,y,h,w,d,t,c,angle]);
 function span([x,y],[a,b],h,d,t,c){
  box((a+x)/2,(b+y)/2,h,Math.hypot(a-x,b-y),d,t,c,Math.atan2(b-y,a-x));
 }
 const line=(points,...s)=>points.slice(1).forEach((p,i)=>span(points[i],p,...s));
 function tree(x,y,s,i,lift=0){
  box(x,y,1.45*s+lift/2,.32*s,.34*s,3.45*s+lift,0x675341,i);
  for(let j=0;j<3;j++)crowns.push([x+Math.cos(i+j*2)*s,y+Math.sin(i+j*2)*s,
   (3.8+j*.63)*s+lift,(2.5-j*.36)*s,(2.25-j*.22)*s,(1.74+j*.1)*s,palette[(j+i)%5],i+j]);
 }
 const surfaceInks=new Map();
 function face(vertices,c){
  let color=surfaceInks.get(c);
  if(!color){color=new T.Color(c);surfaceInks.set(c,color);}
  const {r,g,b}=color, a=vertices[0];
  for(let i=1;i<vertices.length-1;i++){
   const u=vertices[i],v=vertices[i+1];
   pts.push(a[0],a[2],-a[1],u[0],u[2],-u[1],v[0],v[2],-v[1]);
   rgb.push(r,g,b,r,g,b,r,g,b);
  }
 }
 function polygon(shape,h,c,bottom=null){
  const winding=convexQuadWinding(shape);
  let p;
  if(winding){
   p=shape.map(([x,y])=>[x,y,h]);
   if(winding<0)p.reverse();
   face([p[2],p[3],p[0]],c);face([p[0],p[1],p[2]],c);
  }else{
   const a=shape.map(([x,y])=>new T.Vector2(x,y));
   if(T.ShapeUtils.isClockWise(a))a.reverse();
   p=a.map(v=>[v.x,v.y,h]);
   const triangles=T.ShapeUtils.triangulateShape(a,[]);
   for(const [i,j,k] of triangles)face([p[i],p[j],p[k]],c);
  }
  if(bottom!==null)for(let i=0;i<p.length;i++){
   const m=p[i],n=p[(i+1)%p.length],u=[m[0],m[1],bottom],v=[n[0],n[1],bottom];
   face([u,v,n,m],c);
  }
 }
 function sign(x,y,h,yaw,w,t,title,color,style=null){
  box(x,y,h,w,.13,t,color,yaw);
  labels.push({x,y,h,yaw,w,t,title,color,style});
 }
 function finish(){
  function instances(geo,list,part){
   if(!list.length)return;
   const mesh=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();
   list.forEach(([x,y,h,w,d,t,c,a],i)=>{
    o.position.set(x,h,-y);o.rotation.y=a;o.scale.set(w,t,d);o.updateMatrix();
    mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c));
   });
   mesh.name=name+' · '+part;mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();objects.add(mesh);
  }
  instances(new T.BoxGeometry(1,1,1),blocks,'细部');
  if(crowns.length)instances(new T.DodecahedronGeometry(1,0),crowns,'树冠');
  if(pts.length){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
   mesh.name=name+' · 轮廓';mesh.castShadow=mesh.receiveShadow=true;objects.add(mesh);
  }
  objects.userData.signs=labels.map(s=>s.title);
  if(!labels.length||typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=128*Math.ceil(labels.length/2);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 74px "Noto Sans CJK SC","Microsoft YaHei",sans-serif';
  const positions=[],uv=[];
  labels.forEach(({x,y,h,yaw,w,t,title,color,style},i)=>{
   const l=(i%2)*512,top=Math.floor(i/2)*128;
   ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(l,top,512,128);
   if(style?.mark){
    // A plain pale emblem block denotes the old sign's left detail.
    // Do not trace the original logo or infer small-print wording.
    ctx.fillStyle='#edddad';ctx.fillRect(l+34,top+45,46,38);
    ctx.fillStyle='#a8271d';ctx.fillRect(l+43,top+52,28,24);
    ctx.fillStyle='#edddad';ctx.fillRect(l+52,top+55,9,18);
   }
   ctx.font=(style?.mark?'900':'bold')+' 74px "Noto Sans CJK SC","Microsoft YaHei",sans-serif';
   ctx.fillStyle=style?.ink??'#fff6dc';
   ctx.fillText(title,l+(style?.mark?288:256),top+65,style?.mark?389:468);
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
    positions.push(x+.5*w*a*Math.cos(yaw)+.071*Math.sin(yaw),h+.5*b*t,
                   -y-.5*w*a*Math.sin(yaw)+.071*Math.cos(yaw));
    uv.push((l+256+252*a)/1024,1-(top+64-61*b)/canvas.height);
   }
  });
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const lettering=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex}));lettering.name=name+' · 招牌';
  objects.add(lettering);
 }
 return {box,span,line,tree,polygon,face,sign,finish};
}
const stone=0xa69d8f,walk=0xb5afa1,rail=0x415353,white=0xe1decd,asphalt=0x494d50;
function parkAndBridge(b){
 const {box,span,line,tree,polygon,sign}=b;
 // The two banks diverge towards the east. Keep the channel visibly open below both parapets.
 const south=[[-678.7,847.4],[-394.9,902.5],[-371.8,907],[-303.4,920.3],[-295,909.1],
  [-269.5,911.8],[-264.2,919.8],[-245,927.3],[-150.8,925.7]];
 const north=[[-683.4,877.6],[-607.5,886.1],[-489.5,909.4],[-431.2,926.2],[-405,939.5],
  [-367.7,956.9],[-315.4,961.9],[-310.3,967.3],[-302.6,965.2],[-282.2,973.5],
  [-263.1,973.7],[-262.8,964.6],[-238.2,972.3],[-222.7,976.7],[-145.9,979.9]];
 polygon([...south,...north.slice().reverse()],-1.18,0x518486);
 polygon([...south,[-150.8,756],[-678.7,756]],-.091,0x788760,-1.91);
 polygon([...north,[-146,1050],[-683,1050]],-.044,0x738064,-1.9);
 for(const id of ENDPOINT_EVIDENCE.park.ways)polygon(plans[id],-.026,0x7d9154,-1.9);
 for(const bank of [south,north]){
  line(bank,-1.00,.57,1.57,0x817d6f);
  for(let i=1;i<bank.length;i++){
   const [x,y]=bank[i-1],[a,d]=bank[i],n=Math.ceil(Math.hypot(x-a,y-d)/2.25);
   for(let j=0;j<n;j++){
    const px=x+(a-x)*j/n,py=y+(d-y)*j/n;
    const p=[px,py],q=[x+(a-x)*(j+1)/n,y+(d-y)*(j+1)/n];
    if(Math.min(Math.abs(px-cx(py)),Math.abs(q[0]-cx(q[1])))<13.92)continue;
    box(px,py,.57,.15,.15,.99,rail);
    span(p,q,-.06,.67,.45,0xc3bcab);
    span(p,q,.99,.067,.1,rail);span(p,q,.53,.055,.063,rail);
   }
  }
 }
 // Join each offset edge at its intersection, not with a raised square
 // across the edging. Keep both widths, end cuts and the estimated centreline.
 for(const path of ENDPOINT_PARK_PATHS){
  const normals=path.slice(1).map(([x,y],i)=>{
   const dx=x-path[i][0],dy=y-path[i][1],length=Math.hypot(dx,dy);
   return [-dy/length,dx/length];
  });
  const joins=path.map(([x,y],i)=>{
   const [a,b]=normals[i-1]??normals[0],[u,v]=normals[i]??normals.at(-1);
   const scale=1/(1+a*u+b*v);
   return offset=>[x+offset*(a+u)*scale,y+offset*(b+v)*scale];
  });
  const outline=w=>[...joins.map(p=>p(w/2)),...joins.map(p=>p(-w/2)).reverse()];
  polygon(outline(3.44),.0545,0xcbbd9c,-.0365);
  polygon(outline(3.03),.066,0xa87558,.036);
 }
 paintKangjiWestEntrance(b,ENDPOINT_PARK_PATHS[0]);
 let i=0;
 for(const row of [
  [[-646,834],[-552,851],[-405,880]], [[-534,816],[-408,845]],
  [[-350,869],[-220,890],[-159,894]], [[-359,901],[-301,910],[-181,916]],
  [[-534,940],[-461,954],[-407,989]], [[-363,979],[-310,979],[-218,985]]
 ]){
  for(let j=1;j<row.length;j++){
   const [x,y]=row[j-1],[a,d]=row[j],n=Math.ceil(Math.hypot(a-x,d-y)/7.7);
   for(let k=0;k<n;k++){
    const u=x+(a-x)*k/n,v=y+(d-y)*k/n+Math.sin(i*2.3)*3;
    if(nearPath(QINGLONG_ROUTE,u,v,4.1)||ENDPOINT_PARK_PATHS.some(p=>nearPath(p,u,v,3.35)))continue;
    tree(u,v,.88+.39*Math.sin(i*.82)**2,i++);
   }
  }
 }
 for(const [x,y,a] of [[-430,878,.18],[-466,871,.18],[-332,898,.20],[-280,893,.18]]){
  for(let j=0;j<4;j++)box(x,y+j*.12,.52,2.5,.103,.08,0x825942,a);
  for(let j=0;j<3;j++)box(x,y-.12,.68+j*.15,2.5,.089,.115,0x825942,a);
  for(const dx of [-.88,.88])box(x+dx,y+.11+dx*.185,.239,.128,.49,.50,rail,a);
 }
 box(-402,856,.83,1.08,6.25,1.66,0xa8a396);sign(-401.37,856,.99,1.57,5.2,.96,'康济滨河公园',0x466455);
 box(-396.8,854,.65,.29,.3,1.30,0x504d40);
 sign(-396.8,853.92,1.23,.07,2.6,.64,'康济滨河公园',0x405b48);
 // Narrow horizontal highlights on the water. No animated shaders or external assets.
 for(let k=0;k<74;k++){
  const x=-565+k*4.35,y=890+(x+560)*.21+Math.sin(k*2.36)*6;
  box(x,y,-1.167,1.2+Math.sin(k)*.9,.081,.012,0x90afaa,.18);
 }
 kangjiStone(b,cx,bridgeStart,966.2);
}

// At bridge approach and at the retail lot the available pavement narrows.
// Actual widths/crossing paint are estimates, while each bend follows an OSM vertex.
function avenue(b){
 const {span,line,polygon,box,tree,sign}=b;
 const roadY=[...sectionY,1393];
 const strip=(a,z,left,right,h,color,base=null)=>polygon([
   [cx(a)+left(a),a],[cx(a)+right(a),a],[cx(z)+right(z),z],[cx(z)+left(z),z]],h,color,base);
 for(let j=1;j<roadY.length;j++){
  const a=roadY[j-1],z=roadY[j],bridge=z<=966.2;
  strip(a,z,y=>-inner(y),inner,.003,asphalt,bridge?-.74:null);
  for(const s of [-1,1]){
   const ix=y=>s*inner(y),ox=y=>s*outer(y);
   if(a>=1315&&z<=1321.1)continue;
   strip(a,z,ix,ox,.103,walk,bridge?-.77:-.24);
   strip(a,z,ix,y=>ix(y)+s*.19,.119,stone);
   strip(a,z,y=>ox(y)-s*.49,y=>ox(y)-s*.29,.108,0x8d897f);
   strip(a,z,y=>ix(y)-s*.39,y=>ix(y)-s*.28,.018,white);
  }
 }
 kangjiPaving(b,cx,inner,outer,bridgeStart,966.2);
 historicTurn(b,cx,inner);
 leanNorthPaint(b,cx);leanNorthVerge(b,cx,outer);middleShopVerge(b,cx,outer);luoxingWestShelter(b,cx,outer);luoxingEastShelter(b,cx,outer);leanAnNorthGapVerge(b,cx,outer);
 const stop=y=>Math.abs(y-990)<4 || Math.abs(y-jY)<16;
 for(let y=899;y<1388;y+=2.65){
  if(stop(y))continue;
  if(!leanNorthCoversPaint(y))span([cx(y),y],[cx(y+1.74),y+1.74],.015,.12,.012,0xdebc69);
  for(const s of [-1,1]){
   span([cx(y)+s*(inner(y)+.21),y],[cx(y)+s*(outer(y)-.14),y],.105,.021,.006,0x928f84);
   if(y<971)span([cx(y)+s*4,y],[cx(y+1.71)+s*4,y+1.71],.017,.11,.012,white);
  }
 }
 for(const s of [-1,1])for(let i=0;i<12;i++){
  const y=1004+i*25.3+(s===1?9:0),x=cx(y)+s*(outer(y)+1);
  if(i%2===0){
   box(x,y,3.63,.15,.15,7.37,rail,.078);
   box(x-s*.99,y,7.29,2.08,.126,.14,rail,.078);
   box(x-s*1.99,y,7.21,1.02,.34,.18,0x768383,.078);
   box(x-s*1.99,y,7.108,.88,.27,.055,0xffe6ae,.078);
  }
  if(i!==5&&i!==9&&!violetSuppressRoadTree(s,y))tree(x+s*.32,y,.91+i%3*.10,i+62);
 }
 const E=x=>jY+.112*(x+416.35);
 // Intersection: superimpose only on the sidewalk's outer crossings, not on the inner blocks.
 const join=JIEFANG_ROAD_EAST_JOIN, angle=Math.atan(.112), half=6.53;
 const east=-260, turn=join.x+2, dx=half*Math.sin(angle), dy=half*Math.cos(angle);
 // The west road has a constant-x cap. Match that cap, then rejoin the
 // original edges after two metres. The old rotated box's slanted cap left
 // a triangular ground-colour tear and an equal-height overlap on the far side.
 const end=(s)=>[east-s*dx,E(east)+s*dy];
 const along=(s)=>[turn,E(turn)+s*half/Math.cos(angle)];
 const start=(s)=>[join.x,join.y+s*join.halfWidth];
 polygon([start(-1),along(-1),end(-1),end(1),along(1),start(1)],join.height,asphalt,join.height-.056);
 for(const [a,z] of [[-408,-260]]){
  for(const s of [-1,1])span([a,E(a)+s*8.01],[z,E(z)+s*8.01],.085,2.99,.139,walk);
  for(const s of [-1,1])span([a,E(a)+s*.14],[z,E(z)+s*.14],.144,.087,.012,0xe1b960);
 }
 const a=.112;
 for(const s of [-1,1]){
  for(let i=-7;i<=7;i++){
   const x=-416.35+s*6.9,y=E(x)+i*.80;
   box(x,y,.166,3.11,.38,.02,white,a);
  }
  for(const x of [-426.3,-406.4]){
   const y=E(x)+s*9.73;
   box(x,y,2.52,.17,.17,5.1,rail,a);
   box(x,y,3.8,.46,.44,1.36,0x25313a,a);
   for(let k=-1;k<=1;k++)box(x,y,3.8+.39*k,.27,.46,.25,k===(s>0?1:-1)?(s>0?0xc15343:0x4db495):0x394144,a);
   sign(x,y-.24,5.17,a,2.96,.65,'解放东路',0x31627c);
  }
 }
 for(const [y,slope] of [[990,.074],[jY-11.8,.112],[jY+11.8,.112]]){
  const x0=slope===.112?-416.35:cx(y);
  for(let i=-2;i<=2;i++){
   const x=cx(y)-i*.092;
   box(x,y+i*.80+(x-x0)*slope,.031,inner(y)*2,.40,.024,white,Math.atan(slope));
  }
 }
 paintNorthbankEastVerge(b,cx,inner,outer);
 paintJingyunEastVerge(b,cx,inner,outer);
 paintShijiaBridgeSouthVerge(b,cx,inner,outer);
}
// ID → face index, shop name and node ID in the Jan–Feb 2025 OSM exports.
// Empty names are deliberately left unsigned; these are not a storefront photo survey.
const fronts={
 1353393330:{1:['尚远图文',12597927041]},
 1353393328:{1:['一通电器',12597927039]},
 1353393326:{1:['电豹电动车',12597927035]},
 1353393320:{1:['桐乡咬强羊肉',12522963852]},
 1353393319:{1:['百串百香',12522963853]},
 1353393316:{1:['青野花店',12522963851]},
 1353393315:{1:['雅迪',12522963850]},
 1353393314:{1:['匠心料理',12522963848]},
 1353393313:{1:['秘制烤鱼',12522963847]},
 1353393312:{1:['非凡鞋服',12522963846]},
 1353393270:{1:['小李饭店',12522963842],2:['嘉善农商银行',12522963840]},
 1360853728:{3:['文盛广告',12597927042]},
 1360853727:{3:['123 烤吧',12597927045]},
 1360853726:{3:['依尚',12597927048]},
 1360853725:{3:['江南春面馆',12597927052]},
 1360853739:{3:['善小膳',12597927058]},
 1360853702:{3:['三顾冒菜',12597927062]},
 1360853701:{3:['物只卤鹅',12597927065]},
 1360853700:{7:['黄山菜饭',12597927066]},
 1350656527:{0:['锦诚面馆',12495843255]},
 1350656528:{1:['麦上包子',12495843254],3:['绝味鸭脖',12495843251],4:['鲜悦',12495843252]},
 1360853750:{1:['味德丰',12597927186],0:['古法酱鸭',12597927187]}
};
const commercial=[1350656528,1360853750,1360853757,1360853758,1360853739];
function building(b,id,p){
 const {box,polygon,sign}=b;
 if(id===1360853750)p=p.slice().reverse(); // only clockwise shop outline
 const levels=commercial.includes(id)?2:3+id%3;
 const roof=levels*3.14+.42;
 const faceColor=id===shopLot?0xcec2a5:[0xc9bfa9,0xb9b6ab,0xc6b4a2,0xd4ccbc,0xc1b69e][id%5];
 polygon(p,roof,faceColor,-.16);
 polygon(p,roof+.18,0x666968,roof);
 for(let i=0;i<p.length;i++){
  const [x,y]=p[i],[a,d]=p[(i+1)%p.length];
  const L=Math.hypot(a-x,d-y),yaw=Math.atan2(d-y,a-x),u=(a-x)/L,v=(d-y)/L;
  function local(along,out,up,w,deep,t,color){
   box(x+u*along+v*out,y+v*along-u*out,up,w,deep,t,color,yaw);
  }
  if(leanNorthSkin(b,id,i,p[i],p[(i+1)%p.length],levels,roof))continue;
  if(middleShopUpper(b,id,i,local,L,roof,levels))continue;
  const photoGap=leanAnNorthGapSkin(b,id,i,p[i],p[(i+1)%p.length]);
  const facing=photoGap||luoxingWestMuteFront(id,i)?null:fronts[id]?.[i];
  const n=Math.max(1,Math.floor(L/4.2));
  const step=L/n;
  local(L*.5,.066,roof-.17,L,.18,.27,0xdcdacf);
  local(L*.5,.065,3.52,L,.16,.18,0xe5d9ba);
  if(L<3)continue;
  const close=Math.abs(x-cx(y))<30||Math.abs(y-jY)<21;
  const towardStreet=(cx(y)-x)*v>0 || Math.abs(v)<.5;
  if(id!==shopLot&&towardStreet && (close||Math.abs(x-cx(y))<77)){
   for(let floor=1;floor<levels;floor++){
    const hh=3.39+3.14*floor-1.55;
    for(let k=0;k<n;k++){
     const c=(k+.5)*step,w=Math.min(step*.68,2.32);
     local(c,.044,hh,w,.104,1.61,((k+floor+id)%5===0)?0x6e8583:0x4f686e);
     if(close&&Math.abs(x-cx(y))<32){
      local(c,.124,hh,w*.038,.1,1.61,0xc3c0b3);
      local(c,.15,hh-.85,w+.16,.28,.12,0xd6d2bf);
      if((k+floor+id)%6===0)local(c+w*.25,.29,hh-.60,.78,.47,.47,0xe4dbc5);
     }
    }
   }
  }
  if(id===shopLot&&[2,3,4].includes(i)){
   // Street view supports a pale upper box window with deep shadow, not
   // its glazed sub-division, total building height, or precise width.
   const bay=Math.min(L*.84,5.70);
   local(L*.49,.148,5.05,bay,.27,2.01,0xc6bca8);
   local(L*.49,.305,5.17,bay-.24,.067,1.53,0x465153);
   local(L*.49,.41,5.85,bay+.18,.31,.128,0xcac3af);
   local(L*.49,.42,4.41,bay+.15,.27,.111,0xa7a291);
   const sub=Math.max(2,Math.round(bay/1.18));
   for(let k=1;k<sub;k++)local(L*.49+bay*(k/sub-.5),.366,5.16,.046,.08,1.53,0xa7aaa1);
   if(i===2){
    // The immediate neighbouring blue fascia is visible, but its name is
    // not authenticated. Rectangular light marks stand in for unread text.
    const w=Math.min(5.9,L*.85),a=L*.57;
    local(a,.145,1.54,w,.24,2.78,0x414e50);
    local(a,.234,2.94,w,.35,.77,0x315f7f);
    for(const k of [-1,0,1])local(a+k*.47,.418,2.972,.32,.022,.27,0xc9d2d0);
    local(a+w*.36,.418,2.96,w*.17,.023,.09,0xb9c8cf);
    local(a,.258,3.36,w+.15,.56,.083,0x978a76);
   }
  }
  if(!facing)continue;
  const [title,node]=facing,special=node===12495843251;
  const color=special?0x9d261d:[0x376565,0x945031,0x82423a,0x324859,0x51683c,0x604837][node%6];
  const coverage=Math.min(12,L-.26);
  // Keep sign panels close to their documented shop points on long façades.
  let center=L*.50;
  if(node===12495843255)center=L*.74;
  if(node===12495843251)center=L*.56;
  const count=Math.max(2,Math.round(coverage/1.44)),w=coverage/count;
  local(center,.072,1.43,coverage,.13,2.56,0x324143);
  for(let k=0;k<count;k++){
   const c=center-coverage*.5+(k+.5)*w;
   local(c,.16,1.52,w-.085,.054,2.26,[0x567478,0x455e63,0x5a7a82][(k+node)%3]);
   local(c,.19,2.27,w-.035,.065,.064,0xafb5af);
   if(k===1)local(c-.32,.227,1.27,.042,.072,.73,white);
   if(k!==1&&special){
    local(c,.235,.69,w-.032,.067,.84,0xad3828);
    local(c,.264,1.14,w,.089,.069,0xfcd69e);
    local(c,.265,1.56,w,.052,.042,0xede6cb);
   }
  }
  local(center,.193,3.34,coverage,.45,.22,0x4d4640);
  const sw=Math.min(coverage,6.34);
  local(center,.24,2.96,coverage,.27,.86,color);
  sign(x+u*center+v*.398,y+v*center-u*.398,2.96,yaw,sw,.88,title,color,special?{ink:'#ffda54',mark:true}:null);
  if(special){
   local(center,.36,3.43,coverage+.14,.74,.123,0x7d3026);
   local(center,.724,3.41,coverage+.17,.063,.132,0xbcaa84);
   local(center,.395,2.47,coverage,.17,.049,0xffdfa2);
  }
 }
}
export const endpointEvidence=ENDPOINT_EVIDENCE, endpointWaypoints=ENDPOINT_ROUTE;
export function makeEndpoint(scene,g=new T.Group()){
 g.name='康济滨河公园 · 施家路至解放东路';
 const park=batch(g,'康济滨河公园与嘉善塘'), road=batch(g,'施家路与解放东路');
 const center=batch(g,'施家南路 · 紫薇园街段'),north=batch(g,'乐安里与施家北路街角');
 parkAndBridge(park);avenue(road);
 cutMarketBackdrop(center);
 for(const [id,p] of Object.entries(plans)){
  if(ENDPOINT_EVIDENCE.park.ways.includes(+id))continue;
  if(!violetWays.includes(+id))building(p[0][1]<1190?center:north,+id,p);
 }
 buildVioletFrontage(center,cx,plans);luoxingWestGreenFascia(center,cx);middleShopFrontage(north,cx);
 for(const stage of [park,road,center,north])stage.finish();
 const eastGardenRail=batch(g.children[0],'康济东园 · 临路石栏');
 paintKangjiEastRail(eastGardenRail,commerceCenterX);eastGardenRail.finish();
 // This branch is well out of sight at the campus gate. Defer even the
 // CPU geometry and label atlas until the visible approach, then reuse them.
 let spur,eastBank,westWing,marketLink;
 g.userData.update=(x,y)=>{
  const [r,a,c,n]=g.children;
  const inRange=x< -215&&y>=573&&y<=1340;
  if(inRange&&!spur){
   makeRihui(batch(g,'嘉善塘北岸 · 日晖桥'));
   spur=g.children.at(-1);
  }
  if(spur)spur.visible=inRange;
  const seesEast=x> -610&&x<265&&y>=685&&y<1480;
  if(seesEast&&!eastBank){
   makeQinglong(batch(g,'嘉善塘北岸 · 青龙桥港'));
   eastBank=g.children.at(-1);
  }
  if(eastBank)eastBank.visible=seesEast;
  // Don't cold-load this wing when the player jumps east to Qinglong.
  // Its eastern corner is beyond the visible corridor from that spur.
  const seesWestWing=x> -1300&&x< -185&&y>=965&&y<1690;
  if(seesWestWing&&!westWing){
   makeJiefang(batch(g,'解放东路西段 · 永安里与日晖桥港'));
   westWing=g.children.at(-1);
  }
  if(westWing)westWing.visible=seesWestWing;
  const seesMarket=x> -720&&x< -260&&y>=1220&&y<1670;
  if(seesMarket&&!marketLink){
   const northLink=batch(g,'施家路桥 · 通往农贸市场的西侧支路');
   makeMarketLinkGeometry(northLink);northLink.finish();
   marketLink=g.children.at(-1);
   attachMarketLinkBuildings(marketLink);
  }
  if(marketLink)marketLink.visible=seesMarket;

  r.visible=y>=436&&y<=1420;a.visible=y>=525&&y<1750;
  c.visible=y>=613&&y<=1810;n.visible=y>=812&&y<=1790;
 };
 if(scene&&g.parent!==scene)scene.add(g);return g;
}
