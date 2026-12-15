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
 map: district.source, projection: district.projection,
 centerWays: [1349173920,1347999939,1347999938,1280828529,31215317],
 junctionWays: [831609659,1280828531,833734792,1280828530,362943862],
 oldMarket: {
  title: '晋阳东路 × 施家南路 · 原农工商一带',
  source: 'https://fc.js0573.com/community/67/intro.html',
  nearby: ['https://www.amap.com/place/B023D03RH1','https://you.ctrip.com/food/jiashan1019/5617978.html'],
  confidence: '街区级。旧招商介绍与附近商户称新农工商；具体铺位、撤店时间未核，非另处同名农工商。只作路口提示，不设在营招牌。'
 },
 plaza: {
  title: '财富广场 · 大润发', way: 634190780, edited: '2024-11-13',
  source: 'https://zjjcmspublic.oss-cn-hangzhou-zwynet-d01-a.internet.cloud.zj.gov.cn/jcms_files/jcms1/web3187/site/attach/0/0e749f2725d4488aafbcb84144abc717.pdf#page=6',
  address: 'https://pdf.dfcfw.com/pdf/H2_AN201901281289313313_1.pdf#page=182',
  confidence: '2024 年嘉善县公示及地图支持同一商业体。广场 296 号与卖场 318 号不可混用。西侧地块、东南斜角和凹形轮廓来自地图，立面及门厅位置估建。'
 },
 estimates: '沿街店面、楼高、道路宽度、过街及交通设施、植栽和铺装均为估建。站位按地图节点对齐道路纵向，站棚横向随估计路宽调整。'
};

const axis=[[-295.1,-165.7],[-310.7,54.8],[-313.8,98.6],[-331.8,353.9],
 [-332.2,368.5],[-339.4,454.9],[-357.4,674],[-362.8,724.4],[-365.3,748.1],[-381.3,897.6]];
const start=-150,end=897.6;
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
 if(y>=693&&y<=789&&d<-13.4)return '财富广场 · 大润发前庭（立面估建）';
 if(y>=690&&y<=801)return '施家南路 · 财富广场 / 大润发';
 if(y>801)return '施家南路 · 往康济滨河公园';
 if(y>=655)return '施家南路 × 罗星路';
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
   add(i,-.025);add(j,-.025);add(j,height(j));add(j,height(j));add(i,height(i));add(i,-.025);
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
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d');if(!g)return;
  g.fillStyle=paper;g.fillRect(0,0,512,128);
  g.fillStyle=font;g.font='bold 81px "Noto Sans CJK SC",sans-serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText(label,256,65,472);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map}));
  m.position.set(x,h,-y);m.rotation.y=yaw;area(y).group.add(m);
 }
 return {box,face,sign,flush,area};
}

const cream=0xe1d7bc,paving=0xb6ad9d,frame=0x395355,
 lime=0x839665,darkGlass=0x38555e,lightGlass=0x759396,red=0xad4c35;
function buildStreet({box,face,sign}){
 // Ribbon endpoints have vertical (x constant at a given y) cross sections,
 // so B and D can meet the road exactly even though its bearing changes.
 // Move the western guide strip away from the projecting shop windows.
 const guide=y=>Math.min(11.555,commerceCenterX(y)-westFrontageX(y)-1.12);
 const bounds=[start,end,-146,-143.3,-138.5,-132,-126.7,...axis.slice(1,-1).map(v=>v[1]),
  ...junctions.flatMap(([y,w])=>[y-w-rampRun,y-w,y+w,y+w+rampRun]),
  ...crosses.flatMap(y=>[y-crossingHalf,y-crossingFlat,y+crossingFlat,y+crossingHalf]),
  ...Array.from({length:6},(_,i)=>i*150)].sort((a,b)=>a-b);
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
    band(.035*s,.14*s,.014,0xe7c269);
   }
   if(y>386&&y<800)band(13.8*s,38*s,.077,0xb2aa9a);
  }
 }
 for(let y=start+1.7;y<end-1.5;y+=5.8){
  for(const s of [-1,1]){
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
  box(x,y,h*.51,.35,h,.36,0x70533c,a);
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
function buildBlocks(api){
 const {box,face,sign}=api;
 const wall=[0xd1c3a8,0xb6aea0,0xc3ac92,0xb6bab4,0xc6b8a3];
 const cloth=[0x884734,0x437469,0xb57842,0x505e70,0x673e40,0x786c53];
 const labelled=new Set();
 for(const [id,kind,h,polygon] of district.footprints){
  if(id===1271623043){sportHall(api,polygon,h);continue}
  const mall=id===634190780,retail=kind===2,small=kind===4;
  const near=polygon.some(([x,y])=>Math.abs(x-commerceCenterX(y))<54);
  const color=mall?0xd5c9b7:wall[id%wall.length];
  const p=T.ShapeUtils.isClockWise(polygon.map(q=>new T.Vector2(...q)))?[...polygon].reverse():polygon;
  face(p,h,color,true);
  face(p,h+.021,small?0x9d6551:0x7c8581);
  for(let i=0;i<p.length;i++){
   const [x,y]=p[i],[bx,by]=p[(i+1)%p.length];
   const dx=bx-x,dy=by-y,len=Math.hypot(dx,dy),yaw=Math.atan2(dy,dx);
   const tx=dx/len,ty=dy/len;
   // Frontage-local position: t runs along a footprint edge; n is outward.
   const loc=(t,n)=>[x+t*tx+n*ty,y+t*ty-n*tx];
   const strip=(t,n,z,w,height,d,c)=>box(...loc(t,n),z,w,height,d,c,yaw);
   const [mx,my]=loc(len/2,0),side=Math.sign(mx-commerceCenterX(my));
   const facesRoad=-side*ty>.24;
   const facesSouth=tx>.47&&my>300&&my<460;
   const chamfer=mall&&Math.abs(my-706.45)<.5;
   if(len<1.3)continue;
   if(near||retail)strip(len/2,.02,h-.09,len+.12,.28,.43,retail?cream:0x79645a);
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
   // Commercial podium: deep reveals, vertical joints, a continuous arcade rail,
   // and differently sized shop bays adapted to individual OSM facade edges.
   strip(len/2,.12,3.56,len,.24,.53,frame);
   if(!mall&&len>4){
    const style=(id+i)%3;
    if(style===1)strip(len/2,.35,5.22,len,.21,.91,0x6b5b4d);
    if(style===2)strip(len/2,.24,h-.65,len,.47,.59,0x8a6552);
   }
   strip(len/2,.12,4.87,len,.23,.72,cream);
   if(len<2.25)continue;
   const n=Math.max(1,Math.round(len/(mall?6.7:5.35))),pitch=len/n;
   for(let j=0;j<n;j++){
    const t=(j+.5)*pitch,tint=cloth[(id+i+j)%cloth.length];
    strip(t,.055,1.77,pitch-.16,3.35,.16,j%3?darkGlass:0x304749);
    strip(t,.155,.32,pitch-.17,.45,.08,0x605e58);
    strip(t,.175,1.19,.21,.52,.08,0x899489);
    strip(t,.18,2.75,pitch-.16,.095,.11,0xb4c7bc);
    strip(t,.18,1.69,.085,3.21,.13,0xb4c7bc);
    strip(t-pitch/2+.04,.16,2.51,.25,4.85,.49,cream);
    strip(t,.22,4.18,pitch-.18,.96,.43,mall?frame:tint);
    strip(t,.39,3.38,pitch-.18,.12,.84,mall?cream:tint);
    if(facesRoad&&pitch>=3){
     const py=loc(t,0)[1];
     const shop=shops.find(([key,s,yy])=>!labelled.has(key)&&s===side&&Math.abs(yy-py)<Math.min(3.4,pitch*.65));
     if(shop){
      const [key,,,name]=shop;labelled.add(key);
      sign(...loc(t,.452),4.18,name,pitch-.23,.92,yaw,mall?'#395355':'#'+tint.toString(16).padStart(6,'0'));
     }
    }
   }
   if(chamfer){
    // 48.7 m bevel facing the intersection, not a generic rectangular box.
    strip(len/2,.13,11.64,len,13.2,.34,0xaca492);
    strip(len/2,.47,11.22,len*.61,12.1,.57,darkGlass);
    for(let j=-5;j<=5;j++)strip(len/2+j*2.62,.84,11.22,.12,12.12,.22,lightGlass);
    for(let j=0;j<3;j++)strip(len/2,.87,6+j*3.3,len*.62,.2,.3,cream);
    strip(len/2,.99,13.77,23.1,4.5,.43,red);
    sign(...loc(len/2,1.23),13.77,'大 润 发',22.8,4.41,yaw,'#ad4c35');
    strip(len/2,2.12,5.32,29.3,.56,4.56,frame);
    strip(len/2,4.43,5.32,29.5,.57,.29,cream);
    for(const j of [-13,-8.8,8.8,13])strip(len/2+j,3.47,2.54,.48,5.18,.48,frame);
    continue;
   }
   if(mall){
    strip(len/2,.12,9.23,len,5.6,.39,0x738a91);
    strip(len/2,.18,12.09,len,.4,.7,cream);
    for(let j=1;j<n;j++)strip(j*pitch,.28,11.7,.26,13.4,.48,cream);
    if(len>45){
     strip(len/2,.26,14.43,21.4,3.78,.4,frame);
     sign(...loc(len/2,.51),14.43,'财 富 广 场',21.2,3.64,yaw,'#395355');
    }
    continue;
   }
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
 function tree(x,y,k){
  box(x,y,2*k,.33*k,4*k,.33*k,0x785940);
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
   tree(...loc(p*length*.29),.87);
   for(let j=0;j<3;j++)box(...loc(0,p*(.91+.13*j)),.64,length*.44,.11,.11,0x82503b,a);
  }
 }
 // More distant planting on the sports grounds; keep the crossing view open.
 for(let y=-75;y<324;y+=10.6){
  if((y>5&&y<43)||(y>142&&y<165)||(y>198&&y<219))continue;
  const a=bearing(y),d=16.5+Math.sin(y*.138);
  box(...at(y,16.55),.34,10.75,.68,3.2,0x738e48,a);
  tree(...at(y,d),1.06+.14*Math.sin(y));
  if(y>215||y<0)tree(...at(y,26.9),1.43+.24*Math.sin(y));
 }
 for(const [y0,y1] of [[77,149],[149,230]]){
  face([at(y0,14),at(y0,36),at(y1,36),at(y1,14)],.054,0xbbb3a7);
  for(let y=y0+3;y<y1-3;y+=2.8)box(...at(y,24),.065,.091,.013,5.4,cream,bearing(y));
 }
 for(let y=694;y<=808;y+=8.2){
  tree(...at(y,18.1),1.16+.32*Math.sin(y));
  tree(...at(y,28),1.33);
 }
 // Keep the long approach to the Jinyang intersection legible from both sides.
 for(const y of [342,380]){
  for(const s of [-1,1]){
   const px=commerceCenterX(y)+s*25.2;
   box(px,y,.29,6.5,.47,1.84,0x8b8b7e,.12);
   box(px,y,.64,6.1,.5,1.47,0x5c794f,.12);
   tree(px,y,.92);
  }
 }
}

export function makeCommerce(scene,{finish}={}){
 const group=new T.Group();
 group.name='施家南路 · 体育中心至财富广场';
 group.visible=false;
 const api=batches(group,finish);
 buildStreet(api);buildBlocks(api);frontage(api);api.flush();
 scene.add(group);
 return group;
}
