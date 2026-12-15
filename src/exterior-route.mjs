import * as T from 'three';
import { roadY,northGate,exteriorPositionAllowed,exteriorLocation,exteriorFinish,makeExterior } from './exterior-walk.mjs';
import { westPositionAllowed,westLocation,westRoute,makeWest } from './exterior-west.mjs';
import { commercePositionAllowed,commerceLocation,commerceWaypoints,makeCommerce,commerceFloorHeight } from './exterior-commerce.mjs';
import { endpointPositionAllowed,endpointLocation,endpointWaypoints,makeEndpoint } from './exterior-endpoint.mjs';

const dedupe=points=>points.filter(([x,y],i)=>i===0||Math.hypot(x-points[i-1][0],y-points[i-1][1])>.001);
export { roadY,northGate,commerceFloorHeight };
export const exteriorRoute=dedupe([northGate,...[-12,-25,-47,-85,-105,-124].map(x=>[x,roadY(x)+19.5]),...westRoute,...commerceWaypoints,...endpointWaypoints]);
export const exteriorRouteLength=exteriorRoute.slice(1).reduce((s,[x,y],i)=>s+Math.hypot(x-exteriorRoute[i][0],y-exteriorRoute[i][1]),0);
export function exteriorAllowed(x,y){
 return exteriorPositionAllowed(x,y)||westPositionAllowed(x,y)||commercePositionAllowed(x,y)||endpointPositionAllowed(x,y);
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
 if(endpointPositionAllowed(x,y))return endpointLocation(x,y);
 if(westPositionAllowed(x,y))return westLocation(x,y);
 return commerceLocation(x,y);
}
export function makeExteriorRoute(scene,veget){
 const group=new T.Group();
 const gate=makeExterior(group,veget);
 const west=makeWest(group,{finish:exteriorFinish,veget});
 const commerce=makeCommerce(group,{finish:exteriorFinish});
 const endpoint=makeEndpoint(group);
 group.visible=false;
 group.userData.update=(x,y)=>{
  gate.visible=Math.hypot(x+42,y+125)<410;
  west.visible=Math.hypot(x+210,y+142)<420;
  commerce.visible=y>-580&&y<1290;
  endpoint.visible=y>540;
  if(commerce.visible)commerce.userData.update?.(x,y);
  if(endpoint.visible)endpoint.userData.update?.(x,y);
 };
 scene.add(group);
 return group;
}
