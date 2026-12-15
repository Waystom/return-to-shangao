// Luoxing bridge east shelter: outline from 2022-12, no third-party image pixels.
// Separate visual treatment from the west shelter; no retail or route changes.
// © OpenStreetMap contributors (ODbL 1.0) supplies platform chainage only.
export const LUOXING_EAST_EVIDENCE=Object.freeze({
  capture:'2022-12',platform:11888735753,axisY:1127.8,westPartnerY:1163.7,staggerMeters:35.9,
  shelterPanorama:'0902450012221221114857594AI',shelterHeading:74.52,shelterPitch:.91,
  approachPanorama:'0902450012221221114856484AI',
  source:'https://map.baidu.com/poi/%E6%96%BD%E5%AE%B6%E5%8D%97%E8%B7%AF/@13463360.649999999,3590953.5,18z#panoid=0902450012221221114857594AI&panotype=street&heading=74.52&pitch=0.91',
  limits:'与西站错开，不镜像。平顶、后侧深框及南端长凳参考旧景；尺寸、用材和2025状态未核。'
});

const a=1124.20,z=1131.40;
const floor=0x939690,roof=0x3a5249,post=0x324d43,frame=0x354541;

export function luoxingEastShelter(b,cx,outer){
  // Make the public-side view recognizable while keeping ALL visual
  // participants outside outer(y)-.35, including the roof overhang and seat.
  // Do not project raw OSM x onto the in-game clear band.
  const at=(y,d)=>[cx(y)+outer(y)+d,y];
  const pave=(s,e,d,f,top,col,bottom=null)=>b.polygon([at(s,d),at(e,d),at(e,f),at(s,f)],top,col,bottom);
  const rail=(s,e,d,h,w,t,col)=>b.span(at(s,d),at(e,d),h,w,t,col);
  const obj=(y,d,h,w,l,t,col)=>b.box(...at(y,d),h,w,l,t,col,.082);
  pave(a-.005,z+.005,.145,2.50,.106,floor,-.06);
  for(let i=0;i<8;i++){
    const s=a+.025+i*.889,e=Math.min(z-.026,s+.871);
    pave(s,e,.165,1.33,.111,i%3===0?0x9c9d95:0x959891);
    pave(s+.017,e,1.354,2.46,.110,i%3===1?0x8b9189:0x92978e);
  }
  // The thin, nearly flat evergreen roof appears in front of the shops,
  // with a shallow step at the front hem.
  pave(a+.015,z-.015,.34,2.12,2.483,roof,2.409);
  pave(a+.057,z-.057,.433,2.02,2.516,0x4e6052,2.484);
  rail(a+.045,z-.045,.384,2.429,.103,.111,0x526b56);
  for(const y of [1124.51,1128.04,1130.97]){
    obj(y,.635,1.265,.157,.152,2.315,post);
    obj(y,.635,.151,.204,.194,.083,0x6a7166);
    obj(y,1.98,1.254,.126,.127,2.276,post);
  }
  rail(1124.53,1130.99,1.978,2.306,.128,.113,frame);
  // Photo-supported dark rear framing on the east side. Anonymous muted
  // panels only; retain an open front with visibly separate seat.
  for(const [lo,hi,colour] of [[1124.58,1125.77,0x46514f],[1125.80,1126.97,0x43534f],[1127.0,1128.01,0x39484a]]){
    rail(lo,hi,2.03,1.318,.069,1.749,colour);
    rail(lo+.025,hi-.025,1.978,1.874,.037,.059,0x667671);
    obj(lo+.045,1.967,1.302,.089,.072,1.749,frame);
  }
  rail(1124.57,1128.02,1.977,.477,.107,.104,frame);
  rail(1128.56,1129.42,1.971,1.356,.129,1.004,0x47617a);
  for(const h of [1.05,1.21,1.36,1.51])rail(1128.64,1129.34,1.897,h,.018,.023,0x617e8c);
  // Two blocks of colour stand in for electronic information; not glyphs.
  rail(1125.28,1127.45,.966,2.164,.116,.337,0x202e2a);
  rail(1125.42,1127.28,.891,2.21,.021,.039,0x648747);
  rail(1125.50,1127.29,.889,2.13,.021,.035,0xa4554b);
  // Low reddish-brown backless bench at the south/right of the 2022 view:
  // distinct from the standing information bay to its north.
  rail(1124.84,1126.78,1.146,.492,.339,.072,0x815f52);
  rail(1124.88,1126.75,1.093,.527,.081,.013,0x9b7965);
  for(const y of [1125.04,1126.59])obj(y,1.148,.304,.224,.128,.322,0x3c4540);
}
