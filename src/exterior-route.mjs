import {liuzhouEastApronAllowed,liuzhouEastApronFloor,makeLiuzhouEastApron} from './exterior-liuzhou-east-apron.mjs';
import {marketLinkAllowed,marketLinkFloor,marketLinkLocation} from './exterior-market-link.mjs';
import * as T from 'three';
import {eastPublicSeamX,eastPublicAllowed,eastPublicFloor,eastPublicLocation,makeEastPublic} from './exterior-east-public.mjs';
import {makeLiuzhouFront} from './exterior-liuzhou-front.mjs';
import {liuzhouSouthAllowed,liuzhouSouthFloor,makeLiuzhouSouth} from './exterior-liuzhou-south.mjs';
import { roadY,northGate,exteriorPositionAllowed,exteriorLocation,exteriorFinish,makeExterior } from './exterior-walk.mjs';
import { westPositionAllowed,westLocation,westRoute,makeWest,westRoadY } from './exterior-west.mjs';
import {luoxingPlazaWestAllowed,luoxingPlazaWestFloor} from './exterior-luoxing-plaza-west.mjs';
import {renminSportsSouthAllowed,makeRenminSportsSouth} from './exterior-renmin-sports-south.mjs';
import { commercePositionAllowed,commerceLocation,commerceWaypoints,makeCommerce,commerceFloorHeight } from './exterior-commerce.mjs';
import { endpointPositionAllowed,endpointLocation,endpointWaypoints,makeEndpoint } from './exterior-endpoint.mjs';

const dedupe=points=>points.filter(([x,y],i)=>i===0||Math.hypot(x-points[i-1][0],y-points[i-1][1])>.001);
export { roadY,northGate,commerceFloorHeight };
export const exteriorFloorHeight=(x,y)=>liuzhouEastApronFloor(x,y)??liuzhouSouthFloor(x,y)??eastPublicFloor(x,y)??marketLinkFloor(x,y)??(commercePositionAllowed(x,y)?commerceFloorHeight(x,y):luoxingPlazaWestFloor(x,y)??commerceFloorHeight(x,y));
export const exteriorRoute=dedupe([northGate,...[-12,-25,-47,-85,-105,-124].map(x=>[x,roadY(x)+19.5]),...westRoute,...commerceWaypoints,...endpointWaypoints]);
export const exteriorRouteLength=exteriorRoute.slice(1).reduce((s,[x,y],i)=>s+Math.hypot(x-exteriorRoute[i][0],y-exteriorRoute[i][1]),0);
export function exteriorAllowed(x,y){
 return exteriorPositionAllowed(x,y)||westPositionAllowed(x,y)||commercePositionAllowed(x,y)||endpointPositionAllowed(x,y)||eastPublicAllowed(x,y)||liuzhouSouthAllowed(x,y)||marketLinkAllowed(x,y)||liuzhouEastApronAllowed(x,y)||renminSportsSouthAllowed(x,y,westRoadY)||luoxingPlazaWestAllowed(x,y);
}
export function moveExteriorRoute(x,y,dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return [x,y];
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.08)),a=dx/n,b=dy/n;
 for(let i=0;i<n;i++){
  if(exteriorAllowed(x+a,y+b)){x+=a;y+=b}
  else if(exteriorAllowed(x+a,y))x+=a;
  else if(exteriorAllowed(x,y+b))y+=b;
 }
 return [x,y];
}
export function exteriorRouteLocation(x,y){
 if(exteriorPositionAllowed(x,y))return exteriorLocation(x,y);
 if(eastPublicAllowed(x,y))return eastPublicLocation(x,y);
 if(liuzhouEastApronAllowed(x,y))return '柳洲公园 · 桥东前场（估建）';
 if(liuzhouSouthAllowed(x,y)){
  if(x>253.3)return '柳洲公园 · 南步桥东端';
  return x>=235.4?'柳洲公园 · 徐家港南步桥':'柳洲公园 · 南轴步道';
 }
 if(marketLinkAllowed(x,y))return marketLinkLocation(x,y);
 if(endpointPositionAllowed(x,y))return endpointLocation(x,y);
 if(westPositionAllowed(x,y))return westLocation(x,y);
 if(renminSportsSouthAllowed(x,y,westRoadY))return '人民大道 · 体育中心公交站（南幅）';
 if(!commercePositionAllowed(x,y)&&luoxingPlazaWestAllowed(x,y))return '罗星路西段 · 财富广场南侧步道（参考 2022）';
 return commerceLocation(x,y);
}
// Builds are still synchronous; schedule only the first generation ahead
// of the camera. No dynamic import, network request, or collision change.
const defaultDefer=typeof window==='undefined'?null:cb=>{
 if(typeof requestIdleCallback==='function')requestIdleCallback(cb,{timeout:300});
 else requestAnimationFrame(()=>setTimeout(cb,0));
};
export function makeExteriorRoute(scene,veget,{defer=defaultDefer,onVisualReady}={}){
 const group=new T.Group();
 const gate=makeExterior(group,veget,{dressingLimit:eastPublicSeamX});
 const west=makeWest(group,{finish:exteriorFinish,veget});
 makeRenminSportsSouth(T,west,westRoadY);
 // Stable ordering and identity for inspection, ray tests, and node observers.
 // Deferred groups start empty; filling them does not reparent them.
 const commerce=new T.Group();commerce.name='施家南路 · 体育中心至财富广场';
 const endpoint=new T.Group();endpoint.name='康济滨河公园 · 施家路至解放东路';
 commerce.visible=endpoint.visible=false;
 group.add(commerce,endpoint);
 group.userData.arenaVisible=()=>commerce.visible&&commerce.userData.arenaVisible?.();
 // Keep the lightweight street-facing apron visible from the entrance;
 // the longer public park axis is deferred only after its skyline is visible.
 const east=makeEastPublic(group,{finish:exteriorFinish,frontGroup:makeLiuzhouFront(null,{showCrossing:false})});
 const parkSouth=new T.Group();parkSouth.name='柳洲公园 · 南轴与徐家港步桥';
 parkSouth.visible=false;group.add(parkSouth);
 const slots=[
  {group:commerce, build:()=>makeCommerce(group,{finish:exteriorFinish,group:commerce}),
   show:(_x,y)=>y>-580&&y<1290,
   // C used to be *distance visible* right at the gate. Delaying its fine
   // meshes keeps the close gate/bridge playable immediately. Prewarm around
   // the school stop, hard ensure well before stepping off the bridge.
   warm:(x,y)=>y> -580&&y<1290&&(x<=-43||(x<0&&y> -91)), need:(x,y)=>x<=-132||(x<-75&&y> -78)},
  {group:endpoint,build:()=>makeEndpoint(group,endpoint),
   show:(_x,y)=>y>540,warm:(_x,y)=>y>405,need:(_x,y)=>y>540},
  {group:parkSouth,build:()=>{makeLiuzhouSouth(parkSouth);makeLiuzhouEastApron(parkSouth)},
   show:(x,y)=>x>35&&y>-190&&y<20,warm:(x,y)=>x>40&&y>-185&&y<15,need:(x,y)=>x>72&&y>-185&&y<15}
 ];
 for(const slot of slots)slot.state='empty';
 let here=[...northGate];
 function ensure(slot){
  if(slot.state==='ready')return;
  slot.state='building';
  try{slot.build();slot.state='ready';}
  catch(error){
   // Keep a partially built stage out of the next retry. Existing fallback
   // checks still require that display and next player state advance together.
   slot.group.clear();slot.group.visible=false;slot.state='empty';throw error;
  }
 }
 function sync(x,y){
  gate.visible=Math.hypot(x+42,y+125)<410;
  west.visible=Math.hypot(x+210,y+142)<420;
  east.visible=Math.hypot(x-86,y+106)<330;
  for(const slot of slots){
   slot.group.visible=slot.state==='ready'&&slot.show(x,y);
   if(slot.group.visible)slot.group.userData.update?.(x,y);
  }
 }
 function warm(slot){
  if(!defer||slot.state!=='empty'||!slot.warm(...here))return;
  slot.state='queued';
  defer(()=>{
   if(slot.state!=='queued')return;
   if(!group.visible||!slot.warm(...here)){slot.state='empty';return;}
   // One user-controlled checkpoint can land while this callback is queued.
   // ensure() can fill it immediately, making the older callback a no-op.
   ensure(slot);sync(...here);group.updateMatrixWorld(true);
   onVisualReady?.();
  });
 }
 // For teleport buttons, call this before publishing the new camera position.
 // The same fallback runs every live update, including keyboard and guide.
 group.userData.prepareAt=(x,y)=>{
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  here=[x,y];
  let changed=false;
  for(const slot of slots){
   if(slot.state!=='ready'&&slot.show(x,y)&&slot.need(x,y)){ensure(slot);changed=true;}
  }
  sync(x,y);
  if(changed)group.updateMatrixWorld(true);
 };
 group.userData.update=(x,y)=>{
  group.userData.prepareAt(x,y);
  for(const slot of slots)warm(slot);
 };
 scene.add(group);
 return group;
}
