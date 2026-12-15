// Public-facing east pavement only, beyond the Jingyun junction.
// Pass25 notes preserve distinct historical captures and do not assert 2025.
export const JINGYUN_EAST_VERGE=Object.freeze({
 axis:1269578311,junction:4732502449,cornerWay:1360853729,streetWay:1360853728,
 nearestShelter:11888735753,capture:'2022-12',sameIn2025:null,span:Object.freeze([1086,1119]),
 panoramas:Object.freeze(['0902450012221221114902625AI','0902450012221221114901438AI',
  '0902450012221221114900234AI','0902450012221221114859172AI']),
 limits:'净云路口北至罗星桥东站之前，只补既有东步面灰铺和旧矮缘，宽度与分缝估建。横道、原导带、店面、树池和候车棚不变。'
});

export function paintJingyunEastVerge({polygon},cx,inner,outer){
 const [start,end]=JINGYUN_EAST_VERGE.span,breakY=1100.9;
 const fill=(a,b,d,e,h,color)=>{
  if(a<breakY&&b>breakY){fill(a,breakY,d,e,h,color);fill(breakY,b,d,e,h,color);return;}
  polygon([[cx(a)+d(a),a],[cx(a)+e(a),a],[cx(b)+e(b),b],[cx(b)+d(b),b]],h,color);
 };
 // Existing road-top 19 cm edge; no side geometry or raised curb.
 fill(start,end,y=>inner(y)+.036,y=>inner(y)+.149,.12005,0xa4a29a);
 const sidewalkStart=y=>inner(y)+.235,shadeEnd=y=>inner(y)+1.710,finishEnd=y=>outer(y)-.542;
 fill(start,end,sidewalkStart,shadeEnd,.10351,0x99998f);
 fill(start,end,shadeEnd,finishEnd,.10351,0xa5a49d);
 // The historical broad gray material has a cooler narrow inner margin.
 // No lane stripes, curb breaks, copied designs or interpreted use.
 const slabInks=[0xb0afa7,0xb3b2ac,0xadaca4,0xaeaFA9];
 for(let j=0;j<3;j++){
  const a=j===0?sidewalkStart:y=>shadeEnd(y)+(finishEnd(y)-shadeEnd(y))*(j-1)/2;
  const b=j===0?shadeEnd:y=>shadeEnd(y)+(finishEnd(y)-shadeEnd(y))*j/2;
  const step=j===0?.83:1.11;
  for(let i=-1;start+i*step<end;i++){
   const y=start+(i+(j%2)*.46)*step,p=Math.max(start+.009,y+.008),q=Math.min(end-.009,y+step-.008);
   if(q-p>.025)fill(p,q,y=>a(y)+.007,y=>b(y)-.007,.10423,
    j===0?[0xa7a79f,0xa3a49e,0xa5a49b,0xa6a69e][(i+1)%4]:slabInks[(j*3+i+1)%4]);
  }
 }
}
