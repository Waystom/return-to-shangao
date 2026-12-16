import * as T from 'three';

// The old east path is one long slab, with a separate stone edge and three
// crossing paths. Stop only its two verified top faces shadowing themselves.
// Keep all visible and collidable geometry, plus the faces casting real shade.
const tops=[
 75000,-66500,54,81000,-66500,54,81000,304500,54,47,
 75000,-66500,54,81000,304500,54,75000,304500,54,47,
];
const edges=[
 74790,-66710,37,81210,-66710,37,81210,304710,37,74,
 74790,-66710,37,81210,304710,37,74790,304710,37,74,
];
export function useCampusEastWalkShadow(mesh,block,raw){
 const geo=mesh.geometry,position=geo?.getAttribute('position');
 if(block!==40||raw?.length!==605160||geo?.index!==null||geo.groups.length||
    position?.count!==181548||position.itemSize!==3||mesh.customDepthMaterial)return false;
 if(tops.some((n,i)=>raw[7940+i]!==n)||edges.some((n,i)=>raw[7820+i]!==n))return false;
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 depth.customProgramCacheKey=()=>'campus-east-walk-shadow-v06';
 depth.onBeforeCompile=shader=>{
  const chunk='#include <project_vertex>';
  // Clip all six vertices of the two triangles in the shadow-only pass.
  // No fragment branch or changes to any of the remaining ~60k triangles.
  shader.vertexShader=shader.vertexShader.replace(chunk,`${chunk}
   if(gl_VertexID>=2382&&gl_VertexID<2388)gl_Position=vec4(2.,2.,2.,1.);`);
 };
 mesh.customDepthMaterial=depth;
 return true;
}
