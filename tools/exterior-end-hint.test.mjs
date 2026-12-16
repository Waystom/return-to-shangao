import assert from'node:assert/strict';
import{exteriorEndHint as hint}from '../src/exterior-end-hint.mjs';
import{exteriorAllowed,moveExteriorRoute,exteriorRouteLocation,exteriorFloorHeight}from '../src/exterior-route.mjs';
import{RENMIN_SPORTS_SOUTH as rm}from '../src/exterior-renmin-sports-south.mjs';
import{LUOXING_PLAZA_WEST_MIN as lu,luoxingPlazaAxis as la}from '../src/exterior-luoxing-plaza-west.mjs';
import{westRoadY as wa}from '../src/exterior-west.mjs';
for(const [key,x,axis,s,low,high] of [['luoxing-west',lu,la,8.34,7.14,8.86],['renmin-sports-south',rm.west,wa,-20.6,-22.4,-18.8]]){
 const at=(u,v=s)=>[x+u,axis(x+u)+v];
 for(const [u,prior,want] of [[4,'',''],[2.25,'',''],[2.1,'',key],[1,'',key],[0,'',key],[-.001,'',''],[2.45,key,key],[2.85,key,'']]){
  assert.equal(hint(...at(u),prior,exteriorAllowed),want);
 }
 for(const off of [low-.001,high+.001])assert.equal(hint(...at(.3,off),key,exteriorAllowed),'');
 assert.equal(hint(...at(.3),key,()=>true),'');
 const [startX,startY]=at(3.5),end=moveExteriorRoute(startX,startY,-6,axis(x-2.5)-axis(startX));
 assert(end[0]>=x&&end[0]-x<.10);
 assert(exteriorRouteLocation(...end).includes(key==='luoxing-west'?'罗星路西段':'体育中心公交站'));
 assert.equal(exteriorFloorHeight(...end),key==='luoxing-west'?.1053:.11);
}
console.log('Two legal endpoint zones only, off-road hazards never trigger, guard suppresses a future connection, retreat hysteresis and original collision retained.');
