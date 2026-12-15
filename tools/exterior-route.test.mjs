import assert from 'node:assert/strict';
import {exteriorRoute,exteriorRouteLength,moveExteriorRoute,exteriorAllowed,exteriorRouteLocation} from '../src/exterior-route.mjs';
for(const path of [exteriorRoute,exteriorRoute.slice().reverse()]){
 let p=path[0],samples=0;
 for(const q of path.slice(1)){
   const from=p;
   const n=Math.ceil(Math.hypot(q[0]-from[0],q[1]-from[1])/.07);
   for(let i=1;i<=n;i++){
    const x=from[0]+(q[0]-from[0])*i/n,y=from[1]+(q[1]-from[1])*i/n;
    assert.ok(exteriorAllowed(x,y),`route cavity at ${x.toFixed(2)},${y.toFixed(2)}; leg ${from} → ${q}`);
    p=moveExteriorRoute(...p,x-p[0],y-p[1]);
    assert.ok(Math.hypot(x-p[0],y-p[1])<.0005,'real movement lost contact through a seam');samples++;
   }
 }
 console.log(samples,'sampled points',exteriorRouteLength.toFixed(1),'metres',exteriorRouteLocation(...p));
}
assert.match(exteriorRouteLocation(...exteriorRoute.at(-1)),/绝味/);
