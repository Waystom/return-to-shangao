// Content-addressed selection in the v06 source: eight estimated backdrop
// masses that overlap the evidence-based park. Keep all original geometry
// for campus mode, and keep adjacent road, paint, terrain and wall faces.
// Geometry draw groups are only applied when the mesh uses a material array.
export const LEGACY_PARK_RANGES=[
 [84816,86292,0x9a7a9b28],[96222,97482,0x21ca6712],
 [106788,107736,0x74b1617a],[117882,119814,0xcf973a72],
];
export function prepareExteriorParkLegacy(geo,block,raw){
 if(block!==37||raw.length!==2495160||geo.index!==null||geo.groups.length)return false;
 const count=geo.getAttribute('position')?.count??0;
 // tilePaintEdges may append vertices, never reorders the original faces.
 if(count<249516*3||count%3)return false;
 for(const [first,end,signature] of LEGACY_PARK_RANGES){
  let h=2166136261;
  for(let i=first*10;i<end*10;i++)h=Math.imul(h^raw[i],16777619);
  if((h>>>0)!==signature)return false;
 }
 let start=0;
 for(const [first,end] of LEGACY_PARK_RANGES){
  geo.addGroup(start,first*3-start,0);
  start=end*3;
 }
 geo.addGroup(start,count-start,0);return true;
}
