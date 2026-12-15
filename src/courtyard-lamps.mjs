// Public reference: https://www.sohu.com/a/901697640_121124007 (2025-06-05, photo 2).
// Retain the placements in the supplied model: the photo supports appearance, not dimensions.
// Change only the two identifiable pairs beside the library end of the courtyard axis.
const pairs=[
 [264,-14040,-17120], [468,-14040,-25820],
 [1848,14040,-17120], [2052,14040,-25820],
];
const runs=[120,36,120,75,36],n=36*runs.length;

// Fail closed if the old world's triangle layout is changed or replaced.
export function courtyardLampMask(block,triangles) {
 if(block!==6 || triangles.length!==3288*10)return null;
 for(const [start,x,y] of pairs) {
  const minimum=[Infinity,Infinity,Infinity],maximum=[-Infinity,-Infinity,-Infinity];
  for(let j=0;j<n;j++) {
   const t=(start+j)*10;
   if(triangles[t+9]!==runs[Math.floor(j/36)])return null;
   for(let k=0;k<9;k+=3) {
    const xyz=[triangles[t+k]-x,triangles[t+k+1]-y,triangles[t+k+2]];
    for(let d=0;d<3;d++){minimum[d]=Math.min(minimum[d],xyz[d]);maximum[d]=Math.max(maximum[d],xyz[d]);}
   }
  }
  if(minimum[0]!==-336||minimum[1]!==-336||minimum[2]!==0||
     maximum[0]!==336||maximum[1]!==336||maximum[2]!==4050)return null;
 }
 const result=new Uint16Array((3288-pairs.length*n)*3);let i=0;
 for(let j=0;j<3288;j++) {
  if(pairs.some(([start])=>j>=start&&j<start+n))continue;
  for(let v=0;v<3;v++)result[i++]=3*j+v;
 }
 return result;
}

export function courtyardLampBoxes() {
 const frame=[],insets=[];
 for(const [,xx,yy] of pairs) {
  const x=xx/1000,z=-yy/1000;
  const add=(b,xOffset,h,zOffset,w,d,deep)=>b.push([x+xOffset,h,z+zOffset,w,d,deep]);
  // Keep the lowest footprint inside the old pedestal; keep the original top envelope.
  add(frame,0,.160,0,.422,.300,.422);
  add(frame,0,.845,0,.474,1.31,.474);
  add(frame,0,2.70,0,.474,2.40,.474);
  add(frame,0,3.949,0,.516,.202,.516);
  for(let row=0;row<6;row++)for(const column of [-.092,.092])for(const side of [-1,1]) {
   const h=1.717+row*.374;
   add(insets,column,h,side*.241,.166,.347,.014);
   add(insets,side*.241,h,column,.014,.347,.166);
  }
 }
 return [frame,insets];
}

export function addCourtyardLamps(T,scene,geometry,mask) {
 geometry.setIndex(new T.BufferAttribute(mask,1));
 const group=new T.Group();
 const mats=[
  new T.MeshStandardMaterial({color:0x242e32,roughness:.84}),
  new T.MeshStandardMaterial({color:0xb7c2c3,roughness:.72,emissive:0x3e4c59,emissiveIntensity:.16}),
 ];
 const geometryBox=new T.BoxGeometry(1,1,1);
 const tr=new T.Matrix4(),v=new T.Vector3(),rot=new T.Quaternion(),sz=new T.Vector3();
 for(const [i,boxes] of courtyardLampBoxes().entries()) {
  const m=new T.InstancedMesh(geometryBox,mats[i],boxes.length);
  m.name=i?'钟楼前庭灯 · 浅色格板':'钟楼前庭灯 · 深色灯体';
  for(const [j,[x,y,z,w,h,d]] of boxes.entries())m.setMatrixAt(j,tr.compose(v.set(x,y,z),rot,sz.set(w,h,d)));
  m.instanceMatrix.needsUpdate=true;
  m.castShadow=i===0;m.receiveShadow=true;group.add(m);
 }
 scene.add(group);
}
