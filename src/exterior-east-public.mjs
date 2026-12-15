import * as T from 'three';
import {southWalkSeamUV} from './exterior-walk.mjs';

// Public approaches only. OSM source snapshot 2025-05-22, © OSM contributors,
// https://www.openstreetmap.org/copyright, ODbL 1.0. Street panoramas are references,
// not project assets. Published imagery does not establish present-day widths.
export const eastPublicEvidence=Object.freeze({
 attribution:'© OpenStreetMap contributors · ODbL 1.0',
 road:[1271632193,1271632195,1266184680,1266184687,1266184686],
 apron:1388707746,parkHandoffNode:12854839372,schoolBoundary:1301943900,academyBoundary:1301943859,
 panoramas:[
  ['2022-12','0902450012221221163419966AI','南幅护栏外灰步面'],
  ['2022-12','0902450012221221140311221AI','北幅两向连续步面'],
  ['2020-03','0902450012200321084202824HC','T口南腿横向斑马线，东端接公园前场'],
  ['2022-12','0902450012221221163557101AI','南腿两侧有路沿与栏口，不与西臂、北腿斑马线混合'],
 ],
 coordinates:'经纬度→ E=(lon-120.9331)*95614,N=(lat-30.8339)*110856；XY=(E cos .205−N sin .205−17,E sin .205+N cos .205+111)；Three 坐标为 (x,z,-y)。',
 southTJunction:[99.27,-97.03],
 northTJunction:[99.30,-73.45],
 sharedOSMNode:[99.29,-108.78], // street-view crosswalk aligned with the existing exterior apron (not tagged OSM crossing)
 crosswalkAxisY:-109.86,
 academyEdge:[[-109.69,-154.56],[87.51,-110.65]],
 limits:'公共步面与南横道据 2020/2022 两向街景及 OSM 对位，连续材质、尺寸和接坡估建，非 2025 实拍或通行鉴定。只接到公园前场，不开放校界、T 口其它横道或园内支路。',
});
export const eastPublicSeamX=38;
const oldAxis=x=>-117+.23*x;
const W=eastPublicSeamX, CORNER=86.0, TURN=88.85, EAST=109.67;
const CROSS=eastPublicEvidence.crosswalkAxisY, CL=CROSS-2.41, CH=CROSS+2.41;
const attach=(x,so=-19.7)=>[x,oldAxis(x)+so];
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
// Original 37th mesh has road .023, yellow paint .034 and east-side paving
// .076. Cover only the marked crossing with a continuous graded surface.
const ROAD_Z=.046,CURB_Z=.081;
const rampA=TURN+1.15,rampB=106.86,rampC=108.02;
const academyOSM=x=>mix(-154.56,-110.65,(x+109.69)/(87.51+109.69));
const seamOffset=(oldAxis(W)-23.2)-academyOSM(W);
// Register author-built grade to the mapped *public* side without entering the
// old campus model. Release the ~10 m offset smoothly over this one block.
const southOuter=x=>academyOSM(x)+seamOffset*(1-smooth(Math.min(1,Math.max(0,(x-W)/(CORNER-W)))));
const southInner=x=>southOuter(x)+6.8;
// Transition over just the first 12 m of the south footway. Match the adjacent
// repeating pavers at both ends in phase and direction: integer shifts of
// the unchanged material tiles do not change their appearance.
const UV_BLEND=12,UVW=W+UV_BLEND,uvScale=1/2.4;
const centerY=oldAxis(W)-19.8;
const uvStart=southWalkSeamUV(W,centerY,W),uvNext=southWalkSeamUV(W+1,centerY,W);
const slopeU=uvNext[0]-uvStart[0],slopeV=uvNext[1]-uvStart[1];
const wrapU=Math.round(uvStart[0]+UV_BLEND*(slopeU+uvScale)*.5-UVW*uvScale);
const wrapV=Math.round(uvStart[1]+UV_BLEND*slopeV*.5-centerY*uvScale);
function southJoinUV(x,y){
 const t=(x-W)/UV_BLEND,t2=t*t,t3=t2*t;
 const h0=2*t3-3*t2+1,h1=-2*t3+3*t2,d0=(t3-2*t2+t)*UV_BLEND,d1=(t3-t2)*UV_BLEND;
 const [u,v]=southWalkSeamUV(W,y,W);
 return [h0*u+h1*(UVW*uvScale+wrapU)+d0*slopeU+d1*uvScale,
  h0*v+h1*(y*uvScale+wrapV)+d0*slopeV];
}
const turn=[
 [CORNER,southOuter(CORNER),southInner(CORNER)],
 [87.41,-110.72,-105.6],
 [87.62,-112.03,-105.9],
 [TURN,CL,CH],
];
function turnEdges(x){
 for(let i=1;i<turn.length;i++)if(x<=turn[i][0]){
  const [a,l,h]=turn[i-1],[b,m,n]=turn[i],t=(x-a)/(b-a);
  return [mix(l,m,t),mix(h,n,t)];
 }
 return [CL,CH];
}
const rampS=[111.55,-109.26],rampN=[112.50,-107.83];
const front=[
 rampN,[115.70,-105.07],[119.50,-102.15],[123.41,-98.95],[124.9,-93],
];
// The ramp follows the existing off-road front apron, not another gate.
function rampCenter(x){return mix(rampS[1],rampN[1],(x-rampS[0])/(rampN[0]-rampS[0]))}
function pointDist(x,y,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
const stones=[[114,-108.1],[117.1,-107.2],[119.6,-105.7],[122.5,-104.4],
 [124.1,-102.7],[125,-101],[126.7,-99.7],[129.3,-97.6],[131.1,-95.5]];
function inFront(x,y){
 return x>=rampN[0]&&x<=126.29&&y>=-109.60&&y<=-92.65
  &&front.some((p,i)=>i>0&&pointDist(x,y,front[i-1],p)<1.37)
  &&!stones.some(([a,b])=>Math.hypot(x-a,y-b)<.55);
}
export const eastPublicRoute=[
 attach(35,-19.63), attach(W,-19.63),
 ...[43,49,55,61,67,73,79,CORNER].map(x=>[x,southOuter(x)+3.56]),
 [87.63,-108.8],[TURN,CROSS],[99.29,CROSS],[EAST,CROSS],rampS,...front,
];
export const eastPublicHandoff=front.at(-1);
export const eastPublicRouteLength=eastPublicRoute.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot(x-eastPublicRoute[i][0],y-eastPublicRoute[i][1]),0);
export function eastPublicAllowed(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<W||x>126.29)return false;
 if(x<=CORNER) return y>southOuter(x)+.64&&y<southInner(x)-.60;
 if(x<=TURN){const [lo,hi]=turnEdges(x);return y>lo+.40&&y<hi-.4}
 if(x<=EAST)return y>CL+.5&&y<CH-.5;
 if(x<=rampS[0])return y>CL+.5&&y<CH-.5;
 if(x<rampN[0])return Math.abs(y-rampCenter(x))<1.32;
 return inFront(x,y);
}
export function eastPublicFloor(x,y){
 if(!eastPublicAllowed(x,y))return undefined;
 if(x<=TURN)return .11;
 if(x<rampA)return mix(.11,ROAD_Z,(x-TURN)/(rampA-TURN));
 if(x<rampB)return ROAD_Z;
 if(x<rampC)return mix(ROAD_Z,CURB_Z,(x-rampB)/(rampC-rampB));
 if(x<rampS[0])return CURB_Z;
 if(x<rampN[0])return mix(CURB_Z,.138,(x-rampS[0])/(rampN[0]-rampS[0]));
 return .138;
}
export function eastPublicLocation(x,y){
 if(!eastPublicAllowed(x,y))return '';
 if(x<TURN)return '人民大道东段 · 估建';
 if(x<EAST)return '环东南路南横道 · 估建';
 return '柳洲公园西前场 · 估建';
}
export function makeEastPublic(scene,{finish,frontGroup}={}){
 const group=new T.Group();group.name='人民大道南侧 · 柳洲公园西前场公共支路';
 group.userData.evidence=eastPublicEvidence;
 const surfaces=[];
 const H=0xb3b0a7,G=0x44494b,light=0xe1ded2;
 const mat=m=>new T.MeshStandardMaterial({color:m,roughness:.9});
 const asphalt=finish?.('road')||mat(G),pave=finish?.('paving')||mat(H),paint=finish?.('crossing')||mat(light);
 // World UVs remain on this site, no source photographs or global textures.
 for(const m of [asphalt,pave,paint])m.map?.repeat.set(1,1);
 function batch(name,material){
  const points=[],uv=[];
  const v=([x,y,z],project)=>{points.push(x,z,-y);if(project)uv.push(...project(x,y));else uv.push(x/2.4,y/2.4)};
  function quad(a,b,c,d,project){for(const i of [a,b,c,a,c,d])v(i,project)}
  function face(a,b,c,d,project){
   const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   if(area>0)quad(a,b,c,d,project);
   else quad(d,c,b,a,project);
  }
  face.vertical=quad;
  surfaces.push(()=>{
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.receiveShadow=true;group.add(mesh);return mesh;
  });
  return face;
 }
 const foot=batch('人民大道东段 · 灰铺公共路面',pave);
 const tar=batch('人民大道东段与南支 · 车行背景',asphalt);
 const white=batch('南支 · 既有横道（估建）',paint);
 const curb=batch('人民大道东段 · 非通行路沿与绿带',new T.MeshStandardMaterial({color:0x9a998e,roughness:.93}));
 const grass=batch('人民大道东段 · 旧影所见绿带',new T.MeshStandardMaterial({color:0x626e4b,roughness:.96}));
 function panel(fn,a,b,ya,yb,za,zb,project){
  fn([a,ya[0],za],[b,yb[0],zb],[b,yb[1],zb],[a,ya[1],za],project);
 }
 const northOuter=x=>oldAxis(x)+23.2, northInner=x=>oldAxis(x)+16.4;
 const sections=[];
 for(let a=W;a<CORNER;a+=2)sections.push([a,Math.min(a+2,CORNER)]);
 sections.push(...turn.slice(1).map((p,i)=>[turn[i][0],p[0]]));
 for(const [a,b] of sections){
  const s=x=>x<=CORNER?[southOuter(x),southInner(x)]:turnEdges(x);
  panel(foot,a,b,s(a),s(b),.11,.11,b<=UVW?southJoinUV:undefined);
  // North walk rendered visually only; keep the pre-existing campus boundary.
  panel(foot,a,b,[northInner(a),northOuter(a)],[northInner(b),northOuter(b)],.11,.11);
  const [sa,ia]=s(a),[sb,ib]=s(b);
  panel(tar,a,b,[ia,northInner(a)],[ib,northInner(b)],.01,.01);
  if(b<CORNER){
   panel(curb,a,b,[ia-.09,ia+.21],[ib-.09,ib+.21],.135,.135);
   panel(curb,a,b,[northInner(a)-.05,northInner(a)+.25],[northInner(b)-.05,northInner(b)+.25],.135,.135);
   // Close the road-facing edge underneath the existing cap. It previously
   // left the backdrop visible from eye level, although the floor was intact.
   const na=northInner(a)-.05,nb=northInner(b)-.05;
   curb.vertical([a,na,.010],[b,nb,.010],[b,nb,.135],[a,na,.135]);
   panel(curb,a,b,[oldAxis(a)-1.5,oldAxis(a)+1.5],[oldAxis(b)-1.5,oldAxis(b)+1.5],.14,.14);
   panel(grass,a,b,[oldAxis(a)-1.24,oldAxis(a)+1.24],[oldAxis(b)-1.24,oldAxis(b)+1.24],.225,.225);
  }
 }
 // Approach ramps share exact kerb endpoints, do not cut the median or permit
 // movement on either unmodeled crossing. The dark strips are visual backdrops.
 panel(tar,TURN,rampA,[CL,CH],[CL,CH],.11,ROAD_Z);
 panel(tar,rampA,rampB,[CL,CH],[CL,CH],ROAD_Z,ROAD_Z);
 panel(tar,rampB,rampC,[CL,CH],[CL,CH],ROAD_Z,CURB_Z);
 panel(tar,rampC,EAST,[CL,CH],[CL,CH],CURB_Z,CURB_Z);
 for(const [lo,hi] of [[-147,CL],[CH,-49]])panel(tar,TURN,EAST,[lo,hi],[lo,hi],.01,.01);
 function zAt(x){
  if(x<rampA)return mix(.11,ROAD_Z,(x-TURN)/(rampA-TURN));
  if(x<rampB)return ROAD_Z;
  if(x<rampC)return mix(ROAD_Z,CURB_Z,(x-rampB)/(rampC-rampB));
  return CURB_Z;
 }
 for(let i=0;i<19;i++){
  const a=90.76+.995*i-.245,b=a+.49;
  const cuts=[a,...[rampA,rampB,rampC].filter(c=>c>a&&c<b),b];
  for(let j=1;j<cuts.length;j++)panel(white,cuts[j-1],cuts[j],[CL,CH],[CL,CH],zAt(cuts[j-1])+.003,zAt(cuts[j])+.003);
 }
 // Match the .138 central plaza, and cover the old two/three-centimetre
 // mismatch at the east curb only inside the rail gap. No new frontage.
 const [u,y1]=rampS,[v,y2]=rampN;
 panel(foot,EAST,u,[CL,CH],[y1-1.52,y1+1.52],CURB_Z,CURB_Z);
 panel(foot,u,v,[y1-1.52,y1+1.52],[y2-1.52,y2+1.52],CURB_Z,.138);
 for(const build of surfaces)build();
 const bits=[],painted=[],color=new T.Color(),obj=new T.Object3D();
 const box=(x,y,h,w,d,t,c,r=0)=>bits.push([x,y,h,w,d,t,c,r]);
 const line=(a,b,h,d,t,c)=>{
  const [x,y]=a,[u,v]=b;
  box((x+u)/2,(y+v)/2,h,Math.hypot(u-x,v-y),d,t,c,Math.atan2(v-y,u-x));
 };
 const railx=[39.1,43.8,48.5,53.2,57.9,62.6,67.3,72,76.7,81.4];
 for(let i=1;i<railx.length;i++){
  const a=railx[i-1],b=railx[i],p=x=>[x,southInner(x)-.19];
  for(const h of [.34,.697])line(p(a),p(b),h,.043,.049,0x8c928d);
  for(let j=0;j<15;j++){const [x,y]=p(mix(a,b,j/15));box(x,y,.467,.026,.031,.44,0x8b918e)}
  const [x,y]=p(a);box(x,y,.49,.071,.084,.76,0x767d77);
 }
 for(const x of [47,58,70,81]){
  const y=southOuter(x)+.16;
  box(x,y,2.13,.27,.25,4.06,0x706653,x);
  box(x,y,.46,.285,.263,.70,0xb1b2a4,x);
  for(let k=0;k<5;k++)painted.push([x+1.28*Math.sin(k*2.4),y+.8*Math.cos(k*2.4),
   4.72+k*.19,1.9,1.82,1.35,[0x4f6d46,0x556e49,0x5d764e][k%3],k]);
 }
 function inst(geometry,rows,name){
  const mesh=new T.InstancedMesh(geometry,mat(0xffffff),rows.length);
  rows.forEach(([x,y,h,w,d,t,c,r],i)=>{
   obj.position.set(x,h,-y);obj.rotation.y=r;obj.scale.set(w,t,d);obj.updateMatrix();
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(c));
  });
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
 }
 inst(new T.BoxGeometry(),bits,'道路护栏、树干（非校界）');
 inst(new T.IcosahedronGeometry(1,1),painted,'南侧行道树');
 // Use the same modeled apron as preview 16; no competing copies in walk mode.
 if(frontGroup)group.add(frontGroup);
 scene?.add(group);
 return group;
}
