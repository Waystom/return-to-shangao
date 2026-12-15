/*
 * East arm of the 嘉善塘 north-bank lane: 青龙桥港 to 青龙花苑.
 * A walkable model of OSM service ways, not proof of a dedicated pavement.
 * © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright).
 * Local metres and epochs follow tools/district08.py; no source imagery ships.
 */
export const QINGLONG_EVIDENCE={
 road:{ways:[480247332,835963000,835963001],edited:'2024-09-26',
  junction:4732502436,shared:[7802683779,7802683780],terminus:4732502430,
  classification:'highway=service'},
 crossing:{way:835963000,layer:1,waterway:480247336,name:'青龙桥港',waterwayEdited:'2025-05-15',
  bridgeName:null,shore:209268014,shoreVersion:20,shoreEdited:'2025-05-28',
  shoreSource:'https://api.openstreetmap.org/api/0.6/way/209268014/20.json',
  historicalAgreement:'相关河岸顶点在 2025-05-28 版与 2026-04-11 版的位置及顺序一致。'},
 buildings:{qings:[1368221442,1368221443,1368221444,1368221445,1368221446,1368221447,1368221448,1368221449,1368221450,1368221451],
  qingLanduse:1368221452,qingEdit:'2025-03-17',
  yis:[1360853751,1360853752,1360853753,1360853754,1360853755],yiLanduse:1360853756,yiEdit:'2025-02-18',
  page:'https://mfang.58.com/jiashanx/xinfang/xq100671582/huxingtu/',
  photos:['2c10413e74729c06514da03774f09472','1e0776f874acca000140995fe31f84d3',
   '3d146f7f7b3dbde3cc199423e504dbf1','9f265ff034861fe6d40d3592baf350c3']
   .map(id=>'https://pic1.ajkimg.com/m/'+id+'/400x300n.jpg'),
  photoDate:null,blockMatch:null,
  confidence:'青龙花苑照片可见浅米灰墙、灰色外凸封阳台防护栏和首层砖墙，不能落实到特定楼栋。颐景园仅用地图轮廓。'},
 estimates:'路线、桥位与建筑平面有地图依据。坡高、栏杆、路宽、铺装、绿化和建筑逐栋立面均估建。支路到地图断头为止，不声称通往环东路。'
};
const join=[-387.8,983.5],turn=[-351,997.2];
// Trim the OSM axis to the existing east sidewalk. The model does not make
// a new unrestricted crossing through the main road or a new public entrance.
export const QINGLONG_ROUTE=[
 [join[0]+(987.5-join[1])*(turn[0]-join[0])/(turn[1]-join[1]),987.5],
 turn,[-324.9,995.4],[-270.7,984.2],[-195.1,988.5],
 [-192,998.5],[-182.1,1014.1],[-149.3,1022.5],
 [-133,1025.5],[-114.7,1029.4],[-68.4,1035.3],[19.5,1035.7]
];
export const QINGLONG_CLEAR=1.9;
const bridgeWest=8,bridgeEast=9;
const len=([x,y],[u,v])=>Math.hypot(u-x,v-y);
const plus=([x,y],[u,v],d)=>[x+u*d,y+v*d];
const tangent=(a,b)=>[(b[0]-a[0])/len(a,b),(b[1]-a[1])/len(a,b)];
const dirs=QINGLONG_ROUTE.slice(1).map((p,i)=>tangent(QINGLONG_ROUTE[i],p));
const normals=QINGLONG_ROUTE.map((p,i)=>{
 const [a,b]=dirs[i-1]??dirs[0],[u,v]=dirs[i]??dirs.at(-1),v1=1+a*u+b*v;
 return d=>plus(p,[(b+v)/v1,-(a+u)/v1],d);
});
const [u,v]=dirs.at(-1),cap=plus(QINGLONG_ROUTE.at(-1),[u,v],2.64);
normals.push(d=>plus(cap,[v,-u],d));
const stone=0xa6a094,cream=0xc5bdab,rail=0x455958,asphalt=0x777775;
const westBank=[[-145.9,979.9],[-126.5,965.4],[-112.1,968.7],[-117.2,1011.5],
 [-125.2,1009.9],[-137,1037.2],[-151.8,1119.6]];
const eastBank=[[-142.3,1120.9],[-133.5,1071.1],[-128.3,1040.4],[-121.7,1021.4],
 [-119.6,1017],[-77.3,1023.7],[-43.1,1026.6],[-16.6,1024], [110.2,1031.8]];
// East boundary is a rendering clip, not a claimed bend in the shore.
const southBank=[[-150.8,925.7],[-139.8,916.7],[-113,906.1],[-97.1,923.7],[-49.5,929],
 [63.8,961.7],[110.2,961.7+(110.2-63.8)*(971.8-961.7)/(165.4-63.8)]];
function canal({polygon,line,box}){
 // Preserve the existing cut line on the west. The new polygon contains the
 // meandering canal arm and the river reach, not distant water under the land.
 polygon([...southBank,...eastBank.slice().reverse(),...westBank.slice().reverse()],-1.18,0x518486);
 polygon([...westBank,[-188,1121],[-188,1050],[-146,1050]],-.042,0x738064,-1.88);
 polygon([...eastBank,[112,1148],[-137,1148]],-.045,0x7d8a67,-1.88);
 polygon([...southBank,[111,852],[-150.8,852]],-.085,0x7d8b61,-1.88);
 for(const bank of [westBank,eastBank,southBank]){
  line(bank,-.92,.46,1.69,0x828172);
  line(bank,-.015,.61,.21,0xa8aa92);
 }
 // Segmented highlights follow the canal and main river, never the pavement.
 for(let i=0;i<12;i++){
  const p=plus([-128,1047],[-.17,1],4.8*i);
  box(...p,-1.167,2.05+.8*Math.cos(i),.069,.012,0x8aab9e,1.76);
 }
 for(let i=0;i<31;i++){
  const x=-116+6.8*i,y=956+.21*(x+115)+3.5*Math.cos(i*.8);
  box(x,y,-1.167,2.65+.71*Math.sin(i),.068,.012,0x90afaa,.16);
 }
}

function street({polygon,face,box,span,sign}){
 const runoff=0xa1a08e,seam=0x827a6d,deck=.074;
 for(let i=1;i<normals.length;i++){
  const a=normals[i-1],b=normals[i],cross=i===bridgeEast;
  const strip=(l,r,h,c,base=null)=>polygon([a(l),b(l),b(r),a(r)],h,c,base);
  strip(-2.6,2.6,deck,cross?0x8c8982:asphalt,cross?-.47:-.1);
  for(const s of [-1,1]){
   strip(s*2.0,s*2.31,.084,runoff);
   strip(s*2.31,s*2.6,.118,cream,.067);
   if(cross)continue;
   const a1=a(s*2.46),b1=b(s*2.46),d=len(a1,b1),t=tangent(a1,b1);
   for(let j=3.45;j<d-1.2;j+=3.45)box(...plus(a1,t,j),.119,.032,.28,.012,seam,Math.atan2(t[1],t[0]));
  }
 }
 // Flush the new road with the already existing 0.103 m sidewalk. The
 // underlying roadway into the intersection is still outside the spur mask.
 const [x,y]=QINGLONG_ROUTE[0],t=dirs[0],n=[t[1],-t[0]];
 const start=plus([x,y],t,-1.40),arrive=plus([x,y],t,1.5);
 face([[...plus(start,n,2.59),.105],[...plus(arrive,n,2.59),.075],
  [...plus(arrive,n,-2.59),.075],[...plus(start,n,-2.59),.105]],0xa8a391);
 const a=QINGLONG_ROUTE[bridgeWest],b=QINGLONG_ROUTE[bridgeEast],d=len(a,b),dir=dirs[bridgeWest];
 const at=(f,l)=>plus(plus(a,dir,f*d),[dir[1],-dir[0]],l);
 const heading=Math.atan2(dir[1],dir[0]);
 for(const s of [-1,1]){
  const l=s*2.46;
  span(at(0,l),at(1,l),.22,.34,.30,stone);
  span(at(0,l),at(1,l),1.24,.18,.12,cream);
  for(const h of [.55,.90])span(at(0,l),at(1,l),h,.082,.095,rail);
  for(let j=0;j<=8;j++){
   const w=j===0||j===8?.32:.17;
   box(...at(j/8,l),.829,w,w,1.03,stone,heading);
   box(...at(j/8,l),1.377,w+.09,w+.09,.086,cream,heading);
   if(j<8)box(...at((j+.5)/8,l),.861,.065,.105,.74,rail,heading);
  }
 }
 // Labels indicate waterway, not a name assigned to the unlabelled bridge.
 for(const [f,s,headingDelta] of [[-.14,1,-Math.PI/2],[1.14,-1,Math.PI/2]]){
  const [x,y]=at(f,s*3.02);
  box(x,y,.835,.114,.117,1.73,rail,heading);
  sign(x,y,1.87,heading+headingDelta,2.34,.52,'青龙桥港',0x356069);
 }
 box(-368.3,985.8,.92,.13,.13,1.88,rail,.42);
 sign(-368.3,985.8,2.06,-1.96,2.97,.54,'往青龙桥港',0x406556);
}
const shapes=[
 [[[-271,1071.9],[-236.1,1077.3],[-237.4,1086.2],[-272.3,1080.9]],false],
 [[[-233.4,1076.6],[-193.6,1082.6],[-194.9,1091.1],[-234.7,1085.1]],false],
 [[[-270.4,1050.9],[-241.4,1055.1],[-242.6,1063.5],[-271.6,1059.3]],false],
 [[[-238.9,1055.5],[-217.7,1058.9],[-218.9,1066.3],[-240.1,1062.9]],false],
 [[[-213,1058.2],[-191.8,1061.6],[-193,1069],[-214.2,1065.6]],false],
 [[[-58.2,1057.5],[-45.9,1060.1],[-48.2,1071.3],[-60.6,1068.7]],true],
 [[[-43.6,1060.6],[-31.2,1063.2],[-33.6,1074.4],[-45.9,1071.8]],true],
 [[[-28.6,1063.5],[-16.2,1066.1],[-18.6,1077.3],[-30.9,1074.7]],true],
 [[[-14.4,1066.5],[-2.1,1069.1],[-4.4,1080.3],[-16.8,1077.7]],true],
 [[[-.9,1069.2],[11.4,1071.8],[9,1083.1],[-3.3,1080.4]],true],
 [[[-10.2,1045.7],[2.2,1048.3],[-.2,1059.5],[-12.5,1056.9]],true],
 [[[3,1048.3],[15.3,1050.9],[13,1062.1],[.7,1059.5]],true],
 [[[-39.8,1045],[-24.9,1048.1],[-27,1058.2],[-41.8,1055.2]],true],
 [[[17.1,1039.7],[25.2,1039.5],[25.4,1044.9],[17.3,1045.1]],'small'],
 [[[27.7,1040.2],[38.7,1041],[38,1049.6],[27.1,1048.8]],'small']
];
function block({face,polygon},shape,reference){
 // The evidence supports a repeated balcony material and brick plinth, not
 // floor counts or identical ornament on specific mapped building numbers.
 const [p,q]=shape;
 const tier=reference==='small'?1:reference?5:4,base=reference?2.81:2.49,h=base+2.87*(tier-1);
 const brick=reference?0xa87863:0xb4aa93,ivory=reference?0xd2c9b8:0xc2b9aa;
 polygon(shape,base,brick,-.08);
 if(tier>1)polygon(shape,h,ivory,base);
 polygon(shape,h+.15,0x76776e,h);
 const t=tangent(p,q),n=[t[1],-t[0]],w=len(p,q);
 const dot=(x,depth,level)=>[...plus(plus(p,t,x),n,depth),level];
 const panel=(a,b,d,l,u,c)=>face([dot(a,d,l),dot(b,d,l),dot(b,d,u),dot(a,d,u)],c);
 const bays=Math.max(1,Math.round(w/5.27));
 for(let j=0;j<bays;j++){
  const l=j*w/bays+.48,r=(j+1)*w/bays-.55,glass=0x496468;
  if(reference){
   for(let row=0;row<11;row++){
    const h=.17+row*.174;
    panel(l-.40,r+.38,.014,h,h+.015,0x92766a);
    for(let x=l-.31+(row%2)*.47;x<r+.28;x+=.94)panel(x,x+.016,.017,h,h+.174,0x94796e);
   }
  }
  panel(l,r,.09,.18,base-.38,0x6e7470);
  if(reference){
   panel(l,r,.106,base-.39,base-.27,0x9e9b88);
   for(let z=.29;z<base-.42;z+=.156)panel(l,r,.128,z,z+.014,0x858982);
   panel(l+.09,l+.14,.15,.18,base-.38,0x939688);
   panel(r-.14,r-.09,.15,.18,base-.38,0x939688);
  }
  if(tier===1)continue;
  for(let k=0;k<tier-1;k++){
   const z=base+2.87*k,mid=l+(r-l)*.62;
   panel(l,mid,.57,z+.65,z+2.55,0xb7b4aa);
   panel(l+.16,mid-.13,.59,z+.79,z+2.43,glass);
   panel(mid+.38,r,.08,z+1.03,z+2.32,glass);
   if(reference){
    for(let j=0;j<=8;j++){
     const x=l+j*(mid-l)/8;
     panel(x,x+.039,.62,z+.65,z+2.55,0xa1a5a0);
    }
    for(const h2 of [.78,1.38,2.33])panel(l,mid,.64,z+h2,z+h2+.056,0xb6b7ac);
   }
   for(const x of [l,mid]){
    const [a,b]=x===l?[.01,.57]:[.57,.01];
    face([dot(x,a,z+.65),dot(x,b,z+.65),dot(x,b,z+2.55),dot(x,a,z+2.55)],0xb0a99e);
   }
  }
 }
}
function backdrop(batch){
 const {tree,box,span,polygon}=batch;
 for(const [p,ref] of shapes)block(batch,p,ref);
 const low=[0x647942,0x68814a,0x71844c];
 for(const [u,v,s] of [
  [[-360,1008],[-325,1005],1], [[-313,984],[-279,980],-.8],
  [[-268,993],[-230,997],.8], [[-226,980],[-202,982],1],
  [[-180,1021],[-151,1030],.7], [[-126,1001],[-132,982],-.9],
  [[-111,1038],[-73,1043],1.1], [[-103,1026],[-76,1029],-.77],
  [[-66,1030],[-22,1029],1], [[-45,1041],[-13,1040],-.8],
  [[-144.6,1055],[-152.5,1098],1.4], [[-119.8,1053],[-129,1103],-1.1]
 ]){
  const t=tangent(u,v);
  for(let d=1.1;d<len(u,v);d+=7.35){
   const p=plus(u,t,d),k=Math.floor(d*2+s*10)+45;
   const h=.87+Math.sin(k*1.45)**2*.34;
   if(k%3)tree(...p,h,k);
   else for(let m=-1;m<=1;m++)box(...plus(p,t,m*1.18),.18,.88,1.13,.48,low[(m+4)%3],Math.atan2(t[1],t[0]));
  }
 }
 // Old street lamps, two seats and a modest concrete apron are illustrative.
 for(const [x,y,a] of [[-335,1000,.13],[-263,989,.08],[-218,993,.01],[-171,1021,.23],[-93,1040,.13],[-38,1031,.02]]){
  box(x,y,2.12,.115,.118,4.32,rail,a);box(x+.47,y,4.21,1.04,.23,.16,rail,a);
  box(x+.80,y,4.118,.38,.195,.069,0xeddbad,a);
 }
 for(const [x,y] of [[-294,982],[-154,1029]]){
  box(x,y,.45,2.3,.47,.10,0x826451,.16);
  box(x,y-.22,.74,2.29,.089,.46,0x8d6d52,.16);
  for(const dx of [-.76,.76])box(x+dx,y,.225,.14,.48,.46,rail,.16);
 }
 // Model apron only outside the houses. It does not join the walk mask.
 polygon([[-15.6,1037.73],[2.65,1037.82],[-.44,1054.2],[-13.1,1051.4]],.019,0xa39f91);
 polygon([[2.65,1037.82],[11.84,1037.90],[7.50,1055.8],[-.44,1054.2]],.021,0x9b988c);
 span([-14.66,1043.52],[9.99,1043.92],.027,.063,.009,0x878375);
 span([-13.9,1047.56],[8.7,1048.49],.027,.063,.009,0x878375);
}
export function makeQinglong(batch){
 canal(batch);street(batch);backdrop(batch);batch.finish();
}

