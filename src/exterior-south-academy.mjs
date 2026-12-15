import * as T from 'three';

// References are historical and used only for geometric approximation.
export const southAcademyEvidence={
 opening:'https://www.sohu.com/a/872219132_121124007', streetDate:'2022-12',
 academyPano:'0902450012221221163411324AI',shelterPano:'0902450012221221163413840AI',
 campusWay:1301943859,mainWay:1301943858,stopNode:11761438710,
 note:'柳洲书院外观参考 2025 年 3 月启用照和 2022 年 12 月街景；对向南侧站棚参考 2022，2025 延续未核。'
};
const roadY=x=>-117+.23*x,a=Math.atan(.23),c=Math.cos(a),s=Math.sin(a);
// Fit the map anchor (-24.74,-134.69) to the modeled road and preserve pedestrian clear width.
const stopX=-27,stopY=roadY(stopX)-21.38,stopBase=.11;
export const southStopView=[stopX-4.6,roadY(stopX-4.6)-18.7];
export const academyView=[-35,roadY(-35)-18.7];
export const academyHeading=Math.PI-.022;
// [along,streetward,width,depth]. Along points west; streetward points north.
const posts=[-2.66,-.83,2.56],info=[-1.76,-.49,1.41,.12],poster=[.87,-.49,3.22,.13],bench=[.87,.32,1.44,.29];
const obstacles=[...posts.map(u=>[u,-.49,.115,.15]),info,poster,bench];
export function southShelterBlocks(x,y,padding=.21){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 const dx=x-stopX,dy=y-stopY,u=-c*dx-s*dy,n=-s*dx+c*dy;
 return obstacles.some(([v,w,l,d])=>Math.abs(u-v)<l/2+padding&&Math.abs(n-w)<d/2+padding);
}
function batch(group){
 const parts=[],obj=new T.Object3D(),color=new T.Color();
 return {piece:(...p)=>parts.push(p), finish(){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.86}),parts.length);
  parts.forEach(([u,h,n,w,ht,d,col],i)=>{
   obj.position.set(u,h,n);obj.scale.set(w,ht,d);obj.updateMatrix();
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(col));
  });
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
 }};
}
function mount(parent,name,x,y,rotation){
 const g=new T.Group();g.name=name;g.position.set(x,0,-y);g.rotation.y=rotation;parent.add(g);return g;
}
function skin(group,name,geo,color){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.88,side:T.DoubleSide}));
 m.name=name;m.castShadow=m.receiveShadow=true;group.add(m);
}
function sign(group){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#edecea';ctx.fillRect(0,0,768,144);
 ctx.fillStyle='#937841';ctx.font='bold 102px "Noto Serif CJK SC",KaiTi,serif';
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('柳 洲 书 院',384,72,708);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const entry=new T.Mesh(new T.PlaneGeometry(10.16,1.48),new T.MeshStandardMaterial({map,roughness:.81}));
 entry.name='柳洲书院 2025 题名墙';entry.position.set(-.2,1.22,.418);group.add(entry);
}
function buildAcademy(root){
 const width=Math.hypot(95.8,24),depth=17.3;
 const g=mount(root,'柳洲书院 · 主楼临街面',-31.5,-205.5,Math.PI+Math.atan2(24,95.8));
 const {piece:B,finish}=batch(g),plaster=0xc3c9cd,cap=0xe0e0d9,frame=0x8f9ba8,pane=0x46595f,zinc=0x585953;
 B(0,6,-depth/2,width,12,depth,plaster);
 B(0,12.19,-depth/2,width+.54,.41,depth+.55,zinc);
 for(const h of [.29,3.01,6.06,9.12,12.0])B(0,h,.074,width+.32,.32,.44,cap);
 for(let i=-11;i<=11;i++){
  if(Math.abs(i)<3)continue;
  const u=i*4.13;
  if(i<11)B(u+2.065,6.04,.12,.43,11.9,.37,frame);
  for(let j=0;j<4;j++){
   const h=1.6+j*3.056;
   B(u,h,.12,3.11,2.24,.14,frame);B(u,h,.209,2.92,1.96,.066,pane);
   for(const f of [-.93,0,.93])B(u+f,h,.249,.047,1.96,.04,cap);
   B(u,h+.63,.249,2.92,.046,.04,cap);
  }
 }
 B(0,7.56,-1.33,23.8,15.12,4.8,plaster);
 for(const u of [-11.6,-6.0,6.0,11.6])B(u,7.61,1.15,.62,15.21,.32,frame);
 for(const h of [3.0,6.05,9.17,12.23,15.23])B(0,h,1.16,24.1,.375,.64,cap);
 for(const [h,ht] of [[1.49,2.64],[4.37,2.58],[7.57,2.66],[10.7,2.41],[13.73,2.2]])B(0,h,1.11,11.4,ht,.17,pane);
 for(const u of [-8.83,8.83]){
  B(u,13.72,1.11,4.74,2.25,.16,pane);
  for(let i=-6;i<=6;i++)B(u+i*.32,13.62,1.225,.049,2.05,.05,0x38444b);
 }
 for(let i=-4;i<=4;i++)B(i*1.32,10.72,1.24,.27,2.45,.178,cap);
 for(const h of [10.12,10.86,11.5])B(0,h,1.26,11.7,.18,.175,cap);
 B(0,13.21,1.27,11.65,.079,.08,0x3c494d);
 for(let i=-18;i<=18;i++)B(i*.31,12.88,1.265,.047,.61,.053,0x3d484c);
 const roof=new T.BufferGeometry(),z=-2.9,w=12.42,d=4.48,base=15.43;
 roof.setAttribute('position',new T.Float32BufferAttribute([
  -w,base,z-d,w,base,z-d,w,base,z+d,-w,base,z+d,-5.9,base+2.30,z,5.9,base+2.30,z
 ],3));
 roof.setIndex([0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]);
 roof.computeVertexNormals();skin(g,'灰瓦四坡屋顶',roof,0x626461);
 B(0,15.425,z,2*w,.112,2*d,0x9f9f96);finish();
}
function buildWall(root){
 const x=-34.8,g=mount(root,'柳洲书院 · 白底金字与斜挑梁',x,roadY(x)-27.9,Math.PI+a);
 const {piece:B,finish}=batch(g),light=0xe9e7df,dark=0x474b47;
 B(-.2,1.09,-.32,12.2,2.13,1.26,dark);B(-.2,.28,.39,12.35,.34,.28,0x626660);
 B(-.2,2.13,-.18,12.26,.17,1.56,light);B(-.2,1.22,.36,10.21,1.52,.11,0xedece5);
 sign(g);
 // Light paved apron seen in the street image, rendered beyond the existing
 // sidewalk boundary. It is not an invitation or an extension of collisions.
 B(0,.016,2.87,17.3,.068,5.64,0xb5b8ae);
 for(let i=-8;i<=8;i++)B(i*.97,.052,2.91,.013,.006,5.37,0x9c9f96);
 for(const z of [1.1,2.15,3.2,4.25,5.30])B(0,.053,z,17.03,.006,.016,0x9c9f96);
 const left=-7.03,right=7.31,w=right-left;
 const top=u=>2.12+1.93*(1-((right-u)/w)**1.53);
 const sh=new T.Shape();sh.moveTo(left,top(left));
 for(let i=1;i<=12;i++){const u=left+w*i/12;sh.lineTo(u,top(u))}
 for(let i=12;i>=0;i--){const u=left+w*i/12;sh.lineTo(u,top(u)-.4)}
 sh.closePath();
 const geo=new T.ExtrudeGeometry(sh,{depth:1.94,bevelEnabled:false});geo.translate(0,0,-1.1);
 skin(g,'斜白梁：东低西高',geo,light);
 B(-6.2,1.19,-.30,1.65,2.30,1.92,light);
 for(const u of [-1,2.17,5.6])B(u,(2.15+top(u)-.36)/2,-.35,.38,top(u)-2.15-.36,.91,light);
 for(let j=0;j<8;j++){
  const h=2.28+j*.157,i=(h+.42-2.12)/1.93, start=right-w*(1-i)**(1/1.53);
  B((start+6.8)/2,h,-.19,6.8-start,.041,.12,0x3b433e);
 }
 for(let i=-13;i<=12;i++)B(i*.47,.24,.66,.51,.29+.045*Math.cos(i*13),.42,0x4f6540);
 finish();
}
function buildShelter(root){
 const g=mount(root,'高级中学公交站 · 人民大道南侧',stopX,stopY,Math.PI+a);g.position.y=stopBase;
 const {piece:B,finish}=batch(g),steel=0x555a57,dark=0x394345,silver=0xa6aaa6;
 B(-.06,2.76,-.035,6.56,.106,1.94,dark);B(-.06,2.731,.942,6.60,.102,.073,steel);
 B(-.06,2.694,-.035,6.15,.05,1.77,0xb8b9b0);
 for(const u of posts)B(u,1.362,-.49,.115,2.724,.15,steel);
 for(const [u,n,w,d] of [info,poster]){B(u,1.55,n,w,1.71,d,steel);B(u,1.55,n+.075,w-.128,1.555,.027,silver)}
 B(info[0],1.57,-.386,1.18,1.48,.012,0x899f9b);
 for(let i=0;i<7;i++){
  B(info[0],2.16-i*.188,-.377,1.147,.04,.009,i===0?0x395e6a:0x456276);
  B(info[0],2.09-i*.188,-.376,1.135,.066,.009,0xc3cdc8);
 }
 // Schematic inserts, neither real advertisements nor invented timetables.
 const [u,n,w]=poster;
 B(u,1.55,n+.104,w-.161,1.514,.01,0x899eac);B(u,1.04,n+.112,w-.188,.478,.005,0x586c77);
 for(let i=-2;i<=2;i++)B(u+i*.55,1.63,n+.114,.37,.024,.006,0x687d81);
 for(const l of [-.5,.5])B(bench[0]+l,.228,bench[1],.059,.456,.105,steel);
 B(bench[0],.482,bench[1],bench[2],.062,bench[3],0x675f54);
 for(let i=-8;i<=8;i++)B(i*.50,.354,-2.43,.53,.547+.045*Math.cos(i*12),.69,0x4f6540);
 finish();
}
export function makeSouthAcademy(scene){
 const root=new T.Group();root.name='人民大道南侧 · 柳洲书院与对向高级中学站';
 root.userData.reference=southAcademyEvidence.note;
 buildAcademy(root);buildWall(root);buildShelter(root);scene.add(root);return root;
}
