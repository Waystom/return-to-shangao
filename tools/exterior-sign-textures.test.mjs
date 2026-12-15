import assert from 'node:assert/strict';
import * as T from 'three';
import {makeCommerce} from '../src/exterior-commerce.mjs';

const canvases=[];
globalThis.document={createElement(name){
 assert.equal(name,'canvas');
 const ctx={fillText(label){canvas.label=String(label);canvas.ink=this.fillStyle;canvas.font=this.font;},
  fillRect(){canvas.paper=this.fillStyle}};
 const canvas={getContext:()=>ctx};
 canvases.push(canvas);return canvas;
}};
const scene=new T.Scene(),street=makeCommerce(scene),signs=[];
street.traverse(o=>{if(o.material?.map?.source?.data.font?.includes('81px'))signs.push(o)});
assert.equal(signs.length,33,'keep the same set of lettering planes');
const materials=new Set(signs.map(o=>o.material));
const textures=new Set(signs.map(o=>o.material.map));
assert.equal(materials.size,signs.length,'one render material and order per sign');
assert.equal(textures.size,24,'reuse exactly the nine identical canvases');
const duplicates=new Map(),faces=new Set();
for(const o of signs){
 const m=o.material,t=m.map,{label,paper,ink,font}=t.source.data;
 assert.equal(t.colorSpace,T.SRGBColorSpace);
 assert.equal(t.generateMipmaps,true);
 assert.equal(t.flipY,true);
 assert.equal(t.anisotropy,1);
 assert.equal(m.transparent,!paper);
 assert.equal(m.alphaTest,paper?0:.12);
 assert.equal(font,'bold 81px "Noto Sans CJK SC",sans-serif');
 let key=JSON.stringify([label,paper,ink]);
 if(duplicates.has(key))assert.equal(t,duplicates.get(key));
 else duplicates.set(key,t);
 faces.add(label);
 t.addEventListener('dispose',()=>assert.fail('outdoor hide must not dispose the shared map'));
}
assert.equal(duplicates.size,textures.size,'no distinct artwork combined');
assert.ok(faces.has('晋阳东路')&&faces.has('罗星路'));
assert.equal(canvases.length,25,'unique street textures plus the separately painted gym plaque');
street.visible=true;street.userData.update(-352,698);
street.visible=false;street.userData.update(-43,-97);
street.visible=true;street.userData.update(-352,698);
const after=[];
street.traverse(o=>{if(o.material?.map?.source?.data.font?.includes('81px'))after.push(o.material.map)});
assert.deepEqual(after,signs.map(o=>o.material.map));
console.log('Street signs: '+signs.length+' identical planes, '+textures.size+' owned CanvasTextures; reuse and reentry pass.');
