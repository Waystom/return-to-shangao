// Pass16 · bridge-east paving only, independently observed 2022-12.
// No new fixtures, vegetation, markings, accessibility or routing claims.
export const JIEFANG_BRIDGE_EAST_PAVING=Object.freeze({
  span:[-690,-660.8],capture:'2022-12',clippedAtNorthWay:1350656518,
  north:[['0902450012221221121545999AI',27.66,1.22],['0902450012221221121544593AI',27.66,1.22]],
  south:[['0902450012221221121547062AI',112.09,-.09],['0902450012221221121545999AI',175.75,1.23]],
  limits:'Two shaded original public footways; muted north stripe, low sombre stone field. No reconstructed markings or evidence for the 2025 appearance.'
});
const [a,b]=JIEFANG_BRIDGE_EAST_PAVING.span;
const original=0xb1aea3, height=.155;
const mix=(left,right,f)=>{
 let out=0;
 for(const shift of [0,8,16])out|=Math.round(((left>>shift)&255)*(1-f)+((right>>shift)&255)*f)<<shift;
 return out;
};
export function paintJiefangBridgeEast({polygon},axis,inner,outer){
  const lo=inner+.221,hi=outer-.493,N=9;
  for(const side of [-1,1]){
    const at=(x,d)=>axis(x,side*d);
    const strip=(l,r,d,e,h,c)=>polygon([at(l,d),at(r,d),at(r,e),at(l,e)],h,c);
    for(let k=0;k<N;k++){
      const l=a+(b-a)*k/N,r=a+(b-a)*(k+1)/N;
      const fade=(k===0||k===N-1)?.39:(k===1||k===N-2)?.77:1;
      const near=side>0?[0x888e86,0x8d9289,0x898f88][k%3]:[0x9a9c93,0x9c9e96,0x999b94][k%3];
      const far=side>0?[0xa6a89e,0xa3a59a,0xa4a79c][k%3]:[0xa8aaa0,0xa6a89e,0xa5a79e][k%3];
      const split=side>0?7.502:7.722;
      strip(l,r,lo,split,height+.0008,mix(original,near,fade));
      strip(l,r,split,hi,height+.0008,mix(original,far,fade));
      // A muted colour trace, flush with the scenery. No directional,
      // dimensional or accessibility guarantee is implied by this treatment.
      if(side>0)strip(l,r,7.715,7.917,height+.0015,mix(far,0xb2a176,fade));
      if(k!==0&&k!==N-1)strip(l+.487,l+.502,lo,hi,height+.0009,mix(original,0x898e85,fade));
    }
  }
}
