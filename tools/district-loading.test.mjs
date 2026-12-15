import assert from 'node:assert/strict';
import * as T from 'three';
import {district} from '../src/district.mjs';

const dom=new Map();
function element(){
 const children=[];
 return {textContent:'',dataset:{},attrs:{},append(btn){children.push(btn)},
  querySelectorAll(){return children},setAttribute(k,v){this.attrs[k]=v}};
}
globalThis.document={
 querySelector(id){if(!dom.has(id))dom.set(id,element());return dom.get(id)},
 createElement:element
};
const frames=[];
globalThis.requestAnimationFrame=cb=>frames.push(cb);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function raf(){for(const cb of frames.splice(0))cb(0)}

const pins=[
 {id:1,name:'西端 A',center:[-1100,0]},
 {id:2,name:'中央 B',center:[0,0]},
 {id:3,name:'东端 C',center:[1100,0]},
 {id:4,name:'东端相邻 C′',center:[1102,0]}
];
const campus=[[-20,-20],[-20,20],[20,20],[20,-20]], detail=[],coarse={},baked=new Map();
const cell=240;
for(let x=-6;x<=5;x++)for(let y=-2;y<=1;y++){
 const k=x+'_'+y;
 detail.push(k);coarse[k]=[];
 // Identity-bearing dummy coarse mesh: lets us verify fallback remains visible.
 const tile=new T.Group();tile.name=k;baked.set(k,tile);
}
function nearest(pin){
 const [cx,cy]=pin.center;
 return detail.map(k=>{
  const [x,y]=k.split('_').map(Number);
  return [k,Math.hypot((x+.5)*cell-cx,(y+.5)*cell-cy)];
 }).filter(([,d])=>d<610).sort((a,b)=>a[1]-b[1]).slice(0,8).map(([k])=>k);
}
const [A,B,C,nearC]=pins.map(nearest);
assert.equal(new Set([...A,...B,...C]).size,24,'three disjoint ring selections');
assert.deepEqual(C,nearC,'adjacent positions reuse all in-flight tile keys');

let peak=0;
const running=new Map(), started=[];
globalThis.fetch=url=>new Promise(resolve=>{
 const key=url.slice('/chunks/'.length,-'.json'.length);
 assert.ok(detail.includes(key));
 assert.ok(!running.has(key),'never duplicate an in-flight URL');
 let body;
 const request={
  key,headers(){resolve({ok:true,json:()=>new Promise(r=>{body=r})})},
  fail(){running.delete(key);resolve({ok:false,status:503})},
  async complete(){
   if(!body){this.headers();await flush()}
   running.delete(key);
   const [x,y]=key.split('_').map(Number), a=x*cell,b=y*cell;
   body([[100+detail.indexOf(key),4,10,[[a,b],[a,b+20],[a+20,b+20],[a+20,b]]]]);
   await flush();
  }
 };
 running.set(key,request);started.push(key);peak=Math.max(peak,running.size);
 assert.ok(running.size<=2,'tiles count in both header and response-body phases');
});
const scene=new T.Scene(),view=district(scene,{
 v:8,radius:3000,detailRadius:1500,center:[0,0],cell,campus,
 roads:[],water:[],campusProxy:[],pins,detail,coarse
},'/chunks/',baked);
const layer=scene.children[0],baseChildren=layer.children.length;
let maxCache=0;
const cache=()=>layer.children.length-baseChildren;
view.onChange(()=>{
 maxCache=Math.max(maxCache,cache());
 assert.ok(cache()<=8,'cache never retains more than eight groups after a paint');
});
const meter=()=>document.querySelector('#districtMeter').textContent;
const pick=id=>{
 const button=document.querySelector('#districtPoints').querySelectorAll('button').find(b=>b.dataset.id===id);
 assert.ok(button);button.onclick();
};
async function drain(){
 for(let tick=0;tick<20;tick++){
  raf();await flush();
  if(!running.size&&!frames.length)return;
  await Promise.all([...running.values()].map(r=>r.complete()));
 }
 assert.fail('queue did not become idle');
}
view.overview(true);
pick(1);
assert.deepEqual(started,A.slice(0,2));
running.get(A[1]).headers();await flush();
pick(2);pick(3);pick(4);
assert.deepEqual(started,A.slice(0,2),'middle and newest cannot create a private extra pool');
running.get(A[0]).fail();await flush();
assert.equal(cache(),0);
assert.doesNotMatch(meter(),/暂不可用/,'abandoned failure cannot mark latest pin');
raf();
assert.deepEqual(started,[...A.slice(0,2),C[0]],'remaining response body still occupies a slot');
const c0=running.get(C[0]);
pick(3);
assert.equal(running.get(C[0]),c0,'same tile across adjacent selections rides the current fetch');
await c0.complete();assert.match(meter(),/近景 1 \/ 8/);
await running.get(A[1]).complete();
assert.equal(cache(),1,'old success does not install a mesh');
assert.ok(baked.get(A[1]).visible,'old success cannot hide coarse fallback');
await drain();
assert.deepEqual(started,[...A.slice(0,2),...C]);
assert.equal(cache(),8);assert.match(meter(),/近景 8 \/ 8/);
assert.ok(C.every(key=>!baked.get(key).visible));

pick(2);
assert.ok(C.every(key=>baked.get(key).visible),'show coarse fallback for old selection');
const failure=B[0], oldFailure=running.get(failure);
oldFailure.fail();await flush();await drain();
assert.match(meter(),/近景 7 \/ 8 区 · 部分区块暂不可用/);
assert.ok(baked.get(failure).visible,'failed tile keeps coarse building');
assert.equal(started.filter(k=>k===failure).length,1,'selected failure must not busy-loop');
pick(2);await drain();
assert.equal(started.filter(k=>k===failure).length,2,'reselect failed pin to retry');
assert.match(meter(),/近景 8 \/ 8 区$/);
assert.equal(cache(),8);

pick(1);
await running.get(A[0]).complete();
raf();
const previousView=new Map(running);
assert.ok(previousView.has(A[1]));
const geometries=new Set();
for(const tile of layer.children.slice(baseChildren))tile.traverse(o=>{if(o.geometry)geometries.add(o.geometry)});
const disposed=new Set();
for(const g of geometries)g.addEventListener('dispose',()=>disposed.add(g));
assert.ok(geometries.size>0);
view.overview(false);
assert.equal(cache(),0);assert.deepEqual(disposed,geometries);
assert.ok([...baked.values()].every(o=>o.visible));
assert.equal(meter(),'未加载额外近景网格');
view.overview(true);pick(1);
for(const req of previousView.values())await req.complete();
assert.equal(cache(),0,'late response from previously closed overview must not enter reopened scene');
assert.ok(A.every(k=>baked.get(k).visible));
await drain();
assert.equal(cache(),8);assert.match(meter(),/近景 8 \/ 8 区$/);
assert.ok(A.every(k=>!baked.get(k).visible));
assert.equal(peak,2);assert.equal(maxCache,8);
console.log('District loading: global 2-slot pool, latest queue wins, bounded render cache, retry and release/reopen verified.');
