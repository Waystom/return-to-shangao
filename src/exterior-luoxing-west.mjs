// Pass13 west-side historic bus shelter, south D section. Visual-only.
// 2022-12 photos, no borrowed pixels, exact sign copy, or assumed 2025 form.
// © OpenStreetMap contributors (ODbL 1.0) for the centre chainage only.
export const LUOXING_WEST_EVIDENCE=Object.freeze({
  capture:'2022-12',platform:11888735752,axisY:1163.7,
  shelterPanorama:'0902450012221221114854421AI',shelterHeading:285.45,shelterPitch:.92,
  fasciaPanorama:'0902450012221221114852874AI',fasciaHeading:286.83,fasciaPitch:.02,
  fasciaWay:1353393316,scope:[1158,1178.25],
  limits:'西侧、独立于东侧站。棚与绿色低檐是两层不同实体，地面尺寸及2025延续未核查。'
});
const y0=1159.75,y1=1167.58,fa=1164.65,fz=1178.21;
const green=0x3c5945,shade=0x304538,lip=0x546a51;
const front=14.68,deep=17.07;
const p=(cx,y,d)=>[cx(y)-d,y];
const shopBays=[fa,1168.42,1172.95,fz];
export const luoxingWestMuteFront=(id,edge)=>id===1353393316&&edge===1;
const panel=(b,at,l,r,d,h,th,height,col)=>b.span(at(l,d),at(r,d),h,th,height,col);

function ring(b,x,y,r,h0,h1,col){
  const e=Array.from({length:10},(_,i)=>[x+r*Math.cos(i*Math.PI/5),y+r*Math.sin(i*Math.PI/5)]);
  b.polygon(e,h1,col,h0);
}

export function luoxingWestShelter(b,cx,outer){
  const at=(y,d)=>p(cx,y,outer(y)+d);
  function surf(a,z,d,e,h,c,base=null){b.polygon([at(a,d),at(z,d),at(z,e),at(a,e)],h,c,base);}
  const rail=(a,z,d,h,w,t,c)=>panel(b,at,a,z,d,h,w,t,c);
  // The shelf and furnishings are entirely outside the current allowed
  // sidewalk. 2024 OSM x is deliberately not used as a physical post centre.
  surf(1158,1178.24,.145,3.67,.104,0x888d85,-.079);
  for(let i=0;i<22;i++){
    const a=1158+i*.915+.014,z=a+.896;
    if(z>1178.22)break;
    surf(a,z,.16,1.96,.109,(i%3===1)?0x969993:0x91948d);
    surf(a+.037,z,1.99,3.62,.108,(i%4===1)?0x898d84:0x95968d);
  }
  // One independent thin roof and two open bays; not the rear shop awning.
  surf(y0,y1,.34,2.06,2.51,green,2.425);
  surf(y0+.038,y1-.038,.47,1.94,2.549,0x55674f,2.51);
  for(const d of [.393,2.006])rail(y0+.02,y1-.02,d,2.458,.112,.112,lip);
  const posts=[1160.20,1163.34,1167.08];
  for(let j=0;j<posts.length;j++){
    const y=posts[j];
    b.box(...at(y,.61),1.273,.155,.166,2.306,green,.081);
    b.box(...at(y,.61),.139,.25,.235,.070,0x747a6c,.081);
    // Sparse back structure, deliberately no opaque wall or inferred bench.
    if(j!==1)b.box(...at(y,1.89),1.263,.142,.144,2.290,shade,.081);
  }
  rail(1160.18,1167.09,1.887,2.358,.10,.123,shade);
  rail(1160.39,1161.82,1.809,1.243,.142,1.57,shade);
  rail(1160.52,1161.70,1.708,1.263,.071,1.397,0x4b6976);
  for(const h of [.79,.99,1.19,1.39,1.59])rail(1160.66,1161.56,1.662,h,.024,.021,0x7797a4);
  rail(1163.68,1166.34,1.004,2.173,.122,.364,0x212c29);
  // Two coloured geometry bands denote a display. No readable characters.
  rail(1163.85,1166.16,.931,2.227,.028,.049,0x628144);
  rail(1163.96,1165.99,.929,2.134,.028,.044,0x9e5248);
  for(const y of [1158.34,1169.34,1173.38,1177.32]){
    const [x]=at(y,.452);
    ring(b,x,y,.154,.106,.535,0x999f94);
    ring(b,x,y,.156,.443,.474,0xa66e65);
    ring(b,x,y,.133,.535,.571,0xb8bdb0);
  }
  for(const y of [1169.7,1172.19,1176.23]){
    const [x]=at(y,3.02);
    b.box(x,y,.151,.192,1.13,.083,0x645e51,.08);
    for(const d of [-.414,0,.404])b.box(x,y+d,.188,.197,.174,.026,0xb8a04f,.08);
  }
}

export function luoxingWestGreenFascia(b,cx){
  const at=(y,d)=>p(cx,y,d);
  const strip=(a,z,d,e)=>[at(a,d),at(z,d),at(z,e),at(a,e)];
  const rail=(a,z,d,h,w,t,c)=>panel(b,at,a,z,d,h,w,t,c);
  // A separate anonymous retail fascia; no new inferred residence geometry.
  b.polygon(strip(fa,fz,front,deep),3.56,0xa09987,.082);
  b.polygon(strip(fa,fz,front-.24,deep),3.67,0x716f64,3.56);
  rail(fa,fz,front-.158,2.637,.291,.091,0x444b3e);
  rail(fa,fz,front-.083,.146,.192,.087,0x959188);
  for(let i=0;i<shopBays.length-1;i++){
    const a=shopBays[i],z=shopBays[i+1];
    rail(a+.028,z-.026,front-.185,3.151,.118,.896,[0x4c6347,0x3d5141,0x344a42][i]);
    const n=Math.max(2,Math.round((z-a)/1.62)),w=(z-a)/n;
    for(let j=0;j<n;j++){
      const l=a+j*w+.046,r=a+(j+1)*w-.054;
      rail(l,r,front-.049,1.45,.107,2.31,[0x3f4c49,0x4b5651,0x34423e][(i+j)%3]);
      rail(l,r,front-.114,2.17,.055,.043,0x85897e);
      b.box(...at(l+.022,front-.143),1.481,.108,.142,2.422,0x8f9386,.081);
    }
  }
}
