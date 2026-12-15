// Two exact old gridded placeholder buildings in front of the separately
// rebuilt fitness centre, including one across its roadway. Campus stays in
// its original render mode. Switch to a material array only in exterior mode so draw groups
// omit exactly the verified old range. Never change raw data or colliders.
export const LEGACY_FITNESS_RANGES=Object.freeze([[23848,25210,0xddc64c81],[30172,31006,0x2ad57cd9]].map(Object.freeze));
export function prepareExteriorFitnessLegacy(geo,block,raw){
 const faces=40582;
 const count=geo.getAttribute('position')?.count;
 if(block!==45||raw.length!==faces*10||geo.index!==null||geo.groups.length||count!==faces*3)return false;
 for(const [first,end,signature] of LEGACY_FITNESS_RANGES){
  let hash=2166136261;
  for(let i=first*10;i<end*10;i++)hash=Math.imul(hash^raw[i],16777619);
  if((hash>>>0)!==signature)return false;
 }
 let cursor=0;
 for(const [first,end] of LEGACY_FITNESS_RANGES){
  geo.addGroup(cursor,first*3-cursor,0);
  cursor=end*3;
 }
 geo.addGroup(cursor,count-cursor,0);
 return true;
}
