import * as T from 'three';

// 施家南路 296 号：北侧独立的住宅轮廓，不是整座购物中心。
// 带庭院的斜俯瞰与街角反打分别约束南面阳台、北面竖井和两端弧面。
// 影像未标拍摄年；高度、模数、曲率、退进与颜色为估建，不代表逐层调查。
export const FORTUNE_NORTH=1333418215;
export const fortuneNorthReference={
 way:FORTUNE_NORTH,
 map:'https://www.openstreetmap.org/way/1333418215',
 sub:'实拍支持北侧公寓、弧形端部与阳台带；高度、年代及商场外墙细部为估建。',
 source:'https://xr.dichanw.com/home-unity-detail-resideID-3770',
 alternate:'https://mfang.58.com/sh/xinfang/xq102347684/huxingtu/',
 limits:'北排独立公寓，非南侧商场整体加高。影像年代、实高、户数和精确层数未核，不制作住户、店名或屋顶字。'
};
const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide});

// A single indexed vertex-colour mesh per active view. Local +X runs east,
// +Z faces the courtyard to the south. Do not infer other towers by class.
export function fortuneNorthResidence(p,coarse=false){
 if(p?.length!==4)return null;
 const [[a,b],[c,d],[e,f],[g,h]]=p;
 const dx=(c+e-a-g)/2,dy=(d+f-b-h)/2;
 const length=Math.hypot(dx,dy),depth=(Math.hypot(a-g,b-h)+Math.hypot(c-e,d-f))/2;
 if(dx<95||length>104||depth<13||depth>16||dy<5||dy>13)return null;
 const pos=[],rgb=[],index=[],ink=new T.Color();
 function panel(A,B,C,D,col){
  const i=pos.length/3;ink.set(col);
  for(const v of [A,B,C,D]){pos.push(...v);rgb.push(ink.r,ink.g,ink.b)}
  index.push(i,i+1,i+2,i,i+2,i+3);
 }
 const wall=(x,z,u,v,lo,hi,col)=>panel([x,lo,z],[u,lo,v],[u,hi,v],[x,hi,z],col);
 function rect(x,z,w,t,lo,hi,col){
  const l=x-w/2,r=x+w/2,s=z+t/2,n=z-t/2;
  wall(l,s,r,s,lo,hi,col);wall(r,s,r,n,lo,hi,col);
  wall(r,n,l,n,lo,hi,col);wall(l,n,l,s,lo,hi,col);
  panel([l,hi,s],[r,hi,s],[r,hi,n],[l,hi,n],col);
 }
 const R=depth/2-(coarse ? .85 : .31), L=length/2-R-(coarse ? 1 : .36);
 const base=17.85, pitch=3.07, rows=15, crown=base+rows*pitch+.77;
 const brick=0x86695f,masonry=0x96796e,lip=0xd0c6b6,frame=0x594c48,glass=0x365163;
 // The podium and upper slab sit inside the sole mapped quadrilateral.
 // In wide mode the existing baked proxy already contains the first 8 m.
 rect(0,.17,length-(coarse ? 2 : .75),R*2-.34,coarse?7.95:0,base,0x80746b);
 rect(0,0,L*2,2*(R-.86),base,crown,brick);
 const arcs=coarse?6:12;
 for(const end of [-1,1]){
  // Both rounded returns use recessed windows grouped into narrow ribbons.
  const pt=(j,r)=>[end*(L+Math.sin(j*Math.PI/arcs)*r),end*Math.cos(j*Math.PI/arcs)*r];
  for(let j=0;j<arcs;j++){
   const [x,z]=pt(j,R-.85),[u,v]=pt(j+1,R-.85);
   wall(x,z,u,v,base,crown,masonry);
   // Roof fan.
   const k=pos.length/3;ink.set(frame);
   pos.push(end*L,crown,0,x,crown,z,u,crown,v);
   for(let i=0;i<3;i++)rgb.push(ink.r,ink.g,ink.b);
   index.push(k,k+1,k+2);
   if(coarse)continue;
   const band=(level,height,r,col)=>wall(...pt(j,r),...pt(j+1,r),level,level+height,col);
   band(crown-.83,.26,R-.48,frame);
   for(let i=0;i<rows;i++){
    const y=base+pitch*i,balcony=end>0?j<4:j>7,view=balcony||j%3!==1;
    if(view)wall(...pt(j+.055,R-.73),...pt(j+.945,R-.73),y+.72,y+2.48,glass);
    band(y+.08,balcony ? .26 : .14,R-.66,balcony?lip:frame);
    if(balcony)band(y+.90,.079,R-.5,lip);
   }
  }
  if(!coarse)rect(end*(L+R-.66),0,.44,.59,base,crown+.35,frame);
 }
 // The rear elevation is articulated by three raised cores. Keep them on
 // this slab, not on the retail polygon or in the open court.
 for(const x of [-L+3.7,0,L-3.7]){
  const top=crown+(x===0?3.28:2.2);
  rect(x,-R+3.65,6.45,6.72,base,top,frame);
  if(!coarse){
   rect(x,-R+.36,3.95,.49,1.2,top-.42,glass);
   for(const offset of [-1.9,-.63,.63,1.9])
    rect(x+offset,-R+.12,.115,.19,1.2,top-.32,0xa8afb0);
   for(let y=base-1.65;y<crown;y+=pitch*2)
    wall(x+2,-R+.01,x-2,-R+.01,y,y+.46,lip);
  }
 }
 if(!coarse){
  // Thin stone piers above the recessed courtyard balcony bands.
  const bays=20,w=2*L/bays;
  for(let i=0;i<rows;i++){
   const y=base+pitch*i;
   wall(-L,R-.74,L,R-.74,y+.35,y+2.81,0x393838);
   wall(-L,R-.34,L,R-.34,y+.01,y+.28,lip);
   panel([-L,y+.28,R-.34],[L,y+.28,R-.34],[L,y+.28,R-.78],[-L,y+.28,R-.78],0x9f9891);
   wall(-L,R-.31,L,R-.31,y+.29,y+1.08,0x637a7b);
   wall(-L,R-.27,L,R-.27,y+1.08,y+1.19,lip);
   for(let j=0;j<bays;j++){
    const x=-L+j*w;
    const tint=[0x415866,0x526974,0x3c535d,0x435c64][(i*3+j*7+i*j)%4];
    wall(x+.56,R-.65,x+w-.49,R-.65,y+1.16,y+2.57,tint);
    wall(x+w-.36,-R+.69,x+.4,-R+.69,y+.82,y+2.44,tint);
   }
  }
  for(let j=0;j<=bays;j++){
   const x=-L+j*w;
   rect(x,R-.47,.57,.82,base,crown+.63,brick);
   wall(x-.087,R-.008,x+.087,R-.008,base,crown+.6,lip);
   if(j>1&&j<bays-1)rect(x,-R+.6,.53,.74,base,crown+.15,frame);
  }
  rect(0,R-2.8,12,5.12,crown-.22,crown+1.6,masonry);
  rect(0,R-2.8,5.6,5.12,crown+1.6,crown+3.17,masonry);
  // Only neutral glazing at the base; no guesses about active businesses.
  for(let i=0;i<17;i++){
   const x=(i-8)*5.61;
   wall(x+2.05,-R+.235,x-2.05,-R+.235,4.8,base-3.05,0x465565);
   wall(x+2.05,-R+.235,x-2.05,-R+.235,base-2.65,base-.67,0xb6b4ab);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
 const obj=new T.Mesh(geo,finish);
 obj.position.set((a+c+e+g)/4,0,-(b+d+f+h)/4);
 obj.rotation.y=Math.atan2(dy,dx);obj.receiveShadow=true;
 obj.name='财富广场 · 北排公寓（高度估建）';
 return obj;
}
