// Change rendering cost, never geometry or motion. Low keeps the ordinary
// directional lighting and shadows, but bypasses ambient-occlusion post FX.
export const RENDER_PROFILES=Object.freeze({
 detail:Object.freeze({maxRatio:1.5,maxPixels:2350000,ambientOcclusion:true}),
 smooth:Object.freeze({maxRatio:1,maxPixels:1225000,ambientOcclusion:false})
});
export function renderRatio(profile,width,height,dpr){
 const {maxRatio,maxPixels}=RENDER_PROFILES[profile]??RENDER_PROFILES.detail;
 return Math.min(dpr,maxRatio,Math.sqrt(maxPixels/Math.max(1,width*height)));
}
