// Two exact old gridded placeholder buildings in front of the separately
// rebuilt fitness centre, including one across its roadway. Campus stays in
// its original render mode. Switch to a material array only in exterior mode so draw groups
// omit exactly the verified old range. Never change raw data or colliders.
export const LEGACY_FITNESS_RANGES=Object.freeze([[23848,25210,0xddc64c81],[30172,31006,0x2ad57cd9]].map(Object.freeze));
// Two additional, complete 2022-verified old boxes through Shijia South Rd.
// Keep them separately signed; a changed export skips the entire optional pair.
// The uncertain third box is deliberately not in this list.
export const LEGACY_FITNESS_ROAD_RANGES=Object.freeze([
 [20554,21652,0xaa3a8021],[21652,23014,0x7c8d8851],
].map(Object.freeze));
// Separate old box across the two mapped traffic lanes and east footway at
// y 158.0…174.0. Remove only this complete, signed batch (including its roof).
// The separate eastern box on the annex apron remains deliberately unsigned.
export const LEGACY_FITNESS_FAR_ROAD_RANGE=Object.freeze([23014,23848,0x98020421]);
function signed(raw,ranges){
 return ranges.every(([first,end,signature])=>{
  let hash=2166136261;
  for(let i=first*10;i<end*10;i++)hash=Math.imul(hash^raw[i],16777619);
  return (hash>>>0)===signature;
 });
}
export function prepareExteriorFitnessLegacy(geo,block,raw){
 const faces=40582;
 const count=geo.getAttribute('position')?.count;
 if(block!==45||raw.length!==faces*10||geo.index!==null||geo.groups.length||count!==faces*3)return false;
 if(!signed(raw,LEGACY_FITNESS_RANGES))return false;
 const hide=[];
 if(signed(raw,LEGACY_FITNESS_ROAD_RANGES))
  hide.push([LEGACY_FITNESS_ROAD_RANGES[0][0],LEGACY_FITNESS_ROAD_RANGES[1][1]]);
 if(signed(raw,[LEGACY_FITNESS_FAR_ROAD_RANGE])){
  const [first,end]=LEGACY_FITNESS_FAR_ROAD_RANGE;
  if(hide.at(-1)?.[1]===first)hide.at(-1)[1]=end;
  else hide.push([first,end]);
 }
 for(const [first,end] of LEGACY_FITNESS_RANGES){
  if(hide.at(-1)?.[1]===first)hide.at(-1)[1]=end;
  else hide.push([first,end]);
 }
 let cursor=0;
 for(const [first,end] of hide){
  geo.addGroup(cursor,first*3-cursor,0);
  cursor=end*3;
 }
 geo.addGroup(cursor,count-cursor,0);
 return true;
}

// The original 72-bay drum and its concentric roof are a second, west-shifted
// stadium. Preserve both the original buffer and the other legacy groups.
// Slice the first group only when the replacement actually renders.
export function prepareArenaOverlap(geo,block,raw){
 const first=geo.groups[0],end=15112*3;
 if(block!==45||raw.length!==40582*10||geo.index!==null||
    first?.start!==0||first.count<=end||!signed(raw,[[0,15112,0x256f61d9]]))return;
 const count=first.count;
 return ready=>{
  first.start=ready?end:0;
  first.count=count-first.start;
 };
}
