import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {makeWest,westRoadY,westRoute,westLocation,westPositionAllowed as ok} from '../src/exterior-west.mjs';

const data=JSON.parse(readFileSync(new URL('../docs/assets/district/overview.json',import.meta.url)));
function hasSegment(collection,a,b) {
  return collection.some(([p,q])=>p[0]===a[0]&&p[1]===a[1]&&q[0]===b[0]&&q[1]===b[1]);
}
assert.ok(hasSegment(data.roads,[-143.3,-151.3],[-94.5,-140.4]));
assert.ok(hasSegment(data.roads,[-94.6,-118.8],[-143.3,-130.2]));
assert.ok(hasSegment(data.water,[-119.3,8.5],[-118.7,-223.6]));
assert.ok(hasSegment(data.roads,[-293.7,-185],[-295.1,-165.7]));
assert.ok(hasSegment(data.roads,[-295.1,-165.7],[-310.7,54.8]));
assert.ok(Math.abs(westRoadY(-124)-(-117+.23*(-124)))<1e-7);
assert.ok(Math.abs(westRoadY(-295.1)+175.51)<.002);
assert.deepEqual(westRoute.at(-1),[-284.5,-150]);
for(const s of [17,19,21.8,22.4,-17,-19,-21.8,-22.4]) {
  assert.ok(ok(-124,-145.52+s),'seam at s='+s);
}
for(const x of [-124,-130,-143.3,-165,-215,-239,-276,-285]){
  assert.ok(!ok(x,westRoadY(x)),'no roadside shortcut');
  for(const s of [-23.01,-16.42,16.42,23.01]){
    if(x< -280&&s>0)continue;
    assert.ok(!ok(x,westRoadY(x)+s),'curb / parapet bounds '+[x,s]);
  }
}
assert.ok(!ok(-295.1,-165.7));
assert.ok(!ok(-280,NaN));
assert.ok(!ok(-124,Infinity));
assert.ok(!ok(-119,-127));
assert.ok(!ok(-400,westRoadY(-400)+19));
assert.match(westLocation(-128,westRoadY(-128)+19),/砖桥港/);
assert.match(westLocation(-240,westRoadY(-240)+19),/篮球场/);
assert.match(westLocation(-284.5,-150),/施家南路/);

const scene=new T.Scene();
const west=makeWest(scene);
assert.ok(scene.children.includes(west));
assert.ok(west.children.length<=8,'West corridor draw-call budget');
const surfaces=west.getObjectByName('paving');
scene.updateMatrixWorld(true);
for(const part of west.children) {
  for(const values of [part.geometry.attributes.position.array,part.instanceMatrix?.array,part.instanceColor?.array]) {
    if(values)assert.ok(values.every(Number.isFinite),'invalid geometry: '+part.name);
  }
}
let length=0,samples=0;
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,2);
for(let i=1;i<westRoute.length;i++) {
  const [a,b]=westRoute[i-1],[c,d]=westRoute[i];
  const len=Math.hypot(c-a,d-b),n=Math.ceil(len/.085);
  length+=len;
  for(let j=0;j<=n;j++){
    const x=a+(c-a)*j/n,y=b+(d-b)*j/n;
    assert.ok(ok(x,y),'movement disconnected at '+[x,y]);
    // Simulate both directions with the engine's axis-separated updates.
    if(j<n) {
      assert.ok(ok(x+(c-a)/n,y),'forward movement clipped');
      assert.ok(ok(x,y+(d-b)/n),'reverse movement clipped');
    }
    if(j%4===0 && x< -124.001 && !(j===n&&i===westRoute.length-1)) {
      ray.ray.origin.set(x,1.75,-y);
      const top=ray.intersectObject(surfaces)[0]?.point.y;
      assert.ok(top>.10 && top<.12,'missing rendered sidewalk at '+[x,y,top]);
      samples++;
    }
  }
}
assert.ok(length>160 && length<170);
for(let x=-124.12;x>=-295;x-=.33) {
  const y=westRoadY(x)-19;
  assert.ok(ok(x,y),'opposite walkway disconnected');
  ray.ray.origin.set(x,1.75,-y);
  assert.ok(ray.intersectObject(surfaces).length>0,'missing opposite sidewalk');
}
const alt=makeWest(new T.Scene(),{includeBuildings:false,finish:()=>new T.MeshStandardMaterial()});
assert.equal(alt.children.length,west.children.length-2);
assert.ok(alt.getObjectByName('paving').geometry.attributes.uv.array.every(Number.isFinite));
console.log('West corridor: '+length.toFixed(1)+' m, '+samples+' pavement rays; two-way movement, opposite walk, seams, OSM anchors and '+west.children.length+' draws pass.');
