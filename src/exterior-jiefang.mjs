import {JIEFANG_WEST_SHOPS,drawRihuiWestShop} from './exterior-jiefang-west-shops.mjs';
import {JIEFANG_BRIDGE_EAST_PAVING,paintJiefangBridgeEast} from './exterior-jiefang-east-verge.mjs';
import {JIEFANG_ROAD_BRIDGE,jiefangRoadBridgeSkin} from './exterior-jiefang-bridge.mjs';
/*
 * 解放东路西翼：施家路口 → 永安里双向公交站 → 日晖桥港跨河桥西侧。
 * Geometry traces © OpenStreetMap contributors, ODbL 1.0:
 * https://www.openstreetmap.org/copyright . Local metres (x, height, -y).
 * Booking-site and street imagery are not embedded or used as textures.
 */
export const JIEFANG_EVIDENCE={
 road:{ways:[1354411810,31215336,1354411809,828073031,1354411808,828073032],edited:'2025-01-26',
  junctionNodes:[12534072601,2178676054],bridgeNodes:[[12534066600,12534066598],[7730581275,7730581276]],
  street:'解放东路',terminus:null,confidence:'分向道路中心线与桥位来自地图；人行带及桥西可走端点是模拟范围。'},
 water:{name:'日晖桥港',way:1318322333,edited:'2025-03-19',outline:1110088684,outlineEdited:'2025-05-15',bridgeName:null},
 roadBridge:JIEFANG_ROAD_BRIDGE,eastPaving:JIEFANG_BRIDGE_EAST_PAVING,westShops:JIEFANG_WEST_SHOPS,
 bus:{name:'永安里',platforms:[11888735756,11888735757],rear:[[-556.4,1309.3],[-508.8,1297.7]],
  stopPositions:[11888735755,11888735754],edited:'2025-05-19',
  southShelter:{platform:11888735757,capture:'2020-03',
   source:'https://map.baidu.com/search/%E5%98%89%E5%96%84%20%E6%B0%B8%E5%AE%89%E9%87%8C%E5%85%AC%E4%BA%A4%E7%AB%99/@13463141.2,3591052.82,19z#panoid=0902450012200326141452759HC&panotype=street&heading=170.63&pitch=-4.13',
   confidence:'同位历史全景：深棕方柱、低坡灰色双坡檐、左窄蓝色线路栏及下方浅色花饰、右宽海报框、独立低长凳；2025 外观未核。尺寸、排布、小砖与导盲线细节估建。不复用全景、海报、线路图素材。'},
  northShelter:{capture:null,confidence:'北侧无同位实拍证据，沿用通用估建。'},
  confidence:'站位由地图定位，南侧站棚按 2020-03 街景重画，北侧沿用估建。'},
 southHomes:{zone:1353393323,edited:'2025-01-22',
  place:'https://fc.js0573.com/community/134/index.html',
  photos:'https://mfang.58.com/jx/xinfang/xq100640393/huxingtu/',
  viewed:['64da201529c181d70796b02e817f2e75','156c5a77afba450bfa31d3fc98a95612','0e76bdb9cc3b25fa4f958d5d8917b412']
   .map(x=>'https://pic3.ajkimg.com/wuba/'+x+'/400x300.jpg'),
  capture:null,blockMatch:null,
  confidence:'永安里照片可辨认淡青灰和砖红的多层住宅、外凸旧防护网和分段窗格，非逐栋对齐或 2025 年实拍。'},
 estimates:'模型仅开放两侧人行带，不新增车道横穿，也不开放住宅小区或推测未画街段。跨港公路桥两侧栏与铺面参考 2022 年街景；构造尺寸、站台、楼高和未注明实拍的立面为估建。'
};
// Each direction, interpolated along its own mapped vertices. At the existing
// intersection seam, the original model's local approximation still applies.
const northLane=[[-849.6,1273.12],[-746.6,1284.9],[-693,1291.7],[-614.1,1300],
 [-556.1,1305.6],[-511,1310.1],[-503,1310.9],[-416.6,1321.1]];
const southLane=[[-849.6,1267],[-745.9,1279.7],[-692.2,1286],[-509.4,1304],[-416.1,1315]];
const join=-425,limit=-767;
function lane(a,x){
 for(let i=1;i<a.length;i++){
  const [p,q]=[a[i-1],a[i]];
  if(x<=q[0])return p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0]);
 }
 return a.at(-1)[1];
}
const oldY=x=>1318.05+.112*(x+416.35);
export const jiefangY=x=>{
 const y=(lane(northLane,x)+lane(southLane,x))/2,t=Math.max(0,Math.min(1,(x+449)/24));
 return y*(1-t)+oldY(x)*t;
};
const inner=6.41,outer=9.90,offset=8.12;
export const JIEFANG_ROAD_EAST_JOIN=Object.freeze({
 x:join, y:jiefangY(join), halfWidth:inner, height:.134
});
const endBridge=x=>x>=-746.6&&x<=-692.2;
const rightWidth=x=>x< -728?1.32:1.40;
// At either stop, the front of the shelter is beyond the playable strip.
const sidewalks=[-1,1].map(s=>[[-423,s],[join,s],[-449,s],[-470,s],[-503,s],[-509.4,s],[-511,s],[-556.1,s],[-614.1,s],
 [-692.2,s],[-693,s],[-745.9,s],[-746.6,s],[limit,s]].map(([x,t])=>[x,jiefangY(x)+t*offset]));
export const JIEFANG_ROUTES=sidewalks;
export function jiefangAllowed(x,y){
 if(!(x>=limit-.16&&x<=-421.95))return false;
 return Math.abs(Math.abs(y-jiefangY(x))-offset)<=rightWidth(x);
}
export function jiefangLocation(x,y){
 if(x< -761)return '解放东路 · 日晖桥港西岸（本段尽头）';
 if(endBridge(x))return '解放东路 · 日晖桥港桥段';
 if(x>=JIEFANG_BRIDGE_EAST_PAVING.span[0]&&x<=JIEFANG_BRIDGE_EAST_PAVING.span[1])return '解放东路 · 东桥头';
 if(y<jiefangY(x)&&Math.abs(x+508.8)<13)return '解放东路 · 永安里公交站（南棚参考 2020 街景）';
 if(y>jiefangY(x)&&Math.abs(x+556.4)<13)return '解放东路 · 永安里公交站（北棚估建）';
 return '解放东路西段 · 永安里沿街（局部估建）';
}
const stone=0xb4aea0,cream=0xe4dfd1,rail=0x546565,road=0x4e5150;
const xs=[-805,limit,-746.6,-745.9,-693,-692.2,-614.1,-556.1,-511,-509.4,-503,-449,join];
// The first pair is the exact northern cut used in exterior-rihui.mjs.
const waterLeft=[[-711.9,1142.4],[-727.2,1257.9],[-743.1,1416.1]];
const waterRight=[[-693.4,1132.4],[-699.1,1158.7],[-704.2,1209.6],[-711.4,1311.1],[-707.3,1321.6],[-698.5,1327.7]];
const crossX=(y,[a,p],[b,q])=>a+(b-a)*(y-p)/(q-p);
function shores({box,line,polygon}){
 const yr=1327.7;
 const west=[...waterLeft.slice(0,-1),[crossX(yr,...waterLeft.slice(1)),yr]];
 const east=waterRight;
 polygon([...west,...east.slice().reverse()],-1.18,0x518486);
 polygon([...west,[-854,yr],[-854,1143]],-.043,0x788566,-1.9);
 polygon([...east,[-629.98,yr],[-629.98,1132.4]],-.042,0x758268,-1.9);
 for(const bank of [west,east]){
  line(bank,-.91,.45,1.75,0x827f72);
  line(bank,-.045,.63,.30,0x9d9a8b);
 }
 const at=(y,a)=>{const i=a.findIndex((q,i)=>i>0&&y<=q[1]);return crossX(y,a[i-1],a[i]);};
 for(let k=0;k<19;k++){
  const y=1145+9.15*k,x=(at(y,west)+at(y,east))*.5;
  box(x,y,-1.169,1.41+.8*Math.cos(k*2.5),.073,.014,0x8ea9a2,1.62);
 }
}

function street({face,polygon,box,span,sign,tree}){
 const axis=(x,d=0)=>[x,jiefangY(x)+d];
 for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=xs[i],mid=(a+b)/2,bridge=endBridge(mid);
  const strip=(l,r,h,c,lo=null)=>polygon([axis(a,l),axis(b,l),axis(b,r),axis(a,r)],h,c,lo);
  strip(-inner,inner,JIEFANG_ROAD_EAST_JOIN.height,road,bridge?-.7:null);
  for(const s of [-1,1]){
   strip(s*inner,s*outer,.155,0xb1aea3,bridge?-.68:-.15);
   strip(s*inner,s*(inner+.21),.169,bridge?0xc7a756:stone,.105);
   strip(s*(outer-.44),s*(outer-.35),.164,0x9e9385);
   strip(s*(inner-.34),s*(inner-.22),.141,cream);
  }
 }
 jiefangRoadBridgeSkin({polygon,span},axis,inner,outer);
 paintJiefangBridgeEast({polygon},axis,inner,outer);
 // Make the hard-to-see corner seam walkable without allowing diagonal
 // shortcuts over the four-way crossing.
 for(const s of [-1,1]){
  const right=-421.5;
  const p=[axis(join,s*inner),axis(right,s*inner),axis(right,s*outer),axis(join,s*outer)];
  polygon(p,.153,0xb5afa1,-.15);
 }
 // Batch paint as coloured triangles. Flat markings don't need 12-triangle
 // cuboids or individual shadows; this avoids ~540 instances per load.
 for(let x=-804;x<-428.1;x+=3.55){
  const paint=(d,w,long,h,c)=>face([
   [...axis(x,d-w/2),h],[...axis(x+long,d-w/2),h],
   [...axis(x+long,d+w/2),h],[...axis(x,d+w/2),h]
  ],c);
  for(const side of [-1,1]){
   paint(side*3.11,.091,2.25,.145,cream);
   const d=side*(inner+.6),e=side*(outer-.17);
   polygon([axis(x,d),axis(x+.023,d),axis(x+.023,e),axis(x,e)],.158,0x918d82);
  }
  paint(0,.11,3.11,.145,0xd4b567);
 }
 {
  const x=-556.4,s=1; // keep the unverified north-side shelter unchanged
  const at=(delta,d)=>axis(x+delta,s*d),a=.110;
  const post=0x557170,dark=0x3d6467;
  box(...at(0,10.80),.038,7.58,2.31,.13,0xa8a596,a);
  box(...at(0,11.14),2.65,5.83,1.76,.163,0x547476,a);
  box(...at(0,10.25),2.59,5.82,.11,.18,dark,a);
  for(const d of [-2.65,2.65]){
   box(...at(d,11.7),1.31,.137,.164,2.75,post,a);
   box(...at(d,10.68),1.33,.13,.14,2.73,post,a);
  }
  box(...at(0,11.68),1.28,5.48,.16,1.95,0x7c9293,a);
  box(...at(0,11.17),.58,4.38,.53,.11,0xa48466,a);
  for(const d of [-1.62,1.62])box(...at(d,11.17),.292,.18,.47,.56,rail,a);
  sign(...at(0,10.24),2.55,s>0?a:Math.PI+a,3.75,.46,'永安里',0x385e64);
  box(...at(4.64,10.43),1.16,.14,.18,2.2,rail,a);
  sign(...at(4.64,10.43),2.36,s>0?a:Math.PI+a,1.79,.51,'永安里',0x3a6065);
 }
 southShelter({face,polygon,box,sign,tree});
 for(const [x,s] of [[-475,1],[-535,-1],[-591,1],[-636,-1],[-689,1],[-757,-1],[-782,1]]){
  box(...axis(x,s*10.35),2.71,.13,.13,5.55,rail,.11);
  box(...axis(x,s*9.75),5.45,.15,1.21,.115,rail,.11);
  box(...axis(x,s*9.16),5.405,.39,.41,.21,0xd4ccb7,.11);
 }
 for(const [x,s] of [[-697,1],[-740,-1]]){
  const [u,v]=axis(x,s*10.42);
  const angle=x> -720?Math.PI/2+.11:-(Math.PI/2-.11);
  box(u,v,.81,.125,.131,1.77,rail,.11);
  sign(u,v,2.02,angle,2.32,.55,'日晖桥港',0x38666b);
 }
}
// 2020 street view is used as a shape/color reference, never as a texture.
// +u points to the viewer's left when looking south into the shelter.
// d is setback from the road axis; adult-height furnishings stay beyond d=9.52.
function southShelter({box,face,polygon,sign,tree}){
 const x=-508.8,a=.110,wood=0x42312a,joinery=0x504137,slate=0x565f5e,
  trim=0xaaa99e,maroon=0x613131,tileBase=0x434b45;
 const at=(u,d,h)=>[x+u,jiefangY(x+u)-d,h];
 const block=(u,d,h,w,z,t,c)=>box(...at(u,d,h),w,z,t,c,a);
 const slab=(l,r,f,b,h,c,lo=null)=>polygon([at(l,f),at(r,f),at(r,b),at(l,b)],h,c,lo);
 const surface=(l,r,d,lo,hi,c)=>face([at(r,d,lo),at(l,d,lo),at(l,d,hi),at(r,d,hi)],c);

 // Dark tiled forecourt, raised room for the bench feet, and a small flush
 // strip of tactile paving. These only shade the original walk surface.
 slab(-8.5,8.1,6.66,12.75,.1585,tileBase,-.12);
 const tileColors=[0x4d534b,0x51564e,0x555a51,0x48534e,0x505954,0x48504b];
 for(let row=0;row<6;row++){
  const d=6.71+row*1.0;
  for(let j=0;j<18;j++){
   const u=-8.42+j*.92+(row%2===0?.0:.13);
   slab(u,Math.min(8.05,u+.881),d,d+.965,.1601,tileColors[(j*13+row*7)%6]);
  }
 }
 slab(-8.5,8.1,8.87,9.30,.164,0xab8749);
 for(let u=-8.4;u<8.03;u+=.95){
  const z=Math.min(u+.898,8.07);
  slab(u,z,8.90,9.27,.170,0xba995a);
  for(const d of [8.98,9.1,9.22])slab(u+.063,z-.063,d,d+.023,.174,0xc5a265);
 }

 // Slightly pitched long, grey tiled roof with only a thin light drip edge.
 const f=9.89,r=12.23,m=(f+r)/2,e=2.72,h=3.105,L=-2.86,R=2.86;
 face([at(L,m,h),at(R,m,h),at(R,f,e),at(L,f,e)],slate);
 face([at(L,r,e),at(R,r,e),at(R,m,h),at(L,m,h)],0x626562);
 face([at(L,r,e),at(L,m,h),at(L,f,e)],wood);
 face([at(R,f,e),at(R,m,h),at(R,r,e)],wood);
 slab(L,R,f,r,e-.035,joinery,e-.09);
 const roofY=d=>e+(h-e)*(1-Math.abs(d-m)/(m-f));
 for(let u=L+.09;u<R-.05;u+=.156)for(const [p,q] of [[f,m],[m,r]]){
  face([at(u,p,roofY(p)+.006),at(u+.023,p,roofY(p)+.013),
        at(u+.023,q,roofY(q)+.013),at(u,q,roofY(q)+.006)].reverse(),0x7a7f79);
 }
 for(const d of [f,r])block(0,d,e-.012,R-L,.09,.084,trim);
 block(0,m,h+.015,R-L,.12,.073,0x7d817b);
 for(const u of [L+.035,R-.035])for(const [p,q] of [[f,m],[m,r]]){
  face([at(u-.042,p,roofY(p)+.019),at(u+.042,p,roofY(p)+.019),
        at(u+.042,q,roofY(q)+.019),at(u-.042,q,roofY(q)+.019)].reverse(),trim);
 }
 for(const u of [-2.56,2.56]){
  for(const d of [10.25,11.96]){
   block(u,d,1.39,.215,.22,2.47,wood);
   block(u,d,.235,.26,.261,.153,0x66635a);
  }
  block(u,11.08,2.625,.20,1.88,.15,joinery);
 }
 for(const d of [10.32,11.96])block(0,d,2.625,5.40,.19,.205,wood);
 block(0,10.30,2.50,4.95,.15,.15,0x50322d);
 sign(...at(0,10.15,2.51),Math.PI+a,1.52,.25,'永安里',maroon);

 const board=11.87;
 block(0,board,1.34,4.82,.162,1.97,wood);
 // Viewer-left narrow blue information strip, plus the pale lower ornament.
 surface(1.36,2.23,board-.092,.73,2.24,0x2c5883);
 surface(1.38,2.21,board-.099,2.06,2.225,0x567b9f);
 for(let i=0;i<11;i++){
  const z=.83+i*.104;
  surface(1.47,2.135,board-.103,z,z+.018,0x9fbed0);
  surface(1.98,2.15,board-.104,z+.027,z+.061,i%3===0?0xc1cbd5:0x859fae);
 }
 surface(1.39,2.21,board-.093,.46,.65,0x3e3a36);
 for(let i=0;i<12;i++){
  const u=1.80+.34*Math.cos(i*Math.PI/6),z=.554+.073*Math.sin(i*Math.PI/6);
  const p=(i+1)*Math.PI/6;
  const v=1.80+.34*Math.cos(p),w=.554+.073*Math.sin(p);
  face([at(v,board-.105,w),at(u,board-.105,z),at((u+v)*.5,board-.105,.553)],i%3===1?0x9a9586:0xc1b9a6);
 }
 sign(...at(1.79,board-.166,2.296),Math.PI+a,.84,.19,'永安里',0x375e85);
 // On the right, a pale neutral poster surrogate with a muted abstract
 // image block. No copied ad, readable invented slogan or route numbers.
 block(-.52,board-.100,1.49,3.33,.151,1.52,0x292925);
 surface(-2.10,1.06,board-.181,.81,2.18,0xafa992);
 surface(-2.02,-.79,board-.192,.87,2.13,0x8e9290);
 face([at(-2.02,board-.205,.95),at(-.79,board-.205,1.32),at(-.79,board-.205,1.56),
       at(-1.24,board-.205,1.7),at(-2.02,board-.205,1.17)].reverse(),0xaeb1a7);
 for(let i=0;i<5;i++){
  const h=1.06+i*.182;
  surface(-.55,.82-(i%3)*.115,board-.20,h,h+.036,0x737f73);
 }

 // Detached bench: pale square end supports, shallow wooden seat, no back.
 block(.46,10.77,.60,2.36,.47,.105,0x795b45);
 for(const u of [-.62,1.54]){
  block(u,10.77,.366,.19,.478,.414,0xd9d3c7);
  block(u,10.77,.579,.26,.49,.093,0xd0cabe);
 }
 for(const [u,d,s,i] of [[-6.72,11.60,1.06,38],[5.76,11.32,.91,33]]){
  slab(u-.61,u+.61,d-.64,d+.64,.178,0x878477);
  slab(u-.53,u+.53,d-.557,d+.557,.181,0x555a4e);
  tree(...at(u,d).slice(0,2),s,i,.16);
  // Pale paint on only the lower bark is visually distinct from the bench feet.
  block(u,d,.625,.356*s,.377*s,1.01,0xb6b4a8);
 }
 for(const [u,d] of [[-5.12,9.99],[-7.4,10.05],[7.27,9.98]]){
  block(u,d,.43,.25,.25,.54,0x626762);
  block(u,d,.647,.258,.258,.079,0x773d36);
  block(u,d,.713,.257,.257,.052,0xa59b88);
 }
}

// Only the road-facing blocks newly added in this module. 1353393266,
// 1353393270 and older walk-through stop buildings remain in endpoint.mjs.
const row={
 1353393265:[[-697,1260.7],[-648,1265.5],[-649.6,1281.8],[-698.5,1277.1]],
 1353393267:[[-645.9,1266],[-614.4,1268.5],[-615.6,1284.5],[-647.2,1282]],
 1353393268:[[-593.7,1270.6],[-562.2,1273.1],[-563.4,1289],[-595,1286.5]],
 1353393269:[[-560.1,1273.1],[-528.5,1275.6],[-529.8,1291.6],[-561.3,1289.1]],
 1353393271:[[-695.5,1237.1],[-655.8,1240.8],[-657.1,1254.8],[-696.8,1251.1]],
 1353393272:[[-651.7,1241.2],[-612,1244.8],[-613.3,1258.8],[-652.9,1255.2]],
 1353393275:[[-591.2,1246.1],[-551.5,1249.8],[-552.8,1263.7],[-592.4,1260.1]],
 1353393309:[[-547.6,1249.7],[-518,1252.5],[-519.3,1266.4],[-548.9,1263.6]],
 1350656518:[[-701.3,1302.7],[-659.1,1306.3],[-660.5,1322],[-702.6,1318.3]],
 1350656519:[[-621.4,1310],[-579.3,1313.7],[-580.6,1329.3],[-622.8,1325.7]],
 1350656520:[[-580.2,1341.6],[-538.1,1345.2],[-539.4,1360.9],[-581.6,1357.2]],
 1350656521:[[-536,1345.1],[-493.8,1348.7],[-495.2,1364.4],[-537.3,1360.7]],
 1350656523:[[-533.3,1316.9],[-491.1,1320.5],[-492.4,1336.1],[-534.6,1332.5]],
 1350656524:[[-577.9,1312.6],[-535.7,1316.3],[-537,1331.9],[-579.2,1328.3]],
 1350656526:[[-656.3,1307.3],[-624.6,1310.1],[-625.9,1325],[-657.6,1322.2]],
 1368296267:[[-751.1,1295.8],[-744.9,1296.7],[-746.3,1306.2],[-752.5,1305.3]],
 1368296275:[[-764.3,1315.4],[-749.6,1317.7],[-751,1326.9],[-765.7,1324.6]],
 1368296277:[[-762.5,1295.7],[-753,1297],[-754.2,1305.1],[-763.6,1303.7]],
 1376403520:[[-784.8,1256.9],[-773.1,1258.9],[-774.4,1266.9],[-786.2,1264.9]],
 1376403521:[[-771.1,1255.9],[-766.2,1256.6],[-767.5,1266.1],[-772.4,1265.4]],
 1376403522:[[-763.8,1258.8],[-748.1,1261.5],[-749.4,1269],[-765.1,1266.3]],
 1376403523:[[-746.1,1262.7],[-733.6,1262.4],[-733.4,1270],[-745.9,1270.3]],
 1350638931:[[-864.2,1311.9],[-840.8,1314.8],[-838.6,1297.1],[-774.5,1305.1],
 [-776.7,1322.7],[-819.4,1317.3],[-821.7,1336],[-841,1333.6],[-840.3,1328],[-865.9,1324.8]]
};
Object.assign(JIEFANG_EVIDENCE,{footprints:Object.keys(row).map(Number),
 shops:[
  {id:12495843259,building:1350656523,title:'老街烧烤',x:-512.5,edited:'2025-01-12'},
  {id:12495843261,building:1350656524,title:'阿能面馆',x:-574.3,edited:'2025-01-12'},
  {id:12495843263,building:1350656519,title:'正大药房',x:-602.2,edited:'2025-01-12'},
  {id:12522963829,building:1353393268,title:'阿华理发',x:-592.3,edited:'2025-01-22'}
 ]});
const len=([x,y],[a,b])=>Math.hypot(a-x,b-y);
function buildings({box,face,polygon,sign,tree}){
 // Positions are exact plans for the south-facing image reference only at
 // neighbourhood scale. No frontage or photo matching is inferred.
 for(const [id0,p] of Object.entries(row)){
  const id=+id0;
  if(drawRihuiWestShop({box,face,polygon},id,p))continue;
  const profile=id>=1353393265&&id<=1353393309,small=id>=1368296267&&id<=1376403523;
  const shop=JIEFANG_EVIDENCE.shops.filter(s=>s.building===id);
  const floors=small?2:id===1350638931?6:profile?5:4;
  const height=2.75*floors+.58;
  const older=[0xaaa99b,0xa48c7b,0xaeb5aa,0xb5b2a3,0xbda48b],cream=[0xb9b1a0,0xc9b6a6,0xbbb7aa];
  polygon(p,height,profile?older[id%5]:cream[id%3],-.14);
  polygon(p,height+.19,0x716e63,height);
  const a=p[profile||id>=1376403520?2:0],b=p[profile||id>=1376403520?3:1];
  const n=len(a,b),tx=(b[0]-a[0])/n,ty=(b[1]-a[1])/n;
  const at=(d,o,h)=>[a[0]+d*tx+o*ty,a[1]+d*ty-o*tx,h];
  const band=(l,r,o,d,u,c)=>face([at(l,o,d),at(r,o,d),at(r,o,u),at(l,o,u)],c);
  if(profile){
   band(0,n,.035,.01,.69,0x9d7762);
   for(let j=1;j<floors;j++)band(.08,n-.08,.065,2.75*j,2.75*j+.18,0x999581);
  }
  const bays=Math.max(1,Math.round(n/5.29)),step=n/bays;
  for(let k=0;k<bays;k++){
   const l=k*step+.43,r=(k+1)*step-.46,t=(r+l)*.50;
   if(profile||shop.length){
    band(l,r,.081,.25,2.27,0x697778);
    band(t-.045,t+.045,.098,.25,2.27,0xa9a198);
   }
   for(let f=1;f<floors;f++){
    const y=2.75*f;
    band(l,r,.045,y+.72,y+2.23,0x666d68);
    if(profile||k%3===0){
     // Weathered projecting white/grey balcony screens from the photos.
     band(l,t,.36,y+.77,y+2.21,0x777e75);
     band(l,t,.35,y+.67,y+.77,0xa7a99a);
     band(l,t,.38,y+2.19,y+2.23,0xa6a99d);
     const n=profile?5:2;
     for(let j=0;j<=n;j++){
      const x=l+(t-l)*j/n;
      band(x-.014,x+.014,.384,y+.69,y+2.24,0xa8a89b);
     }
     if(profile&&f%2===1)for(const h of [.81,1.55,2.10])band(l,t,.397,y+h,y+h+.035,0xa3a79a);
     if(profile)for(const d of [l,t]){
      const [p1,p2]=d===l?[0,.36]:[.36,0];
      face([at(d,p1,y+.68),at(d,p2,y+.68),at(d,p2,y+2.22),at(d,p1,y+2.22)],0xa2a193);
     }
    }
    band(t+.03,r,.065,y+.94,y+2.14,0x536770);
    band(t+.04,r,.085,y+1.53,y+1.58,0xb0afa2);
   }
  }
  const angle=Math.atan2(ty,tx);
  for(const marker of shop){
   const d=Math.max(2,Math.min(n-2,(marker.x-a[0])/tx)),[x,y,h]=at(d,.25,2.79);
   sign(x,y,h,angle,3.75,.48,marker.title,0x486259);
  }
 }
 for(const [x,y,i] of [[-547,1337,81],[-571,1335,85],[-599,1327,39],[-632,1295,47],[-667,1328,41],
  [-706,1242,66],[-703,1217,51],[-707,1193,20],[-736,1308,76],[-743,1335,68],[-774,1300,55],[-797,1303,78]]){
  tree(x,y,.93+.33*Math.sin(i*.33)**2,i);
 }
 for(const [x,y,a] of [[-679,1325,-.11],[-712,1247,1.64],[-782,1299,.16]]){
  box(x,y,.42,2.28,.50,.115,0x826755,a);
  box(x,y+.21,.71,2.28,.077,.41,0x967356,a);
  for(const d of [-.73,.73])box(x+d,y,.205,.18,.49,.45,rail,a);
 }
}
export function makeJiefang(batch){
 shores(batch);street(batch);buildings(batch);batch.finish();
}

