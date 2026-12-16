// LuoXing Rd west arm, north sidewalk south of Fortune Plaza. December 2022 reference.
// © OpenStreetMap contributors (ODbL): 362943862, 1333418216, 634190780.
// Widths, grades, and prop positions are estimates. No imagery is embedded.
export const LUOXING_PLAZA_WEST_MIN=-452,LUOXING_PLAZA_WEST_JOIN=-371.65;
const transition=1.40,outer=8.86;
const up=x=>Math.min(1,Math.max(0,(LUOXING_PLAZA_WEST_JOIN-x)/transition));
export const luoxingPlazaAxis=x=>674+.095*(x+371.4);
const walkMin=x=>7.78-.64*up(x);
const deck=x=>.10342+.00132*up(x);
export function luoxingPlazaWestAllowed(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<LUOXING_PLAZA_WEST_MIN||x>LUOXING_PLAZA_WEST_JOIN)return false;
 const s=y-luoxingPlazaAxis(x);
 return s>walkMin(x)&&s<outer;
}
export function luoxingPlazaWestFloor(x,y){return luoxingPlazaWestAllowed(x,y)?deck(x)+.00056:null;}
export function drawLuoxingPlazaWest({face,box}){
 const w=LUOXING_PLAZA_WEST_MIN,e=LUOXING_PLAZA_WEST_JOIN,blend=e-transition;
 const at=(x,s)=>[x,luoxingPlazaAxis(x)+s],yaw=Math.atan(.095);
 function strip(l,r,a,b,top,col){
  const p=[at(l,a),at(r,a),at(r,b),at(l,b)];
  face(p,typeof top==='function'?[top(l),top(r),top(r),top(l)]:top,col);
 }
 // Visual-only apron beyond the divider; no parking stalls or walk extension.
 strip(w,-392,9.2,16.25,.083,0x8f918e);
 strip(-392,-377,9.2,11.2,.083,0x979a93);
 strip(w,blend,5.72,9.2,deck,0x888d89);
 const corner=[at(blend,6.83),at(e,7.70),at(e,9.2),at(blend,9.2)];
 face(corner,[deck(blend),deck(e),deck(e),deck(blend)],0x939692);
 const tints=[0x9b9e9b,0x979b97,0x9b9c98,0x929692,0x999e9a,0x959992];
 for(let row=0;row<5;row++){
  const a=6.44+row*.55,b=Math.min(9.158,a+.537);
  if(b<=a)continue;
  for(let i=-1;w+i*1.28<blend;i++){
   const start=w+i*1.28+(row%2)*.64;
   const l=Math.max(w+.006,start+.012),r=Math.min(blend-.012,start+1.266);
   if(r-l>.014)strip(l,r,a,b,x=>deck(x)+.00076,tints[(i+57+row*5)%tints.length]);
  }
 }
 const object=(x,s,z,width,height,depth,c)=>box(...at(x,s),z,width,height,depth,c,yaw);
 // Only the inboard divider and the roadside tree pits are modeled on this pass.
 for(let x=-450;x<-382;x+=3.6){
  for(const h of [.236,.988])object(x+1.68,9.17,h,3.397,.052,.053,0xa8aca8);
  object(x,9.17,.597,.077,.94,.075,0x9fa5a0);
  for(let j=1;j<8;j++)object(x+j*.437,9.17,.604,.041,.714,.049,0xa8aca8);
 }
 for(const x of [-447.5,-435.9,-424.8,-413.4,-402.1,-391.2,-380.5]){
  object(x,6.13,.123,1.29,.066,1.02,0x91928b);
  object(x,6.13,.169,1.13,.074,.88,0x655e51);
  object(x,6.13,1.91,.23,3.49,.245,0x665e50);
  object(x,6.13,.63,.258,.95,.273,0xaaa9a1);
  for(const [u,v,z,w,h,d,col] of [[0,-.02,4.74,3.56,2.08,3.42,0x50683e],[-.96,.56,4.45,2.3,1.89,2.41,0x577240],[.78,-.34,4.52,2.44,1.75,2.52,0x506b3e]])box(...at(x+u,6.13+v),z,w,h,d,col,yaw,true);
 }
}
