// Pass 14 · original low retail faces of two map-matched Shijia lots.
// Date is the image date, not evidence of 2025 continuity. No source pixels
// or lettering. OSM IDs identify the footprints (© OpenStreetMap, ODbL 1.0).
export const LEANAN_NORTH_GAP=Object.freeze({
  capture:'2022-12',scope:[1227,1263],aprons:{west:[1236.49,1249.69],east:[1233.18,1245.59]},
  west:{way:1353393313,edge:1,pano:'0902450012221221114845233AI',heading:229.83,pitch:-.03},
  east:{way:1360853702,edge:3,pano:'0902450012221221114846796AI',heading:97,pitch:0},
  limits:'No estimated north-adjacent storefronts, porters, placards, meter accuracy or new passages. Date/placement/colour uncertainty retained.'
});
function selected(id,i){
  return id===LEANAN_NORTH_GAP.west.way&&i===LEANAN_NORTH_GAP.west.edge?'west':
    id===LEANAN_NORTH_GAP.east.way&&i===LEANAN_NORTH_GAP.east.edge?'east':null;
}

export function leanAnNorthGapSkin(b,id,i,[ax,ay],[bx,by]){
  const side=selected(id,i);if(!side)return false;
  const west=side==='west',L=Math.hypot(bx-ax,by-ay),u=(bx-ax)/L,v=(by-ay)/L;
  const at=(t,n,h)=>[ax+u*t+v*n,ay+v*t-u*n,h];
  function band(l,r,n,lo,hi,c){
    b.face([at(l,n,lo),at(r,n,lo),at(r,n,hi),at(l,n,hi)],c);
  }
  function ledge(l,r,d,e,lo,hi,c){b.polygon([at(l,d,hi),at(r,d,hi),at(r,e,hi),at(l,e,hi)].map(v=>v.slice(0,2)),hi,c,lo);}
  const low=.137,high=L-.137;
  ledge(low,high,.016,.211,.101,.162,west?0xb8b4a3:0xb5b3a8);
  const bounds=west?[0,.22,.68,1]:[0,.23,.53,.76,1],
        tones=west?[0xb1aea4,0x715450,0x9b9b94]:[0xc4bfb0,0x755858,0x323d36,0x4b4b44],
        sub=west?[0x444b4c,0x374141,0x4f5454]:[0x3b4749,0x474c4a,0x46524b,0x383f40];
  for(let k=0;k<tones.length;k++){
    const a=low+bounds[k]*(high-low)+.021,z=low+bounds[k+1]*(high-low)-.021;
    band(a,z,.139,2.64,3.436,tones[k]);
    ledge(a,z,.03,.141,3.435,3.483,k%2===0?0x898b83:0x818178);
    band(a,z,.109,2.598,2.643,0x635f57);
    const n=Math.max(2,Math.round((z-a)/1.423)),w=(z-a)/n;
    for(let j=0;j<n;j++){
      const l=a+j*w+.041,r=a+(j+1)*w-.048;
      band(l,r,.052,.208,2.561,sub[(k+j)%sub.length]);
      band(l,r,.077,2.049,2.091,0x82867e);
      band(l-.023,l+.023,.101,.163,2.579,0x9a9c92);
    }
    band(z-.058,z+.02,.091,.162,2.596,west?0xa8a396:0xa19d91);
  }
  return true;
}

function truncatedRound(b,x,y,r,h0,h1,c){
  const q=Array.from({length:10},(_,i)=>[x+r*Math.cos(i*Math.PI/5),y+r*Math.sin(i*Math.PI/5)]);
  b.polygon(q,h1,c,h0);
}

export function leanAnNorthGapVerge(b,cx,outer){
  for(const [side,s] of [['west',-1],['east',1]]){
    const [a,z]=LEANAN_NORTH_GAP.aprons[side],p=(y,d)=>[cx(y)+s*(outer(y)+d),y];
    function pave(l,r,d,e,h,c,base=null){b.polygon([p(l,d),p(r,d),p(r,e),p(l,e)],h,c,base);}
    const w=s<0?2.97:2.72;
    pave(a,z,.143,w,.102,s<0?0x888b84:0x9a9b94,-.079);
    const steps=Math.ceil((z-a)/1.07);
    for(let i=0;i<steps;i++){
      const l=a+i*1.07+.012,r=Math.min(z-.013,l+1.045);
      if(l>=r)continue;
      for(let k=0;k<3;k++){
        const q=.17+k*(w-.18)/3,e=q+(w-.18)/3-.027;
        pave(l,r,q,e,.111,(i+k)%2?(s<0?0x898c85:0xa3a39b):(s<0?0x91948b:0x9b9e94));
      }
    }
    for(const y of (s<0?[1237.01,1242.32,1247.8]:[1234.14,1237.42,1244.56])){
      const [x]=p(y,.425);
      truncatedRound(b,x,y,.147,.107,.532,0x969b91);
      truncatedRound(b,x,y,.149,.432,.472,0x9e675f);
      truncatedRound(b,x,y,.127,.532,.565,0xb8bcb1);
    }
    // One illustrative tree/planter each side: avoids the existing avenue
    // tree chainages, not a survey of specimen locations or exact spacing.
    const yy=s<0?1244.9:1240.68,scale=s<0?1.07:.98,seed=s<0?109:198;
    const [xx]=p(yy,1.329);
    b.tree(xx,yy,scale,seed);
    b.box(xx,yy,.151,1.235,1.269,.089,0x767b73,.082);
    b.box(xx,yy,.192,1.063,1.099,.023,0xa19b88,.082);
    b.box(xx,yy,.509,.321*scale+.013,.34*scale+.014,.794,0xd0d2c4,seed);
    // East photo does not establish a parking-stop row: only put it west.
    if(s<0)for(const y of [1237.61,1240.52,1247.03,1248.87]){
      const [x]=p(y,2.59);
      b.box(x,y,.151,.156,.881,.08,0x6b6755,.082);
      for(const f of [-.288,.282])b.box(x,y+f,.19,.160,.166,.028,0xad9653,.082);
    }
  }
}
