import * as T from 'three';

// Keep foreground and reusable stock trees intact. Only the scattered
// background canopy was formerly drawn as whole-category, unculled batches.
const cell=160;
export function vegetationPatches(name,list){
 if(name!=='背景林 · 大叶'&&name!=='背景林 · 细叶')return [{list,spatial:false}];
 const patches=new Map();
 for(const m of list){
  const ix=Math.floor(m.elements[12]/cell),iz=Math.floor(m.elements[14]/cell);
  const key=ix+':'+iz;
  if(!patches.has(key))patches.set(key,{list:[],spatial:true});
  patches.get(key).list.push(m);
 }
 return [...patches.values()];
}
export function fitVegetationPatch(mesh,matrices){
 const geo=mesh.geometry;
 if(!geo.boundingBox)geo.computeBoundingBox();
 const bounds=new T.Box3(),part=new T.Box3();
 for(const m of matrices)bounds.union(part.copy(geo.boundingBox).applyMatrix4(m));
 // The fixed volume contains both current and future LOD subsets of this
 // batch, including branch spread beyond the 160m center bin. Three uses it
 // independently for the render camera and the sun shadow camera.
 mesh.boundingBox=bounds.expandByScalar(.05);
 mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new T.Sphere());
 mesh.frustumCulled=true;
}
