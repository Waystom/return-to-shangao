/*
 * 嘉善塘北岸 · 施家南路桥北口至日晖桥及桥西弯道。
 * Derived from © OpenStreetMap contributors, ODbL 1.0:
 * https://www.openstreetmap.org/copyright ; local metres via tools/district08.py.
 * This is a service-road walk in the model, NOT a surveyed pedestrian greenway.
 * The dates below are OSM edits, not photographs. No map tiles are embedded.
 */
export const RIHUI_EVIDENCE={
 road:{ways:[480247335,835962398,835962399],edited:'2024-09-26',changeset:157114553,
  classification:'highway=service',sharedNodes:[7802666847,4732502442],junctionNode:4732502436},
 bridge:{way:835962398,layer:1,name:'日晖桥',node:12679523157,xy:[-691.9,916.1],edited:'2025-03-19'},
 water:{name:'日晖桥港',way:1318322333,edited:'2025-03-19',shoreWay:1110088684,shoreEdited:'2025-05-15',
  oppositeWay:1110086252,oppositeEdited:'2022-11-03',mainBankWay:209268014,mainBankVersion:20,mainBankEdited:'2025-05-28'},
 skyline:{retail:1302198720,retailEdited:'2024-07-18',housing:[1333430193,1333430208,1333430192],edited:'2024-11-13'},
 housing:{north:[1353393293,1353393292,1353393291,1353393294],northEdited:'2025-01-22',
  south:[1333418224,1333418228,1333426591,1333426592,1333426586],southEdited:'2024-11-13'},
  // The six undated photos corroborate the neighbourhood's colour/roof palette.
  // Their captions do NOT identify a specific OSM block or a capture year.
  ziwei:{landuse:1353393333,edited:'2025-01-22',
   page:'https://mfang.58.com/jiashanx/xinfang/xq102358516/huxingtu/',
   photos:['f4a17f9bfe9b639f8f175a917ce3d8ec','bbea66dd47268137b67547f06d61d5c0',
    'b6106f196fee742e27a63d2504702d81','d1463b67d89d21c48e89fcd9ca999fdc',
    '9252bc0fbe4bc6bb89805ceafdbbd009','2dfe4d58c2b52d697c79b1b9398ad3b2']
    .map(id=>'https://pic1.ajkimg.com/m/'+id+'/400x300n.jpg'),
   capture:null,buildingMatch:null,
   confidence:'施家南路紫薇园小区级参考：淡粉砖、暗红腰线、浅色外凸窗框、低坡屋顶及底部卷帘门。拍摄年份、所在楼栋、层数及朝向未核，未将照片用于贴图。'},
 confidence:'地图依据为服务道路轴线、桥跨、河岸和建筑轮廓。嘉善塘相关岸线顶点经核对已见于 2025 年 5 月 OSM 历史版；不等同于当时实拍。',
 estimates:'通行宽度、桥型、栏杆、指路牌、植栽、路灯、楼高和立面估建。不代表有独立人行道或现实通行许可。'
};

// Shared OSM node with 施家南路 at (-387.8,983.5). Trim to the *west pavement*;
// the lane must not open a hole into traffic or create a new crossing on the bridge.
const junction=[-387.8,983.5],bend=[-431.9,955.4];
export const RIHUI_ROUTE=[
 [junction[0]+(977-junction[1])*(bend[0]-junction[0])/(bend[1]-junction[1]),977],
 bend,[-460.2,945.3],[-546,932.2],[-583.8,922.8],[-675.4,919.9],
 [-684.1,918.9],[-697.8,916.5],[-731.8,904],[-789.3,885.8]
];
export const RIHUI_CLEAR=2.12; // reserve space for the kerbs and the bridge parapets
const east=6,west=7;
const length=([x,y],[a,b])=>Math.hypot(a-x,b-y);
function shift([x,y],[u,v],d){return [x+d*u,y+d*v]}
function tangent([x,y],[a,b]){
 const d=Math.hypot(a-x,b-y);
 return [(a-x)/d,(b-y)/d];
}
const dirs=RIHUI_ROUTE.slice(1).map((p,i)=>tangent(RIHUI_ROUTE[i],p));
// Offset adjoining segments with common mitres, rather than overlapping box ends.
// Keep the stair-free deck at one level with a flat extension for the round end cap.
const sections=RIHUI_ROUTE.map((p,i)=>{
 const [u,v]=dirs[i-1]??dirs[0],[a,b]=dirs[i]??dirs.at(-1);
 const denom=1+u*a+v*b;
 const normal=[(v+b)/denom,-(u+a)/denom];
 return d=>shift(p,normal,d);
});
const end=shift(RIHUI_ROUTE.at(-1),dirs.at(-1),2.65);
const [u,v]=dirs.at(-1);
sections.push(d=>shift(end,[v,-u],d));

function canals({line,polygon,box}){
 // Meet the original mesh along its exact cut edges. Cut out both canals rather
 // than layering a blue strip over the ground, including under the bridge.
 const south=[[-678.7,847.4],[-704.6,838],[-742.4,836.4],[-840,814.8],[-986.4,796.3]];
 const north=[[-692.9,872.4],[-785.7,845.3],[-879,832.8],[-981.1,817.5]];
 const right=[[-683.4,877.6],[-688.8,908.1],[-690.9,921],[-692.7,964.7],[-686,981.9],[-694.4,1101.5],[-693.4,1132.4]];
 const left=[north[0],[-689.7,888.2],[-691.3,907.5],[-699.6,956.2],[-700.3,1011.7],[-704,1112.9],[-711.9,1142.4]];
 const oilE=[south[0],[-678.6,807.6],[-678.5,742.7]];
 const oilW=[south[1],[-699.5,833.1],[-695.6,776.5],[-696.6,725.2]];
 const water=0x518486;
 polygon([...south,...north.slice().reverse(),...left.slice(1),...right.slice().reverse()],-1.18,water);
 polygon([...oilE,...oilW.slice().reverse()],-1.18,water);
 polygon([...right,[-630,1132.4],[-630,1050],[-683,1050]],-.044,0x738064,-1.88);
 polygon([...left,[-995,1143],[-995,818],...north.slice(1).reverse()],-.044,0x798668,-1.88);
 polygon([...south.slice(1),[-986,692],[-696.6,692],...oilW.slice(1).reverse()],-.081,0x89966d,-1.88);
 // A thin wedge to the east of 油车港 meets the pre-existing south-bank lawn.
 polygon([...oilE,[-673,742.7],[-673,756],[-678.7,756]],-.086,0x788760,-1.87);
 for(const bank of [right,left,north,oilE,oilW,south.slice(1)]){
  line(bank,-.93,.49,1.65,0x8b8577);
  line(bank,-.107,.67,.29,0xb3ad9e);
 }
 for(let i=0;i<37;i++){
  const x=-695-6.3*i,y=855-1.17*i+Math.sin(i*1.73)*4;
  box(x,y,-1.166,1.36+Math.cos(i)*.91,.078,.011,0x90afaa,.19);
 }
 for(let i=0;i<16;i++)box(-695.3+Math.cos(i)*1.25,939+i*4.65,-1.165,.86,.077,.011,0x81a19b,1.68);
}

function lane({polygon,span,box,sign}){
 const stone=0xbcb49f,metal=0x425b55;
 for(let i=1;i<sections.length;i++){
  const p=sections[i-1],q=sections[i],bridge=i===west;
  const strip=(l,r,h,c,base=null)=>polygon([p(l),q(l),q(r),p(r)],h,c,base);
  strip(-2.8,2.8,.058,bridge?0x85827a:0x737573,bridge?-.49:-.085);
  for(const s of [-1,1]){
   strip(s*2.12,s*2.50,.069,0x9c9787);
   strip(s*2.5,s*2.8,.094,stone,.053);
   if(bridge)continue;
   const a=p(s*2.65),z=q(s*2.65),n=Math.ceil(length(a,z)/4.35),vec=tangent(a,z);
   for(let j=1;j<n;j++)box(...shift(a,vec,length(a,z)*j/n),.097,.032,.3,.012,0x706d64,Math.atan2(vec[1],vec[0]));
  }
 }
 const a=RIHUI_ROUTE[east],z=RIHUI_ROUTE[west],d=length(a,z);
 const dir=dirs[east],normal=[dir[1],-dir[0]],angle=Math.atan2(dir[1],dir[0]);
 const at=(t,l)=>shift(shift(a,dir,t*d),normal,l);
 // A low, single-span deck and paired stone rails; bridge form is illustrative.
 for(const s of [-1,1]){
  const l=s*2.62;
  span(at(0,l),at(1,l),-.14,.43,.52,0x989689);
  span(at(0,l),at(1,l),.21,.38,.34,0xaaa390);
  span(at(0,l),at(1,l),1.14,.19,.13,stone);
  for(const h of [.50,.83])span(at(0,l),at(1,l),h,.078,.077,metal);
  for(let j=0;j<=8;j++){
   const r=j===0||j===8?.34:.18;
   box(...at(j/8,l),.75,r,r,1.11,stone,angle);
   box(...at(j/8,l),1.31,r+.09,r+.09,.099,0xd2c9b8,angle);
   if(j<8)box(...at((j+.5)/8,l),.741,.089,.085,.74,metal,angle);
  }
  span(at(s>0?1:0,-2.4),at(s>0?1:0,2.4),.067,.06,.013,metal);
  // The name board is off the walking surface, at the far right as one approaches.
  const [x,y]=at(s>0?-.08:1.08,3.3*s);
  box(x,y,.94,.1,.1,1.97,metal,angle);
  sign(x,y,1.85,s>0?angle+1.5*Math.PI:angle+.5*Math.PI,1.68,.55,'日晖桥',0x335d69);
 }
 // A wayfinder, not a claim about real signage. Visible from the west bridge walk.
 box(-401.9,979.1,1.24,.1,.1,2.55,metal);
 sign(-401.9,979.1,2.13,.44,2.66,.57,'← 日晖桥',0x36624e);
}

// Visible across the final bend. No shop identity is inferred from these blocks.
const skyline=[
 [[[-947.1,971.6],[-934.7,972.9],[-923.4,862.1],[-950.6,859.3],[-951.9,871.8],[-937.1,873.4]],9.5],
 [[[-875.1,1012.6],[-824,1026],[-827,1037.4],[-878.1,1024]],13.4],
 [[[-907.4,1005.8],[-877.8,1013.1],[-880.4,1023.8],[-910,1016.5]],13.4],
 [[[-820.7,1025.4],[-769.6,1038.8],[-772.6,1050.2],[-823.7,1036.8]],13.4]
];
const housing={
 1353393293:[[-675.7,974.2],[-619.9,979.7],[-621.3,993.9],[-677.1,988.4]],
 1353393292:[[-676.7,1000.5],[-621,1005.9],[-622.3,1020.1],[-678.1,1014.7]],
 1353393291:[[-618.1,1028.3],[-578.5,1032],[-579.8,1046],[-619.4,1042.3]],
 1353393294:[[-677.4,1027.7],[-621.6,1033.2],[-623,1047.4],[-678.8,1041.9]],
 1333418224:[[-609.9,794.4],[-562.9,801.2],[-564.5,812.6],[-611.5,805.8]],
 1333418228:[[-662.5,783.2],[-616,792.8],[-618.3,804],[-664.8,794.4]],
 1333426591:[[-760.7,775.4],[-699.8,782],[-701.2,794.2],[-762,787.5]],
 1333426592:[[-764.9,804.4],[-725.1,808.1],[-726.5,822.5],[-766.2,818.8]],
 1333426586:[[-833.9,791.3],[-773,797.9],[-774.3,810],[-835.2,803.4]]
};
// Facing panels use two triangles, not one box per window. They share the
// existing vertex-colour buffer so a row of balconies adds no draw calls.
function facade(face,a,b){
 const t=tangent(a,b),normal=[t[1],-t[0]];
 const p=(x,out,h)=>[...shift(shift(a,t,x),normal,out),h];
 const panel=(l,r,out,base,top,c)=>face([p(l,out,base),p(r,out,base),p(r,out,top),p(l,out,top)],c);
 return {p,panel};
}
function ziwei({polygon,face},points,id){
 const garage=2.58,n=5,floor=2.83,h=garage+n*floor;
 const [a,b,c,d]=points;
 const ridge=([x,y],[u,v])=>[(x+u)/2,(y+v)/2,h+1.7];
 const ra=ridge(a,d),rb=ridge(b,c);
 const top=points.map(p=>[...p,h]);
 polygon(points,h,id%2?0xc69e8b:0xb99482,-.12);
 face([top[0],top[1],rb,ra],0x675759);
 face([top[2],top[3],ra,rb],0x756362);
 face([top[1],top[2],rb],0xb99a87);
 face([top[3],top[0],ra],0xb99a87);
 const {p,panel}=facade(face,a,b),w=length(a,b);
 const count=Math.round(w/6.7),step=w/count;
 panel(0,w,.04,0,garage,0xbaafa1);
 panel(0,w,.17,h-.28,h+.01,0x874d43);
 for(let j=0;j<n;j++){
  const y=garage+floor*j;
  panel(0,w,.08,y-.10,y+.16,0x8a4c40);
 }
 for(let i=0;i<count;i++){
  const l=i*step+.24,r=(i+1)*step-.24;
  for(const u of [l,l+step*.47]){
   const color=[0x8c8b84,0x839092,0x999791][(i+id)%3];
   panel(u,u+step*.40,.08,.14,garage-.25,color);
   panel(u,u+step*.40,.13,garage-.36,garage-.15,0x726e6b);
   for(let h=.4;h<garage-.35;h+=.32)panel(u,u+step*.40,.15,h,h+.049,0x77766f);
  }
  if(i%2===1)panel(l-.37,l-.22,.16,.2,h-.23,0xa39887);
  for(let j=0;j<n;j++){
   const low=garage+j*floor+.25,high=low+2.38;
   const mid=l+step*.59;
   const glass=[0x6b8184,0x475d61,0x98a09a][(i+j+id)%3];
   // The two sides of each projecting enclosed balcony remain visible at
   // oblique angles; the neighbouring recessed bay stays behind the frame.
   panel(l,mid,.69,low,high,0xe8e1cf);
   panel(l+.15,mid-.15,.71,low+.55,high-.13,glass);
   panel(mid+.28,r-.1,.08,low+.60,high-.28,0xd6cfbf);
   panel(mid+.39,r-.22,.11,low+.71,high-.40,glass);
   const m=(l+mid)/2;
   panel(m-.049,m+.049,.75,low+.44,high,0xe2dbc9);
   panel((r+mid)*.5,(r+mid)*.5+.09,.16,low+.59,high-.23,0xd9d3c6);
   panel(l,mid,.76,high-.50,high-.42,0xdbd5cb);
   for(const x of [l,mid]){
    const [a,b]=x===l?[.01,.69]:[.69,.01];
    face([p(x,a,low),p(x,b,low),p(x,b,high),p(x,a,high)],0xd2c5b2);
   }
   face([p(l,.01,low),p(mid,.01,low),p(mid,.69,low),p(l,.69,low)],0x85736c);
   face([p(l,.69,high),p(mid,.69,high),p(mid,.01,high),p(l,.01,high)],0xd5ccc0);
  }
 }
}
function riverVerge({tree,face}){
 // Small groups of plants soften each approach. Leave the waterway and
 // the two diagonal views down the canal open, without a second railing.
 let index=211;
 for(const [a,b,side] of [
  [[-685,906],[-673,883],-1],[[-685,932],[-687,958],1],
  [[-698,905],[-708,879],1],[[-700,929],[-705,963],-1],
  [[-683,910],[-642,909],-1],[[-679,931],[-637,935],1],
  [[-706,905],[-741,892],1],[[-719,920],[-783,901],-1],
  [[-805,859],[-858,870],1],[[-811,905],[-893,904],-1],
  [[-849,933],[-732,957],1]
 ]){
  const t=tangent(a,b),n=[side*t[1],-side*t[0]];
  for(let j=0;j<length(a,b);j+=2.8){
   const k=index++,v=shift(shift(a,t,j),n,1.2*Math.sin(2.41*k));
   if(k%5===1)tree(...v,.77+.43*Math.cos(k*.68)**2,k);
   // Offset the shoulders and tops of leafy shrubs. The darker base ring
   // avoids the former pointed, pyramid-like patches along the approaches.
   if(k%7===0)continue;
   const cap=.41+.43*Math.sin(2.17*k)**2;
   const base=[0x4c652f,0x485f39,0x546643][k%3];
   const leaf=[0x668143,0x647940,0x708650][k%3];
   const top=[0x789046,0x809047,0x799052][k%3];
   const ring=Array.from({length:7},(_,i)=>{
    const a=i*2*Math.PI/7,stagger=.92+.13*Math.cos(3*a+k);
    return [Math.cos(a)*1.73*stagger,Math.sin(a)*1.03*stagger];
   });
   if(side===1)ring.reverse();
   const layer=(scale,dx,h)=>ring.map(([x,y],i)=>[
    ...shift(shift(v,t,scale*x+dx),n,scale*y),h*(.94+.08*Math.sin(k+i*3.2))]);
   const lower=layer(1,0,-.08),mid=layer(.94,.07,cap*.61),upper=layer(.49,.2,cap);
   for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    face([lower[i],lower[j],mid[j],mid[i]],base);
    face([mid[i],mid[j],upper[j],upper[i]],(i+k)%4?leaf:top);
   }
   face(upper,top);
  }
 }
}
function neighbourhood({box,polygon,tree,face}){
 riverVerge({tree,face});
 for(const [id,p] of Object.entries(housing)){
  if(RIHUI_EVIDENCE.housing.north.includes(+id)){ziwei({polygon,face},p,+id);continue}
  const levels=4+id%2,h=levels*3.03+.4;
  polygon(p,h,[0xc9bda6,0xd9ccb2,0xc6c2b6][id%3],-.15);
  polygon(p,h+.28,0x736962,h);
  const [a,b]=[p[2],p[3]],{panel}=facade(face,a,b),w=length(a,b);
  const count=Math.floor(w/5.4);
  for(let j=0;j<count;j++){
   const x=(j+.5)*w/count;
   for(let k=0;k<levels;k++)panel(x-1.64,x+1.64,.12,k*3.03+1.05,k*3.03+2.51,(k+j)%3===0?0x556d73:0x728786);
  }
 }
 for(const [p,h] of skyline){
  polygon(p,h,0xb5ae9d,-.1);
  polygon(p,h+.25,0x756d68,h);
 }
 // Broken rows leave glimpses of the river and the lower grounds on both banks.
 let k=0;
 for(const [a,z,step] of [
  [[-416,957],[-502,925],10.5],[[-502,925],[-654,909],15],
  [[-562,947],[-681,934],9.3],[[-708,923],[-875,880],9],
  [[-724,875],[-871,849],13],[[-723,829],[-812,816],14],
  [[-667,968],[-549,980],12]
 ]){
  const vec=tangent(a,z);
  for(let j=0;j<length(a,z);j+=step+Math.sin(k*2.3)*1.1){
   const [x,y]=shift(a,vec,j);
   tree(x,y+Math.cos(k*.84)*1.33,.91+.40*Math.sin(k*2.2)**2,k++);
  }
 }
 // Small groups of shrubs, restrained light standards and raised stone edges.
 for(let i=0;i<RIHUI_ROUTE.length-1;i++){
  if(i===east)continue;
  const a=RIHUI_ROUTE[i],t=dirs[i],n=[t[1],-t[0]],angle=Math.atan2(t[1],t[0]);
  const d=length(a,RIHUI_ROUTE[i+1]);
  for(let j=13;j<d-4;j+=27){
   const [x,y]=shift(shift(a,t,j),n,3.52);
   box(x,y,2.24,.103,.103,4.58,0x475757,angle);
   box(x,y,4.5,.29,.37,.48,0xffe3ae,angle);
   box(x,y,4.79,.45,.51,.14,0x45514f,angle);
  }
  for(let j=6;j<d-4;j+=13.4){
   const p=shift(shift(a,t,j),n,4.9+Math.sin(j));
   box(...p,.39,4.45,1.43,.9,0x5c7245,angle);
   box(...shift(p,t,-1.7),.64,1.5,1.12,.84,0x748046,angle);
  }
 }
}
export function makeRihui(batch){
 canals(batch);lane(batch);neighbourhood(batch);batch.finish();
}

