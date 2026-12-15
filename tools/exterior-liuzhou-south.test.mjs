import assert from 'node:assert/strict';
import * as T from 'three';
import {SOUTH_AXIS as p,SOUTH_JOINS as joins,SOUTH_LENGTH as L,SOUTH_PROFILE as F,
 SOUTH_EVIDENCE as e,SOUTH_VIEWS as views,liuzhouSouthAllowed as allowed,liuzhouSouthFloor as height,
 makeLiuzhouSouth} from '../src/exterior-liuzhou-south.mjs';

assert.deepEqual(e.ways,[1388707750,1388707749]);assert.equal(e.shoreWay,1271633634);
assert.deepEqual(p[0],[124.9,-93]);assert.deepEqual(p.at(-2),[235.4,-67.8]);assert.deepEqual(p.at(-1),[256.5,-63]);
assert.deepEqual(joins.eastAbutment.joins,[1388707749,1388707753]);assert.equal(e.photo.date,'2022-12');
assert.match(e.estimate,/未与园外/);assert.ok(L.full>141&&L.full<151);
assert.ok(L.bridge>21.63&&L.bridge<21.66&&L.wet>9.57&&L.wet<9.61);
assert.ok(F.safeWidth>3&&F.maximumGrade<.05);
assert.ok(Math.abs(height(124.9,-93)-F.start)<1e-8);assert.ok(Math.abs(height(256.5,-63)-F.landing)<1e-8);
for(const [x,y] of [[99.3,-108.8],[117.9,-72.3],[121.8,-76.2],[122,-93],[172,-54.5],[241,-48],[248,-72.5],
 [258.2,-46.1],[258,-62.70],[NaN,-89],[126,Infinity]])assert.ok(!allowed(x,y),'unsupported shortcut '+[x,y]);
const g=makeLiuzhouSouth(new T.Scene());
g.updateMatrixWorld(true);
const dir=new T.Vector3(0,-1,0),ray=new T.Raycaster(undefined,dir,0,8);
const deck=g.getObjectByName('铺石与驳岸'),water=g.getObjectByName('徐家港水面');
let count=0,checks=0,max=0,min=Infinity,slopeMax=0;
for(const path of [p,p.slice().reverse()]){
 let delta=null,prev=null;
 for(let i=1;i<path.length;i++){
  const [a,b]=[path[i-1],path[i]],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dy)/.075);
  for(let j=0;j<=n;j++){
   const x=a[0]+dx*j/n,y=a[1]+dy*j/n,h=height(x,y);
   assert.ok(h!==null,'path interrupted '+[x,y]);count++;
   if(delta&&prev!==null){
    const d=Math.hypot(delta[0]-x,delta[1]-y);
    if(d>.00001)slopeMax=Math.max(slopeMax,Math.abs(h-prev)/d);
   }
   delta=[x,y];prev=h;max=Math.max(max,h);min=Math.min(min,h);
   if(j%15)continue;
   ray.ray.origin.set(x,2.5,-y);
   const intersections=ray.intersectObjects([deck,water]);
   assert.ok(Math.abs(intersections[0]?.point.y-h)<.0011,'floating or occluded pavement '+[x,y,h,intersections[0]?.point.y]);
   checks++;
  }
 }
}
assert.ok(min>=.14&&max>.47&&max<=.481);
assert.ok(slopeMax<=F.maximumGrade+1e-5);
for(const [x,y] of [[245,-83],[248,-72.5],[246,-57.25]]){
 ray.ray.origin.set(x,2.5,-y);
 assert.ok(Math.abs(ray.intersectObjects([deck,water])[0]?.point.y+.985)<.0001);
}
let draws=0,verts=0,instances=0;
g.traverse(o=>{
 if(!o.isMesh)return;
 draws++;
 if(o.isInstancedMesh)instances+=o.count;else verts+=o.geometry.attributes.position.count;
 for(const a of [o.geometry.attributes.position,o.geometry.attributes.color,o.instanceColor,o.instanceMatrix])
  if(a)assert.ok(a.array.every(Number.isFinite));
});
assert.ok(draws<=4&&verts<50000&&instances<350);assert.equal(views.length,3);
for(const v of views)assert.ok(allowed(...v.eye.slice(0,2)));
assert.equal(makeLiuzhouSouth(null,{makeShore:false}).getObjectByName('徐家港水面'),undefined);
console.log('Liuzhou south prototype: '+L.full.toFixed(1)+'m / '+L.bridge.toFixed(2)+'m mapped bridge; '+count+
 ' bidirectional steps, '+checks+' deck rays, max grade '+(slopeMax*100).toFixed(2)+'%; '+draws+' draws, '+instances+' instances.');
