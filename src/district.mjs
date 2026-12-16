import {FORTUNE_NORTH,fortuneNorthReference,fortuneNorthResidence} from './fortune-north-residence.mjs';
import {addLiuzhouLake,LAKE_LOOKOUT,lakeLookout} from './district-liuzhou-lake.mjs';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { photoModel,verifiedPins,parkPlanting,PARK_FRONT } from './district-evidence.mjs';
import { MARKET_FRONT } from './district-market.mjs';
import { LIUZHOU_FRONT_VIEWS } from './exterior-liuzhou-front.mjs';
import { jiashanWater } from './district-jiashan-water.mjs';

const palette=[0xa5a9ad,0xa19788,0xb59a85,0xb2b9b6,0xc5ab91];
const mat=palette.map(color=>new T.MeshStandardMaterial({color,roughness:.84}));
const fascia=new T.MeshStandardMaterial({color:0xe4dbcb,roughness:.86});
const glass=new T.MeshStandardMaterial({color:0x3a5d65,roughness:.57});
const roofMat=new T.MeshStandardMaterial({color:0xa47860,roughness:.86});
const mkShape=p=>new T.Shape(p.map(([x,y])=>new T.Vector2(x,y)));
function solid(p,h,z=0){
 const g=new T.ExtrudeGeometry(mkShape(p),{depth:h,bevelEnabled:false,curveSegments:1});
 return g.rotateX(-Math.PI/2).translate(0,z,0);
}
const scalePoly=(p,c,s)=>p.map(([x,y])=>[c[0]+(x-c[0])*s,c[1]+(y-c[1])*s]);
function flat(p,h,color){
 const g=new T.ShapeGeometry(mkShape(p)).rotateX(-Math.PI/2);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.position.y=h;return m;
}
function oval(cx,cy,x,y,h,color){
 return flat(Array.from({length:48},(_,j)=>{
  const q=j*Math.PI/24;return [cx+Math.cos(q)*x,cy+Math.sin(q)*y];
 }),h,color);
}
function circle(cx,cy,r,color){
 const g=new T.BufferGeometry().setFromPoints(Array.from({length:160},(_,i)=>{
 const a=i*Math.PI/80;return new T.Vector3(cx+r*Math.cos(a),-.11,-(cy+r*Math.sin(a)));
 }));
 return new T.LineLoop(g,new T.LineBasicMaterial({color}));
}
function ribbons(rows,color,y){
 const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide}),rows.length),o=new T.Object3D();
 rows.forEach(([[x,z],[a,b],w],i)=>{
  o.position.set((a+x)/2,y,-(b+z)/2);o.rotation.y=Math.atan2(b-z,a-x);o.scale.set(Math.hypot(a-x,b-z)+w*.32,1,w);
  o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
 });
 return mesh;
}
function combine(g,gs,m){
 if(!gs.length)return;
 const merged=mergeGeometries(gs);if(merged)g.add(new T.Mesh(merged,m));
 for(const item of gs)item.dispose();
}
const photoOptions={overview:true};
const unknown='屋顶、层数与多数立面为估建；不要用作实地测绘。';
export function meshTile(rows,close){
 const g=new T.Group(), buckets=palette.map(()=>[]), eaves=[], tintRoof=[], windows=[];
 for(const [id,kind,h,p] of rows){
  if(close&&id===LAKE_LOOKOUT){g.add(lakeLookout(p));continue}
  if(close&&id===FORTUNE_NORTH){
   const home=fortuneNorthResidence(p);
   if(home){g.add(home);continue}
  }
  if(close){const evidence=photoModel(id,p,h,photoOptions);if(evidence){g.add(evidence);continue}}
  if(kind===0){
   const c=p.reduce((a,v)=>[a[0]+v[0]/p.length,a[1]+v[1]/p.length],[0,0]);
   buckets[kind].push(solid(scalePoly(p,c,.90),h*.73));
   eaves.push(solid(p,1.65,h*.73));
   buckets[kind].push(solid(scalePoly(p,c,.75),1.85,h*.73+1.65),solid(scalePoly(p,c,.45),.58,h*.73+3.5));
   continue;
  }
  buckets[kind].push(solid(p,h));
  if(!close)continue;
  let edge=0,len=0;
  for(let j=0;j<p.length;j++){
   const d=Math.hypot(p[j][0]-p[(j+1)%p.length][0],p[j][1]-p[(j+1)%p.length][1]);
   if(d>len){edge=j;len=d;}
  }
  const c=p.reduce((a,v)=>[a[0]+v[0]/p.length,a[1]+v[1]/p.length],[0,0]);
  // Detail is a typological estimate rather than a claim about a particular wall.
  if(kind===4&&h<=13){
   tintRoof.push(solid(scalePoly(p,c,.93),.55,h));
  }else{
   eaves.push(solid(scalePoly(p,c,.98),.38,h));
  }
  if(len<8||p.length>13)continue;
  const [x,y]=p[edge],[xx,yy]=p[(edge+1)%p.length],dx=(xx-x)/len,dy=(yy-y)/len;
  const side=(c[0]-(x+xx)/2)*(-dy)+(c[1]-(y+yy)/2)*dx;
  const sign=side>0?-1:1,nx=-dy*sign,ny=dx*sign;
  const bays=Math.min(12,Math.max(2,Math.floor(len/(kind===4?3.3:5.5))));
  const floors=Math.min(8,Math.max(1,Math.floor(h/3.2)));
  for(let row=0;row<floors;row++)for(let j=0;j<bays;j++){
   const dt=(j+.5)*len/bays;
   windows.push([x+dx*dt+nx*.10,y+dy*dt+ny*.10,(row+.59)*h/floors,Math.atan2(dy,dx),Math.min(3.7,len/bays*.57),Math.min(1.9,h/floors*.43)]);
  }
 }
 for(let i=0;i<mat.length;i++)combine(g,buckets[i],mat[i]);
 combine(g,eaves,fascia);combine(g,tintRoof,roofMat);
 if(windows.length){
  const o=new T.Object3D(),w=new T.InstancedMesh(new T.BoxGeometry(1,1,1),glass,windows.length);
  for(let j=0;j<windows.length;j++){
   const [x,y,z,angle,a,b]=windows[j];o.position.set(x,z,-y);o.rotation.y=angle;o.scale.set(a,b,.06);
   o.updateMatrix();w.setMatrixAt(j,o.matrix);
  }
  w.computeBoundingSphere();g.add(w);
 }
 return g;
}
function dispose(group){
 group.removeFromParent();group.traverse(o=>{o.geometry?.dispose();if(o.material?.map?.isCanvasTexture){o.material.map.dispose();o.material.dispose();}if(o.isInstancedMesh)o.dispose();});
}
const limit=8;
const bakedMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.84});
export async function readCoarse(response){
 if(!response.ok)throw Error('周边网格 '+response.status);
 const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const n=new DataView(raw).getUint32(0,true);
 const spec=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)));
 if(spec.v!==1)throw Error('周边网格版本不匹配');
 let offset=4+Math.ceil(n/4)*4;
 const map=new Map();
 for(const [id,count] of spec.parts){
  if(offset+count*12>raw.byteLength)throw Error('周边网格不完整');
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Int16Array(raw,offset,count*3),3));offset+=count*6;
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(raw,offset,count*3),3,true));offset+=count*3;
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(raw,offset,count*3),3,true));offset+=count*3;
  g.computeBoundingSphere();
  const mesh=new T.Mesh(g,bakedMaterial);mesh.scale.setScalar(.1);map.set(id,mesh);
 }
 if(offset!==raw.byteLength)throw Error('周边网格末尾不匹配');
 return map;
}
export function district(scene,data,base,baked){
 if(data.v!==8||data.radius!==3000||!Array.isArray(data.detail))throw Error('周边索引版本不匹配');
 const layer=new T.Group(), [cx,cy]=data.center;
 const ground=new T.Mesh(new T.CircleGeometry(data.radius,160),new T.MeshBasicMaterial({color:0xc8cbbb,side:T.DoubleSide}));
 ground.rotation.x=-Math.PI/2;ground.position.set(cx,-.60,-cy);layer.add(ground);
 const river=jiashanWater(data.roads,data.water);
 layer.add(ribbons(data.roads,0xa7a9a5,-.35),ribbons(river?.water??data.water,0x99b0a1,-.27));
 // Show the already mapped main road deck above the corrected water, not a new route.
 if(river)layer.add(flat(river.rim,-.27,0x99b0a1),ribbons(river.deck,0xa7a9a5,-.23));
 const parkDetail=new T.Group();
 if(data.park){
  layer.add(flat(data.park.boundary,-.34,0xa6b992),flat(data.park.water,-.20,0x819f92));
  layer.add(ribbons(data.park.paths.filter(p=>!p[3]),0xbfa191,-.15),
    ribbons(data.park.paths.filter(p=>p[3]),0xc7b3a0,.04));
  addLiuzhouLake(layer,parkDetail);
  parkDetail.add(parkPlanting(data.park.paths));
 }
 parkDetail.visible=false;layer.add(parkDetail);
 const campus=meshTile(data.campusProxy,false);
 layer.add(flat(data.campus,-.19,0xa9b797),oval(25,144,46,90,-.12,0xb47767),
  oval(25,144,35,72,-.091,0x7a965d),campus);
 const outer=circle(cx,cy,data.radius,0xaf9e80),inner=circle(cx,cy,data.detailRadius,0x8a9978);
 layer.add(outer,inner);scene.add(layer);layer.visible=false;outer.visible=inner.visible=false;
 const coarse=new Map(),hot=new Map(),pending=new Set(),errors=new Set();
 const keys=new Set(data.detail),viewer=new T.PerspectiveCamera(48,1,45,12500);
 const canvas=document.querySelector('#render'),labels=document.querySelector('#districtPoints');
 const detail=document.querySelector('#districtDetail'),meter=document.querySelector('#districtMeter'),ref=document.querySelector('#districtReference');
 const cameraRay=new T.Raycaster(),groundPlane=new T.Plane(new T.Vector3(0,1,0),0);
 let current=[],refresh,active=false,mode='wide',target=data.center,angle=.25,selected=null,facade=false;
 let overviewRun=0,selection=0,framePending=false;
 if(baked.size!==Object.keys(data.coarse).length)throw Error('周边索引与网格不匹配');
 for(const key of Object.keys(data.coarse)){
  const o=baked.get(key);if(!o)throw Error('缺少缩略网格');
  // Keep the same skyline while detail is in flight. Swap the supplement
  // with its complete tile, never alongside the detailed residence.
  const row=data.coarse[key].find(r=>r[0]===FORTUNE_NORTH);
  const home=row&&fortuneNorthResidence(row[3],true);
  const proxy=home?new T.Group().add(o,home):o;
  coarse.set(key,proxy);layer.add(proxy);
 }
 function sync(){
  parkDetail.visible=active&&mode==='point'&&Math.hypot(target[0]-482,target[1]+56)<395;
  let desired=new Set(active&&mode==='point'?current:[]);
  for(const [key,o] of hot){o.visible=desired.has(key);if(coarse.has(key))coarse.get(key).visible=!o.visible;}
  meter.textContent=(mode==='point'&&current.length)?'近景 '+current.filter(k=>hot.has(k)).length+' / '+current.length+' 区'+(current.some(k=>errors.has(k))?' · 部分区块暂不可用':''):'未加载额外近景网格';
  for(const [key,o] of hot){if(hot.size<=limit)break;if(desired.has(key))continue;hot.delete(key);dispose(o);}
  refresh?.();
 }
 const parse=key=>key.split('_').map(Number);
 function wanted(p){
  return [...keys].map(key=>{const [x,y]=parse(key);return [key,Math.hypot(cx+(x+.5)*data.cell-p[0],cy+(y+.5)*data.cell-p[1])];})
   .filter(r=>r[1]<610).sort((a,b)=>a[1]-b[1]).slice(0,limit).map(x=>x[0]);
 }
 async function load(key,run,choice){
  pending.add(key);
  const wantedNow=()=>active&&run===overviewRun&&current.includes(key);
  try{
   const res=await fetch(base+key+'.json');
   if(!res.ok)throw Error(String(res.status));
   const rows=await res.json();
   // An overlapping tile may serve the latest selection, but never a reopened overview.
   if(!wantedNow())return;
   const map=new Map(rows.map(r=>[r[0],r]));
   // Coarse-only context within a mixed boundary tile must remain visible.
   const group=meshTile([...map.values()],true);
   const rest=data.coarse[key].filter(r=>!map.has(r[0]));
   if(rest.length)group.add(meshTile(rest,false));
   hot.set(key,group);layer.add(group);errors.delete(key);
  }catch{if(wantedNow()&&choice===selection)errors.add(key)}
  finally{
   pending.delete(key);
   // Retain the slot until the response body settles. A stale fetch can finish but
   // only the newest selection supplies queued keys, and obsolete rows make no meshes.
   if(active&&current.length&&!framePending){
    framePending=true;
    requestAnimationFrame(()=>{framePending=false;fetchWanted();});
   }
   if(wantedNow())sync();
  }
 }
 function fetchWanted(){
  // One pool for the overview, not a fresh budget for each click.
  while(active&&!framePending&&pending.size<2){
   const key=current.find(k=>!hot.has(k)&&!pending.has(k)&&!errors.has(k));
   if(key===undefined)break;
   void load(key,overviewRun,selection);
  }
 }
 function select(m,pin,p){
  mode=m;facade=false;document.querySelector('#districtFacade').hidden=m!=='point';document.querySelector('#districtFacade').setAttribute('aria-pressed','false');selected=pin?.id??m;target=p??pin?.center??data.center;angle=pin?.id===1271623043 ? 3.16 : pin?.id===1301943858 ? .14 : pin?.id===MARKET_FRONT ? 1.717 : pin?.id===PARK_FRONT ? -Math.PI/2 : .25;
  current=mode==='point'&&Math.hypot(target[0]-cx,target[1]-cy)<=data.detailRadius?wanted(target):[];
  selection++;errors.clear();
  const observation=pin&&(verifiedPins[pin.id]??(pin.id===634190780?fortuneNorthReference:null));ref.hidden=!observation;if(observation)ref.href=observation.source;
  detail.textContent=pin?pin.name+' · '+(observation?.sub??'只有地图平面，近景外墙为估建'):
   m==='point'?'已选街区 · '+unknown:m==='near'?'1.5 公里内 · 点击地面或地标看分块近景':'全景 · 3 公里粗略体块；内圈为 1.5 公里';
  for(const b of labels.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.id===String(selected)));
  sync();fetchWanted();
 }
 function button(label,m,p){
  const b=document.createElement('button');b.type='button';b.dataset.id=p?.id??m;b.textContent=label;
  b.onclick=()=>select(m,p);labels.append(b);
 }
 button('3 公里全景','wide');button('1.5 公里内圈','near');for(const pin of data.pins)button(pin.name,'point',pin);
 if(!data.pins.some(p=>p.id===MARKET_FRONT))button('施家路农贸市场','point',{id:MARKET_FRONT,name:'施家路农贸市场',center:[-450.15,1465.94],kind:2});
 if(!data.pins.some(p=>p.id===PARK_FRONT))button('柳洲公园西前场','point',{id:PARK_FRONT,name:'柳洲公园西前场',center:[124,-81],kind:5});
 select('wide');
 return {
  onChange(fn){refresh=fn},
  overview(on){
   active=on; layer.visible=on; outer.visible=inner.visible=on;
   if(on)select('wide');
   else{
    overviewRun++;current=[];errors.clear();
    for(const o of hot.values())dispose(o);hot.clear();
    for(const o of coarse.values())o.visible=true;
    sync();
   }
  },
  rotate(a){angle+=a;refresh?.()},
  facade(){if(mode!=='point')return;facade=!facade;document.querySelector('#districtFacade').setAttribute('aria-pressed',String(facade));refresh?.()},
  pick(e){
   const rect=canvas.getBoundingClientRect(),pt=new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
   cameraRay.setFromCamera(pt,viewer);const q=cameraRay.ray.intersectPlane(groundPlane,new T.Vector3());
   if(q&&Math.hypot(q.x-cx,-q.z-cy)<data.radius)select('point',null,[q.x,-q.z]);
  },
  render(renderer){
   viewer.aspect=renderer.domElement.width/renderer.domElement.height;
   const d=(mode==='point'?440:mode==='near'?3850:7400)*Math.max(1,.79/viewer.aspect);
   const inspectPark=facade&&selected===PARK_FRONT;
   viewer.near=inspectPark?.36:mode==='point'?32:240;viewer.far=d*2.5;
   const ww=renderer.domElement.width,hh=renderer.domElement.height;
   if(ww/hh>=1.39&&mode!=='point')viewer.setViewOffset(ww,hh,-ww*.12,hh*.075,ww,hh);
   else viewer.clearViewOffset();
   viewer.updateProjectionMatrix();
   const photoReach=selected===1271623043?172:selected===1301943858?85:selected===MARKET_FRONT?65:185;
   const reach=facade?Math.min(photoReach,d*.42):d*.47;
   viewer.position.set(target[0]+Math.sin(angle)*reach,facade?(selected===1271623043?15:selected===1301943858?20:selected===MARKET_FRONT?13:28):d*.87,-target[1]+Math.cos(angle)*reach);
   viewer.lookAt(target[0],facade?8:0,-target[1]);
   if(inspectPark){
    const {eye,target:look}=LIUZHOU_FRONT_VIEWS[2];
    const delta=angle+Math.PI/2,dx=eye[0]-look[0],dy=eye[1]-look[1];
    viewer.position.set(look[0]+dx*Math.cos(delta)+dy*Math.sin(delta),eye[2],-(look[1]+dy*Math.cos(delta)-dx*Math.sin(delta)));
    viewer.lookAt(look[0],look[2],-look[1]);
   }
   const fog=scene.fog,bg=scene.background;
   scene.fog=null;scene.background=new T.Color(0xe4e9de);
   try{renderer.setRenderTarget(null);renderer.render(scene,viewer)}finally{scene.fog=fog;scene.background=bg;}
  }
 };
}
