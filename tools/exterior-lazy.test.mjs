import assert from 'node:assert/strict';
import * as T from 'three';
import {makeExteriorRoute,exteriorAllowed,northGate,roadY,exteriorFloorHeight} from '../src/exterior-route.mjs';
import {academyView,southStopView} from '../src/exterior-south-academy.mjs';
import {westRoadY} from '../src/exterior-west.mjs';

function count(root){
 let n=0;root.traverse(o=>{if(o.isInstancedMesh)n+=o.count});return n;
}
function create(defer){
 const scene=new T.Scene(),ready=()=>{events++};
 const world=makeExteriorRoute(scene,[],{defer,onVisualReady:ready});
 const [a,b,c,d,east,park]=world.children;
 world.visible=true;
 return {world,scene,a,b,c,d,east,park};
}
let events=0;
const waiting=[];
const {world,c,d}=create(cb=>waiting.push(cb));
assert.equal(world.children.length,6);
assert.equal(c.children.length+d.children.length,0);
assert.ok(count(world)<=6000); // 16 reference A/B 4,721; east streetscape adds 857. Park south and C/D still deferred.
world.userData.update(...northGate);
assert.equal(waiting.length,0,'not in neighbourhood of a heavy slot yet');
const stop=[-54.4,roadY(-54.4)+19.15];
world.userData.update(...stop);
world.userData.update(...stop);
assert.equal(waiting.length,1,'only one prewarm per slot');
assert.equal(c.children.length,0,'A remains responsive before idle');
world.visible=false;waiting.shift()();
assert.equal(c.children.length,0,'exit without building obsolete queued slot');
world.visible=true;world.userData.update(...stop);waiting.shift()();
assert.ok(c.visible&&c.children.length>=7);
assert.equal(d.children.length,0);
assert.equal(events,1,'mark frame dirty once');
const cFirst=c.children[0];
world.userData.update(-320,430);
assert.equal(waiting.length,1);
assert.equal(d.children.length,0);
world.userData.prepareAt(-370,694);
assert.ok(d.visible&&d.children.length>=4,'teleport needs its geometry synchronously');
assert.equal(world.children[3],d,'stable endpoint identity');
const dFirst=d.children[0],allocated=count(world);
waiting.shift()();
assert.equal(count(world),allocated);
assert.equal(c.children[0],cFirst);assert.equal(d.children[0],dFirst);
assert.equal(events,1,'stale async callback after a jump is harmless');
world.userData.update(...northGate);
assert.ok(!d.visible,'not drawn after returning to gate');
assert.equal(count(world),allocated,'warm slots are cached, not freed');

// Fresh direct jump to every v15 dropdown destination: same accepted point
// and true visible ground before committing the camera position.
const points=[
 ['北校门',...northGate],['高级中学公交站',...stop],['施家南路',-284.5,-150],
 ['大润发',-370,694],['绝味鸭脖',-424.85,1332],['日晖桥',-668,920.13],
 ['青龙桥港',-150,1022.34],['嘉善体育馆',-204.24,91.5],['原农工商',-310.4,387],
 ['永安里公交站',-502.7,1299.74267],['解放东路桥段',-697.2,1280.17029],
 ['砖桥港桥',-132,-127.86],['康济桥',-394.755,932],
 ['书院',...academyView],['南站',...southStopView],['公园前场',120.1,-101.66],['南轴',174.3,-93.64],['徐家港南步桥',244.5,-65.73],['施家路桥',-434.861,1403],['农贸市场',-442.02,1458.4],['桥东前场',287.1,-63.86],['紫薇园',-384.7,1038.5],['施家南路北段',-407.2,1296.8],['体育中心南前场',-212.8,westRoadY(-212.8)+19.9],['人民大道弧角楼',-328,westRoadY(-328)-19],['罗星路西弧楼',-344.25,646],['施家南路中段',-398,1208],['罗星桥西站',-393.85,1163],['临街连桥',-337.39,563],['罗星桥东站',-408.18,1127.8],['大润发对街步道',-352.05654,742],['施家南路街缘',-417.9,1241.8],['解放东路东桥头',-686.1,1298.193256],['人民大道南侧步道',-271,westRoadY(-271)-19.7],['农贸市场北侧步道',-448.2839,1497],['康济西入口',-396.6,873],['全民健身中心沿街',-331.6377203,197],['施家南路中段东步道',-333.50178001,517],['晋阳东路东南角立面',-341.4,334],['晋阳路口以南西步道',-339.7,314],['康济东园临路石栏',-368.83745819397996,883],['罗星路东南廊柱',-343.296,635],['罗星路口对街',-365.301,637.5],['嘉善塘北岸东步道',-381.1,1006],['净云路口北侧东步道',-388.75,1104],['施家路桥南西步道',-430.5,1372],['解放东路西桥头旧底商',-750,1290.7545120633645]
];
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,1.2);
for(const [name,x,y] of points){
 const {world,scene}=create(null);
 assert.ok(exteriorAllowed(x,y),name+' old collision predicate');
 world.userData.prepareAt(x,y);
 scene.updateMatrixWorld(true);
 ray.ray.origin.set(x,.90,-y);
 const meshes=[];world.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
 const h=ray.intersectObjects(meshes,false)[0]?.point.y;
 assert.ok(h>=-.095&&h<=.53&&Math.abs(h-exteriorFloorHeight(x,y))<.29,'cold jump missed floor '+[name,h]);
}
console.log(points.length+' direct first-jump ground tests; '+count(create(null).world)+' cold near-gate and east-streetscape instances; previews hidden/reused and queued callbacks idempotent.');
