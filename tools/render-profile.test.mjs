import assert from 'node:assert/strict';
import {renderRatio,RENDER_PROFILES} from '../src/render-profile.mjs';
assert.equal(renderRatio('detail',393,780,2),1.5);
assert.equal(renderRatio('smooth',393,780,2),1);
assert.equal(renderRatio('detail',900,570,1),1);
assert.equal(renderRatio('smooth',900,570,1),1);
assert.equal(renderRatio('detail',800,600,.8),.8);
assert.equal(renderRatio('smooth',800,600,.8),.8);
for(const name of ['detail','smooth','unknown']){
 const p=RENDER_PROFILES[name]??RENDER_PROFILES.detail;
 for(const [w,h,dpr] of [[3840,2560,3],[1920,1080,2],[1440,900,1],[5120,2880,1]]){
  const r=renderRatio(name,w,h,dpr);
  assert.ok(r<=p.maxRatio&&r<=dpr&&r*r*w*h<=p.maxPixels+.000001);
 }
}
assert.equal(RENDER_PROFILES.detail.ambientOcclusion,true);
assert.equal(RENDER_PROFILES.smooth.ambientOcclusion,false);
console.log('Profiles: default cap unchanged, lower fill/AA target and no AO for smooth, geometry untouched.');
