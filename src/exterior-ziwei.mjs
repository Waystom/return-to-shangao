// 康济桥北紫薇园，仅 2022-12 外观；无街景素材、门牌号码或室内。
const W=[1353393330,1353393328,1353393326],E=[1360853738,1360853729];
export const violetWays=[...W,...E];
export const violetEvidence={panoWest:'0902450012221221115742763AI',panoWestNorth:'0902450012221221114903719AI',panoEast:'0902450012221221115743794AI',era:'2022-12',
 officeAddress:'https://sthjt.zj.gov.cn/module/download/downfile.jsp?classid=-1&filename=2405241656463358771.pdf#page=22',
 shopNode:12597927040,shopMap:[-410,1038.5],westWays:W,eastWays:E,
 note:'2022 街景，2024 地址与 2025 OSM 地块辅助位置；尺寸和 2025 延续属估建。不绑定未核楼号或商铺。'};
const low=1020.15,high=1083.95,depth=11.66;
const xy=(cx,y,d)=>[cx(y)+d,y];
function local(b,[x,y],[X,Y]){
 const len=Math.hypot(X-x,Y-y),u=(X-x)/len,v=(Y-y)/len,a=Math.atan2(v,u);
 function front(t,out,h,w,d,ht,col){
  // Repeated opaque details share a vertex-colour draw instead of one draw per shop window.
  const spot=(du,dn,dh)=>[x+u*(t+du)+v*dn,y+v*(t+du)-u*dn,h+dh];
  const n=out+d/2,l=-w/2,r=w/2,lo=-ht/2,hi=ht/2;
  const p=spot(l,n,lo),q=spot(r,n,lo);
  b.face([p,q,spot(r,n,hi),spot(l,n,hi)],col);
  if(d>.26)b.face([q,p,spot(l,out-d/2,lo),spot(r,out-d/2,lo)],col);
 }
 return [len,a,front];
}
function wall(b,id,p){
 const office=id===E[0],blue=id===E[1],h=office?9.77:16.05;
 b.polygon(p,h,office?0xbfc3bb:blue?0xd4c6af:0xc9c1b2,-.12);
 b.polygon(p,h+.15,0x7b8078,h);
 for(let i=0;i<p.length;i++){
  const a=p[i],c=p[(i+1)%p.length],[l,,B]=local(b,a,c),long=Math.abs(c[0]-a[0])>l*.7;
  const westFace=c[1]<a[1]&&Math.abs(c[1]-a[1])>l*.43;
  if(l<3)continue;
  for(const z of [3.54,6.58,9.66,12.79]){
   if(z>h-.37)break;
   B(l*.5,.045,z,l,.12,.135,office?0xaeb4aa:blue?0xb29f86:0xa38783);
  }
  B(l*.5,.11,h-.14,l+.18,.40,.26,office?0x969c93:0xd2ccbd);
  if(office&&!westFace&&i!==0&&i!==4)continue;
  if(!office&&!long)continue;
  const n=Math.max(2,Math.round(l/(office?3.5:4.55))),pitch=l/n;
  for(let f=0;f<(office?3:4);f++)for(let j=0;j<n;j++){
   const t=(j+.5)*pitch,z=(office?1.78:4.94)+f*3.13,w=Math.min(pitch*.67,office?1.65:2.33);
   B(t,.068,z,w+.13,.15,1.61,office?0xdadbd2:0x93948a);
   B(t,.149,z,w,.075,1.47,0x4b6267);
   B(t,.203,z+.30,w,.039,.056,office?0xd6dad2:0xb6b9ac);
   if(office)B(t,.196,z-.18,.043,.04,1.18,0xd5d9d4);
   else {
    const d=.35+(j%3)*.105;
    B(t,d*.54,z-.77,w+.22,d+.17,.115,0xbab3a5);
    B(t,d*.55,z+.80,w+.27,d+.18,.11,0xc6c1b4);
    for(let k=-3;k<=3;k++)B(t+k*w/6,d,z,.044,.048,1.53,0x82877f);
   }
  }
  if(office&&i===6){
   B(l*.17,.181,5.25,.62,.32,8.26,0xbec4bc);B(l*.17,.35,5.25,.39,.055,8.01,0x475d64);
   for(let z=1.75;z<9.25;z+=.57)B(l*.17,.391,z,.39,.041,.044,0x9ba6a2);
  }
 }
 if(blue){
  const [l,,B]=local(b,p[3],p[0]);
  B(l*.5,.50,3.25,l-.18,1.13,.68,0x315785);
  B(l*.5,.98,2.92,l-.17,.18,.12,0x466588);
 }
}
const tones=[0x85483c,0xc8c7bf,0x975846,0xc09a6e,0x344641,0xe3e0d7,0xd0d8cb,0x827769,0xdbdcd6,0x7b302a,0x726961];
const bays=[low,1024.5,1029.4,1032.2,1036.02,1041.0,1046.2,1051.48,1057.9,1063.36,1073.84,high];
function shops(b,cx){
 const q=[...bays.map(y=>xy(cx,y,-depth)),...bays.slice().reverse().map(y=>xy(cx,y,-20.1))];
 b.polygon(q,3.64,0xa7a49a,.04);b.polygon(q,3.75,0x777972,3.64);
 for(let i=0;i+1<bays.length;i++){
  const a=xy(cx,bays[i]+.04,-depth),z=xy(cx,bays[i+1]-.04,-depth);
  const [l,angle,B]=local(b,a,z),col=tones[i],n=Math.max(2,Math.round(l/1.42));
  B(l/2,.06,3.105,l-.07,.15,.94,col);
  B(l/2,.147,2.625,l,.23,.08,0x74756d);
  for(let j=0;j<n;j++){
   const t=(j+.5)*l/n,w=l/n-.11;
   B(t,.10,1.48,w,.13,2.29,[0x45565c,0x333f44,0x687773][(i+j)%3]);
   B(t,.17,2.21,w,.043,.052,0x888d85);
   B(t-w*.5,.16,1.53,.049,.077,2.4,0xa2a29a);
   if(i!==4)B(t-.20,.153,3.13,.31,.029,.20,i===5||i===6?0x8f4136:0xe3ddd0);
  }
  if(i===4)b.sign(cx(1038.5)-depth+.18,1038.5,3.173,angle,l*.93,.67,'中财管道',col,{ink:'#fff5de'});
 }
}
const paver=[0xb9b9b3,0xb1b3ad,0xb5b6af,0xbdbdb6,0xb7b5ad];
function verges(b,cx){
 // Street furniture and infill sit outside the original walked clear band.
 b.polygon([[low,-10.99],[high,-10.99],[high,-16.5],[low,-16.5]].map(([y,d])=>xy(cx,y,d)),.097,0xa3a59e,-.06);
 for(let j=0;j<66;j++)for(let i=0;i<6;i++){
  const y=low+j*.966,d=11.02+i*.912;
  b.polygon([[y+.014,d+.012],[y+.952,d+.012],[y+.952,d+.900],[y+.014,d+.900]].map(([v,k])=>xy(cx,v,-k)),.113,paver[(i+j*3+i*j)%5]);
 }
 for(const y of [1022.3,1034,1042.56,1052.64,1061.25,1073.95,1081.1]){
  const x=cx(y)-11.27;
  b.box(x,y,.36,.170,.164,.493,0x858e8b);b.box(x,y,.46,.177,.171,.040,0x8e4946);
  b.box(x,y,.604,.16,.153,.026,0xc3c6bf);
 }
 for(const y of [1029.3,1054.6,1079.9]){
  const j=Math.round((y-1004)/25.3),s=.91+j%3*.1,x=cx(y)-12.27;
  b.box(x,y,.146,1.27,1.24,.079,0x6d746a,.085);b.box(x,y,.182,1.09,1.09,.031,0x665448,.085);
  b.box(x,y,.52,.32*s+.015,.34*s+.015,.87,0xd3d3c3,j+62);
 }
 const q=[[1024.5,11.54],[1056.6,11.54],[1059.7,13.47],[1058.04,14.87],[1025.71,14.36]].map(([y,d])=>xy(cx,y,d));
 b.polygon(q,.45,0x4e5650,.031);b.polygon(q,.463,0x77725b,.45);
 for(let i=0;i<q.length;i++)b.span(q[i],q[(i+1)%q.length],.466,.136,.094,0x737971);
 for(let i=0;i<9;i++){
  const y=1027.1+i*3.40,x=cx(y)+12.93+.27*Math.sin(i*6),h=1.77+i%4*.24;
  b.box(x,y,.43+h/2,.22,.23,h,0x63533e,i);
  for(let j=0;j<7;j++){
   const a=j*Math.PI*2/7+i*.78,dx=Math.cos(a),dy=Math.sin(a);
   const vertex=(u,v,z)=>[x+u*dx-v*dy,y+u*dy+v*dx,z+h+.43];
   const col=[0x526b44,0x748454,0x546542,0x657342][(i+j)%4];
   for(let k=-3;k<=3;k++){
    const d=k*.224,r=1.55-Math.abs(d)*.45;
    const t=[vertex(.12,0,-.05),vertex(.95,d*.42,.57),vertex(r,d,.23-Math.abs(d)*.25),vertex(.92,d*.49,.46)];
    b.face(t,col);b.face(t.reverse(),col);
   }
  }
 }
}
export const violetSuppressRoadTree=(s,y)=>s>0&&y>1023&&y<1058;
export function buildVioletFrontage(b,cx,plans){
 for(const id of violetWays)wall(b,id,plans[id]);
 shops(b,cx);verges(b,cx);
}
