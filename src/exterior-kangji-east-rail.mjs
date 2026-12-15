// East park roadside only. Separate from the river railing, road bridge
// parapets and the public park path. See REFERENCES for the dated views.
export const KANGJI_EAST_RAIL=Object.freeze({
 way:1333418230,capture:'2022-12',sameIn2025:null,
 ends:Object.freeze([881.5,894]),eastOffset:15.1,
 pano:Object.freeze(['0902450012221221115726058AI','0902450012221221114920049AI','0902450012221221115727136AI']),
 limits:'东园临路低浅灰石栏，下实上透，靠入口收低。范围和尺寸估建，不连桥、不封步道，不推断2025延续。'
});
export function paintKangjiEastRail({box,span},axis){
 const [first,last]=KANGJI_EAST_RAIL.ends;
 const breaks=[first,883.18,885.34,887.50,889.66,891.83,last];
 const a=y=>[axis(y)+KANGJI_EAST_RAIL.eastOffset,y];
 const group=breaks.map(a);
 const pier=0xb9b9af,cap=0xcccac0,base=0x9a9e96,panel=0xaaa9a2;
 for(let i=0;i<breaks.length;i++){
  const top=i===0?.43:i===1?.55:i===2?.65:.70;
  const [x,y]=group[i];
  const yaw=Math.atan2(1,axis(y+.5)-axis(y-.5));
  box(x,y,(top-.065)/2,.26,.31,top-.065,pier,yaw);
  box(x,y,.025,.34,.37,.124,base,yaw);
  box(x,y,top-.038,.36,.40,.075,cap,yaw);
  if(i===breaks.length-1)break;
  const p=a(y+.13),q=a(breaks[i+1]-.13);
  const end=i===0?.40:i===1?.52:.65;
  span(p,q,.107,.30,.18,base);
  span(p,q,end*.245+.065,.24,end*.49,panel);
  span(p,q,end-.055,.28,.081,cap);
  // A genuine open slot; the lower solid slab is not backed by a plane.
 }
}
