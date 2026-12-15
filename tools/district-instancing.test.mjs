import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {district,meshTile} from '../src/district.mjs';
import {photoModel} from '../src/district-evidence.mjs';

const ui=new Map();
function element(){
 const children=[];
 return {textContent:'',dataset:{},append(o){children.push(o)},querySelectorAll(){return children},
  setAttribute(){},getContext(){return {fillRect(){},fillText(){}}}};
}
globalThis.document={
 createElement:element,
 querySelector(id){if(!ui.has(id))ui.set(id,element());return ui.get(id)}
};
globalThis.requestAnimationFrame=cb=>setImmediate(cb);
const GYM=1271623043,ACADEMY=1301943858, ids=[GYM,ACADEMY],key='-1_-1';
const rows=JSON.parse(readFileSync(new URL('../docs/assets/district/'+key+'.json',import.meta.url))).filter(([id])=>ids.includes(id));
assert.deepEqual(rows.map(r=>r[0]),ids);
const overview=meshTile(rows,true);
assert.equal(overview.children.length,2,'one replacement per retained footprint');
const info=[];
const appearance=m=>[m.type,m.color?.getHex(),m.side,m.roughness,m.metalness,m.opacity,m.transparent,m.alphaTest].join('/');
for(const [i,[id,,h,p]] of rows.entries()){
 const expected=photoModel(id,p,h),actual=overview.children[i];
 const before=inspect(expected),after=inspect(actual);
 assert.equal(before.triangles,after.triangles);
 assert.equal(before.batches,0,'street-facing call still receives regular source boxes');
 assert.equal(after.batches,i?3:4);
 assert.equal(before.meshes-after.meshes,i?123:260);
 assert.equal(after.geometries,after.meshes,'local geometry remains owned per draw');
 const missing=[...before.boxes];
 for(const a of after.boxes){
  const j=missing.findIndex(b=>(a.instance?a.mat===b.mat:appearance(a.mat)===appearance(b.mat))&&a.flags===b.flags&&a.matrix.every((x,k)=>Math.abs(x-b.matrix[k])<.000015));
  assert.notEqual(j,-1,'exact transform from pre-batch model');
  missing.splice(j,1);
 }
 assert.equal(missing.length,0);
 assert.equal(before.primitives.length,after.primitives.length);
 for(const [j,a] of after.primitives.entries()){
  const b=before.primitives[j];
  assert.equal(a.type,b.type);assert.equal(a.flags,b.flags);
  assert.deepEqual(a.position,b.position);
  assert.deepEqual(a.matrix,b.matrix);
  if(a.type==='PlaneGeometry'){
   assert.ok(a.mat.map.isCanvasTexture&&b.mat.map.isCanvasTexture,'letters remain a separate unbatched canvas texture');
   assert.equal(a.mat.transparent,b.mat.transparent);
   assert.equal(a.mat.alphaTest,b.mat.alphaTest);
  }else assert.equal(appearance(a.mat),appearance(b.mat));
 }
 for(const name of ['min','max'])assert.ok(after.bounds[name].distanceTo(before.bounds[name])<.000015);
 info.push({id,meshes:[before.meshes,after.meshes],geometries:[before.geometries,after.geometries],triangles:after.triangles});
}
function inspect(g){
 g.updateMatrixWorld(true);
 const all={triangles:0,meshes:0,batches:0,boxes:[],primitives:[],bounds:new T.Box3()};
 const geos=new Set(),v=new T.Vector3(),m=new T.Matrix4(),world=new T.Matrix4(),scale=new T.Matrix4();
 g.traverse(o=>{
  if(!o.isMesh)return;
  const geo=o.geometry,flags=[o.castShadow,o.receiveShadow].join('/'),pos=geo.attributes.position;
  all.meshes++;geos.add(geo);all.triangles+=(geo.index?.count??pos.count)/3*(o.count??1);
  if(o.isInstancedMesh){
   all.batches++;
   assert.ok(geo.type==='BoxGeometry'&&!o.material.map&&!o.material.transparent);
   assert.ok(o.boundingBox&&!o.boundingBox.isEmpty()&&o.boundingSphere.radius>0);
  }
  if(geo.type!=='BoxGeometry'){
   assert.ok(!o.isInstancedMesh);
   all.primitives.push({type:geo.type,mat:o.material,flags,matrix:[...o.matrixWorld.elements],position:[...pos.array]});
  }
  for(let i=0;i<(o.count??1);i++){
   if(o.isInstancedMesh){o.getMatrixAt(i,m);world.multiplyMatrices(o.matrixWorld,m)}
   else world.copy(o.matrixWorld);
   for(let j=0;j<pos.count;j++)all.bounds.expandByPoint(v.fromBufferAttribute(pos,j).applyMatrix4(world));
   if(geo.type==='BoxGeometry'){
    const {width,height,depth}=geo.parameters;
    all.boxes.push({mat:o.material,instance:o.isInstancedMesh,flags,matrix:[...world.multiply(scale.makeScale(width,height,depth)).elements]});
   }
  }
 });
 all.geometries=geos.size;return all;
}

// Exercise the actual overview lifecycle (not a hand-called mock disposer).
globalThis.fetch=async()=>({ok:true,json:async()=>rows});
const scene=new T.Scene(), view=district(scene,{
 v:8,radius:3000,detailRadius:1500,center:[-17,111],cell:380,
 roads:[],water:[],campus:[[-20,-20],[-20,20],[20,20],[20,-20]],campusProxy:[],
 pins:[{id:GYM,name:'嘉善体育馆',center:[-204.2,1.3]}],detail:[key],coarse:{[key]:rows}
},'/chunks/',new Map([[key,new T.Group()]]));
const layer=scene.children[0],count=layer.children.length;
async function load(){
 view.overview(true);
 document.querySelector('#districtPoints').querySelectorAll('button').find(b=>b.dataset.id===GYM).onclick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(document.querySelector('#districtMeter').textContent,/近景 1 \/ 1 区/);
 assert.equal(layer.children.length,count+1);
 return layer.children.at(-1);
}
const current=await load();
const space=new Set(),released=new Set(),staticMaterials=new Set();
current.traverse(o=>{
 if(!o.geometry)return;
 for(const asset of [o.geometry,...(o.isInstancedMesh?[o]:[]),...(o.material.map?[o.material.map,o.material]:[])]){
  space.add(asset);asset.addEventListener('dispose',()=>released.add(asset));
 }
 if(!o.material.map){staticMaterials.add(o.material);o.material.addEventListener('dispose',()=>assert.fail('shared material disposed'))}
});
assert.ok(space.size>20);
view.overview(false);
assert.equal(layer.children.length,count);assert.deepEqual(released,space);
const next=await load();
assert.notEqual(next,current);
next.traverse(o=>{
 if(!o.geometry)return;
 assert.ok(!space.has(o.geometry));
 if(!o.material.map&&o.isInstancedMesh)assert.ok(staticMaterials.has(o.material));
});
view.overview(false);
console.log('Overview facade parity/disposal: '+JSON.stringify(info));
