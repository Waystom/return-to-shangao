import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MARKET_FRONT, MARKET_HALL, MARKET_SOURCE, marketPhotoModel } from './district-market.mjs';
import { makeLiuzhouFront, LIUZHOU_FRONT_EVIDENCE } from './exterior-liuzhou-front.mjs';

const material=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:.68});
const silver=material(0xb7bfc1,.23), grey=material(0x9b9c96), steel=material(0x72817f,.25);
const teal=material(0x457d82,.19), deep=material(0x26393b,.14), ivory=material(0xe7e3d6);
const blueGrey=material(0x8eacb4), lightGlass=material(0x719498,.12), tile=material(0x4b5355,.13);
const greyWall=material(0x454e4e), gold=material(0xb7984d,.14), green=material(0x5d744c);
const ground=material(0xb5b5a5);
const GYM=1271623043, COLLEGE=1301943858;
export const PARK_FRONT=1388707735;
export const verifiedPins={
 [GYM]:{title:'嘉善体育馆',source:'https://tidenews.com.cn/news.html?id=3107117',sub:'2025 年刊图：双层弧檐、青绿玻璃、两道拱缝和六处圆帽。拍摄日未明，曲率与尺度估建；北面题名墙据 2018 年照片。'},
 [439866471]:{title:'柳洲公园',source:'https://gs.ctrip.com/html5/you/sight/jiashan1019/1832236.html',sub:'实拍确认：树荫下的暖色步道、矮绿篱和临水景观；步道与水系取地图，植被位置是估建。'},
 [PARK_FRONT]:{title:'柳洲公园西前场',source:LIUZHOU_FRONT_EVIDENCE.sources[0].url,sub:'灰色弧铺、铭石和南支斑马线参考 2022，2025 只核实地图轮廓；此面板仅检视，可从校外步行前往。'},
 [MARKET_FRONT]:{title:'施家路农贸市场',source:MARKET_SOURCE,sub:'2022 年外景核实绿底市场横招、浅灰板缝和凹进门面，2025 门面未核；不新增步行入口。'},
 [COLLEGE]:{title:'柳洲书院',source:'https://www.sohu.com/a/872219132_121124007',sub:'2025 年 3 月启用照：灰瓦主楼、层间白线、上层格窗、斜挑门廊。具体开间与尺度估算。'},
};
const box=(w,h,d,m)=>new T.Mesh(new T.BoxGeometry(w,h,d),m);
const xz=(a,b,z)=>new T.Vector3(a,z,-b);
function set(o,x,h,z,g){o.position.set(x,h,z);g.add(o);return o}
// Only static opaque boxes enter these overview batches. Each batch owns its
// geometry; materials are the same shared objects used by the unbatched model.
function repeatedBoxes(g,overview){
 const byMaterial=new Map();
 return {
  add(w,h,d,m,x,y,z,yaw=0){
   if(!overview){set(box(w,h,d,m),x,y,z,g).rotation.y=yaw;return}
   if(!byMaterial.has(m))byMaterial.set(m,[]);
   byMaterial.get(m).push([w,h,d,x,y,z,yaw]);
  },
  flush(){
   if(!byMaterial.size)return;
   const pose=new T.Object3D();
   for(const [material,parts] of byMaterial){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,parts.length);
    for(let i=0;i<parts.length;i++){
     const [w,h,d,x,y,z,yaw]=parts[i];
     pose.position.set(x,y,z);pose.rotation.y=yaw;pose.scale.set(w,h,d);
     pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
    }
    mesh.computeBoundingBox();mesh.computeBoundingSphere();g.add(mesh);
   }
  }
 };
}
function localAxis(group,p,along=null){
 const c=p.reduce((v,q)=>[v[0]+q[0]/p.length,v[1]+q[1]/p.length],[0,0]);
 let longest=0,angle=0;
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(d>longest){longest=d;angle=Math.atan2(b[1]-a[1],b[0]-a[0])}
 }
 if(Math.cos(angle)<0)angle+=Math.PI;
 if(along!==null)angle=along;
 group.rotation.y=angle;group.position.copy(xz(c[0],c[1],0));return {c,angle,longest};
}
function ellipticalSkin(a,b,profile,mat){
 const verts=[],tri=[],n=72;
 for(const [s,h,drop=0] of profile)for(let j=0;j<=n;j++){
  const t=j/n*Math.PI*2,u=Math.cos(t);
  verts.push(a*s*u,h-drop*u*u,b*s*Math.sin(t));
 }
 for(let i=1;i<profile.length;i++)for(let j=0;j<n;j++){
  const k=(i-1)*(n+1)+j,q=i*(n+1)+j;tri.push(k,q,k+1,k+1,q,q+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(tri);g.computeVertexNormals();
 const mesh=new T.Mesh(g,mat);mesh.material.side=T.DoubleSide;return mesh;
}
// The oblique and ground views in https://tidenews.com.cn/news.html?id=3107117
// show layered silver arches, two transverse reveals and six pale caps.
// Their curvature, spacing and height are visual estimates, not surveyed data.
const roofSheet=material(0xb5bdc3,.22), reveal=material(0x424f55,.15), trim=material(0xe5e8e9,.16);
const roofRim=1.16,roofDrop=.41;
function gymRoof(g,a,b,h){
 // The field runs between opposite vertices of the same 72-sided rim.
 // Crown the middle more across the span than along the front/back axis.
 const top=(u,v)=>h*(roofRim-roofDrop*u*u+.22*(1-u*u-v*v));
 const nx=24,pts=[],tri=[];
 for(let j=-18;j<=18;j++){
  const v=Math.sin(j*Math.PI/36),w=Math.cos(j*Math.PI/36);
  for(let i=0;i<=nx;i++){
   const u=w*(2*i/nx-1),k=pts.length/3;
   pts.push(a*u,top(u,v),b*v);
   if(j>-18&&i){
    if(j!==-17)tri.push(k-nx-2,k-1,k-nx-1);
    if(j!==18)tri.push(k-1,k,k-nx-1);
   }
  }
 }
 function surface(name,verts,faces,mat){
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geom.setIndex(faces);geom.computeVertexNormals();mat.side=T.DoubleSide;
  const object=new T.Mesh(geom,mat);object.name=name;g.add(object);
 }
 surface('体育馆 · 银灰拱壳',pts,tri,roofSheet);
 // Shallow stepped seams, standing proud of the bowed sheet in both views.
 const seams=[],faces=[];
 for(const side of [-1,1])for(let i=0;i<=nx;i++){
  const v=side*Math.sin(Math.PI/9),u=Math.cos(Math.PI/9)*.99*(2*i/nx-1);
  const k=seams.length/3,y=top(u,v);
  seams.push(a*u,y-.10,b*v+side*.44, a*u,y+.48,b*v+side*.44, a*u,y+.48,b*v-side*.44, a*u,y-.10,b*v-side*.44);
  if(i)for(let j=k;j<k+3;j++)faces.push(j-4,j-3,j,j,j-3,j+1);
 }
 surface('体育馆 · 两道拱缝',seams,faces,reveal);
 // One draw per finish for the six small roof silhouettes and south bays.
 const whites=[],dark=[];
 for(let i=0;i<6;i++){
  const u=(i-2.5)*.158,x=a*u,y=top(u,0);
  dark.push(new T.CylinderGeometry(.92,1.22,1.38,12).translate(x,y+.35,0));
  whites.push(new T.CylinderGeometry(1.04,1.36,.62,12).translate(x,y+1.22,0));
 }
 // The three south bays belong under the lower eave, not at the north stairs.
 const frame=(list,t,w,lo,hi,d,offset)=>{
  list.push(new T.BoxGeometry(w,hi-lo,d).rotateY(t).translate(
   (a*.85/1.034+offset)*Math.sin(t),(lo+hi)/2,(b*.85/1.034+offset)*Math.cos(t)));
 };
 for(const j of [-3,-1,1,3]){
  const t=.137*j;
  frame(whites,t,Math.abs(j)===1?1.85:1.1,h*.239,h*(.666-.20*Math.sin(t)**2),1.14,.19);
 }
 for(const j of [-2,0,2]){
  const t=.137*j;
  frame(dark,t,7.58,h*.24,h*.414,.5,.22);
  for(let i=-3;i<=3;i++)frame(whites,t+i*.025,.19,h*.24,h*.416,.23,.55);
  frame(whites,t,7.64,h*.406,h*.423,.23,.55);
 }
 for(const [list,mat] of [[whites,trim],[dark,deep]]){
  g.add(new T.Mesh(mergeGeometries(list),mat));for(const geom of list)geom.dispose();
 }
}
function stadium(g,p,h,overview){
 const details=repeatedBoxes(g,overview);
 const {c}=localAxis(g,p,0);
 const a=Math.max(...p.map(v=>Math.abs(v[0]-c[0]))),b=Math.max(...p.map(v=>Math.abs(v[1]-c[1])));
 // Keep the existing footprint. Upper layers rise towards the middle of
 // both long elevations; the plinth, public landing and stairs stay level.
 g.add(ellipticalSkin(a,b,[[.80,-.03],[.80,h*.24],[.85,h*.24]],grey),
       ellipticalSkin(a,b,[[.85,h*.24],[.85,h*.653,h*.20]],teal),
       ellipticalSkin(a,b,[[.85,h*.653,h*.20],[.985,h*.747,h*.26],[.985,h*.8,h*.26],[.972,h*.8,h*.26]],trim),
       ellipticalSkin(a,b,[[.972,h*.8,h*.26],[.972,h*.99,h*.32]],teal),
       ellipticalSkin(a,b,[[.972,h*.99,h*.32],[1.034,h*1.1,h*roofDrop],[1.034,h*roofRim,h*roofDrop]],trim));
 gymRoof(g,a*1.034,b*1.034,h);
 for(let j=0;j<72;j++){
  const t=j*Math.PI/36,q=Math.cos(t)**2;
  for(const [low,high,r,m] of [[.24,.653-.20*q,.851,steel],[.8-.26*q,.99-.32*q,.973,steel],[1.1-roofDrop*q,roofRim-roofDrop*q,1.034,grey]]){
   const x=a*r*Math.cos(t),z=b*r*Math.sin(t);
   details.add(.12,(high-low)*h,.13,m,x,h*(low+high)/2,z,-t);
  }
 }

 for(let j=-2;j<=2;j++){
  const x=j*7.8,z=-b*.82+Math.abs(j)*.9;
  details.add(.9,10,1.1,ivory,x,8.7,z);
  if(j>-2)details.add(4.45,2.5,.16,deep,x-3.8,5.35,z-.57);
 }
 // Long public stair banks, planter dividers and stone forecourt are photo-derived forms, not a surveyed slope.
 set(box(48,.17,26,ground),-1,.02,-b-7,g);
 for(let bank=-1;bank<=1;bank++){
  for(let step=0;step<13;step++)details.add(12.5,.27+step*.24,.80,grey,bank*14.7,(.27+step*.24)/2,-b-11.4+step*.77);
 }
 // Tie the highest treads into the plinth with a single exterior landing.
 // The north-entry closeup shows a landing, but does not supply its dimensions.
 // The rear edge runs inside the volume; no new playable hall interior.
 const landingFront=-b-2.16+.399, landingBack=-b*.70;
 set(box(41.9,3.15,landingBack-landingFront,grey),
     0,3.15/2,(landingFront+landingBack)/2,g);

 // The closeup shows greenery resting in stone dividers, parallel to the
 // two neighboring stair flights. The old suspended green beams neither
 // touched the forecourt nor followed the tread gradient.
 function stairDivider(x,w,from,to,bottomA,bottomB,topA,topB,mat,name){
  const l=x-w/2,r=x+w/2;
  const g0=new T.BufferGeometry();
  g0.setAttribute('position',new T.Float32BufferAttribute([
   l,bottomA,from,r,bottomA,from,l,bottomB,to,r,bottomB,to,
   l,topA,from,r,topA,from,l,topB,to,r,topB,to
  ],3));
  g0.setIndex([0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,
               2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3]);
  g0.computeVertexNormals();
  const part=new T.Mesh(g0,mat);part.name=name;part.castShadow=part.receiveShadow=true;
  g.add(part);
 }
 const front=-b-11.83,back=landingFront+.34,divPaver=material(0x96968d);
 for(const x of [-7.35,7.35]){
  stairDivider(x,2,front,back,-.05,-.05,.41,3.49,divPaver,'north stair planter wall');
  stairDivider(x,2.11,front,back,.41,3.49,.49,3.57,ivory,'north stair planter coping');
  stairDivider(x,1.73,front+.11,back-.12,.48,3.53,.66,3.73,green,'north stair planter groundcover');
 }

 // Historical approach photo: a white stone title wall on the right of the open entrance.
 // Its 2025 survival, precise size and setback are unknown; no source image is bundled.
 const stone=material(0xe3dfd4), joints=material(0xbdb9ad);
 set(box(49,.12,13,ground),-1,.02,-b-24.8,g);
 // From the north forecourt looking south, west (-x) is screen right.
 const markerX=-14,markerZ=-b-26;
 set(box(9.2,2.15,.92,stone),markerX,1.075,markerZ,g);
 set(box(9.4,.15,1.04,joints),markerX,.125,markerZ,g);
 for(const dx of [-3,-1,1,3])set(box(.025,1.95,.022,joints),markerX+dx,1.1,markerZ-.47,g);
 plaque(g,'嘉 善 体 育 馆',8.1,markerX,1.30,markerZ-.485,Math.PI,true);
 const pierX=13;
 set(box(1.6,2.85,1.58,stone),pierX,1.425,markerZ,g);
 for(let i=0;i<3;i++)set(box(1.72+i*.19,.10,1.76+i*.16,stone),pierX,2.57+i*.15,markerZ,g);
 set(box(22,.018,.15,joints),-.6,.091,markerZ-1.6,g);
 details.flush();return g;
}
function slopeBeam(g,a,b,w,d,m){
 const p=new T.Vector3(...a),q=new T.Vector3(...b),diff=q.clone().sub(p);
 const o=box(diff.length(),w,d,m);o.position.copy(p.add(q).multiplyScalar(.5));
 o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),diff.normalize());g.add(o);return o;
}
function hipRoof(g,w,d,h,base){
 const a=w/2,b=d/2,r=Math.max(0,(w-d)*.35),pts=[-a,base,-b,a,base,-b,a,base,b,-a,base,b,-r,base+h,0,r,base+h,0];
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 geo.setIndex([0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]);geo.computeVertexNormals();tile.side=T.DoubleSide;
 g.add(new T.Mesh(geo,tile));
}
function plaque(g,text,width,x,y,z,yaw=0,transparent=false){
 // Render typed lettering; no photo or logo texture is distributed.
 if(typeof document==='undefined')return;
 const c=document.createElement('canvas');c.width=512;c.height=100;
 const ctx=c.getContext('2d');if(!transparent){ctx.fillStyle='#e9e6da';ctx.fillRect(0,0,512,100)}ctx.fillStyle=transparent?'#7c592e':'#a48a48';
 ctx.font='bold 57px "Noto Sans CJK SC",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,53);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const o=new T.Mesh(new T.PlaneGeometry(width,width*100/512),new T.MeshBasicMaterial({map,transparent,alphaTest:transparent?.08:0}));
 o.rotation.y=yaw;set(o,x,y,z,g);
}
function academy(g,p,overview){
 const details=repeatedBoxes(g,overview);
 const {longest}=localAxis(g,p);
 const w=longest*.99,d=17.2;
 set(box(w,12.1,d,blueGrey),0,6.05,0,g);
 for(let i=0;i<4;i++)details.add(w+.5,.36,d+.4,ivory,0,2.72+i*3,0);
 set(box(w+.4,.55,d+.45,tile),0,12.30,0,g);
 for(let floor=0;floor<4;floor++)for(let bay=-16;bay<=16;bay++){
  if(Math.abs(bay)<5)continue;
  const x=bay*(w/34);
  details.add(1.65,1.48,.10,lightGlass,x,1.68+floor*2.98,d/2+.05);
 }
 const face=d/2+1.58;
 set(box(23.5,16.2,4,blueGrey),0,8.10,face-1.25,g);
 set(box(24.6,.54,5.0,ivory),0,16.35,face-1.25,g);
 const roof=new T.Group();roof.position.z=face-1.28;hipRoof(roof,25,5.65,2.45,16.62);g.add(roof);
 for(const x of [-11,-6.7,6.7,11])details.add(.78,15,.25,ivory,x,8.1,face+.82);
 for(const y of [3.2,6.48,9.76,13.04])details.add(24.1,.48,.53,ivory,0,y,face+.84);
 for(const [y,h] of [[1.63,2.7],[4.96,2.75],[8.2,2.75],[11.4,2.65],[14.73,2.4]])details.add(12.8,h,.17,lightGlass,0,y,face+.80);
 for(let i=-4;i<=4;i++)details.add(.29,2.7,.18,ivory,i*1.18,11.4,face+.91);
 for(let i=0;i<4;i++)details.add(24,.18,2.25-i*.36,grey,0,.084+i*.15,face+1.45);
 // Street-facing sign, rising white canopy and apron. Its setback is not measured.
 const gate=new T.Group();gate.position.z=58;g.add(gate);
 set(box(25,2.08,.75,greyWall),-1,1.04,.0,gate);
 set(box(23.9,1.58,.10,ivory),-1,1.15,.44,gate);
 plaque(gate,'柳 洲 书 院',21.4,-1,1.15,.505);
 slopeBeam(gate,[-16,2.0,-.1],[13.5,4.0,-.1],.51,2.7,ivory);
 for(const x of [-10.6,-3,4.3,11.9])set(box(.55,1.3+(x+8)*.07,.68,ivory),x,2.38+(x+8)*.035,-.07,gate);
 set(box(29,.10,13,ground),-1,.04,4,gate);
 details.flush();return g;
}
export function photoModel(id,p,h,{overview=false}={}){
 if(id===PARK_FRONT)return makeLiuzhouFront(null);
 if(id===MARKET_FRONT||id===MARKET_HALL)return marketPhotoModel(id,p,h);
 const g=new T.Group();
 if(id===GYM)return stadium(g,p,h,overview);
 if(id===COLLEGE)return academy(g,p,overview);
 return null;
}


// Use mapped paths as the planting skeleton. No individual tree location is claimed.
export function parkPlanting(paths){
 const g=new T.Group(), trunkMat=material(0x86705b), canopyMat=material(0x52784f);
 const hedges=material(0x687e51);let samples=[],seeds=811;
 const rand=()=>((seeds=(seeds*16807)%2147483647)/2147483647);
 for(const [[x,y],[a,b],width,bridge] of paths){
  const d=Math.hypot(a-x,b-y);if(d<6||bridge)continue;
  const u=(a-x)/d,v=(b-y)/d;
  for(let t=5;t<d-2;t+=8.5){
   const sign=rand()>.5?-1:1,k=width*(.87+rand()*.45)*sign;
   samples.push([x+t*u-v*k,y+t*v+u*k,.75+rand()*.60]);
  }
 }
 const B=new T.InstancedMesh(new T.CylinderGeometry(.16,.24,4,5),trunkMat,samples.length);
 const C=new T.InstancedMesh(new T.IcosahedronGeometry(3.1,1),canopyMat,samples.length);
 const H=new T.InstancedMesh(new T.BoxGeometry(3,.58,.86),hedges,samples.length);
 const obj=new T.Object3D();
 samples.forEach(([x,y,k],i)=>{
  obj.position.set(x,2*k,-y);obj.scale.setScalar(k);obj.updateMatrix();B.setMatrixAt(i,obj.matrix);
  obj.position.y=5.2*k;obj.scale.set(k,1.16*k,k); obj.updateMatrix();C.setMatrixAt(i,obj.matrix);
  C.setColorAt(i,new T.Color().setHSL(.294+rand()*.058,.36,.34+rand()*.16));
  obj.position.x+=2.1;obj.position.y=.27;obj.scale.set(1,1,1);obj.updateMatrix();H.setMatrixAt(i,obj.matrix);
 });
 g.add(B,C,H);
 return g;
}
