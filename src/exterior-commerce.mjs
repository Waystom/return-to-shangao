import {FORTUNE_NORTH,fortuneNorthReference,fortuneNorthResidence} from './fortune-north-residence.mjs';
import {fortuneSouthEdge,fortuneSouthOwnsBay,paintFortuneSouthEnd} from './exterior-fortune-plaza-south.mjs';
import {drawLuoxingPlazaWest} from './exterior-luoxing-plaza-west.mjs';
import {LUOXING_EAST_COLONNADE,paintLuoxingEastColonnade} from './exterior-luoxing-colonnade.mjs';
import {JINYANG_WEST_VERGE,paintJinyangWestVerge} from './exterior-jinyang-west-verge.mjs';
import {JINYANG_SE_CORNER,paintJinyangSoutheastCorner,jinyangSoutheastHasFace} from './exterior-jinyang-se-corner.mjs';
import {COMMERCE_EAST_MID,paintCommerceEastMid} from './exterior-commerce-east-mid.mjs';
import {FITNESS_VERGE,paintFitnessVerge,clipFitnessLegacyBed} from './exterior-fitness-verge.mjs';
import {paintFitnessWestFacade} from './exterior-fitness-west-facade.mjs';
import {LUOXING_GAPS,luoxingGapFaces,buildLuoxingGapLink} from './exterior-luoxing-gaps.mjs';
import * as T from 'three';
import { westFrontageX } from './exterior-west.mjs';
import { photoModel } from './district-evidence.mjs';
import district from '../docs/assets/exterior-commerce.json' with { type: 'json' };

/*
 * C: 人民大道 → 施家南路 → 晋阳东路 → 罗星路 → 财富广场.
 * Coordinates in district08 metres: scene (x, elevation, -y). The JSON contains a
 * local subset of docs/assets/district; no map or panorama tiles are requested.
 * OSM timestamps describe edits, not proof of the building's appearance in 2025.
 */
export const commerceEvidence = {
 eastMid:COMMERCE_EAST_MID,luoxingEastColonnade:LUOXING_EAST_COLONNADE,fitnessVerge:FITNESS_VERGE,luoxingGaps:LUOXING_GAPS,
 jinyangSoutheast:JINYANG_SE_CORNER, jinyangWestVerge:JINYANG_WEST_VERGE, map: district.source, projection: district.projection,
 centerWays: [1349173920,1347999939,1347999938,1280828529,31215317],
 junctionWays: [831609659,1280828531,833734792,1280828530,362943862],
 oldMarket: {
  title: '晋阳东路 × 施家南路 · 原农工商一带',
  way:1344086060, otherWay:1333418176, bankNode:12435875391,
  source:'https://www.haomeizi.cn/srdg/jiaxing-shiqu.html',
  bankAddress:'https://www.zjabank.org/uploads/ueditor/file/20200218/1582011879334261.pdf#page=1',
  pano:['09024500011603011117151558J','0902450012200324112222426HC','0902450012221221115503105AI'],
  confidence:'2016、2020、2022 街景交叉确认东北角弧玻璃、白色横带、双立柱及浅灰悬檐。368 号原农工商、388 号中国银行与 OSM 东北「星坐标」吻合，西北「星座标」是另一地块。2020 已未见农工商招牌；2025 店招、墙高、铺装尺寸未核。'
 },
 luoxingWest:{
  way:1333418187,date:'2022-12',
  source:'https://map.baidu.com/poi/%E6%96%BD%E5%AE%B6%E5%8D%97%E8%B7%AF/@13463179.42,3590362.9,15z#panoid=0902450012221221115021647AI&panotype=street&heading=186&pitch=0',
  limits:'罗星路南侧独立西弧楼见于 2022 南向及反向街景，只复现北端叠格立面与灰色街缘。不把对面大润发入口或另一处银行资料套过来；尺寸、店名与 2025 延续未核。'
 },
 eastPublicVerge:{
  date:'2022-12',scope:[731,772],stop:11888735748,
  pano:['0902450012221221114938752AI','0902450012221221114934439AI'],
  note:'大润发对街既有步面与行道树灰白树干，区分前后树列；没有新增栏杆、过街或其他入口。'
 },
 northResidence:fortuneNorthReference,
 plaza: {
  title: '财富广场 · 大润发', way: 634190780, edited: '2024-11-13',
  source: 'https://zjjcmspublic.oss-cn-hangzhou-zwynet-d01-a.internet.cloud.zj.gov.cn/jcms_files/jcms1/web3187/site/attach/0/0e749f2725d4488aafbcb84144abc717.pdf#page=6',
  address: 'https://pdf.dfcfw.com/pdf/H2_AN201901281289313313_1.pdf#page=182',
  streetscape:'https://map.baidu.com/poi/%E5%A4%A7%E6%B6%A6%E5%8F%91(%E5%98%89%E5%96%84%E5%BA%97)/@13463179.42,3590362.9,15z#panoid=0902450012221221114938752AI&panotype=street&heading=325.31&pitch=20.94',
  photoAlbum:'https://mfang.58.com/sh/xinfang/xq102347684/huxingtu/',
  confidence: '2024 年嘉善县公示及 OSM 支持地块。2022 年 12 月街景可见弧形蓝玻璃、细竖框、屋缘红字及临街深色横格栅。非实测，2025 年外观和店招延续未核，不内嵌街景图；北侧公寓使用独立住宅地块，见 northResidence。'
 },
 gymFront: {
  way:1271623043, photo:'https://sports.sohu.com/20180108/n527478333.shtml',
  closeup:'https://gs.ctrip.com/html5/you/sight/jiashan1019/1831526.html',
  confidence:'2018 年照片确认面对体育馆时左石柱、右题名墙和开阔硬质前场；无拍摄日期的北区近照支持宽台阶与绿化分隔。步道接线、庭院边缘和细部尺寸估建，未核定目标年代现状。'
 },
 estimates: '沿街店面、楼高、道路宽度、过街及交通设施、植栽和铺装均为估建。站位按地图节点对齐道路纵向，站棚横向随估计路宽调整。'
};

const axis=[[-295.1,-165.7],[-310.7,54.8],[-313.8,98.6],[-331.8,353.9],
 [-332.2,368.5],[-339.4,454.9],[-357.4,674],[-362.8,724.4],[-365.3,748.1],[-381.3,897.6]];
const start=-150,end=897.6;
const parkPaintStart=805; // Approximate transition from December 2022 street views.
export function commerceCenterX(y){
 for(let i=1;i<axis.length;i++){
  const [ax,ay]=axis[i-1],[bx,by]=axis[i];
  if(y<=by)return ax+(y-ay)*(bx-ax)/(by-ay);
 }
 return axis.at(-1)[0];
}
const at=(y,d)=>[commerceCenterX(y)+d,y];
const bearing=y=>Math.atan2(1,commerceCenterX(y+.5)-commerceCenterX(y-.5));
// y, side, OSM platform, name. These are distinct from the school stop.
const stops=[
 [55.5,1,12468973536,'施家路体育馆'],[98.4,-1,12468973537,'施家路体育馆'],
 [453.8,1,11888735745,'施家南路晋阳东路'],
 [721.2,-1,11888735749,'第二实验小学'],[750.2,1,11888735748,'第二实验小学']
];
const junctions=[[361.2,14.6,.13,'晋阳东路'],[674,5.7,.095,'罗星路']];
const crosses=[-88,77,229,338,385,558,660,688,798];
// Rendering/eye-height contract, in metres, not a survey of actual kerb cuts.
// Stop the paint before the toe of each ramp; avoid 10 cm steps at crossings.
const walkTop=.103, roadTop=.003, junctionTop=.010, rampRun=1.5, crossingFlat=2.32;
const crossingHalf=crossingFlat+rampRun;
const ramp=(low,u)=>low+(walkTop-low)*Math.max(0,Math.min(1,u/rampRun));
function junctionHeight(y){
 for(const [mid,half] of junctions){
  const u=Math.abs(y-mid)-half;
  if(u<rampRun)return ramp(junctionTop,u);
 }
 return walkTop;
}
const byCross=(y,margin)=>crosses.some(v=>Math.abs(v-y)<=margin);
const atJunction=(y,margin)=>junctions.some(([v,w])=>Math.abs(v-y)<w+margin);
const hasStop=(y,s,margin)=>stops.some(([v,t])=>s===t&&Math.abs(v-y)<margin);
const forecourtTop=.109, approachTop=walkTop;
const gymApproach=[
 at(73.4,13.8),[-284,73.4],[-267,72.6],[-251,73.4],[-227.2,73.4],[-227.2,78.7],
 [-251,78.7],[-267,77.9],[-284,78.7],at(78.7,13.8)
];
// Keep the southwest Sports Center annex outside this forecourt. This is a
// public gameplay apron, not a licence to enter the building or climb steps.
const gymCourt=[[-230,72.4],[-181,72.4],[-181,92],[-216.7,92],[-217.6,87],[-230,82.8]];
export const COMMERCE_GYM_ROUTE=[at(76.15,10.9),[-284,76.15],[-267,75.34],[-251,76.15],
 [-222,76.15],[-204.24,78.8],[-204.24,90.4]];
const mix=(a,b,t)=>a+(b-a)*t;
function inPoly(p,x,y){
 let inside=false;
 for(let j=0,k=p.length-1;j<p.length;k=j++){
  const [a,b]=p[j],[c,d]=p[k];
  if((b>y)!==(d>y)&&x<mix(a,c,(y-b)/(d-b)))inside=!inside;
 }
 return inside;
}
function gymFloor(x,y){
 if(x< -301||x> -181||y<72.4||y>92)return null;
 if(inPoly(gymCourt,x,y))return forecourtTop;
 if(inPoly(gymApproach,x,y))return approachTop;
 return null;
}
// The old Blender backdrop scattered forest trees across the photographed
// open plaza and even into the new stair treads. Restrict this mask to the
// forecourt and approach, and apply it only while in exterior walking mode.
export function commerceSuppressLegacyTree(x,y){
 return x>=-247&&x<=-177&&y>=66&&y<=94.2;
}
function gymIsClear(x,y){
 // Estimated dimensions follow the actual photo-model objects. Reserve
 // locomotion margin in front of stone, at the top edge of the open apron,
 // and around each departure from the narrower paved corridor.
 if(!(gymFloor(x,y)&&gymFloor(x-.18,y)&&gymFloor(x+.18,y)&&gymFloor(x,y-.18)&&gymFloor(x,y+.18)))return false;
 return !(Math.abs(y-85.7)<.82&&(Math.abs(x+218.24)<4.98||Math.abs(x+191.24)<1.28));
}
// The northeast apron adjoins both existing zebra crossings. Roadway edges,
// depth and individual posts are estimates, not measured map features.
const marketCourt=[
 at(382.6,13.75),[-312.8,382.8],[-301.1,383.7],[-289.4,385.3],[-274.4,389.7],
 [-271.5,396.3],[-284.1,396.8],[-294.8,399.9],[-301.6,406.2],[-307.7,416.4],
 [-315.5,420.6],at(419.8,13.75)
];
const marketPosts=[[-311.55,384],[-307.9,384.28],[-304.37,384.56],[-297.5,385.48],
 [-293.85,386],[-290.2,386.52],[-286.6,387.65],[-283.02,388.63],[-279.4,389.65]];
export const COMMERCE_MARKET_WALK=[
 at(385,10.9),[-310.4,387],[-297.9,389.4],[-286.7,394.7],[-296.9,396.8],[-311.6,412],
 at(416.5,10.9)
];
function marketFloor(x,y){
 return x> -324&&x< -271&&y>382.6&&y<421&&inPoly(marketCourt,x,y);
}
function marketIsClear(x,y){
 // Small overlap across the curb-free boundary meets the stepped ray face.
 if(x-commerceCenterX(y)<14&&y>383.15&&y<419.15)return true;
 if(!marketFloor(x,y)||!marketFloor(x-.16,y)||!marketFloor(x+.16,y)||
    !marketFloor(x,y-.16)||!marketFloor(x,y+.16))return false;
 return !marketPosts.some(([a,b])=>(x-a)**2+(y-b)**2<.4**2);
}
const trees=[];
for(const s of [-1,1])for(let i=0;i<90;i++){
 const y=start+(s===1?7:12)+i*12.7+1.35*Math.sin(i*17+s);
 if(y>end-3||byCross(y,6.2)||atJunction(y,6)||hasStop(y,s,7))continue;
 trees.push([y,s,i]);
}
// Station furniture occupies the kerb strip, leaving the continuous 10.9 m line.
// At the chamfered mall corner one can leave the pavement and walk up to the doors.
const plazaIslands=[[701,25,7],[731.5,20,8],[750,20,6],[775,20,9]];
function plazaLimit(y){return 29.5+Math.max(0,725-y)*.86}
// Can be called for the entire exterior: retain the outside camera datum on
// adjoining sections and the two park spurs. Ease out the 7 mm seam tolerance.
export function commerceFloorHeight(x,y){
 if(!Number.isFinite(x)||!(y>=start&&y<=end))return .11;
 const d=x-commerceCenterX(y),a=Math.abs(d);
 const height=gymFloor(x,y);
 if(height!==null)return height;
 if(d>13.5&&marketFloor(x,y))return walkTop;
 if(d< -13.8&&y>=693&&y<=789&&-d<plazaLimit(y))return .080;
 if(a>13.8)return .11;
 for(const line of crosses){
  const along=Math.abs(y-line)-crossingFlat;
  if(along<rampRun)return ramp(roadTop,Math.max(a-8,along));
 }
 const edge=Math.min(y-start,end-y);
 if(edge<1)return .11+(walkTop-.11)*edge;
 return junctionHeight(y);
}
export function commercePositionAllowed(x,y){
 if(!(y>=start-.6&&y<=end+.6&&Number.isFinite(x)))return false;
 const d=x-commerceCenterX(y),a=Math.abs(d),s=Math.sign(d);
 // Small overlap joins the existing sidewalk to the new textured spur.
 if(d>13.5&&d<14.05&&y>73.61&&y<78.49)return true;
 if(d>13.5&&gymIsClear(x,y))return true;
 if(d>13.5&&y>382.6&&y<421&&marketIsClear(x,y))return true;
 if(a<8.35)return byCross(y,crossingFlat);
 if(d<0&&y>=693&&y<=789&&a>=13.5){
  if(a>=plazaLimit(y))return false;
  return !plazaIslands.some(([py,off,len])=>Math.abs(a-off)<1.55&&Math.abs(y-py)<len/2+.52);
 }
 if(a>13.5||atJunction(y,1.8)&&(a<8.88||a>12.94))return false;
 if(s<0&&x<westFrontageX(y)+.68)return false; // B's projecting shop glazing.
 if(s<0&&y>-128&&y<335&&a>12.18)return false; // Close residential gables.
 if(a<10.4&&hasStop(y,s,4.4))return false;
 if(a<10.12&&trees.some(([v,t])=>s===t&&Math.abs(y-v)<1.18))return false;
 return true;
}
export function commerceLocation(x,y){
 const d=x-commerceCenterX(y);
 if(d>13.5&&y>72.4&&y<92&&gymFloor(x,y)!==null)return '嘉善体育馆 · 北区前场（步道估建）';
 if(y>=693&&y<=789&&d<-13.4)return '财富广场 · 大润发前庭（参考 2022）';
 if(y>=690&&y<=801)return '施家南路 · 财富广场 / 大润发';
 if(y>801)return '施家南路 · 往康济滨河公园';
 if(y>=655)return '施家南路 × 罗星路';
 if(d>13.5&&marketFloor(x,y))return '原农工商所在楼 · 东北角前场（参考 2022）';
 if(y>=337&&y<=440)return commerceEvidence.oldMarket.title;
 if(y>=441&&y<655)return '施家南路 · 沿街商铺';
 if(y>=146&&y<=231)return '施家南路 · 全民健身中心';
 if(y>=46&&y<=108)return '施家南路 · 施家路体育馆站';
 return '施家南路 · 体育中心南段';
}
export const commerceWaypoints=[
 [-284.5,start],...[-100,0,54.8,98.6,200,338,353.9,368.5,385,454.9,558,660,674,688].map(y=>at(y,10.9)),
 ...[688,697,724.4,748.1,798,855,end].map(y=>at(y,-10.9))
];
export const commerceExitEast=at(end,10.9);

// Boxes, foliage and solid faces are batched by street section, not one draw per window.
function batches(parent,finish){
 const materials=finish?{road:finish("road",1),paving:finish("paving",1)}:null;
 const regions=new Map(), cube=new T.BoxGeometry(1,1,1), crown=new T.IcosahedronGeometry(1,0);
 const instanceMat=new T.MeshStandardMaterial({roughness:.86});
 const solidMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide});
 const temp=new T.Object3D(),ink=new T.Color();
 // One texture per exact sign face; the meshes and their materials stay
 // separate so transforms, appearance and renderer order stay unchanged.
 // These textures live with this street group across in/out scene toggles.
 const signMaps=new Map();
 function area(y){
  const key=Math.floor((y-start)/150);
  if(!regions.has(key)){
   const group=new T.Group();
   group.name='施家南路 / '+key;parent.add(group);
   regions.set(key,{group,blocks:[],leaves:[],positions:[],colors:[],road:[],paving:[]});
  }
  return regions.get(key);
 }
 function box(x,y,z,w,h,d,color,yaw=0,isLeaf=false){
  const b=area(y);
  (isLeaf?b.leaves:b.blocks).push([x,y,z,w,h,d,color,yaw]);
 }
 function face(p,z,c,floor=false){
  const b=area(p.reduce((n,v)=>n+v[1],0)/p.length);
  const triangles=T.ShapeUtils.triangulateShape(p.map(a=>new T.Vector2(...a)),[]);
  function add(i,h){
   b.positions.push(p[i][0],h,-p[i][1]);b.colors.push(ink.r,ink.g,ink.b);
  }
  ink.set(c);
  const target=materials&&(c===paving||c===0xb2aa9a||c===0xb8ae99?b.paving:
   c===0x484e50||c===0x444949?b.road:null);
  // A sloped panel needs the same four heights in the textured and fallback
  // paths, including its side faces. A scalar still describes a flat polygon.
  const height=i=>Array.isArray(z)?z[i]:z;
  for(const tri of triangles)for(const i of tri){
   if(target)target.push(p[i][0],height(i),-p[i][1]);else add(i,height(i));
  }
  if(!floor)return;
  for(let i=0;i<p.length;i++){
   const j=(i+1)%p.length;
   const low=typeof floor==='number'?floor:-.025;
   add(i,low);add(j,low);add(j,height(j));add(j,height(j));add(i,height(i));add(i,low);
  }
 }
 function flush(){
  for(const [k,{group,blocks,leaves,positions,colors}] of regions){
   for(const [entries,base] of [[blocks,cube],[leaves,crown]]){
    if(!entries.length)continue;
    const mesh=new T.InstancedMesh(base,instanceMat,entries.length);
    entries.forEach(([x,y,z,w,h,d,c,a],i)=>{
     temp.position.set(x,z,-y);temp.rotation.set(0,a,0);temp.scale.set(w,h,d);
     temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,ink.set(c));
    });
    mesh.receiveShadow=true;mesh.castShadow=true;
    mesh.computeBoundingSphere();group.add(mesh);
   }
   if(positions.length){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const mesh=new T.Mesh(g,solidMat);mesh.receiveShadow=true;group.add(mesh);
   }
   if(materials)for(const kind of ['road','paving']){
    const pos=regions.get(k)[kind];if(!pos.length)continue;
    const g=new T.BufferGeometry(),uv=[];
    for(let i=0;i<pos.length;i+=3){
     const x=pos[i],y=-pos[i+2];
     uv.push(y,(x-commerceCenterX(y))/(kind==='road'?16:5.8));
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    const m=new T.Mesh(g,materials[kind]);m.receiveShadow=true;group.add(m);
   }
   // Keep the group, not thousands of temporary instance descriptions.
   regions.set(k,{group});
  }
  parent.userData.update=(_x,y)=>{
   for(const [k,v] of regions)v.group.visible=Math.abs(start+k*150+75-y)<=445;
  };
 }
 function sign(x,y,h,label,w,d,yaw,paper='#325464',font='#fff9ea'){
  if(typeof document==='undefined')return;
  const key=JSON.stringify([String(label),paper||'',font]);
  let map=signMaps.get(key);
  if(!map){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
   const g=canvas.getContext('2d');if(!g)return;
   if(paper){g.fillStyle=paper;g.fillRect(0,0,512,128);}
   g.fillStyle=font;g.font='bold 81px "Noto Sans CJK SC",sans-serif';
   g.textAlign='center';g.textBaseline='middle';g.fillText(label,256,65,472);
   map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;signMaps.set(key,map);
  }
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,transparent:!paper,alphaTest:paper?0:.12}));
  m.position.set(x,h,-y);m.rotation.y=yaw;area(y).group.add(m);
 }
 return {box,face,sign,flush,area};
}

const cream=0xe1d7bc,paving=0xb6ad9d,frame=0x395355,
 lime=0x839665,darkGlass=0x38555e,lightGlass=0x759396,red=0xad4c35;
function gymWalk({box,face}){
 // The source photo shows a continuous hardscape without a permanent event
 // banner. These surfaces adapt it to the street's estimated pavement.
 face(gymApproach,approachTop,paving,true);
 face(gymCourt,forecourtTop,0xb8ae99,true);
 function seam(a,b,width,ink){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
  box((a[0]+b[0])/2,(a[1]+b[1])/2,forecourtTop+.005,length,.005,width,ink,yaw);
 }
 // Drainage sill directly outside the entry gap is visible in the 2018 photo.
 // Re-create in the higher plaza slab rather than hiding the old embedded strip.
 seam([-212.85,87.30],[-196.85,87.30],.142,0x656866);
 for(let x=-212.75;x<=-196.9;x+=.169)seam([x,87.246],[x,87.354],.025,0xa2a49a);
}
function marketWalk({face}){
 face(marketCourt,walkTop,0xb8ae99,true);
 for(const [x,y] of marketPosts){
  // Round grey bollards are visible in 2022; estimate the centres, leaving
  // generous pedestrian gaps. No period advertising or parking lock.
  const ring=r=>Array.from({length:10},(_,i)=>[x+r*Math.cos(i*Math.PI/5),y+r*Math.sin(i*Math.PI/5)]);
  face(ring(.17),.61,0x96968e,true);
  face(ring(.148),.648,0xbdbbb0,true);
 }
}
function buildStreet({box,face,sign}){
 // Ribbon endpoints have vertical (x constant at a given y) cross sections,
 // so B and D can meet the road exactly even though its bearing changes.
 // Move the western guide strip away from the projecting shop windows.
 const guide=y=>Math.min(11.555,commerceCenterX(y)-westFrontageX(y)-1.12);
 const bounds=[start,end,parkPaintStart,-146,-143.3,-138.5,-132,-126.7,...axis.slice(1,-1).map(v=>v[1]),
  ...junctions.flatMap(([y,w])=>[y-w-rampRun,y-w,y+w,y+w+rampRun]),
  ...crosses.flatMap(y=>[y-crossingHalf,y-crossingFlat,y+crossingFlat,y+crossingHalf]),
  733,771,...Array.from({length:6},(_,i)=>i*150)].sort((a,b)=>a-b);
 for(let i=1;i<bounds.length;i++){
  const a=bounds[i-1],b=bounds[i],y=(a+b)/2;
  if(b-a<.01)continue;
  const band=(l,r,h,c,solid=false)=>face([at(a,l),at(a,r),at(b,r),at(b,l)],h,c,solid);
  const turning=atJunction(y,0), approach=atJunction(y,rampRun),crossing=byCross(y,crossingHalf);
  band(-8,8,roadTop,0x484e50);
  if(y<813)band(-190,158,-.053,0x83936a);
  for(const s of [-1,1]){
   if(turning)continue;
   if(crossing){
    // Cross-street ramps descend towards the road, but retain a level lane
    // behind them for people walking straight along Shijia Road.
    if(byCross(y,crossingFlat)){
     band(8*s,(8+rampRun)*s,[roadTop,walkTop,walkTop,roadTop],paving,true);
    }else{
     // Two triangular flares meet on the diagonal from the toe to the top.
     // Without them the inner edge of the through sidewalk ends in a step.
     const [toe,top]=byCross(a,crossingFlat+.001)?[a,b]:[b,a];
     const p=at(toe,8*s),q=at(top,(8+rampRun)*s);
     for(const side of [at(toe,(8+rampRun)*s),at(top,8*s)])
      face([p,side,q],[roadTop,walkTop,walkTop],paving,true);
    }
    band((8+rampRun)*s,13.8*s,walkTop,paving,true);
   }else if(approach){
    const h0=junctionHeight(a),h1=junctionHeight(b);
    band(8*s,13.8*s,[h0,h0,h1,h1],paving,true);
   }else{
    band(8*s,13.8*s,walkTop,paving,true);
    band(7.93*s,8.15*s,.144,0xafa999,true);
   }
   if(!approach){
    if(s<0&&a< -126.7){
     const l=guide(a),r=guide(b);
     face([at(a,-l-.175),at(a,-l+.175),at(b,-r+.175),at(b,-r-.175)],.11,0xcaa65f);
    }else band(11.38*s,11.73*s,.11,0xcaa65f);
   }
   if(!crossing){
    band(7.45*s,7.57*s,.013,cream);
    if(y<parkPaintStart)band(.035*s,.14*s,.014,0xe7c269);
   }
   // Only the outer gray strip seen around the existing stop. No extra
   // riser, no patch over the guidance strips or crossing approach.
   if(s===1&&a>=733&&b<=771)band(12.02,13.40,.104,0xaaa99f);
   if(y>386&&y<800)band(13.8*s,38*s,.077,0xb2aa9a);
  }
 }
 for(let y=start+1.7;y<end-1.5;y+=5.8){
  if(y>=parkPaintStart+1.4)box(...at(y,0),.017,2.75,.013,.14,0xe7c269,bearing(y));
  else if(y<=parkPaintStart-1.4)for(const s of [-1,1]){
   if(!atJunction(y,3)&&!byCross(y,5))box(...at(y,4.1*s),.017,2.75,.013,.113,cream,bearing(y));
  }
 }
 for(let y=start+1.7;y<end-.5;y+=2.4){
  if(atJunction(y,2)||byCross(y,crossingHalf+.3))continue;
  for(const s of [-1,1])box(...at(y,10.91*s),.105,5.53,.005,.024,0x857f76,bearing(y)-Math.PI/2);
 }
 // A ribbed warning pad and a short contrasting turn mark are illustrative
 // navigation cues. Keep them in the existing street instance batch.
 function warning(y,offset,across){
  const a=bearing(y)+(across?Math.PI/2:0);
  const [x,v]=at(y,offset);
  box(x,v,.110,.6,.012,.62,0xcaa65f,a);
  for(let j=-2;j<=2;j++){
   box(x+j*.108*Math.cos(a),v+j*.108*Math.sin(a),.119,.052,.008,.52,0xe2bf73,a);
  }
 }
 for(const y of crosses){
  for(const s of [-1,1]){
   warning(y,s*9.92,true);
   box(...at(y,10.80*s),.11,1.25,.008,.34,0xcaa65f,bearing(y)-Math.PI/2);
   warning(y,11.555*s,true);
  }
  for(let j=-7.5;j<8;j+=.9)box(...at(y,j),.025,4.86,.016,.44,cream,bearing(y));
  for(const s of [-1,1])box(...at(y-s*3.8,4*s),.021,6.94,.013,.33,cream,bearing(y)-Math.PI/2);
 }
 for(const [y,w,slope,name] of junctions){
  const x=commerceCenterX(y);
  // Crossing roads shear away from the two pedestrian crossings; at each
  // crossing the dropped pavement and longitudinal stripes share one plane.
  function axisH(q){return y+Math.sign(q)*Math.max(0,Math.abs(q)-14)*slope}
  for(const [l,r] of [[-155,-14],[-14,14],[14,170]]){
   const strip=(a,b,h,c)=>face([[x+l,axisH(l)+a],[x+r,axisH(r)+a],
    [x+r,axisH(r)+b],[x+l,axisH(l)+b]],h,c);
   strip(-w,w,junctionTop,0x444949);
   if(l!==-14){
    strip(-.125,.125,.016,0xd4ba74);
    for(const s of [-1,1])strip(w*s,(w+3.5)*s,.092,paving);
   }
  }
  for(const s of [-1,1]){
   for(const dir of [-1,1])warning(y+dir*(w+rampRun+.42),11.555*s,false);
   for(let j=-w+.4;j<w;j+=.89)box(...at(y+j,10.9*s),.024,4.76,.012,.43,cream,bearing(y+j)-Math.PI/2);
   const y0=y+s*(w+2.1),x0=commerceCenterX(y0)+s*14.36;
   box(x0,y0,2.36,.16,4.68,.16,frame);
   box(x0,y0,3.73,3.3,1,.15,frame);
   sign(x0,y0-.087,3.73,name,3.22,.92,0);
   sign(x0,y0+.087,3.73,name,3.22,.92,Math.PI);
   if(w>10){
    box(x0,y0,4.65,8,.15,.15,frame,0);
    box(x0-s*3.48,y0,4.15,.39,1,.35,0x283236);
    for(let j=0;j<3;j++)box(x0-s*3.48,y0-s*.178,4.47-j*.31,.19,.19,.04,[red,0x543a25,0x275348][j]);
   }
  }
 }
 // Kerb-side plantings, light standards and seats. Furniture stays inside
 // the same collision interval as its planter; central walking lane stays clear.
 for(const [y,s,i] of trees){
  const [x]=at(y,9.03*s),a=bearing(y),h=4.1+.5*Math.cos(i*6.7);
  box(x,y,.17,1.72,.15,1.48,0x8b8879,a);
  box(x,y,.252,1.46,.04,1.24,0x695842,a);
  if(i%4===2){
   box(x,y,3.84,.18,7.58,.18,frame);
   box(x-s*.89,y,7.52,2.08,.12,.14,frame);
   box(x-s*1.87,y,7.46,1.08,.17,.49,0x7d817e);
   box(x-s*1.87,y,7.34,.91,.08,.42,cream);
   box(x,y,1.04,.31,1.91,.31,frame);
   continue;
  }
  const whiteBase=s===1&&y>=731&&y<772;
  if(whiteBase){
   box(x,y,.388+h*.01,.35,.776,.36,0xbdbcb0,a);
   box(x,y,(.776+h)/2+h*.01,.35,h-.776,.36,0x70533c,a);
  }else box(x,y,h*.51,.35,h,.36,0x70533c,a);
  for(let b=0;b<4;b++){
   const phase=2.4*b+i;
   box(x+1.22*Math.cos(phase),y+1.35*Math.sin(phase),h+.66+b*.36,1.83,2.1,1.97,
    [0x486b45,0x53764a,0x69894c,0x82a25c][(i+b)%4],phase,true);
  }
  if(i%3===1){
   box(x-s*.46,y,.57,1.65,.13,.42,0x875739,a);
   box(x-s*.25,y,.81,1.65,.46,.12,0x815637,a);
   for(const j of [-.54,.54])box(x-s*.46,y+j,.35,.11,.49,.35,frame);
  }
 }
 for(const [y,s,,name] of stops){
  const a=bearing(y),facing=a+(s===1?0:Math.PI);
  for(const dy of [-3.32,3.32]){
   box(...at(y+dy,s*8.73),1.43,.18,2.67,.21,frame,a);
   box(...at(y+dy,s*9.31),2.72,.14,.16,1.54,frame,a);
  }
  box(...at(y,s*9.22),2.91,7.72,.17,2.18,frame,a);
  box(...at(y,s*8.73),1.44,6.62,1.75,.09,lightGlass,a);
  box(...at(y,s*9.56),2.48,6.74,.58,.09,frame,a);
  sign(...at(y,s*9.63),2.48,name,3.88,.56,facing);
  box(...at(y,s*9.25),.58,3.8,.14,.41,0x8b6248,a);
  for(const dy of [-1.65,1.65])box(...at(y+dy,s*9.2),.33,.15,.49,.31,frame,a);
  box(...at(y-2.54,s*8.87),1.42,.9,1.15,.08,cream,a);
  for(let j=0;j<6;j++)box(...at(y-2.54,s*8.95),1.8-j*.14,.67,.024,.05,frame,a);
 }
 // Second experimental primary school: just streetside verge and boundary.
 for(let y=691;y<812;y+=5.4){
  box(...at(y,15.35),.36,5.5,.6,.31,0xa58e77,bearing(y));
  box(...at(y,15.35),1.68,5.5,.12,.14,frame,bearing(y));
  box(...at(y,15.35),1.02,.45,1.93,.45,0xb37b59);
  for(let j=1;j<9;j++)box(...at(y+j*.60,15.35),1.15,.068,1.08,.067,frame);
  box(...at(y,19.85),.62,5.6,1.16,3.2,lime,bearing(y));
 }
}

// Existing photo-supported stadium. Fold its repeated box-shaped ribs and stairs
// into the street instance batch rather than adding hundreds of individual draws.
function sportHall(api,p,h){
 const gym=photoModel(1271623043,p,h);
 gym.updateMatrixWorld(true);
 for(const obj of [...gym.children]){
  if(obj.geometry?.type!=='BoxGeometry'||obj.rotation.x||obj.rotation.z)continue;
  const {width,height,depth}=obj.geometry.parameters;
  const pos=obj.getWorldPosition(new T.Vector3());
  api.box(pos.x,-pos.z,pos.y,width,height,depth,obj.material.color,
   obj.rotation.y+gym.rotation.y);
  gym.remove(obj);obj.geometry.dispose();
 }
 api.area(0).group.add(gym);
}

// OSM-tagged businesses identify types of shop, never a photographed shopfront.
// East/west shop categories are drawn in a restrained typographic treatment.
const shops=[
 [12336569240,-1,235.5,'轻食'],[12336569239,-1,278.8,'兰州拉面'],
 [12336569266,-1,412.4,'药房'],[12336569269,-1,452.8,'药房'],
 [12336569296,-1,498.8,'集集小镇'],[12336569297,-1,516.3,'酒店'],
 [12336591813,-1,604.4,'海宁煲'],[12435875391,1,413.6,'银行'],
 [12435875395,1,446.5,'银行'],[12435875397,1,499.1,'面包房'],
 [12435875396,1,541.1,'糕点'],[12435875530,1,595.8,'鱼馆'],
 [12435875399,1,510.9,'服饰'],[12435875532,1,623.6,'食堂'],
 [12336591951,-1,739.2,'家居'],[12336591930,-1,755.6,'咖啡'],
 [12336591931,-1,768.1,'眼镜'],[12336591932,-1,786.8,'药房']
];
const marketTrim=0xe5e4db, marketStone=0xb2afa3, marketJoint=0x877f71, marketGlass=0x29454b;
function historicMarket({box,face},plan,h){
 // Raw [5..15] in the OSM contour is the southwest-facing arc. Preserve
 // the individual traced nodes; interpolation smooths only between them.
 const points=plan.slice(5,16).map(([x,y])=>new T.Vector3(x,0,-y));
 const trace=new T.CatmullRomCurve3(points,false,'centripetal');
 function arc(u,n=0){
  const p=trace.getPointAt(u),v=trace.getTangentAt(u);
  return [p.x+n*v.z,-p.z+n*v.x];
 }
 function segment([a,b],[c,d],z,width,height,color){
  box((a+c)/2,(b+d)/2,z,Math.hypot(c-a,d-b)+.013,height,width,color,Math.atan2(d-b,c-a));
 }
 const body=h-1.65,soffit=h-.68;
 face(plan,body,marketStone,true);
 face(plan,body+.013,0x757674);
 for(let j=0;j<34;j++){
  const u=j/34,v=(j+1)/34,a=arc(u,.49),b=arc(v,.49);
  const t=(u+v)/2;
  segment(a,b,6.55,.155,6.31,j%6===2?0x39545c:marketGlass);
  // Muted dark door recess rather than an unverified shop sign.
  const door=t>.28&&t<.43;
  segment(a,b,1.78,.165,3.02,door?0x192c33:0x34464a);
  if(door){
   segment(arc(u,.60),arc(v,.60),2.67,.10,.095,marketJoint);
   const p=arc(u,.61),q=arc(v,.61);
   box(...p,1.5,.058,2.43,.074,marketJoint,Math.atan2(q[1]-p[1],q[0]-p[0]));
  }
  // Continue the historical hard paving all the way to the glazed base,
  // avoiding uncovered legacy grass behind the accessible apron.
  face([arc(u,.25),arc(v,.25),arc(v,6.6),arc(u,6.6)],.084,0xb8ae99);

  for(const z of [3.23,6.77,10.56]){
   const thick=z===3.23?.092:.55;
   segment(arc(u,.62),arc(v,.62),z,.39,thick,z===3.23?marketJoint:marketTrim);
  }
  const p=arc(u,.665),q=arc(v,.665);
  box(...p,6.4,.057,6.16,.085,marketJoint,Math.atan2(q[1]-p[1],q[0]-p[0]));
  const a0=arc(u,-.7),b0=arc(v,-.7),a1=arc(u,1.68),b1=arc(v,1.68);
  face([a0,b0,b1,a1],soffit+.257,marketTrim);
  face([a0,b0,b1,a1],soffit,0xb3b3a8);
  segment(a1,b1,soffit+.1285,.16,.264,marketTrim);
  if(j%4===2)box(...arc(t,-.24),(body+soffit)/2,.165,soffit-body+.04,.19,marketJoint);
 }
 // The pair is slightly right of centre looking toward the northeast
 // corner. This reads as a whole wall frame, not a second row of street piers.
 for(const u of [.28,.43]){
  const a=arc(u,.80),b=arc(u+.013,.80),yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
  box(...a,5.91,.64,11.62,.82,marketStone,yaw);
  box(...arc(u,1.224),5.94,.51,11.50,.065,marketTrim,yaw);
 }
 // The surrounding wings stay stone, with vertical apertures and muted
 // ground-level glazing. The long curves above replace, not overlay, their
 // old generic shop raceway and fictitious tenant labels.
 for(let i=0;i<plan.length;i++){
  if(i>=5&&i<15)continue;
  const [x,y]=plan[i],[a,b]=plan[(i+1)%plan.length];
  const dx=a-x,dy=b-y,len=Math.hypot(dx,dy);
  if(len<5.4)continue;
  const yaw=Math.atan2(dy,dx),loc=(u,n)=>[x+dx*u-dy*n/len,y+dy*u+dx*n/len];
  const strip=(u,n,z,w,height,d,c)=>box(...loc(u,n),z,w,height,d,c,yaw);
  strip(.5,.075,10.75,len-.06,.27,.29,marketTrim);
  strip(.5,.092,3.64,len-.09,.29,.31,marketJoint);
  const bays=Math.max(1,Math.round(len/3.8));
  for(let j=0;j<bays;j++){
   const t=(j+.5)/bays,w=len/bays;
   strip(t,.146,2.01,w-.28,2.69,.17,marketGlass);
   strip(t,.122,6.83,w*.43,4.04,.123,0x415c60);
   strip(t,.197,4.83,w*.52,.13,.28,marketTrim);
   strip(j/bays,.13,8.20,.054,5.48,.059,marketJoint);
  }
 }
}
// Shijia south fitness annex (2022-12 public street reference): use only the
// north-middle terrace as an open crown. Geometry/count are approximate.
function fitnessAnnexOpenCrown({box,face},polygon,h,wall,roof){
 const expected=[[-286.2,143.4],[-264.4,145.6],[-258.4,85],[-280.2,82.8]];
 if(polygon.length!==4||Math.abs(h-13)>.025)return null;
 const corners=expected.map(([x,y])=>polygon.find(([a,b])=>Math.hypot(a-x,b-y)<.025));
 if(corners.some(p=>!p))return null;
 const [nw,ne,se,sw]=corners;
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),west=lerp(sw,nw,.45),east=lerp(se,ne,.45);
 const sill=h-2.60;
 face(corners,sill,wall,true);face(corners,sill+.021,roof);
 face([west,east,se,sw],h,wall,sill);face([west,east,se,sw],h+.021,roof);
 const dx=nw[0]-west[0],dy=nw[1]-west[1],length=Math.hypot(dx,dy),yaw=Math.atan2(dy,dx);
 const span=(t,z,w,height,d)=>box(...lerp(west,nw,t),z,w,height,d,0xe3e4dc,yaw);
 span(.5,h-.20,length,.40,.42);
 const bays=Math.round(length/3.7),inset=.20/length;
 for(let i=0;i<=bays;i++)span(inset+(1-2*inset)*i/bays,(sill+h-.40)/2,.38,h-.40-sill,.45);
 return {west,east,sill};
}
function buildBlocks(api){
 const {box,face,sign}=api;
 const wall=[0xd1c3a8,0xb6aea0,0xc3ac92,0xb6bab4,0xc6b8a3];
 const cloth=[0x884734,0x437469,0xb57842,0x505e70,0x673e40,0x786c53];
 const labelled=new Set();
 const plazaStone=0x776c64, edgeStone=0x8c7c72, windowStone=0x9f9086,
       nightBlue=0x294d66, blueMullion=0x7d8c90, shadowSlat=0x3d3936;
 for(const [id,kind,h,polygon] of district.footprints){
  if(id===FORTUNE_NORTH){
   const home=fortuneNorthResidence(polygon);
   if(home){api.area(-home.position.z).group.add(home);continue}
  }
  if(id===1271623043){sportHall(api,polygon,h);continue}
  if(id===commerceEvidence.oldMarket.way){historicMarket(api,polygon,h);continue}
  const mall=id===634190780,retail=kind===2,small=kind===4;
  const near=polygon.some(([x,y])=>Math.abs(x-commerceCenterX(y))<54);
  const color=mall?plazaStone:wall[id%wall.length];
  const p=T.ShapeUtils.isClockWise(polygon.map(q=>new T.Vector2(...q)))?[...polygon].reverse():polygon;
  const annex=id===1301943862?fitnessAnnexOpenCrown(api,p,h,color,0x7c8581):null;
  if(!annex){face(p,h,color,true);face(p,h+.021,small?0x9d6551:0x7c8581);}
  const jinyang=paintJinyangSoutheastCorner(api,id,p,h);
  paintLuoxingEastColonnade(api,id,p);
  for(let i=0;i<p.length;i++){
   const [x,y]=p[i],[bx,by]=p[(i+1)%p.length];
   const dx=bx-x,dy=by-y,len=Math.hypot(dx,dy),yaw=Math.atan2(dy,dx);
   const tx=dx/len,ty=dy/len;
   // Frontage-local position: t runs along a footprint edge; n is outward.
   const loc=(t,n)=>[x+t*tx+n*ty,y+t*ty-n*tx];
   const strip=(t,n,z,w,height,d,c)=>{
    if(!annex||z+height/2<=annex.sill+.001||
      Math.max(y,by)<=Math.min(annex.west[1],annex.east[1])+.001)
     return box(...loc(t,n),z,w,height,d,c,yaw);
    if(Math.min(y,by)>=Math.max(annex.west[1],annex.east[1])-.001)return;
    const edge=(Math.abs(x-annex.west[0])<Math.abs(x-annex.east[0])?annex.west:annex.east)[1];
    const cut=(edge-y)/ty,lo=t-w/2,hi=t+w/2;
    const l=ty>0?lo:Math.max(lo,cut),r=ty>0?Math.min(hi,cut):hi;
    if(r-l>.01)box(...loc((l+r)/2,n),z,r-l,height,d,c,yaw);
   };
   const [mx,my]=loc(len/2,0),side=Math.sign(mx-commerceCenterX(my));
   const facesRoad=-side*ty>.24;
   const facesSouth=tx>.47&&my>300&&my<460;
   const chamfer=mall&&Math.abs(my-706.45)<.5;
   const plazaSouth=fortuneSouthEdge(id,p[i],p[(i+1)%p.length]);
   if(len<1.3)continue;
   if(id===commerceEvidence.luoxingWest.way&&Math.min(y,by)>=627.35&&Math.max(y,by)<=650.01&&Math.max(x,bx)>-391.5){
    // Dated low bow-front on the west side, not the taller portal across the intersection.
    const bays=Math.max(1,Math.round(len/3.2)),pitch=len/bays;
    strip(len/2,.095,h*.66,len+.055,h*.66,.19,0x354957);
    strip(len/2,.22,3.22,len+.045,.52,.30,0xc0bdb3);
    strip(len/2,.08,1.55,len+.035,2.80,.17,0x23383e);
    strip(len/2,.135,h-.18,len+.065,.24,.29,0x465159);
    for(let j=0;j<bays;j++){
     const t=(j+.5)*pitch;
     strip(t,.23,h*.66,pitch*.85,h*.60,.13,j%3===0?0x425869:0x374c5a);
     strip(j*pitch,.306,h*.66,.071,h*.63,.11,0x5e6970);
     strip(j*pitch,.197,1.55,.11,2.83,.18,0x626a67);
    }
    for(const f of [.43,.58,.73,.88])strip(len/2,.32,h*f,len+.06,.078,.14,0x58636a);
    continue;
   }
   if(luoxingGapFaces(id,y,by,strip,len,h))continue;
   if(paintFitnessWestFacade(id,y,by,strip,len,h))continue;
   const historicUpper=jinyang&&jinyangSoutheastHasFace(id,p[i],p[(i+1)%p.length]);
   if(!historicUpper&&(near||retail))strip(len/2,.02,h-.09,len+.12,.28,.43,mall?edgeStone:retail?cream:0x79645a);
   if(!facesRoad&&!facesSouth&&!chamfer&&(!small||Math.abs(tx)<.84||!near)&&
    !(retail&&Math.abs(tx)>.6&&len>10))continue;
   if(small||!retail){
    if(len<4)continue;
    const count=Math.max(1,Math.floor(len/(near?4.7:7.5))),pitch=len/count;
    const floors=Math.max(2,Math.round(h/3.4));
    for(let j=0;j<count;j++){
     const t=(j+.5)*pitch;
     for(let f=0;f<floors;f++){
      const z=(f+.57)*h/floors;
      const width=Math.min(3.25,pitch*.57);
      strip(t,.06,z,width,1.62,.16,(f+j+id)%3===0?lightGlass:darkGlass);
      if(near&&facesRoad){
       strip(t,.15,z-.82,width+.18,.14,.27,cream);
       strip(t,.16,z,.079,1.62,.07,cream);
      }
     }
    }
    if(id===1301941056&&len>28){
     strip(len/2,.3,4.53,15.4,2.18,.48,frame);
     sign(...loc(len/2,.61),4.53,'全民健身中心',14.7,2.12,yaw);
    }
    continue;
   }
   if(chamfer){
    // The OSM southeast bevel anchors the entrance. Rectified widths, radii
    // and window count are estimates: the historic street view supports the
    // bow-window form and blue glass, not a survey or a 2025 shop inventory.
    const p0=len*.14, span=len*.72;
    const protrusion=u=>.55+3.22*(1-(2*u-1)**2);
    const arc=(u,offset=0)=>loc(p0+span*u,protrusion(u)+offset);
    strip(len/2,.21,10.5,len,.26,.56,edgeStone);
    strip(len/2,.22,17.60,len,.45,.43,edgeStone);
    for(let n=0;n<18;n++){
     const u=n/18,v=(n+1)/18,a=arc(u),b=arc(v);
     const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2,
       angle=Math.atan2(b[1]-a[1],b[0]-a[0]),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
     box(cx,cy,9.30,length+.025,11.9,.23,n%4===2?0x385969:nightBlue,angle);
     for(const h of [3.34,6.07,9.28,12.44,15.28])
      box(cx+.14*Math.sin(angle),cy-.14*Math.cos(angle),h,length+.06,.115,.155,blueMullion,angle);
     box(...arc(u,.16),9.30,.077,12.05,.115,blueMullion,angle);
     box(cx,cy,16.18,length+.06,.36,.65,edgeStone,angle);
     face([loc(p0+span*u,.015),a,b,loc(p0+span*v,.015)],16.375,edgeStone);
     const portalLower=n>=5&&n<=12;
     box(cx,cy,1.81,length+.055,3.06,.19,portalLower?0x192f38:0x354952,angle);
     box(...arc(u,.15),1.76,.083,3.26,.105,blueMullion,angle);
    }
    // Editable raised-text waypoint; no photographed wordmark or advertising.
    sign(...arc(.5,.96),17.21,'大 润 发',16.6,4.15,yaw,null,'#bb302d');
    continue;
   }
   // Commercial podium: deep reveals, vertical joints, a continuous arcade rail,
   // and differently sized shop bays adapted to individual OSM facade edges.
   strip(len/2,.12,3.56,len,.24,.53,frame);
   if(!mall&&len>4){
    const style=(id+i)%3;
    if(style===1)strip(len/2,.35,5.22,len,.21,.91,0x6b5b4d);
    if(style===2)strip(len/2,.24,h-.65,len,.47,.59,0x8a6552);
   }
   strip(len/2,.12,4.87,len,.23,.72,mall?edgeStone:cream);
   if(len<2.25)continue;
   const n=Math.max(1,Math.round(len/(mall?6.7:5.35))),pitch=len/n;
   for(let j=0;j<n;j++){
    const t=(j+.5)*pitch,tint=cloth[(id+i+j)%cloth.length];
    strip(t,.055,1.77,pitch-.16,3.35,.16,j%3?darkGlass:0x304749);
    strip(t,.155,.32,pitch-.17,.45,.08,0x605e58);
    strip(t,.175,1.19,.21,.52,.08,0x899489);
    strip(t,.18,2.75,pitch-.16,.095,.11,0xb4c7bc);
    strip(t,.18,1.69,.085,3.21,.13,0xb4c7bc);
    strip(t-pitch/2+.04,.16,2.51,.25,4.85,.49,mall?edgeStone:cream);
    strip(t,.22,4.18,pitch-.18,.96,.43,mall?frame:tint);
    strip(t,.39,3.38,pitch-.18,.12,.84,mall?edgeStone:tint);
    if(facesRoad&&pitch>=3){
     const py=loc(t,0)[1];
     const shop=shops.find(([key,s,yy])=>!labelled.has(key)&&s===side&&Math.abs(yy-py)<Math.min(3.4,pitch*.65));
     if(shop){
      const [key,,,name]=shop;labelled.add(key);
      sign(...loc(t,.452),4.18,name,pitch-.23,.92,yaw,mall?'#395355':'#'+tint.toString(16).padStart(6,'0'));
     }
    }
   }
   if(mall){
    if(plazaSouth)paintFortuneSouthEnd(strip,len,n);
    // Continuous glazed shop bays below. Narrow window strips, recessed
    // mid-level panels and dark horizontal louvres above are visually distinct.
    if(facesRoad)for(let k=0;k<13;k++){
     strip(len/2,.56,5.28+k*.145,len-.37,.073,.29,shadowSlat);
    }
    for(let j=0;j<n;j++){
     if(plazaSouth&&fortuneSouthOwnsBay(j,n))continue;
     const t=(j+.5)*pitch;
     strip(t,.155,11.02,pitch*.71,7.18,.27,shadowSlat);
     strip(t,.30,11.02,pitch*.61,6.32,.13,windowStone);
     strip(t-pitch*.22,.393,11.02,pitch*.16,6.42,.075,nightBlue);
     for(const h of [8.25,10.15,12.06,13.98])
      strip(t,.395,h,pitch*.61,.085,.075,edgeStone);
     strip(t-pitch*.5,.48,10.93,.28,14.4,.87,edgeStone);
    }
    if(facesRoad&&len>45)sign(...loc(len*.44,.84),17.25,'大 润 发',14.9,3.75,yaw,null,'#b53430');
    continue;
   }
   if(historicUpper)continue;
   const levels=Math.max(1,Math.floor((h-4.9)/3.2));
   for(let j=0;j<levels;j++){
    const z=4.9+(j+.55)*(h-4.9)/levels;
    strip(len/2,.09,z,len,(.53+.08*((id+i)%3))*(h-4.9)/levels,.23,j%2?0x64848c:0x577079);
    strip(len/2,.18,z-1.33,len,.19,.38,cream);
   }
   for(let j=0;j<n*2;j++)strip(j*pitch/2,.17,(h+4.9)/2,.16,h-4.9,.22,cream);
  }
 }
 // Continue the chamfer forecourt to the path without filling the mall's notch.
 face([[-431,683],[-374,687],[-388,798],[-407,797],[-400,724]],.080,0xb8ae99);
 for(let y=692;y<790;y+=3.4){
  const width=plazaLimit(y)-13.85;
  box(...at(y,-13.84-width/2),.083,width,.006,.049,0x8f887d);
 }
 for(let y=403;y<645;y+=5.34){
  if(Math.abs(y-558)<4||Math.abs(y-456)<5)continue;
  for(const s of [-1,1]){
   if(s===1&&y<462)continue;
   const a=bearing(y);
   box(...at(y,15.35*s),.32,4.4,.53,.89,0x817f77,a);
   box(...at(y,15.35*s),.77,4.14,.47,.77,y%3>1?0x728f45:0x567140,a);
  }
 }
}


// Local estimates, not traced infrastructure. Deliberately leave clearance
// between the planters and both the pavement and the plaza entrance.
function frontage({box,face}){
 // Only the set-back street edge; leave the existing public route and verge width.
 const bend=[[-376.9,627.4],[-379.8,632.5],[-378.2,637.8],[-378.5,646.3],[-382.8,649.2],[-391,649.8]];
 for(let i=1;i<bend.length;i++){
  const a=bend[i-1],b=bend[i];
  face([a,b,at(b[1],-14),at(a[1],-14)],.079,0x93938b);
 }
 for(const y of [638.5,641.2,644.2,647.4])box(...at(y,-18.7),.292,.24,.24,.24,0x8a8176,0,true);

 function tree(x,y,k,whiteBase=false){
  if(whiteBase){
   const h=.69+.055*k;
   box(x,y,h/2,.33*k,h,.33*k,0xbdbcb0);
   box(x,y,2*k+h/2,.33*k,4*k-h,.33*k,0x785940);
  }else box(x,y,2*k,.33*k,4*k,.33*k,0x785940);
  for(let i=0;i<3;i++){
   const phase=i*2.09+y;
   box(x+Math.sin(phase)*k,y+Math.cos(phase)*k,(3.9+i*.6)*k,
    1.95*k,1.81*k,1.89*k,[0x497146,0x66854a,0x799453][i],phase,true);
  }
 }
 for(const [py,offset,length] of plazaIslands){
  const a=bearing(py),loc=(dy,dd=0)=>at(py+dy,-offset+dd);
  box(...loc(0),.35,length,.53,1.81,0x79766e,a);
  box(...loc(0),.62,length+.17,.11,1.96,cream,a);
  box(...loc(0),.73,length-.5,.31,1.42,0x546e3c,a);
  for(const p of [-1,1]){
   // Keep the entrance vista open. The first foreground planter has
   // low foliage, not unverified full-size trees blocking the bay.
   if(py!==plazaIslands[0][0])tree(...loc(p*length*.29),.87);
   for(let j=0;j<3;j++)box(...loc(0,p*(.91+.13*j)),.64,length*.44,.11,.11,0x82503b,a);
  }
 }
 // More distant planting on the sports grounds; keep the crossing view open.
 for(let y=-75;y<324;y+=10.6){
  if((y>5&&y<43)||(y>67&&y<87)||(y>142&&y<165)||(y>198&&y<219))continue;
  const a=bearing(y),d=16.5+Math.sin(y*.138);
  clipFitnessLegacyBed(box,at,bearing,y);
  tree(...at(y,d),1.06+.14*Math.sin(y));
  if(y>215||y<0)tree(...at(y,26.9),1.43+.24*Math.sin(y));
 }
 for(const [y0,y1] of [[77,149],[149,230]]){
  face([at(y0,14),at(y0,36),at(y1,36),at(y1,14)],.054,0xbbb3a7);
  for(let y=y0+3;y<y1-3;y+=2.8)box(...at(y,24),.065,.091,.013,5.4,cream,bearing(y));
 }
 for(let y=694;y<=808;y+=8.2){
  tree(...at(y,18.1),1.16+.32*Math.sin(y),y>=733&&y<771);
  tree(...at(y,28),1.33);
 }
 // The west-facing historical frames show a gray service apron, followed
 // north by a separate, curved park edge. These surfaces are visual only.
 face([[-389.4,800.3],[-433,800.4],[-435,811.9],[-391,812.2]],.079,0x595b57);
 const parkEdge=[[-391.2,814.3],[-390.3,815.0],[-389.8,816.6],[-390,819.9],[-390.8,837.8],[-392.2,850.5],[-428,845.8],[-440,835],[-436,815.2]];
 face(parkEdge,.103,0xa39f95);
 const lowPlant=[[-393.5,819.1],[-394,816.9],[-396.4,816.2],[-425,816.7],[-426.7,818.2],[-427.2,820.5],[-425.3,822.6],[-396.1,822.5],[-394,821.6]];
 face(lowPlant,.208,0xaaa69b,true);
 face(lowPlant.map(([x,y])=>[(x+410)*.93-410,(y-819.3)*.77+819.3]),.374,0x607944,true);
 const pit=(x,y)=>Array.from({length:12},(_,i)=>[x+1.32*Math.cos(i*Math.PI/6),y+1.13*Math.sin(i*Math.PI/6)]);
 for(const [x,y] of [[-398.5,828.6],[-399.8,839.4]]){
  face(pit(x,y),.221,0xafaa9f,true);
  box(x,y,.237,1.71,.038,1.38,0x766b54);
  tree(x,y,1.03);
 }
 // Keep the long approach to the Jinyang intersection legible from both sides.
 for(const y of [342,380]){
  for(const s of [-1,1]){
   if(y===380&&s===1)continue; // Leave the photographed northeast apron open.
   const px=commerceCenterX(y)+s*25.2;
   box(px,y,.29,6.5,.47,1.84,0x8b8b7e,.12);
   box(px,y,.64,6.1,.5,1.47,0x5c794f,.12);
   tree(px,y,.92);
  }
 }
}

export function makeCommerce(scene,{finish,group=new T.Group()}={}){
 group.name='施家南路 · 体育中心至财富广场';
 group.visible=false;
 const api=batches(group,finish);
 buildStreet(api);buildBlocks(api);buildLuoxingGapLink(api);frontage(api);paintFitnessVerge(api,at,bearing);paintCommerceEastMid(api,at);gymWalk(api);marketWalk(api);paintJinyangWestVerge(api,at);drawLuoxingPlazaWest(api);api.flush();
 const arenaRegion=api.area(0).group;
 group.userData.arenaVisible=()=>arenaRegion.visible;
 if(group.parent!==scene)scene.add(group);
 return group;
}
