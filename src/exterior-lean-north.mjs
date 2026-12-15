// 施家南路北段，解放东路南口。2022-12 观察，不等于 2025 原样。
export const LEAN_NORTH_EVIDENCE={
 year:'2022-12',pano:'0902450012221221114843686AI',north:8,south:188,
 westPano:'0902450012221221114842639AI',
 painted:[1264.7,1302.8],faces:{1353393270:[1],1360853700:[5,7],1360853701:[3]},
 note:'沿街锚点只定位主街可见面；颜色、尺寸、设施摆位和 2025 延续性未实测。'
};
const {painted,faces}=LEAN_NORTH_EVIDENCE;
const [start,end]=painted;
export const leanNorthCoversPaint=(y,length=1.74)=>y<end-1e-6&&y+length>start+1e-6;
export function leanNorthPaint(b,cx){
 for(const [a,z] of [[start,1278],[1278,1302],[1302,end]]){
  const x=cx(a),X=cx(z),w=.069;
  b.polygon([[x-w,a],[x+w,a],[X+w,z],[X-w,z]],.021,0xd9b557);
 }
}
export function leanNorthVerge(b,cx,outer){
 const edge=(y,d)=>[cx(y)-outer(y)-d,y];
 for(const [a,z] of [[1265,1278],[1278,1302]]){
  b.polygon([edge(a,.041),edge(z,.041),edge(z,3.38),edge(a,3.38)],.098,0x9c9e98,-.10);
  for(let y=a+.13;y<=z-.13;y+=.82)b.span(edge(y,.061),edge(y,3.32),.100,.023,.008,0x878a83);
 }
 for(const y of [1266.7,1273.82,1277.9,1285.62,1290.12,1294.51,1299.2]){
  const [x]=edge(y,.48);
  b.box(x,y,.338,.251,.242,.47,0x9a9e99,.085);
  b.box(x,y,.574,.255,.246,.042,0xb2b6ae,.085);
 }
 for(const y of [1275.62,1291.70]){
  const [x]=edge(y,1.01);
  b.box(x,y,.263,.062,1.10,.067,0xc5ab63);
  for(const p of [-.485,.485])b.box(x,y+p,.192,.085,.094,.197,0xc5ab63);
 }
 for(const [y,s,seed,newTree] of [[1269.2,1.04,185,true],[1282.3,1.11,73,false],[1296.8,.99,187,true]]){
  const [x]=edge(y,1.32);
  if(newTree)b.tree(x,y,s,seed,1.31);
  b.box(x,y,.147,1.42,1.34,.091,0x777b74,.082);
  b.box(x,y,.197,1.21,1.13,.024,0x605949,.082);
  b.box(x,y,.55,.32*s+.018,.34*s+.016,.772,0xd2d3c6,seed);
 }
}
export function leanNorthSkin(b,id,i,a,p,levels,roof){
 if(!faces[id]?.includes(i))return false;
 const [ax,ay]=a,[bx,by]=p,l=Math.hypot(bx-ax,by-ay),u=(bx-ax)/l,v=(by-ay)/l;
 const rev=id===1353393270,point=(t,d,h)=>[ax+u*t+v*d,ay+v*t-u*d,h];
 function quad(t,h,w,hh,n,c){
  if(w<=0)return;
  const l=t-w/2,r=t+w/2,lo=h-hh/2,hi=h+hh/2;
  b.face([point(l,n,lo),point(r,n,lo),point(r,n,hi),point(l,n,hi)],c);
 }
 function lip(t,h,w,n,thick,c){
  const l=t-w/2,r=t+w/2;
  quad(t,h,w,thick,n,c);
  b.face([point(r,n,h-thick/2),point(l,n,h-thick/2),point(l,.03,h-thick/2),point(r,.03,h-thick/2)],c);
 }
 const stone=rev?0xc8c2ae:0xd1c9b8,shade=rev?0xa6a391:0xb0aa9b;
 quad(l/2,roof/2,l,roof,.024,stone);lip(l/2,roof-.23,l,.23,.22,0xd2cabb);
 for(let f=1;f<levels;f++)quad(l/2,f*3.14+.40,l,.14,.058,shade);
 const bays=Math.max(2,Math.round(l/3.1)),w=l/bays;
 for(let j=0;j<bays;j++){
  const t=(j+.5)*w;
  quad(t,1.49,w-.18,2.39,.089,[0x34484b,0x435252,0x566563][(j+i)%3]);
  quad(t,2.20,w-.19,.048,.101,0x9b9b8c);
  quad(t-.18*w,1.48,.058,2.24,.116,0xa2a598);
  quad(t+.33*w,1.52,.034,.82,.12,0x828f86);
  quad(t,3.08,w-.05,.71,.174,rev?[0x7f5e56,0x4f5550,0x8b7e6f][j%3]:[0x42705b,0x6f7770,0x858070][j%3]);
  for(let f=1;f<levels;f++){
   const z=3.14*f+1.83,wide=(j+f)%3!==1,win=Math.min(w*(wide?.72:.51),2.58);
   quad(t,z,win+.10,1.78,.072,0xbfc4b8);
   quad(t,z,win-.022,1.62,.118,0x566d71);
   const n=wide?.39:.215,columns=wide?7:4;
   lip(t,z-.84,win+.11,n,.11,0xa6a998);
   if(wide)lip(t,z+.89,win+.15,n-.023,.123,0xc3bcac);
   for(let k=0;k<columns;k++)quad(t+win*(k/(columns-1)-.5),z,.043,1.65,n+.008,0xa2aaa0);
   quad(t,z+.30,win,.046,n+.010,0xa4aca2);
  }
 }
 lip(l/2,3.511,l+.048,.47,.16,0x999b8f);
 return true;
}
