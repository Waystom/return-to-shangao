/*
 * Manual historical references for two separate D-segment landmarks.
 * Sources are for visual inspection only: no panorama pixels are included
 * in the generated geometry or textures. Meter dimensions are estimates.
 */
const parkURL='https://map.baidu.com/poi/%E5%BA%B7%E6%B5%8E%E6%BB%A8%E6%B2%B3%E5%85%AC%E5%9B%AD/@13463330.080291051,3590663.5420795996,18z';
const crossingURL='https://map.baidu.com/poi/%E6%96%BD%E5%AE%B6%E5%8C%97%E8%B7%AF%2F%E6%96%BD%E5%AE%B6%E5%8D%97%E8%B7%AF(%E8%B7%AF%E5%8F%A3)/@13463376.649999999,3591107.5,18z';
export const KANGJI_STREETVIEW={
 name:'康济桥',capture:'2019-06',sameIn2025:null,
 east:parkURL+'#panoid=09024500121906011330128147K&panotype=street&heading=85.73&pitch=11.55',
 along:parkURL+'#panoid=09024500121906011330128147K&panotype=street&heading=6.7&pitch=0',
 confidence:'施家南路跨嘉善塘机动车桥；2019 年画面显示浅灰石栏、重复方柱、圆鼓形柱帽、上部横向开缝和下部石板。灰铺面带黄色缘石。浮雕图案、尺寸和 2025 年是否更换未复核。'
};
export const JUEWEI_STREETVIEW={
 capture:'2022-12',sameIn2025:null,
 sign:crossingURL+'#panoid=0902450012221221114837326AI&panotype=street&heading=311.12&pitch=-0.14',
 approach:crossingURL+'#panoid=0902450012221221114840764AI&panotype=street&heading=347.01&pitch=0.39',
 confidence:'定位在施家路西侧、解放东路北侧；画面可读深红底粗黄字的绝味鸭脖，邻铺蓝底横招，浅米黄封阳台，白刷树干、带浅红环的短桩和弧形路缘。2025 年 1 月 OSM 仍记录同店名，但不是同年实拍。'
};

export function kangjiStone(b,cx,y0,y1){
 const {box,span,face,polygon}=b,n=30;
 const lower=0xa3a7a2,body=0xb7bbb1,top=0xc8c9bd,shaded=0x939b94;
 for(const s of [-1,1]){
  const side=(y,d=0)=>[cx(y)+s*(13.77+d),y];
  span(side(y0),side(y1),.256,.37,.22,lower);
  span(side(y0),side(y1),1.154,.25,.15,top);
  for(let i=0;i<=n;i++){
   const y=y0+(y1-y0)*i/n,[x,z]=side(y);
   box(x,z,.694,.33,.36,1.21,body,-.074);
   box(x,z,1.287,.431,.45,.108,top,-.074);
   box(x,z,1.355,.359,.36,.055,lower,-.074);
   // Approximate a rounded drum without one extra network asset or draw.
   // Fade the upper ring to a broad cap; no conjectural sculpture.
   const ring=(r,h)=>Array.from({length:10},(_,j)=>{
    const a=2*Math.PI*j/10;
    return [x+r*Math.cos(a),z+r*Math.sin(a),h];
   });
   const a=ring(.167,1.378),m=ring(.191,1.436),u=ring(.139,1.502);
   for(let k=0;k<10;k++){
    const j=(k+1)%10;
    face([a[k],a[j],m[j],m[k]],lower);
    face([m[k],m[j],u[j],u[k]],top);
   }
   polygon(u.map(q=>q.slice(0,2)),1.502,top);
   if(i===n)continue;
   const yy=y0+(y1-y0)*(i+1)/n,a0=y+.135,a1=yy-.135;
   span(side(a0),side(a1),.578,.199,.507,body);
   span(side(a0),side(a1),.777,.235,.079,top);
   // Bottom slab + slots. The relief is an undecorated inset rectangle
   // with subdued neutral moulding: no motif can be identified in the photo.
   for(const f of [-1,1]){
    // Merge the panel treatments as coloured faces. Repeated relief
    // doesn't need 480 separate cube instances or shadow casters.
    const panel=(l,r,lo,hi,out,color)=>{
     const shape=[[...side(l,out*f),lo],[...side(r,out*f),lo],
      [...side(r,out*f),hi],[...side(l,out*f),hi]];
     face(s*f>0?shape:shape.reverse(),color);
    };
    panel(a0+.105,a1-.105,.406,.700,.105,shaded);
    panel(a0+.155,a1-.155,.438,.667,.114,lower);
    for(const h of [.429,.666])panel(a0+.155,a1-.155,h,h+.018,.124,top);
   }
   if(i%3!==1)box(...side((y+yy)*.5),.965,.135,.17,.234,body,-.074);
  }
 }
}

export function kangjiPaving({polygon},cx,inner,outer,start,end){
 const near=Array.from({length:63},(_,i)=>start+(end-start)*i/62);
 const p=(y,s,k)=>[cx(y)+s*(inner(y)+(outer(y)-inner(y))*k),y];
 for(const s of [-1,1]){
  polygon([p(start,s,0),p(start,s,.033),p(end,s,.033),p(end,s,0)],.123,0xdbb94c,.103);
  for(let i=1;i<near.length;i++){
   const a=near[i-1]+.011,b=near[i]-.012;
   for(let j=0;j<5;j++){
    const f=.046+j*.186,g=f+.181;
    const hue=[0xb6b3aa,0xbdb9ae,0xaeaca3,0xb1afa6,0xbdbcb3][(3*j+i)%5];
    const edge=i>58&&j%3===0?(i%2?0xaa9a90:0x9da49a):hue;
    polygon([p(a,s,f),p(a,s,g),p(b,s,g),p(b,s,f)],.106,edge);
   }
  }
 }
}

export function historicTurn({box,span,polygon,tree},cx,inner){
 // Keep the scalar player strip unchanged. Only the curb edge bends in
 // this approximate street-view treatment; the red-ring bollards sit on it.
 const marks=[1323.4,1324.8,1326.1,1327.4,1328.5,1330.2,1331.7,1335.2,1342.2,1346.4];
 const curb=y=>[cx(y)-inner(y)+.36*Math.exp(-((y-1324.4)**2)/8.1),y];
 for(let i=1;i<marks.length;i++){
  const y=marks[i-1],z=marks[i],[a]=curb(y),[b]=curb(z);
  polygon([[a-.343,y],[a,y],[b,z],[b-.343,z]],.122,0xb8b4a8,.062);
  const d=Math.min(.041,.043*(z-y));
  span(curb(y+d),curb(z-d),.064,.091,.105,0x9c9a90);
 }
 function round(x,y,h,r,color){
  const pts=Array.from({length:9},(_,i)=>[x+r*Math.cos(2*Math.PI*i/9),y+r*Math.sin(2*Math.PI*i/9)]);
  // Return to direct shallow solids, even at the two crosswalk seams.
  polygon(pts,h[1],color,h[0]);
 }
 for(const y of [1325.45,1332.9,1338.91,1345.3]){
  const x=cx(y)-5.54;
  round(x,y,[.1,.61],.166,0xc5c5b9);
  round(x,y,[.47,.535],.169,0xc6796e);
  round(x,y,[.607,.652],.147,0xd7d5c9);
 }
 // Exact trunk positions are illustrative. Bases outside the player strip
 // leave both the crossing and confirmed storefront sightlines open.
 for(const [y,scale,seed] of [[1333.4,1.23,117],[1354.2,1.30,99]]){
  const x=cx(y)-8.25;
  tree(x,y,scale,seed,1.07);
  round(x,y,[.105,1.04],.280,0xe0dfc9);
  round(x,y,[1.025,1.10],.281,0xd9d5c1);
 }
}

