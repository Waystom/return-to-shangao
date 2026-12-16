import {makeRenminNorthBackdropPass27} from './exterior-renmin-north-front.mjs';
import {RENMIN_SOUTH_VERGE,paintRenminSouthVerge} from './exterior-renmin-south-verge.mjs';
import * as T from 'three';

// © OpenStreetMap contributors, ODbL 1.0 · https://www.openstreetmap.org/copyright
// Project XY from tools/district08.py, +Y = -Three.Z.  Dimensions of street furniture,
// railings, lamps, lane marks, masonry and vegetation are illustrative, not a survey.
// Bridge-north details are modelled from the December 2022 visual reference.
// No street imagery or third-party textures are distributed. OSM edit dates
// are not photo dates, and the available image does not date the 2025 finishes.
export const westEvidence = {
  road: [1271632194,1271632196,1349173915,1349173921,207616494,207625282],
  junction: [1280828532,1349173920],
  river: [1271632184,209268013],
  pitch: 1301943861,
  facades: [1301943860,1301941124],
  bridgeNorth:{
    date:'2022-12',
    view:'https://map.baidu.com/poi/%E5%98%89%E5%96%84%E9%AB%98%E7%BA%A7%E4%B8%AD%E5%AD%A6-%E5%8C%97%E9%97%A8/@13463529.801602852,3589422.7268335,19z#panoid=0902450012221221140325961AI&panotype=street&heading=358.71&pitch=-1.95',
    seen:'浅石栏、方柱平帽、每跨同排双横长孔、扶手下窄缝、暗色铭牌、四只横板白花箱、灰铺装；车道中另有蓝白护栏。',
    limits:'未量尺。栏跨数、牌文、花箱具体落点及 2025 延续性未证实；南栏和水岸保持原估建。'
  },
  avenueSouth:RENMIN_SOUTH_VERGE,
  sportsSouth:{groundDate:'2022-12',groundViews:['0902450012221221140335792AI','0902450012221221140334261AI'],
    buildingViews:['0902450012221221140331651AI','0902450012221221140333214AI'],photo:'https://tidenews.com.cn/news.html?id=3107117',published:'2025-04-23',way:1301943860,
    limits:'铺装与树池参考 2022 街景；南题字墙、低附房形制参考 2025 报道；尺寸、精确位置、店名与内场均未核。'},
  retailCorner:{way:1301941124,date:'2022-12',earlier:'2020-03',
    views:['0902450012221221163349041AI','0902450012221221115217846AI','0902450012221221115220347AI','0902450012200325165724930HC'],
    limits:'折角立面、上部退台有 2020 与 2022 年影像互证。底层淡黄横带见于 2022；具体尺寸、商户、室内及 2025 年状态未核。'},
  uncertainty: '道路、跨河段和楼体轮廓参考 OSM；北桥栏与南街边铺地参考 2022 年影像。体育中心南前场和附房有 2025 年报道照片，尺寸与退线均是估建。南桥栏、球场内景和围网未核实。蓝色指路牌只作游戏导航。'
};
const seam=-124, exitY=-150, bridgeW=-143.3, bridgeE=-94.55;
// The last mapped, modelled frontage ends at the southwest corner of
// 1301941124. Farther west the street is just a backdrop, not a verified path.
const frontageEnd=-342.3;
const seamY=-117+.23*seam;
const northAxis=y=>-295.1-(y+165.7)*15.6/220.5;
const lerp=(a,b,u)=>a+(b-a)*u;
const retail=[[-349.2,-132.9],[-311.1,-126.7],[-308.8,-138.5],[-308.9,-143.3],
    [-310.9,-147.2],[-313,-149.9],[-317.4,-153.5],[-325.4,-157.8],[frontageEnd,-162]];
// This corner belongs to B, but its east-facing return projects onto C's
// west sidewalk. Share the actual edge instead of a second guessed footprint.
export function westFrontageX(y) {
  if(y< -150||y>retail[1][1])return -Infinity;
  for(let i=1;i<retail.length-1;i++){
    const [x0,y0]=retail[i],[x1,y1]=retail[i+1];
    if(y>=y1)return lerp(x0,x1,(y-y0)/(y1-y0));
  }
  return -Infinity;
}
const smooth=t=>t*t*(3-2*t);
export function westRoadY(x) {
  // The existing campus is a local reconstruction, not a georeferenced survey. Retain
  // its gate offset across the bridge. Ease it out before the two T-junction nodes.
  if(x>=bridgeW) return seamY+.23*(x-seam);
  if(x<=-295.1) return -175.51+.227*(x+295.1);
  const f=(bridgeW-x)/(bridgeW+295.1);
  const alignment=seamY+.23*(bridgeW-seam)+140.75;
  return lerp(-140.75,-175.51,f)+alignment*(1-smooth(f));
}
const at=(x,s)=>[x,westRoadY(x)+s];
// The old world painted a generic forest through the separately modelled
// public carriageway and sidewalks here. Hide only those legacy meshes in
// exterior mode; both the campus rendition and new planted street edges stay.
export function westSuppressLegacyVegetation(x,y){
 return x>=-295.10&&x< -175&&Math.abs(y-westRoadY(x))<23.20;
}

export const westRoute=[-124,-143.3,-166,-193,-222,-250,-271,-279,-282].map(x=>at(x,19.5));
westRoute.push([-283.7,-152.7],[-284.5,-151.65],[-284.5,exitY]);
export const westWaypoints=westRoute;
export function westPositionAllowed(x,y) {
  if(!Number.isFinite(x)||!Number.isFinite(y)||x>seam+.2||x<frontageEnd) return false;
  const s=y-westRoadY(x);
  if(s< -16.9 && s> -22.45) return true;
  const e=x-northAxis(y);
  // West sidewalk: continue south from the first crossing in section C,
  // round the corner and reach the mapped frontage. No shortcut across traffic.
  if(e<=-8.35) return s>16.9&&(s<22.45||(e> -13.5&&y<=exitY+.25));
  if(e<8.35) return false;
  if(y>=-154.75 && y<=exitY+.25 && e<13.5) return true;
  return s>16.9 && s<22.45;
}
export function westLocation(x,y) {
  if(x>=bridgeW && x<=bridgeE) return '人民大道 · 砖桥港桥面';
  if(y<westRoadY(x)) return '人民大道 · 南侧步道';
  if(x< -311) return '人民大道 · 施家南路口西侧';
  if(x< -271) return '人民大道 · 施家南路口';
  if(x< -219) return '人民大道 · 篮球场旁';
  return '人民大道 · 体育中心南侧';
}

const palette={
  asphalt:0x414548, flag:0xbab1a0, curb:0xa29e90, joint:0xa39d91, white:0xe3dfd0,
  leaf:0x506a39, shade:0x40592e, silver:0xa2aba6, bark:0x655148, iron:0x485958,
  coping:0xc8c4b7, parapet:0xa5a69d, steel:0x667677, dark:0x31403f
};
const mix2=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];
const along=(x)=>Math.atan2(westRoadY(x+.25)-westRoadY(x-.25),.5);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);

// Re-use this real extruded panel across the ordinary bays. Rounded corners
// are through-holes, not dark rectangles painted onto a solid block.
function stoneSlots(){
  const panel=new T.Shape();
  panel.moveTo(-.5,-.5);panel.lineTo(.5,-.5);panel.lineTo(.5,.5);panel.lineTo(-.5,.5);panel.closePath();
  for(const centre of [-.221,.221]){
    const l=centre-.157,r=centre+.157,b=-.159,t=.151,ux=.035,vy=.109;
    const hole=new T.Path();
    hole.moveTo(l+ux,b);hole.quadraticCurveTo(l,b,l,b+vy);
    hole.lineTo(l,t-vy);hole.quadraticCurveTo(l,t,l+ux,t);
    hole.lineTo(r-ux,t);hole.quadraticCurveTo(r,t,r,t-vy);
    hole.lineTo(r,b+vy);hole.quadraticCurveTo(r,b,r-ux,b);hole.closePath();
    panel.holes.push(hole);
  }
  const spacer=new T.Shape();
  spacer.absellipse(0,.554,.025,.090,0,2*Math.PI,false);
  return new T.ExtrudeGeometry([panel,spacer],{depth:1,bevelEnabled:false,curveSegments:4}).translate(0,0,-.5);
}

// Use two instance batches and one opaque triangle mesh, not one draw call per paver.
export function makeWest(scene,{includeBuildings=true,finish,veget=[]}={}) {
  const group=new T.Group();
  group.name='人民大道 · 砖桥港至施家南路';
  const C=palette;
  const vertices=[], colors=[], boxes=[], crowns=[], paving=[], paverStyle=[], asphalt=[], nativeTrees=[], slotted=[];
  const canopy=veget.find(v=>v.name==='香樟')?.meshes?.[1];
  let seed=137;
  const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  function box(p,h,w,d,height,color,rotation=0) {
    boxes.push([p,h,w,d,height,color,rotation]);
  }
  function beam(a,b,h,d,height,c) {
    box(mix2(a,b,.5),h,dist(a,b),d,height,c,angle(a,b));
  }
  function surface(points,h,color,style=0) {
    const target=color===C.flag?paving:color===C.asphalt?asphalt:vertices;
    const {r,g,b}=new T.Color(color);
    for(let i=1;i+1<points.length;i++) {
      const a=points[0],q=points[i],k=points[i+1];
      const wind=(q[0]-a[0])*(k[1]-a[1])-(k[0]-a[0])*(q[1]-a[1]);
      if(Math.abs(wind)<1e-8)continue;
      for(const p of wind>0?[a,q,k]:[a,k,q]) {
        target.push(p[0],h,-p[1]); if(target===vertices) colors.push(r,g,b);
        if(target===paving)paverStyle.push(style);
      }
    }
  }
  function ribbon(l,r,s0,s1,h,c,style=0) {
    for(let x=l;x<r;x+=3) {
      const u=Math.min(x+3,r);
      surface([at(x,s0),at(u,s0),at(u,s1),at(x,s1)],h,c,style);
    }
  }
  function section(l,r,s,d,h,height,c) {
    for(let x=l;x<r;x+=4) beam(at(x,s),at(Math.min(x+4,r),s),h,d,height,c);
  }
  function polyline(points,h,d,height,c) {
    for(let i=1;i<points.length;i++)beam(points[i-1],points[i],h,d,height,c);
  }
  function tree(p,scale=1) {
    if(canopy) {
      // Advance the same sequence, whether the campus asset has loaded or not.
      for(let i=0;i<12;i++)rand();
      nativeTrees.push([p,0,1.04*scale,1.04*scale,1.22*scale,0xffffff,p[0]*1.87]);
      return;
    }
    const [x,y]=p, height=(3.7+rand()*.95)*scale;
    box(p,height/2,.34*scale,.36*scale,height,C.bark,rand()*2);
    for(let j=0;j<4;j++) {
      const t=2.0944*j+rand()*.33,rad=(j===3?.1:1.44)*scale;
      const u=(1.78+rand()*.68)*scale;
      crowns.push([[x+Math.cos(t)*rad,y+Math.sin(t)*rad],
        height+scale*(j===3?1.94:.28+rand()*.63),
        u,u*.93,u*(j===3?1.08:.95),[0x486331,0x627f46,0x577239,0x749147][j],t]);
    }
  }
  function lamp(x,side) {
    const base=at(x,side*23.84);
    const top=[x+.71*side,base[1]-3*side];
    box(base,.34,.38,.38,.68,C.steel);
    box(base,4.2,.15,.15,8.4,C.silver);
    beam(base,top,8.25,.13,.13,C.silver);
    box(top,8.19,.57,1.05,.19,C.steel,along(x));
    box(top,8.09,.48,.97,.055,0xe8dfba,along(x));
  }

  // Flat verge only. Keep this below the adjacent commerce tile, the river and
  // paved ribbons. No overdraw on the campus side or geometry above the walkway.
  surface([[-530,-422],[-94.5,-422],[-94.5,-48],[-530,-48]],-.073,0x83936a);
  // The two mapped bridge ways end at x=-143.3 and x=-94.55. The deck on the
  // eastern half belongs to the adjoining gate module; these rails cross the seam.
  const bankX=(y,k)=>k===0
    ?(y> -156.1?-126.2-.029*(y+156.1):-126.2-.0096*(y+156.1))
    :-112.7-.00629*(y+49.8);
  const riverside=(y,k)=>[bankX(y,k),y];
  // Cut each bank at its own meeting with the outer edge of the oblique
  // bridge. The old common y=-122 cutoff projected the eastern coping into
  // the existing north walkway, even with the pavement collision unchanged.
  function bankEdge(k,s){
    let y=westRoadY(bankX(seamY,k))+s;
    for(let i=0;i<4;i++)y=westRoadY(bankX(y,k))+s;
    return y;
  }
  for(const [l,r] of [[-331,-156.1],[-156.1,-53]]) {
    surface([riverside(l,0),riverside(l,1),riverside(r,1),riverside(r,0)],-.028,0x628886);
    for(const k of [0,1]) {
      for(const [a,b] of [[l,Math.min(bankEdge(k,-23.48),r)],[Math.max(bankEdge(k,23.48),l),r]]) {
        if(b<=a)continue;
        beam(riverside(a,k),riverside(b,k),.045,.54,.37,C.parapet);
        beam(riverside(a,k),riverside(b,k),.25,.74,.09,C.coping);
      }
    }
  }
  for(let i=0;i<132;i++) {
    const y=-310+rand()*253,x=bankX(y,0)+1.6+rand()*9;
    if(y< -169||y> -120) box([x,y],-.024,1.1+rand()*1.9,.05,.005,i%3?0x779792:0x537b78,-.1+rand()*.18);
  }
  // North parapet from the historical photograph, mounted outside the
  // unchanged curb/navigation envelope. Do not make a second school fence.
  const stone=0xc7c6bc, coping=0xd9d8ce, lower=0xb2b2a9;
  const rail=x=>at(x,23.08);
  const piers=15;
  const point=i=>rail(lerp(bridgeW,bridgeE,i/piers));
  const pierWidth=i=>i===0||i===piers?.62:.38;
  beam(rail(bridgeW),rail(bridgeE),.205,.459,.19,lower);
  beam(rail(bridgeW),rail(bridgeE),.312,.38,.085,stone);
  beam(rail(bridgeW),rail(bridgeE),1.170,.374,.109,coping);
  for(let i=0;i<=piers;i++){
    const p=point(i),w=pierWidth(i);
    box(p,.689,w,.40,1.158,stone,along(p[0]));
    box(p,1.275,w+.093,.501,.091,coping,along(p[0]));
    box(p,.236,w+.067,.457,.076,lower,along(p[0]));
    if(i===piers)continue;
    const q=point(i+1),d=dist(p,q),c=mix2(p,q,.5+(w-pierWidth(i+1))/(4*d));
    const span=d-(w+pierWidth(i+1))*.5;
    if(i===8){
      // The dark stone plaque replaces one panel between the same piers.
      // Preserve the stone rim and upper slot; don't render illegible text.
      box(c,.728,span+.016,.284,.656,stone,angle(p,q));
      const r=at(c[0],22.919);
      box(r,.729,span-.257,.047,.494,0x484b47,angle(p,q));
      box(c,1.067,.118,.234,.151,stone,angle(p,q));
    }else{
      slotted.push([c,.728,span+.016,.284,.656,i%4===1?0xc1c2ba:stone,angle(p,q)]);
    }
  }

  // Four low whiteboard planters match the photographed group in form only.
  // The open path is still s<22.45; even with the slant of the road all
  // planter faces are out of bounds, never intersecting a walking player.
  for(const [x,w] of [[-129.5,1.96],[-122,1.13],[-117,1.76],[-109.5,1.86]]){
    const rot=along(x),dir=[Math.cos(rot),Math.sin(rot)],target=at(x,22.773);
    function local(u,n){
      return [target[0]+u*dir[0]-n*dir[1],target[1]+u*dir[1]+n*dir[0]];
    }
    for(const a of [-1,1]){
      for(const n of [-.138,.138])box(local(a*(w/2-.065),n),.181,.066,.07,.143,0xcbc9be,rot);
      for(let j=0;j<4;j++)box(local(0,a*.169),.263+j*.051,w,.032,.043,j===2?0xdedbd2:0xe7e5dd,rot);
      box(local(a*(w/2-.026),0),.346,.047,.37,.226,0xe6e4db,rot);
    }
    box(target,.411,w-.085,.281,.047,0x625951,rot);
    for(let j=0;j<Math.floor(w/.23);j++){
      const u=(j-(Math.floor(w/.23)-1)*.5)*.212,n=Math.sin(j*4.8+x)*.062;
      crowns.push([local(u,n),.444,.10+Math.cos(j*3.1)*.025,.061,.052,j%2?0x8b8251:0x6e7449,rot]);
    }
  }
  // Large, slightly varied slabs meet both existing bridge-deck edges.
  // A thin grout backing and sub-centimetre trim avoid a height discontinuity.
  ribbon(bridgeW,bridgeE,16.4,23.19,.111,0x9ca09a);
  const slabs=[0xb4b4aa,0xbdbdb4,0xb5b6ad,0xbabbb3,0xb2b3a9,0xbbbbb1];
  for(let row=0;row<10;row++){
    const s=16.4+row*.679;
    for(let x=bridgeW-(row%2===1?.417:0),col=0;x<bridgeE;x+=.834,col++){
      const a=Math.max(x,bridgeW)+.004,b=Math.min(x+.834,bridgeE)-.004;
      if(b>a)surface([at(a,s+.004),at(b,s+.004),at(b,s+.675),at(a,s+.675)],.114,slabs[(row*11+col*37)%slabs.length]);
    }
  }
  // The yellow paint is only intermittent at the road edge. An inset
  // utility grate stays flush rather than becoming a prop to trip on.
  for(const [a,b] of [[-141.4,-138.2],[-128.7,-126.8],[-113.9,-112.4],[-99.15,-97.1]])
    beam(at(a,16.529),at(b,16.529),.132,.229,.008,0xc7a454);
  box(at(-131.39,21.54),.115,.742,.654,.004,0x878b84,along(-131.39));
  for(let j=0;j<7;j++)box(at(-131.66+j*.091,21.54),.118,.040,.568,.004,0xb0b0a6,along(-131.39));

  // The opposite bank was not verified in this view; keep the existing
  // approximate south bridge railing rather than mirror the historic detail.
  {
    const rail=x=>at(x,-23);
    const piers=15;
    const point=i=>rail(lerp(bridgeW,bridgeE,i/piers));
    beam(rail(bridgeW),rail(bridgeE),.08,.49,.48,C.parapet);
    beam(rail(bridgeW),rail(bridgeE),1.21,.23,.15,C.coping);
    for(let i=0;i<=piers;i++) {
      const p=point(i),w=(i===0||i===piers)?.62:.38;
      box(p,.735,w,.4,1.17,C.parapet,along(p[0]));
      box(p,1.344,w+.076,.48,.102,C.coping,along(p[0]));
      if(i===piers)continue;
      beam(p,point(i+1),.49,.074,.067,C.iron);
      for(let j=1;j<=9;j++)box(point(i+j/10),.8,.05,.06,.70,C.iron,along(p[0]));
    }
  }

  // A single style sample: a photographed white cycle symbol, not a new path.
  {
    const x=-247.8,s=17.77,yaw=along(x),[px,py]=at(x,s),c=Math.cos(yaw),sn=Math.sin(yaw);
    const P=(u,v)=>[px-c*u+sn*v,py-sn*u-c*v];
    function line(a,b){
      const d=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[1]-a[1])*.018/d,v=(a[0]-b[0])*.018/d;
      surface([P(a[0]-u,a[1]-v),P(b[0]-u,b[1]-v),P(b[0]+u,b[1]+v),P(a[0]+u,a[1]+v)],.112,0xe1ded0);
    }
    for(const u of [-.39,.39])for(let i=0;i<16;i++){
      const r=j=>[u+.225*Math.cos(j*Math.PI/8),.225*Math.sin(j*Math.PI/8)];line(r(i),r(i+1));
    }
    for(const [a,b] of [[[-.39,0],[-.19,.28]],[[-.19,.28],[.071,0]],[[.071,0],[-.39,0]],[[-.19,.28],[.26,.26]],[[.071,0],[.26,.26]],[[.26,.26],[.39,0]],[[.26,.26],[.21,.385]],[[.21,.385],[.34,.385]],[[-.275,.28],[-.12,.28]]])line(a,b);
    surface([P(1.08,-.04),P(1.54,-.04),P(1.54,.04),P(1.08,.04)],.112,0xe1ded0);
    surface([P(1.54,-.108),P(1.73,0),P(1.54,.108)],.112,0xe1ded0);
  }
  // Through road and sidewalks; the branch road only extends to the north.
  const westEnd=-409, nearCurb=-287.73, farCurb=-303.08;
  const outerCorner=northAxis(exitY)-13.8;
  for(const side of [-1,1])ribbon(westEnd,seam,0,16.4*side,.01,C.asphalt);
  for(const [l,r] of [[westEnd,-308],[-282,bridgeW]]) {
    section(l,r,0,2.93,.067,.146,C.curb);
    section(l,r,0,2.48,.39,.50,C.shade);
    const oldEnd=r===bridgeW?seam:r;
    for(let x=l+.8;x<oldEnd-.6;x+=1.45) {
      const h=.27+rand()*.09,c=rand()>.5?0x61753a:0x4f692f;
      if(x<r-.6)crowns.push([at(x,0),.60,.93,1.23,h,c,along(x)]);
    }
  }
  // The roadway divider is an independent blue-white traffic rail on the
  // median, not another layer across the pavement. Its local reconstruction
  // stops at the deck seam, independent of A's street assembly.
  section(bridgeW,seam,0,2.93,.067,.146,C.curb);
  const trafficBlue=0x457ca3, trafficWhite=0xe2e4e2;
  {
    const s=0;
    for(const h of [.39,.857])beam(at(bridgeW,s),at(seam,s),h,.057,.065,trafficWhite);
    const n=Math.ceil((seam-bridgeW)/2.013);
    for(let i=0;i<=n;i++){
      const p=at(lerp(bridgeW,seam,i/n),s);
      box(p,.498,.082,.076,.749,trafficBlue,along(p[0]));
      box(p,.879,.112,.1,.104,trafficWhite,along(p[0]));
      if(i===n)continue;
      for(let j=1;j<9;j++){
        const q=at(lerp(bridgeW,seam,(i+j/9)/n),s);
        box(q,.622,.027,.034,.451,j%4===0?trafficBlue:trafficWhite,along(q[0]));
      }
    }
  }
  for(const side of [-1,1]) {
    for(let x=-127.325;x>=westEnd;x-=5.7) {
      if(x< -281&&x> -308)continue;
      for(const s of [5.18,8.78,12.38])box(at(x,side*s),.0165,2.82,.108,.011,C.white,along(x));
    }
    const runs=side===1?[[westEnd,farCurb],[nearCurb,seam]]:[[westEnd,seam]];
    for(const [l,r] of runs) {
      if(side===1&&l===nearCurb){
        const a=-286.7,b=bridgeW;
        ribbon(l,a,16.4,23.2,.11,C.flag);
        ribbon(a,b,16.4,18.88,.11,C.flag,1);
        ribbon(a,b,18.88,23.2,.11,C.flag,2);
        ribbon(b,r,16.4,23.2,.11,C.flag);
      }else ribbon(l,r,16.4*side,23.2*side,.11,C.flag);
      section(l,r,16.53*side,.25,.062,.136,C.curb);
      section(l,r,15.93*side,.115,.016,.014,C.white);
      // Do not leave the old outer kerb across the west-side corner opening.
      if(r<=farCurb||side===-1) section(l,side===1?outerCorner:r,23.10*side,.18,.055,.14,C.curb);
      for(let x=l+6;x<r-2;x+=19) {
        box(at(x,16.18*side),.019,.80,.31,.017,C.dark,along(x));
        for(let q=-3;q<=3;q++)box(at(x+q*.1,16.18*side),.031,.045,.30,.01,C.steel,along(x));
      }
    }
  }

  paintRenminSouthVerge(surface,at);

  // At the side-road seam match the adjoining 16 m apron and two 5.8 m walks.
  const northEdge=(offset,y)=>[northAxis(y)+offset,y];
  const turnInner=at(nearCurb,16.4),turnOuter=at(-284.56,23.2);
  const farInner=at(farCurb,16.4),farOuter=at(outerCorner,23.2);
  surface([farInner,turnInner,northEdge(8,exitY),northEdge(-8,exitY)],.009,C.asphalt);
  surface([turnInner,turnOuter,northEdge(13.8,exitY),northEdge(8,exitY)],.103,C.flag);
  surface([farOuter,farInner,northEdge(-8,exitY),northEdge(-13.8,exitY)],.103,C.flag);
  for(const [p,k] of [[farInner,-1],[turnInner,1]]) {
    beam(p,northEdge(8*k,exitY),.063,.22,.134,C.curb);
  }
  // Guide stripe at the turning bay; no undocumented crossing across Renmin Avenue.
  beam(northEdge(0,-159),northEdge(0,exitY),.02,.13,.018,0xd1b46a);
  for(let x=-152;x> -273;x-=29.3)lamp(x,1);
  for(let x=-148;x> -399;x-=34)lamp(x,-1);

  // Tactile paving and a wayfinding plate are navigation aids, not recovered
  // 2025 street furniture. Continue the scuffed ochre strip on the eastern walk.
  const ochre=0xcaa65f;
  // Mitered edges share the same points at turns, unlike a chain of boxes
  // that leaves triangular openings between successive strips.
  function guidance(points) {
    const normals=points.slice(1).map((p,i)=>{
      const a=angle(points[i],p);return [-Math.sin(a),Math.cos(a)];
    });
    const offsets=points.map(([x,y],i)=>{
      const a=normals[i-1]||normals[0],b=normals[i]||normals.at(-1);
      const d=1+a[0]*b[0]+a[1]*b[1];
      return t=>[x+t*(a[0]+b[0])/d,y+t*(a[1]+b[1])/d];
    });
    for(let i=1;i<offsets.length;i++){
      const a=offsets[i-1],b=offsets[i];
      surface([a(-.175),b(-.175),b(.175),a(.175)],.116,ochre);
      for(const t of [-.102,0,.102]){
        surface([a(t-.019),b(t-.019),b(t+.019),a(t+.019)],.12,0xe2bf73);
      }
    }
  }
  const stripe=[at(-144,19.55)];
  for(let x=-148;x>=-280;x-=4)stripe.push(at(x,19.55));
  stripe.push(at(-282,19.55),[-283.6,-153.10],[-284.47,-152.47],[-284.65,-151.60],northEdge(11.555,exitY));
  guidance(stripe);
  for(const p of [stripe[0],stripe.at(-3)])box(p,.119,.57,.56,.009,ochre,.21);
  // Continue C's ochre strip onto the far walk. Its bend corresponds to the
  // actual passable apron, not an invented diagonal crossing of the junction.
  const farStripe=[northEdge(-11.555,exitY),northEdge(-11.555,-156.5),
    [-307.5,-157.9],at(-309,19.55),at(frontageEnd,19.55)];
  guidance(farStripe);
  for(const p of [farStripe[2],farStripe.at(-1)])box(p,.119,.57,.56,.009,ochre,.21);
  const post=[-280.4,-147.4],signAngle=1.49;
  box(post,1.25,.119,.119,2.51,C.steel);
  box(post,.21,.29,.29,.42,C.steel);
  box(post,2.92,2.98,.095,.85,0x305867,signAngle);
  if(typeof document!=='undefined') {
    const c=document.createElement('canvas');c.width=768;c.height=216;
    const g=c.getContext('2d');g.fillStyle='#1c5a77';g.fillRect(0,0,768,216);
    g.strokeStyle='#f2f0e5';g.lineWidth=7;g.strokeRect(7,7,754,202);g.fillStyle='#f8f8ed';
    g.textAlign='left';g.font='bold 112px "Noto Sans CJK SC",sans-serif';g.fillText('施家南路',45,132);
    g.font='bold 36px sans-serif';g.fillText('SHIJIA NANLU',54,183);
    g.beginPath();g.lineWidth=18;g.moveTo(553,108);g.lineTo(707,108);g.moveTo(647,48);g.lineTo(707,108);g.lineTo(647,168);g.stroke();
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const plate=new T.Mesh(new T.PlaneGeometry(2.94,.827),new T.MeshBasicMaterial({map:texture}));
    plate.position.set(post[0]+.055,2.92,-post[1]+.005);plate.rotation.y=signAngle;
    group.add(plate);
  }
  // Mapped outdoor court, OSM 1301943861 (2024-07 edit). The surface, backboards,
  // fence and paint are inferred, not a claim about the exact 2025 court markings.
  const court=[[-264,-86.8],[-227.9,-82.9],[-224.6,-113.3],[-260.7,-117.3]];
  surface(court,.025,0x54756a);
  const uv=(u,v)=>mix2(mix2(court[3],court[2],u),mix2(court[0],court[1],u),v);
  for(let k=0;k<2;k++) {
    const x=.25+k*.5;
    const q=(u,v)=>uv(x+u/36.3,.5+v/30.6);
    surface([q(-7.5,-14),q(7.5,-14),q(7.5,14),q(-7.5,14)],.04,0x956451);
    polyline([q(-7.5,-14),q(7.5,-14),q(7.5,14),q(-7.5,14),q(-7.5,-14)],.049,.08,.013,C.white);
    beam(q(-7.5,0),q(7.5,0),.049,.08,.013,C.white);
    for(const side of [-1,1]) {
      const p=q(0,14.65*side),b=q(0,12.9*side);
      box(p,1.71,.22,.22,3.42,C.iron);
      beam(p,b,3.27,.15,.16,C.iron);
      box(b,3.49,1.86,.085,1.08,0xdee1d6,.11);
      const loop=Array.from({length:13},(_,i)=>q(Math.sin(i*Math.PI/6)*.23,12.57*side+Math.cos(i*Math.PI/6)*.23));
      polyline(loop,3.09,.05,.05,0xc76437);
      polyline([q(-2.45,14*side),q(-2.45,8.2*side),q(2.45,8.2*side),q(2.45,14*side)],.049,.08,.013,C.white);
    }
  }
  for(let i=0;i<=14;i++)box(uv(i/14,0),1.87,.082,.082,3.74,C.iron);
  for(const h of [.13,1.88,3.73])beam(court[3],court[2],h,.076,.078,C.iron);

  // Low, weathered edging and planting on the public sports frontage.
  for(const [l,r] of [[-276,-223.4],[-201.6,-145]]){
    section(l,r,24.24,1.40,.178,.128,0x858677);
    for(let x=l,i=0;x<r-.36;i++){
      const q=Math.min(r,x+1.13+(i%3)*.19),d=i%6;
      beam(at(x+.012,23.56),at(q-.012,23.56),.238,.46,.253,[0x8c8d81,0xa0a295,0x96978b,0xa6a597,0x969485,0x999a8d][d]);
      for(let j=0;j<3;j++){
        const f=(j+.33)/3,p=lerp(x,q,f),s=23.94+(.51+.24*Math.cos(i*2.17+j))*f;
        crowns.push([at(p,s),.319,.46+.08*j,.38,.092+.029*d,[0x5e663f,0x64714b,0x667845,0x53623a,0x788057,0x67704b][(i+j)%6],along(p)]);
      }
      x=q;
    }
  }
  for(let x=-149;x> -277;x-=9.4+rand()*4){
    if(x< -208&&x> -218)continue;
    const oldS=26+rand()*1.5,scale=.85+rand()*.3,onPlaza=x>-223.35&&x<-201.65;
    const yaw=along(x),grip=at(x,onPlaza?oldS+10.4:23.95),[p,q]=grip,c=Math.cos(yaw),sn=Math.sin(yaw);
    if(!onPlaza){
      box(grip,.092,1.18,1.18,.035,0x5a5142,yaw);
      for(const [u,v,w,d] of [[.62,0,.135,1.38],[-.62,0,.135,1.38],[0,.62,1.24,.135],[0,-.62,1.24,.135]])
        box([p+c*u-sn*v,q+sn*u+c*v],.127,w,d,.037,0xadac9e,yaw);
    }
    tree(grip,scale);
  }
  // South approach on Renmin Avenue, distinct from the modeled north court.
  // Five visible stones and the 2025 published title wall; an exterior view only.
  {
    const cx=-209.5,yaw=along(cx),origin=at(cx,33.1),c=Math.cos(yaw),sn=Math.sin(yaw);
    const p=(u,v)=>[origin[0]+c*u-sn*v,origin[1]+sn*u+c*v];
    const arc=r=>Array.from({length:27},(_,i)=>{const a=i*Math.PI/26;return p(9.2*r*Math.cos(a),-6.7*r*Math.sin(a));});
    surface(arc(1),.145,0xb6b7b0);
    for(let i=1;i<5;i++){
      const path=arc(i*.195);
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j],d=dist(a,b);
        if(d<1e-6)continue;
        const x=(b[1]-a[1])*.011/d,y=(a[0]-b[0])*.011/d;
        surface([[a[0]-x,a[1]-y],[b[0]-x,b[1]-y],[b[0]+x,b[1]+y],[a[0]+x,a[1]+y]],.147,0x92988d);
      }
    }
    for(const u of [-7.25,-3.55,0,3.55,7.25]){
      const v=-6.28*Math.sqrt(1-(u/9.2)**2);
      crowns.push([p(u,v),.43,.275,.275,.275,0xc7c9c1,yaw]);
    }
    // Renmin Avenue, looking north: the April 2025 report shows a flat
    // freestanding stone slab. The tall pillar across the drive is separate.
    // Fit the aligned joints inside the old width and overall height envelope.
    const wallWidth=12.8,wallHeight=2.66,base=.14,cols=15,rows=4;
    const tileWidth=wallWidth/cols,tileHeight=wallHeight/rows;
    box(origin,base+wallHeight/2,wallWidth,.62,wallHeight,0x707b81,yaw);
    const granite=[0xb8c1c7,0xb2bdc3,0xb6bfc6,0xb7c0c4,0xb3bfc6];
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const u=(i+.5)*tileWidth-wallWidth/2;
      box(p(u,-.323),base+(j+.5)*tileHeight,tileWidth-.016,.035,tileHeight-.016,granite[(i*2+j)%5],yaw);
    }
    box(p(0,-.92),.267,12.56,.78,.246,0x96988c,yaw);
    box(p(0,-.92),.392,12.35,.55,.038,0x696d56,yaw);
    for(let i=0;i<32;i++)crowns.push([p((i-15.5)*.379,-.92+.103*Math.sin(i*7)),.452,.30,.173,.075,i%3?0x67754f:0x7e8459,yaw]);
    if(typeof document!=='undefined'){
      const cv=document.createElement('canvas');cv.width=900;cv.height=126;
      const g=cv.getContext('2d');
      if(g){
        g.font='bold 104px "Noto Sans CJK SC",sans-serif';
        g.textAlign='center';g.textBaseline='middle';
        const title='嘉善县体育中心';
        g.fillStyle='#354957';g.fillText(title,452,68);
        g.fillStyle='#c5d5e1';g.fillText(title,450,63);
        const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
        const sign=new T.Mesh(new T.PlaneGeometry(9.04,1.27),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.25,depthWrite:false}));
        const [x,y]=p(0,-.35);sign.position.set(x,1.57,-y);sign.rotation.y=yaw;
        sign.name='体育中心 · 2025 报道题字墙';group.add(sign);
      }
    }
  }
  for(let x=-142;x> -405;x-=8+rand()*3) {
    tree(at(x,-25.9-rand()*1.9),.86+rand()*.3);
    if(x> -301||x< -316)tree(at(x+3,-34-rand()*7),.9+rand()*.43);
  }
  // Stop the estimated tree row before the mapped shop wall. The first two
  // trees used to grow through the window bays on the inside of the corner.
  for(let x=-347;x> -398;x-=10)tree(at(x,24.8),.93);
  for(let i=4;i<retail.length-1;i++){
    const a=retail[i],b=retail[i+1];
    surface([a,b,at(b[0],23.2),at(a[0],23.2)],.076,C.flag);
  }
  surface([retail[4],at(retail[4][0],23.2),farOuter,northEdge(-13.8,exitY)],.076,C.flag);
  for(const side of [-1,1]) {
    for(let y=-184;y> -259;y-=10.5)tree([bankX(y,side===-1?0:1)+side*3.5,y],.92);
  }
  for(let y=-105;y< -57;y+=11)tree([bankX(y,1)+4.5,y],.86);

  // These two precise footprints are also in district/-1_-1.json. Omit their shells
  // where a streaming district already supplies the massing. No store identity inferred.
  const club=[[-180.9,-67.6],[-152.4,-65.2],[-153.8,-48],[-144.4,-47.2],[-143,-63.2],
    [-134.5,-62.4],[-130.5,-109.3],[-177,-113.2]];
  function shell(points,height,c) {
    const outline=new T.Shape(points.map(p=>new T.Vector2(...p)));
    const mesh=new T.Mesh(new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:false}).rotateX(-Math.PI/2),
      new T.MeshStandardMaterial({color:c,roughness:.9}));
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  if(includeBuildings){
    shell(club,5.15,0xdbd8cb);
    const a=club[6],b=club[7],yaw=angle(a,b),len=dist(a,b);
    const atFront=(u,v)=>{const [x,y]=mix2(a,b,u);return [x-v*Math.sin(yaw),y+v*Math.cos(yaw)]};
    const footprint=(u,v)=>mix2(mix2(a,b,u),mix2(club[5],club[0],u),v);
    const cream=0xe0ddd3,charcoal=0x536066,stoneGrey=0x888f8c,pane=0x46605b;
    function face(points,color){
      const {r,g,b}=new T.Color(color);
      for(let i=1;i<points.length-1;i++)for(const [x,y,h] of [points[0],points[i],points[i+1]]){
        vertices.push(x,h,-y);colors.push(r,g,b);
      }
    }
    for(const [a,b] of [[.229,.598],[.602,.986]]){
      const u=(a+b)/2,l=footprint(a,0),r=footprint(b,0),p=footprint(u,0);
      const m=footprint(a,.90),n=footprint(b,.90),q=footprint(u,.90);
      face([[...l,5.14],[...p,7.6],[...r,5.14]],cream);
      face([[...m,5.14],[...n,5.14],[...q,7.6]],cream);
      face([[...l,5.15],[...m,5.15],[...q,7.61],[...p,7.61]],stoneGrey);
      face([[...p,7.61],[...q,7.61],[...n,5.15],[...r,5.15]],0xb3b7b2);
    }
    for(let i=0;i<13;i++){
      const u=.255+i*.0565;
      box(atFront(u,.03),2.51,2.45,.071,2.78,charcoal,yaw);
      box(atFront(u,.087),2.51,2.24,.039,2.55,pane,yaw);
      box(atFront(u+.028,.06),2.51,.064,.093,2.68,charcoal,yaw);
      box(atFront(u,.094),2.86,2.26,.062,.071,0x7e8980,yaw);
    }
    beam(atFront(.023,.11),atFront(.990,.11),4.64,.168,.31,0x525d59);
    beam(atFront(.25,.216),atFront(.555,.216),4.54,.194,.55,0x808b42);
    box(atFront(.117,.16),4.51,len*.249,1.72,.51,0xe0d9c4,yaw);
    for(let i=0;i<4;i++){
      const u=.024+i*.055;
      box(atFront(u,.158),2.45,2.33,.158,2.59,charcoal,yaw);
      box(atFront(u,.252),2.45,2.13,.055,2.36,0x3b554f,yaw);
      box(atFront(u,.286),2.86,2.17,.062,.071,0x63766c,yaw);
    }
    const ea=club[5],eb=club[6],ey=angle(ea,eb);
    for(let i=1;i<=7;i++){
      const q=mix2(ea,eb,(i+.3)/9);box([q[0]+.083,q[1]],2.72,2.60,.147,2.29,0x4d6764,ey);
    }
  }
  // OSM 1301941124 retains its original edge and navigation envelope. The
  // pale corner tiers and recessed upper level are from dated public views.
  if(includeBuildings){
    const N=retail.length;
    const normals=retail.map((a,i)=>{
      const b=retail[(i+1)%N],l=dist(a,b);
      return [(a[1]-b[1])/l,(b[0]-a[0])/l];
    });
    function corner(i,d){
      const [x,y]=retail[i],a=normals[(i+N-1)%N],b=normals[i];
      const k=d/(1+a[0]*b[0]+a[1]*b[1]);
      return [x+k*(a[0]+b[0]),y+k*(a[1]+b[1])];
    }
    const v=(i,t,d)=>mix2(corner(i,d),corner((i+1)%N,d),t);
    function rim(i,d0,d1,h,color,t0=0,t1=1){
      surface([v(i,t0,d0),v(i,t1,d0),v(i,t1,d1),v(i,t0,d1)],h,color);
    }
    const bodyPoints=[], bodyNormals=[], bodyColors=[];
    const shape=points=>new T.Shape(points.map(p=>new T.Vector2(...p)));
    function buildingPart(geometry,color){
      const {r,g,b}=new T.Color(color);
      const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal');
      for(let i=0;i<p.count;i++){
        bodyPoints.push(p.getX(i),p.getY(i),p.getZ(i));
        bodyNormals.push(n.getX(i),n.getY(i),n.getZ(i));
        bodyColors.push(r,g,b);
      }
      geometry.dispose();
    }
    buildingPart(new T.ExtrudeGeometry(shape(retail),{depth:10.46,bevelEnabled:false}).rotateX(-Math.PI/2),0xd3d5ce);
    buildingPart(new T.ExtrudeGeometry(shape(retail.map((_,i)=>corner(i,-1.04))),{depth:1.83,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,10.46,0),0x485356);
    buildingPart(new T.ShapeGeometry(shape(retail.map((_,i)=>corner(i,-1.12)))).toNonIndexed().rotateX(-Math.PI/2).translate(0,12.46,0),0x69706b);
    // These details are a fixed assembly. Bake their transforms into the
    // building mesh instead of charging the cold campus entry an instance each.
    const firstDetail=boxes.length;
    for(let i=0;i<N;i++){
      const j=(i+1)%N,len=dist(retail[i],retail[j]),yaw=angle(retail[i],retail[j]);
      for(const [d,h,thickness,c] of [[.091,.22,.18,0x8c9086],[.12,3.58,.31,0xe7d4a5],[.068,3.808,.075,0x969e97],[.095,10.37,.42,0xe3e4d9]]){
        beam(v(i,0,d),v(i,1,d),h,d*2,thickness,c);
      }
      beam(v(i,0,-1.03),v(i,1,-1.03),12.35,.135,.20,0xc3c7bd);
      const braces=Math.max(1,Math.round(len/2.6));
      for(let k=0;k<braces;k++)
        box(v(i,(k+.055)/braces,-1.017),11.39,.072,.087,1.87,0xb9beb4,yaw);
      if(i<1||i>7)continue;
      const bays=Math.max(1,Math.round(len/2.7));
      for(let k=0;k<bays;k++){
        const t=(k+.5)/bays,w=len/bays-.23;
        box(v(i,t,.063),1.83,w,.082,2.96,0x354447,yaw);
        box(v(i,t,.114),1.82,.045,.060,2.92,0x9a9f94,yaw);
        box(v(i,t,.115),2.85,w,.042,.045,0xa7aea1,yaw);
      }
      const count=Math.max(1,Math.round(len/1.30));
      for(let k=0;k<count;k++) for(const h of [5.96,8.42]){
        const t=(k+.5)/count,w=Math.min(.66,.52*len/count);
        box(v(i,t,.047),h,w+.13,.093,1.66,0xb6bdb5,yaw);
        box(v(i,t,.11),h,w,.026,1.49,0x55666a,yaw);
        box(v(i,t,.126),h-.46,w,.018,.042,0x9baba6,yaw);
      }
      if(i>=4){
        rim(i,0,.44,.205,0xa6a197,.05,.95);
        rim(i,0,.23,.335,0xbab4a7,.05,.95);
        beam(v(i,.05,.431),v(i,.95,.431),.139,.022,.130,0x9d9a90);
        beam(v(i,.05,.220),v(i,.95,.220),.27,.020,.130,0xaea899);
      }
      if(i===1)box(v(i,.31,.079),7.52,1.43,.159,6.22,0x465255,yaw);
    }

    const block=new T.BoxGeometry().toNonIndexed();
    const pp=block.getAttribute('position'),nn=block.getAttribute('normal');
    for(const [[x,y],h,w,d,height,color,rot] of boxes.splice(firstDetail)){
      const {r,g,b}=new T.Color(color),co=Math.cos(rot),si=Math.sin(rot);
      for(let i=0;i<pp.count;i++){
        const ux=pp.getX(i)*w,uz=pp.getZ(i)*d;
        bodyPoints.push(x+co*ux+si*uz,h+height*pp.getY(i),-y-si*ux+co*uz);
        const nx=nn.getX(i),nz=nn.getZ(i);
        bodyNormals.push(co*nx+si*nz,nn.getY(i),-si*nx+co*nz);
        bodyColors.push(r,g,b);
      }
    }
    block.dispose();
    const body=new T.BufferGeometry();
    body.setAttribute('position',new T.Float32BufferAttribute(bodyPoints,3));
    body.setAttribute('normal',new T.Float32BufferAttribute(bodyNormals,3));
    body.setAttribute('color',new T.Float32BufferAttribute(bodyColors,3));
    const cornerMesh=new T.Mesh(body,new T.MeshStandardMaterial({vertexColors:true,roughness:.9}));
    cornerMesh.name='Renmin Shijia folded retail corner';
    cornerMesh.castShadow=cornerMesh.receiveShadow=true;
    group.add(cornerMesh);
  }

  if(includeBuildings) group.add(makeRenminNorthBackdropPass27(T));
  // Adapt the gate's pavement/asphalt textures to curving ribbons without copying them.
  function layer(points,kind) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const defaultColor=kind==='road'?C.asphalt:C.flag;
    let material;
    if(kind && finish) {
      material=finish(kind,Math.hypot(1,.23));
      const uv=[],sz=kind==='road'?14.9:6.8;
      for(let i=0;i<points.length;i+=3) {
        const x=points[i],s=-points[i+2]-westRoadY(x);
        const shift=kind==='road'?0:Math.sign(s)*19.8;
        const style=kind==='paving'?paverStyle[i/3]:0;
        if(style)uv.push((x-seam)*(style===1?2.5:1.25),s*(style===1?.365:.260));
        else uv.push(x-seam,(s+sz/2-shift)/sz);
      }
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(!material.map)material.color.set(defaultColor);
    } else if(kind)material=new T.MeshStandardMaterial({color:defaultColor,roughness:.9});
    else {
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      material=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
    }
    if(kind==='paving'){
      const base=new T.Color(material.map?0xffffff:C.flag);
      const look=[0xffffff,0xf5ecdd,0xb9bebb].map(n=>new T.Color(n).multiply(base));
      const tint=new Float32Array(paverStyle.length*3);
      paverStyle.forEach((k,i)=>look[k].toArray(tint,i*3));
      geo.setAttribute('color',new T.BufferAttribute(tint,3));
      material.color.setHex(0xffffff);material.vertexColors=true;
    }
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    mesh.name=kind||'courts and river';mesh.receiveShadow=true;
    group.add(mesh);
  }
  layer(asphalt,'road');layer(paving,'paving');layer(vertices);
  function batch(parts,geo,name,material=new T.MeshStandardMaterial({roughness:.87})) {
    const mesh=new T.InstancedMesh(geo,material,parts.length);
    const matrix=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color();
    parts.forEach(([[x,y],h,w,d,height,c,rotation],i)=>{
      matrix.makeRotationY(rotation).scale(scale.set(w,height,d)).setPosition(x,h,-y);
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.set(c));
    });
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  batch(boxes,new T.BoxGeometry(),'railings, lamps and street details');
  batch(crowns,new T.IcosahedronGeometry(1,1),'avenue trees and hedges');
  batch(slotted,stoneSlots(),'brick canal bridge north slotted stone');
  if(canopy)batch(nativeTrees,canopy.geometry,'campus camphor',canopy.material);
  group.userData.reference=westEvidence.uncertainty;
  scene.add(group);
  return group;
}
