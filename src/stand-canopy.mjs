// Stand roof as seen in the May 2025 teacher celebration and the August 2024
// opening assembly. Reuse the old roof and steel chords. The truss pitch, tones
// and fascia depth are visual estimates, not measurements or structural details.
export function refineStandCanopy(T,scene,block,raw,colors){
  if(block!==30 || raw.length!==43320*10 || colors.length!==43320*9)return false;
  const begin=27324,end=28428;
  // Apply only to this exact section of the supplied mesh. A re-export must
  // be visually checked again rather than tinting unrelated geometry.
  let h=2166136261;
  for(let i=begin*10;i<end*10;i++)h=Math.imul(h^raw[i],16777619);
  if((h>>>0)!==2274019947)return false;
  const palette={
    120:[137,149,148], 5:[149,161,159], 115:[159,171,167],
    94:[169,197,196], 7:[116,159,166]
  };
  for(let i=begin;i<end;i++){
    const c=palette[raw[i*10+9]];
    for(let k=i*9;k<i*9+9;k+=3)colors.set(c,k);
  }
  const rods=[];
  // Existing 9 ribs carry two straight chords; close their open triangular
  // voids with the pale zig-zag tube pattern visible below the painted roof.
  const node=(bay,t,upper)=>new T.Vector3(-29.2+7.5*t,
    upper?7.34+1.08*t:5.11+3.31*t,-128-4*bay);
  for(let b=0;b<=8;b++){
    for(let k=0;k<6;k++)rods.push([node(b,k/7,k%2===0),node(b,(k+1)/7,k%2===1),.043]);
  }
  // Tie the underside to the adjacent ribs. These remain inside the legacy
  // roof envelope; no visual boxes or changes to the walkable floor.
  for(const k of [0,2,4,6])rods.push([node(0,k/7,true),node(8,k/7,true),.053]);
  for(let b=0;b<8;b++){
    rods.push([node(b,1/7,false),node(b+1,1/7,false),.058]);
    const corner=node(b+.5,2/7,true);
    rods.push([node(b,1/7,false),corner,.046],[corner,node(b+1,1/7,false),.046]);
  }
  const web=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6,1,true),
    new T.MeshStandardMaterial({color:0xcbd3ce,roughness:.81}),rods.length);
  const up=new T.Vector3(0,1,0),delta=new T.Vector3(),mid=new T.Vector3(),scale=new T.Vector3();
  const frame=new T.Matrix4(),rot=new T.Quaternion();
  for(const [i,[a,b,r]] of rods.entries()){
    delta.subVectors(b,a);scale.set(r,delta.length(),r);
    web.setMatrixAt(i,frame.compose(mid.lerpVectors(a,b,.5),rot.setFromUnitVectors(up,delta.normalize()),scale));
  }
  web.instanceMatrix.needsUpdate=true;
  web.name='田径场看台 · 浅色管桁架';web.receiveShadow=true;
  const fascia=new T.Mesh(new T.BoxGeometry(.11,.43,33),
    new T.MeshStandardMaterial({color:0x7da4ac,roughness:.79}));
  fascia.name='田径场看台 · 青灰檐板';fascia.position.set(-21.054,8.772,-144);
  fascia.receiveShadow=true;
  scene.add(web,fascia);
  return true;
}
