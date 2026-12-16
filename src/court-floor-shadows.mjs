import * as T from 'three';

// The baked v06 basketball slabs were casting a moiré pattern onto their
// own wide, flat faces. Omit only these nine verified top quads from the
// shadow pass. All receive other shadows; keep paint, sides, posts and hoops.
const tops=[2,14,1098,2182,10538,10550,11634,12718,13802];

export function useCourtFloorShadows(mesh,block,raw){
 const geo=mesh.geometry,position=geo?.getAttribute('position');
 if(block!==31||raw.length!==178600||geo?.index!==null||geo.groups.length||
    position?.count!==53580||position.itemSize!==3||mesh.customDepthMaterial)return false;
 let h=2166136261;
 for(const n of raw)h=Math.imul(h^n,16777619);
 if((h>>>0)!==0x6669ffd8)return false;
 const omit=tops.map(n=>`(tri>=${n}&&tri<=${n+1})`).join('||');
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 depth.customProgramCacheKey=()=>'campus-court-floor-v06';
 depth.onBeforeCompile=s=>{
  const begin='#include <begin_vertex>',clip='#include <clipping_planes_fragment>';
  // Leave an unsupported future Three.js shader completely untouched.
  if(!s.vertexShader.includes(begin)||!s.fragmentShader.includes(clip))return;
  s.vertexShader='varying float courtTop;\n'+s.vertexShader.replace(begin,`${begin}
   int tri=gl_VertexID/3;
   courtTop=(${omit})?1.:0.;`);
  s.fragmentShader='varying float courtTop;\n'+s.fragmentShader.replace(clip,
   `${clip}\nif(courtTop>.5)discard;`);
 };
 mesh.customDepthMaterial=depth;
 return true;
}
