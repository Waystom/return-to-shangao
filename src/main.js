import {courtTone} from './court-light.mjs'
import {unlace} from './grounds/netting.mjs'
import {tableLight,tableHeader,tableTone} from './live/stone-light.mjs'
import {exhibitionTone} from './exhibition-light.mjs'
import {houseLights,hallHeader,hallTone} from './venue-light.mjs'
import {addWingTrees,fitTrees} from './grounds/grove.mjs'
import {cherrySeason} from './cherry-season.mjs'
import {addSchool} from './grounds/realize.mjs'
import {trimOriginal} from './grounds/replaced.mjs'
import {createStudent} from './live/student.mjs'
import {panels as pitchBall} from './live/football-art.mjs'
import {shuttleMesh} from './live/shuttle-art.mjs'
import {paperPlane} from './live/hunt-art.mjs'
import {deliverPicture} from './live/keep.mjs'
import {assemble} from './live/yearbook-stage.mjs'
import {portrait} from './live/portrait.mjs'
import {createSightCheck} from './live/station-probe.mjs'
import {campusPhone} from './live/phone.mjs'
import {createClassroom} from './live/classroom.mjs'
import {avenueTrees} from './avenue.mjs'
import {streetWeather} from './street-weather.mjs'
import {rainCover,roofAt,skyTime,breeze} from './live/weather-cover.mjs'
import {weatherHeader,weatherField,patina,waterNormal} from './live/ground-weather.mjs'
import {traceStatus} from './live/footprints.mjs'
import {humanHeader,humanReceiver,humanField} from './live/student-shadow.mjs'
import {overcast,wet} from './live/weather.mjs'
import {store} from './live/session.mjs'
import {fovFor,inscribe} from './live/framing.mjs'
import {asLens,filmSizes,isSky} from '../shared/moment.mjs'
let rooms=null
import {contactSettings,contactHeader,contactVertex} from './contact.mjs'
import {passages} from './passages.mjs'
import {makeOverlook} from './overlook.mjs'
import {makeGuide} from './campus-map.mjs'
import {campusTrails} from './trails.mjs'
import {groundField} from './meadow.mjs'
let meadow
import {atmosphere} from './skylight.mjs'
import {canopyMaterial,addCrowns,bindStreetCanopies,updateCrowns,walkingLens} from './canopy.mjs'
import {makeFurnishings} from './furnishings.mjs'
import {campusIndex,campusBounds} from './campus-index.mjs'
import {horizon} from './horizon.mjs'
import {opaquePanels} from './campus-cover.mjs'
import {campusVisibility} from './campus-visibility.mjs'
import {canal} from './river.mjs'
let channelMirror,pondMirror
import {cameraEffects} from './camera.mjs'
import {lampHeader,lampField,lightStreets} from './lamps.mjs'
import {lighting,lightHeader,roomLight,bakeAmbient} from './daylight.mjs'
import { T, readCoarse, district, northGate, roadY, exteriorRoute,
 moveExteriorRoute, exteriorRouteLocation, exteriorAllowed, makeExteriorRoute, exteriorFloorHeight,
 exteriorEndHint, academyView, academyHeading, southStopView, westRoadY,
 obsoleteDormBedding, standColors,
 commerceSuppressLegacyTree, westSuppressLegacyVegetation } from './vendor/district117.mjs'
import {panels,sunPhase,sectionLevel,cutArea,detailGLSL,surfaceColor} from './surfaces.mjs'
import * as V from './vendor/district117.mjs'
import {breathe,entryMeter,prepareView} from './launch.mjs'
import {renderPause} from './render-pause.mjs'
import {openWorld,flatNormals} from './blocks.mjs'
import {collectBoom} from './live/classroom-boom.mjs'
import {getAsset,loading,warmEntry} from './assets.mjs'
import {firstFiles,initialShading,initialPrints,detailControl,campusPrint} from './scene-detail.mjs'
import {walkingStick,outsideRun,movementControls} from './touch-move.mjs'
import {renderRatio,RENDER_PROFILES} from './render-profile.mjs'
let reflection,canopyControl,apronOK=false;
const apronMode={value:0};
let exteriorMesh, exteriorActive=false, campusReturn, exteriorDay=0, legacyStreet, exteriorGuide=0;
const exteriorLegacyOverlays=[];
let syncArenaOverlap;
let districtIntentEpoch=0;
let campusPlinthSurfaces;
let districtView, districtPending=false, showDistrict=false,districtDay=0, booting=false,campusMeshes=[];
let groundsLayer,showCherries
let effects,graphicsProfile='detail'
const details=detailControl(store)
const initialSmooth=navigator.connection?.saveData||(matchMedia('(pointer:coarse)').matches&&
  ((navigator.deviceMemory??4)<=4||(navigator.hardwareConcurrency??8)<=4))
let waterClock=0,waterFrame=0,greenFrame=0
const quietAir=matchMedia('(prefers-reduced-motion: reduce)')
const controls=movementControls(store,quietAir)
function paint(outside=exteriorActive,walkingArm=0){
 if(screenLife.paused)return
 const time=__LOCAL_TEST__&&globalThis.__qa?.recording?elapsed:waterClock
 walkingLens.value.set(cam.position.x,cam.position.y,cam.position.z,walkingArm)
 greenFrame=waterClock
 groundsLayer?.update(cam,graphicsProfile==='smooth',live.motion.weather?.time(),quietAir.matches?0:time,live.motion.weather?.skyMode)
 skyTime.value=quietAir.matches?0:time
 live.motion.shadow(renderer,cam,sky.material.uniforms.dir.value,day,overcast.value,graphicsProfile==='detail')
 channelMirror?.update(day,outside,graphicsProfile==='detail',time)
 pondMirror?.update(day,outside,graphicsProfile==='detail',time,live.motion.fountain.current(),quietAir.matches)
 effects.first(day,outside)
}
const $=x=>document.getElementById(x),cv=$('render'),clamp=T.MathUtils.clamp,pi=Math.PI,{cos,sin,abs,hypot}=Math;
const touchPad=$('touchWalk'),touchThumb=$('touchThumb');
let touchPointer=null,lookPointer=null,touchX=0,touchY=0,touchRun=false;
function setStride(run){
 if(touchRun===run)return
 touchRun=run;touchPad.classList.toggle('running',run)
 touchThumb.textContent=run?'奔跑':'移动'
}
function updateHint(){
 const text=controls.run?'左下轻推走，推出圈外跑，右侧滑动环顾':'左手拖圆盘行走，右手滑动环顾'
 if($('touchIntro'))$('touchIntro').textContent=text
 touchPad.setAttribute('aria-label',controls.run?'拖动圆盘行走，推出圈外奔跑':'拖动圆盘行走')
 return text
}
updateHint()
function resetTouch(){
 const id=touchPointer;
 touchPointer=null;touchX=touchY=0;setStride(false)
 touchThumb.style.transform='translate(0px, 0px)';
 touchPad.classList.remove('active');
 if(id!==null&&touchPad.hasPointerCapture(id))touchPad.releasePointerCapture(id);
}
function positionStick(e){
 const {left,top,width,height}=touchPad.getBoundingClientRect();
 const dx=e.clientX-left-width/2,dy=e.clientY-top-height/2
 ;[touchX,touchY]=walkingStick(dx,dy,width*.35)
 setStride(e.type==='pointermove'&&controls.run&&!live.hunt.inGame&&outsideRun(dx,dy,width,touchRun))
 touchThumb.style.transform='translate('+(touchX*width*.29)+'px,'+(-touchY*width*.29)+'px)';
}
function resetLook(){
 const id=lookPointer;
 lookPointer=null;drag=null;
 if(id!==null&&cv.hasPointerCapture(id))cv.releasePointerCapture(id);
}

const locs=[
 ['校门 · 人民大道',.394,-99.091,.018,.154],['钟楼前庭',.118,-52.666,-.003,.149],
 ['实验楼＊',-80,-68.51,0,.027],['校史馆内＊',-50.34,-24.32,-1.571,.004],
 ['二号教学楼＊',-57,10.03,-1.43,.023],['三号教学楼 · 教室＊',-71.89,51.78,-.95,-.03],
 ['内院楼梯＊',-55.77,25.36,0,.36],['二楼连廊＊',-53.783,64.224,0,-.043,1],
 ['综合实践楼二楼＊',-81.92,91.63,0,.023,1],['停车场＊',-88.6,76.16,1.59,.15],
 ['食堂东面＊',-32.15,176.32,-1.19,.217],['蒙子桥 · 东门＊',-116.837,65.421,-1.559,-.021,0,57],
 ['体艺馆入口＊',-143.532,191.12,-1.233,.249],['田径场',-10.135,77.087,-.255,.075],
 ['篮球场',-77,139,.35,.074],['女生寝室 · 四人间＊',-74.144,247.84,-.021,.017],
 ['北区球场',57.2,266.6,2.52,.073],['智慧路 · 河边小路＊',-113.33,24,-.05,.03],
 ['从实验楼看天文台',-36.361,-75.67,-.132,.32],['图书馆 · 弧形转角＊',24,-53,.7,.24],
 ['一楼长廊＊',-48.48,-28.31,-.053,.005],['三号楼架空厅＊',-53.93,49.26,-1.561,.002],
 ['蒙子桥 · 桥后门＊',-132.564,65.49,-1.564,-.024,0,53],['体艺馆 · 报告厅＊',-176.4,196,-1.57,-.033],
 ['上层球场＊',-171.42,190.6,-1.279,.103,1],['馆内音乐教室＊',-163.2,203.18,0,-.024],
 ['食堂一楼＊',-53.45,185,-1.556,-.015],['食堂二楼＊',-70,185,-1.59,.015,1],
 ['三号楼南 · 喊楼内院',-81.6,34.18,1.586,.302],
 ['二楼教室外廊＊',-95.45,49.05,1.548,-.018,1],['校史馆 · 路侧视角',-28.184,-31.524,-1.507,.075],
 ['舞台前看座席＊',-201.13,190.2,1.29,.084],['综合实践楼机房＊',-82,98.527,.006,-.057,1],['三号楼北侧＊',-86.81,65.29,2.035,.201],
 ['主席台＊',-23.678,144.52,1.588,-.093],['球场看西看台',24.441,144.26,-1.57,.063],
 ['女生寝室楼前＊',-83.11,228.64,.402,.248],['男生寝室 · 五楼阳台＊',5.594,246.618,3.097,-.226,4],
 ['生活区 · 门楼＊',-35.442,259.253,0,.132],['北弯道看公寓',52.18,201.47,-.778,.142],
 ['行政楼入口',-.032,-11.733,0,.13],['行政楼三楼＊',-5.418,-3.792,1.571,-.071,2],['过街廊＊',-33.87,8.121,1.57,.018,1],
 ['泮池东廊＊',31.58,-17.811,-.074,.031,1],['多功能楼＊',41.22,44.71,2.08,.218],
 ['图书馆门前＊',46.69,-58.293,0,.099],['图书馆书架＊',42.483,-39.09,3.054,.001,1],
 ['半圆阅览区＊',59.454,-39.53,1.652,.015,1],['思宇报告厅＊',51.191,-17.929,1.392,-.064,1],
 ['教学楼 · 校训石',-31.457,-45.622,-.921,.148],['天文台 · 观测窗＊',-44.86,-27.876,.782,-.061,8],
 ['教学楼 · 门厅挑窗＊',-43.117,-31.235,-1.538,.032,1],
 ['实践楼 · 平台花园＊',-46.072,98.268,-2.632,-.091,2],['实践楼 · 远望钟楼＊',-49.25,92.931,2.994,.02,2],
 ['实验楼 · 楼梯下的旧门＊',-103.724,-64.243,-.028,-.543,0,56],
 ['体艺馆 · 篮架下＊',-173.68,208.29,-1.824,.119,1,59],
 ['生活区 · 后门＊',-35.58,298,.014,.039,0,52],
 ['操场 · 南弯道＊',28.471,70,.171,.142,0,60],
 ['食堂 · 窗口前＊',-96.567,186.45,-1.55,.126,0,61],
 ['蒙子桥 · 东岸石桌＊',-116.922,58.263,-2.541,-.218,0,58],
 ['创新实验室＊',-78.236,-60.41,-1.487,-.119,0,49],
 ['综合实践楼 · 阶梯教室＊',-82,98.695,0,.019,0,58],
 ['泮池 · 东侧树下',10.237,-43.266,-.288,.202,0,55],
 ['过桥后 · 西岸＊',-141.419,68.181,-.647,.053,0,58],
 ['生物活动教室＊',-80,-61.42,1.704,.088,1,58],
 ['行政楼下 · 石窗水庭＊',41.093,10.887,2.846,-.066,0,56],
 ['实验楼北院＊',-65.246,-43.045,-1.012,.149,0,58],
 ['中庭树下＊',-80.3,-2.071,1.124,.112,0,60],
 ['三号楼 · 后排＊',-78.624,56.534,1.528,.018,0,62],
 ['实践楼 · 东南门廊＊',-35.672,74.523,-.756,.176,0,55],
 ['图书馆 · 期刊架＊',49.208,-39.254,1.809,.026,0,57],
 ['三号楼前 · 林荫路',-32.81,54.46,-2.951,.115,0,63],
 ['路中看过街廊',-34.83,-7.96,.015,.193,0,61],
 ['砖桥港 · 从南望桥＊',-121.05,57.162,-.678,-.161,0,62],
 ['校门 · 校名照壁',17.237,-83.978,-.498,.202,0,51],
 ['实验楼 · 贯通长廊＊',-48.53,-68.12,0,.047,0,53],
 ['三号楼 · 长廊转角',-48.52,49.26,-1.376,.031,1,68],
 ['三号楼 · 教师办公室＊',-52.837,51.891,-.739,-.082,2,69],
 ['一号楼 · 面批桌＊',-59.71,-26.707,1.049,-.424,2,64],
 ['三号楼 · 最后一间教室',-97.562,53.172,1.064,-.023,1,65],
 ['三号楼 · 河侧楼梯间＊',-100.706,48.487,-.056,.008,0,69],
 ['二号楼 · 半层平台＊',-99.991,18.529,-2.467,.063,1.5,74],
 ['三号楼 · 走廊尽头的窗台＊',-105.146,49.159,-1.348,-.032,2,67],
 ['一号楼 · 卫生间门口＊',-106.8,-31.91,.349,.033,0,66],
 ['实践楼 · 微格教室 1＊',-81.997,105.053,-1.571,.014,3,57],
 ['微格教室 · 听课席＊',-73.927,105.053,-1.571,-.126,3,64],
 ['实践楼 · 四楼走廊＊',-68.143,95.616,-1.503,.016,3,67],
 ['实践楼 · 校名墙＊',-52.499,95.044,.444,.173,0,64],
 ['实践楼 · 二楼中庭＊',-46.451,96.136,-.947,-.486,1,66],
 ['行政楼 · 天井浮雕＊',-.116,5.236,.04,.952,0,84],
 ['行政楼 · 三楼俯望＊',-2.231,4.337,.571,-.569,2,81],
 ['行政楼 · 天窗下＊',-.739,4.312,.166,.521,2,78],
 ['小花园 · 从东廊俯望＊',32.984,4.67,1.152,-.449,1,44],
 ['小花园 · 九曲木桥＊',39.39,3.538,.386,-.267,0,63],
 ['小花园 · 石桌旁＊',38.113,13.714,2.414,-.323,0,57],
 ['行政楼 · 东楼梯口＊',4.079,6.635,1.527,.282,0,68],
 ['一楼 · 校史长廊＊',-48.42,-20.7,-.472,.038,0,46],
 ['校史长廊 · 塔影＊',-48.211,-15.056,-1.332,.061,0,51],
 ['校史长廊 · 红色校徽＊',-48.324,3.39,-1.563,.027,0,54],
 ['校史馆 · 年鉴展柜＊',-65.327,-25.866,-3.124,-.714,0,54],
 ['蒙子像与圆窗＊',-36.791,-46.278,-1.024,.012,0,39],
 ['明伦园 · 行政楼后＊',-.522,22.8,-1.137,.073,0,62],
 ['蒙子路 · 从看台往北',-35.5,113,.023,.058,0,58],
 ['活力路 · 操场南侧',11,48.124,1.575,.057,0,61],
 ['尚美路 · 多功能楼东侧',75.59,33.725,3.019,.011,0,59],
 ['至善路 · 实验楼前',-58,-74,-1.48,.094,0,64],
 ['创新路 · 远望蒙子桥',-89.73,65.702,-1.55,.019,0,56],
 ['看台南端 · 砖廊＊',-35.471,74.953,.884,.14,0,67],
 ['西岸 · 回望蒙子桥',-152.313,65.74,1.558,.013,0,55],
 ['嘉善体育馆 · 东阶＊',-147.523,16.523,-1.655,.146,0,66],
 ['嘉善体育馆 · 南侧＊',-207.62,-44.884,-.071,.293,0,68],
 ['环台 · 望向教学楼＊',-170.511,14.307,1.586,.046,0,61],
 ['泮池 · 西侧樱树',-13.422,-35.144,.399,.287,0,52],
 ['泮池 · 东岸喷泉',7.483,-43.61,-.761,.084,0,56],
 ['泮池 · 西岸喷泉',-7.541,-39.681,1.165,.086,0,60],
 ['校门 · 走过七条红毯',1.919,-99.466,-.026,-.053,0,51]
];
let px=.3,py=-97,yaw=0,pitch=.12,up=0,flight=-1,eye=1.71,day=0,opened=false,ready=false,dirty=true;
let renderer,scene,cam,sun,hemi,sky,worldmat,veget=[],lastX=1e6,lastY=1e6,elapsed=0;
const W=4000,H=5100,res=10,grid=new Uint8Array(W*H/8),topfloor=Array.from({length:8},(_,i)=>new Uint8Array((i<4?3200*4000:144*144)/8))
const key=new Set();
function line(x,y,X,Y,u=0){
 const w=u>4?144:u?3200:W,h=u>4?144:u?4000:H,arr=u?topfloor[u-1]:grid;
 x=Math.round(x*res+(u>4?520:u?2250:2790));X=Math.round(X*res+(u>4?520:u?2250:2790));y=Math.round(y*res+(u>4?320:u?850:1750));Y=Math.round(Y*res+(u>4?320:u?850:1750));
 let n=Math.max(abs(X-x),abs(Y-y),1);
 for(let i=0;i<=n;i++){
  const a=Math.round(x+(X-x)*i/n),b=Math.round(y+(Y-y)*i/n);
  if(a>=0&&b>=0&&a<w&&b<h){const j=a+w*b;arr[j>>>3]|=1<<(j&7)}
 }
}
let stairRuns=[],westCores=[]
// A pair of half flights shares its footprint with the floors above and below.
// Only the southern edge reaches the gallery. The northern landing is always
// a half floor. Bounds come from the Blender stair openings, in metres.
// null = normal collision grid, false = rail/wall, number = floor coordinate.
function westStep(x,y,u){
 if(x> -98.4||x< -103.5)return null
 for(const s of westCores){
  if(y<s.a-.265||y>s.c||x<s.l||x>s.r)continue
  const dx=x-(s.l+s.r)*.5,limit=s.levels-1
  if(x<s.l+.297||x>s.r-.297||y>s.c-.356)return false
  if(y<s.b+.337&&abs(dx)<.347)return false
  if(y<s.a){
   if(dx<0&&u===0||dx>0&&u===limit)return false
   return null
  }
  let level
  if(y>=s.b){
   level=Math.floor(u)+.5
  }else{
   const part=(y-s.a)/(s.b-s.a)*.5*(dx>0?1:-1)
   const base=Math.round(u-part)
   if(dx>0?base<0||base>=limit:base<1||base>limit)return false
   level=base+part
  }
  return level>=0&&level<=limit&&abs(level-u)<.021?level:false
 }
 return null
}
// Flights are measured along their own axes. A visitor can step onto them
// only from their landings and must turn on an actual floor to switch flights.
function pathStair(x,y,u){
 for(const r of stairRuns){
   if(u<r.floor-.01||u>r.floor+1.01||x<r.left||x>r.right||y<r.low||y>r.high)continue
   const d=(x-r.x)*r.dx+(y-r.y)*r.dy
   if(d<0||d>r.len)continue
   const v=Math.abs((x-r.x)*r.dy-(y-r.y)*r.dx)
   if(v>r.width*.5+.045)continue
   return {r,d,v,level:r.floor+d/r.len}
 }
 return null
}
function fixedFurniture(meta){
 westCores=meta.turning||[]
 stairRuns=(meta.stairs||[]).map(([floor,x,y,X,Y,width,base,rise])=>{
  const len=hypot(X-x,Y-y),dx=(X-x)/len,dy=(Y-y)/len
  return {floor,x,y,X,Y,width,len,dx,dy,base,rise,
          left:Math.min(x,X)-width,right:Math.max(x,X)+width,
          low:Math.min(y,Y)-width,high:Math.max(y,Y)+width}
 })
 for(const a of meta.bodies||[]){
  for(let j=0;j<4;j++){
   const k=1+j*2,n=1+((j+1)%4)*2
   line(a[k],a[k+1],a[n],a[n+1],a[0])
  }
 }
}
function readerHeight(x,y){
 if(x<=47.3||y< -23.491||y>-5.182||x>68.311)return 0
 if(x<49.91)return abs(y+14.313)<2.509?1.359*clamp((x-47.3)/2.604,0,1):0
 if(x<51.665)return 1.359
 if(x<62.689)return Math.max(0,1.359-.151*Math.floor((x-51.665)/1.105))
 if(x<64.005)return abs(abs(y+14.313)-5.162)<.897?.531*clamp((x-62.954)/1.051,0,1):0
 return .529
}
function hallHeight(x,y){
 if(x<-169.65&&x>-199.1&&y>178.72&&y<213.28){
  if(x>-174.2)return Math.max(0,(-x-169.75)/4.45*2.4)
  return Math.min(2.4,.12*(1+Math.floor((x+199.1)/1.1)))
 }
 if(x<-200.85&&x> -215.8&&y>178.55&&y<213.45){
  if(x<-202.75)return .85
  if(abs(y-196)<2.25)return Math.min(.85,.17*(1+Math.floor((-x-200.83)/.38)))
 }
 return 0
}
function wall(x,y,z,b,c,d,e,f,g,u=0){
 const low=Math.min(z,d,g),hi=Math.max(z,d,g)
 if(!u&&x< -200.71&&x> -215.74&&Math.max(z,d,g)<1.085&&Math.min(z,d,g)>.08)return
 const base=!u&&x>34&&x<45.11&&y>-.51&&y<11.552?.176:!u&&abs(x)<25.44&&y> -8.024&&y<12.45?.486:x>=-110&&x<=-45.3&&y>=164.17&&y<=202.6?.696+5.30*u:u?u*rise(x,y)+(u===1&&x>47&&x<69&&y< -5&&y> -24?readerHeight(x,y):0):hallHeight(x,y);if(hi<base+.41||low>base+1.86)return
 line(x,y,b,c,u);line(b,c,e,f,u);line(e,f,x,y,u);
}
const dormFoot=[[-103.064,245.813,-1],[-19.47,245.813,1],[-107.998,280.798,-1],[-19.008,280.798,1]]
function dormHere(x,y){
 for(let [a,b,s] of dormFoot){
  if(y<b+.068||y>b+13.49)continue
  if(x>=a&&x<a+50.128)return true
  if(y<b+1.381)continue
  if(s<0&&x>=a-5.836&&x<a||s>0&&x>=a+50.128&&x<a+55.971)return true
 }
 return false
}
function rise(x,y){return x< -140?8.025:y>236?3.49:y>148?5.3:3.8}
function stair(x,y){return y>=27&&y<=35&&x> -57.29&&x< -51.64}
function steps(x,y){
 if(x<=-55&&x>=-65&&y>=197.5&&y<=201.75)return 1
 if(y>=174.5&&y<=188.3&&x>=-163.61&&x<=-159.21)return 2
 return 0
}
function deck(x,y,u){
 if(u>4)return u<=8&&x> -46.93&&x< -39.43&&y>-29.482&&y<-20.584
 if(u>=3&&x> -45.61&&x< -39.504&&y> -32.52&&y< -20.573)return true
 if(u&&x> -45.657&&x< -39.67&&y> -27.39&&y< -20.621)return true
 if(y>236)return dormHere(x,y)
 if(x>24.54&&x<74&&y> -48.9&&y<35.12){
  if(u<=2&&(x<33.32&&y>1.55&&y<5.106||x>=29.63&&x<=33.288&&y>=-31.14&&y<18.97))return true
  if(u===1&&x>=33&&x<=45.514&&y>-15.147&&y<-11.947)return true
  if(u<=2&&x>27.764&&x<69.349&&y>=18.578&&y<=34.653)return true
  if(u<=3&&x>28.61&&x<=63.134&&y>=-47.76&&y<=-30.675)return true
  if(u<=3&&x>63.107&&hypot(x-63.081,y+39.236)<8.338)return true
  if(u===1&&x>45.01&&x<68.134&&y> -23.8&&y< -5.244)return true
  if(u===1&&x>44.929&&x<48.289&&y> -31.1&&y< -23.448)return true
  return false
 }
 if(u<=3&&x> -25.098&&x<24.794&&y>-9.272&&y<10.003){
  if(u&&(x> -5.11&&x<3.02&&y>4.753&&y<9.214||x>4.934&&x<11.209&&y>5.736&&y<9.474))return false
  return y> -3.392||y>=-6.469&&x>=-13.477&&x<=-6.5||abs(x)<=6.633
 }
 if(x< -140)return u===1&&x> -215.68&&x< -157.3&&y>174.86&&y<217.21
 if(y>147)return u===1&&x>=-108.7&&x<=-49.29&&y>=168.3&&y<=201.7
 if(u<=2&&x>=-45.66&&x<=-40.462&&y>-33.705&&y<-27.578)return true
 if(x>=-51.48&&x<=-45.49&&y>=-69.47&&y<=62.3)return true
 if(x>=-108.12 && x<=-101.67 && u>=1 && u<=4){
  // The three corners are respectively square on the diagonal, octagonal
  // and circular. Stay within the interior wall even at the diagonals.
  const d=Math.abs(x+104.986)
  for(const [j,edge,rad] of [[1,-32.678,3.624],[2,8.332,3.449],[3,47.732,3.372]]){
   if(y>edge+.422||y<edge-rad)continue
   const v=Math.max(0,edge-y)
   if(j===1 ? d+v<rad-.498 : j===2 ? Math.max(d+.414214*v,v+.414214*d)<rad-.407 : hypot(d,v)<rad-.393)return true
  }
 }
 if(x>=-108.22&&x<=-50.92&&((y>=-69.46&&y<=-57.24)||(y>=-32.62&&y<=-20.24)||(y>=8.4&&y<=20.75)||(y>=47.89&&y<=62.28)))return true
 if(x>=-45.66&&x<=-24.95&&y>=6.41&&y<=9.78&&u<=2)return true
 if(x>=-109.6&&x<=-54.21&&y>=93.65&&y<=110.48)return true
 if(x>=-54.6&&x<=-44.14&&y>=101.19&&y<=110.39)return true
 if(u===2&&x>=-54.67&&x<=-43.8&&y>=90.28&&y<=101.7)return true
 if(u!==1)return false
 return x>=-55.68&&x<=-44.58&&y>=62.01&&y<=66.2||
 x>=-55.69&&x<=-51.85&&y>=65.7&&y<=91.46||
 x>=-109.58&&x<=-47.11&&y>=90.15&&y<=93.94||
 x>=-54.66&&x<=-45.66&&y>=93.72&&y<=101.32&&(y<=96.27||y>=99.48||x<=-52.91||x>=-46.98)
}
// Public promenade of the separate county venue. The player stays on the
// outside of the glass, on walkable stairs or the raised perimeter terrace.
// Coordinates are paired with modeler/civic.py, including the photo-fitted tilt.
const cityC=cos(.0822),cityS=sin(.0822)
function civicLevel(x,y){
 if(x> -144.31||x< -275.14||y>69.67||y< -49.32)return null
 const X=x+209.232,Y=y-10.441
 const u=abs(X*cityC+Y*cityS),v=abs(Y*cityC-X*cityS)
 if(hypot(u/39.8,v/35.76)<.899)return false
 const along=v>u
 const half=along?12.768:4.153,span=along?8.512:4.153
 const w=along?u:v,d=(along?v-39.113:u-44.039)-.543
 if(w<half+.47&&d>=-3.876&&d<12.823){
  if(d<=-.42){
   if(d> -2.26&&w>half-.31&&hypot(u/44.039,v/39.113)>.984)return false
   return 4.275
  }
  if(d<11.155){
   if(w>half-.467||d>-.217&&abs(w-(along?span*.5:0))<.483)return false
   const steps=clamp(d/4.641,0,1)+clamp((d-6.143)/4.641,0,1)
   return 4.275-2.082*steps
  }
  return .111
 }
 const q=hypot(u/44.039,v/39.113)
 if(q<.983)return 4.275
 if(q<1.004)return false
 return hypot(u/63.837,v/57.653)<1.008?.111:null
}
function blockedChannel(x,y){
 if(abs(y-65.702)<=2.506)return false
 if(x> -121.144&&y>53.885&&y<68.19)return false
 if(x< -138.794&&y>63.173&&y<77.546)return false
 return x<eastBank(y)+.368&&x>westBank(y)-.342
}
const waterCourse=[[-93,-119.22,-140.82],[-74,-120.382,-139.715],[-44,-120.866,-137.412],[-24,-122.391,-138.487],[16,-119.721,-136.597],[49,-121.21,-137.538],[61,-121.777,-138.152],[70,-121.777,-138.152],[88,-120.709,-138.379],[111,-120.597,-136.765],[161,-122.811,-139.638],[174,-123.954,-139.114],[212,-122.349,-137.729],[257,-121.331,-139.359],[293,-120.431,-136.537],[312,-120.682,-136.875],[327,-119.1,-140.971]]
function shore(y,idx){
 for(let j=1;j<waterCourse.length;j++){
  const a=waterCourse[j-1],b=waterCourse[j]
  if(y>=a[0]&&y<=b[0])return a[idx]+(b[idx]-a[idx])*(y-a[0])/(b[0]-a[0])
 }
 return idx===1?-119:-141
}
function eastBank(y){return shore(y,1)}
function westBank(y){return shore(y,2)}
// Cast grandstand. Lower front rails have just four breaks, and entry to the
// rostrum comes from the back row on either side, avoiding the two-metre drop.
let lowerStand=false
// Stand deck extends in a shallow arc at the centre. Keep the lower route
// and upper return distinct on both sides of the balustrade.
function standLip(d){return 1.14*Math.max(0,1-(d/14.48)**2)}
function standZ(x,y){
 if(lowerStand&&x< -24.82&&abs(y-144.4)<12.84)return .092
 const d=abs(y-144.4),w=-18.16-x
 if(d>56.62||w<0||x< -28.96)return .092
 if(d<14.5&&w>=4.94-standLip(d))return 4.67
 if(w<2.7)return d>14.28&&d<17.12||d>53.97?.08+1.076*Math.min(1,(w+.148)/2.7):1.156
 return 1.156+.348*Math.min(d<14.5?4:10,Math.max(0,(w-2.49)/.68))
}
function walkStand(x,y){
 const d=abs(y-144.4),w=-18.16-x
 if(d>56.58||w<-.37||x< -29.06)return true
 if(x< -28.35||d>56.26)return false
 if(w<.233)return d>14.55&&d<16.86||d>54.26
 if(w<2.856){
   if(abs(d-14.28)<.252||abs(d-17.12)<.254||abs(d-53.97)<.242)return false
 }
 if(w>2.59&&w<5.76&&abs(d-17.11)<.253)return false
 if(d<14.69&&w>4.473-standLip(d)&&w<5.145-standLip(d))return false
 if(d<14.48){
  if(w>=5.145-standLip(d)){
    if(w>9.8||d>14.17&&x> -26.714)return false
    if(abs(d-3.783)<.501||abs(d-11.35)<.514)if(abs(x+26.851)<.512)return false
  }
 }
 if(hypot(x-px,y-py)<.1&&abs(standZ(x,y)-standZ(px,py))>.39)return false
 return true
}
function plazaZ(x,y){
 const a=abs(x+35.441),b=abs(y-269.913),r=hypot(a,b)
 if(a<2.207&&b<6.881)return .089+.475*clamp((6.861-b)/1.15,0,1)
 if(r<5.38)return .564
 return .089
}
// The old door and half-turn stairs share an XY footprint but are at
// different heights. Up=0.5 denotes the return landing and western flight.
function labStair(x,y,u=up){
 return x> -106.89&&x< -102.42&&y>=-64.14&&y< -58.331&&u<=1
}
function can(x,y,isup=up){
 if(typeof rooms!=='undefined'&&rooms?.blocks(x,y,isup))return false
 const west=westStep(x,y,isup)
 if(west!==null)return west!==false
 if(labStair(x,y,isup)){
  if(x< -106.368||x> -102.958||y> -58.917)return false
  if(y< -60.452&&abs(x+104.655)<.364)return false
  if(y< -63.732&&x< -104.62&&isup===1)return false
  if(isup===0&&x>= -104.655){
   if(y> -59.061)return false
   if(y> -60.266&&x> -103.761)return false
  }
  if(labStair(px,py,up)&&up===0&&isup===up&&py> -60.722&&px>=-104.655&&x< -104.471)return false
  return true
 }
 if(isup<=1&&y< -64.14&&y> -64.515&&x> -106.916&&x< -104.431&&isup===1)return false
 let u=Math.round(isup)
 if(u===1&&x>47.16&&x<68.36&&y> -23.28&&y< -5.36){
  if(x>63.71&&x<64.36&&abs(abs(y+14.313)-5.162)>.747)return false
  if(x>49.5&&x<50.3&&abs(y+14.313)>2.026)return false
 }
 // A continuous boardwalk across the koi pond. Keep a little space
 // away from every unguarded water edge, even at an inside corner.
 if(!u&&x>33.96&&x<45.326&&y> -2.364&&y<15.092){
  const ok=x>36.783&&x<44.829&&y>7.691&&y<15.042||
   x>38.551&&x<42.131&&y>14.723||x<36.95&&y>9.391&&y<11.25||
   x>=34.642&&x<=36.179&&y>.071&&y<9.873||
   x>=34.643&&x<=40.218&&y>=-1.339&&y<.319||
   x>=38.586&&x<=40.219&&y>=.192&&y<=3.35||
   x>=38.587&&x<=44.444&&y>=2.804&&y<=4.387||
   x>=42.741&&x<=44.444&&y>4.241&&y<8.019
  if(!ok)return false
 }
 if(!u&&y>262.85&&y<276.97&&x> -42.54&&x< -28.34){
  const a=abs(x+35.441),d=hypot(a,y-269.913)
  if(d>4.72&&d<6.967&&a>1.922)return false
 }
 if(!u&&x< -17.75&&x> -29.06&&y>87.72&&y<201.08){
   const lower=lowerStand||px< -28.56&&abs(py-144.4)<12.87
   if(lower){
     if(x> -25.04||abs(y-144.4)>12.654)return false
   }else{
     if(!walkStand(x,y))return false
     if(x< -23.29&&abs(y-144.4)<14.54)return true
   }
 }
 if(!u&&x<-202.38&&x>-203.04&&abs(y-196)>1.96&&abs(y-196)<17.62)return false
 if(!u&&x>-174.66&&x<-169.71&&abs(y-196)>2.15&&abs(y-196)<17.42)return false
 if(!u&&x< -144.3&&y> -49.34&&y<69.68){
  const level=civicLevel(x,y)
  if(level===false)return false
  if(hypot(x-px,y-py)<.103&&abs((level??.092)-(civicLevel(px,py)??.092))>.254)return false
 }
 if((x< -219&&(x< -274.56||y< -47.42||y>68.683))||x>109.85||y>312.56||y< -126+.21*x||x>84&&y>-69||x< -119&&x> -141&&blockedChannel(x,y))return false
 if(!u&&abs(x)<6.487&&((y< -13.214&&y> -50.819)||(y< -54.285&&y> -59.844)))return false
 const link=pathStair(x,y,isup)
 if(link){
   if(link.v>link.r.width*.5-.241)return false
   const prev=pathStair(px,py,up)
   if(prev&&link.r===prev.r&&Math.abs(prev.d-link.d)<.097)return true
   return (link.d<.072&&u===link.r.floor)||(link.d>link.r.len-.072&&u===link.r.floor+1)
 }
 if(isup===up&&hypot(px-x,py-y)<.094){
   const prev=pathStair(px,py,up)
   if(prev&&prev.d>.071&&prev.d<prev.r.len-.071)return false
 }
 const laneNo=steps(x,y),prior=steps(px,py)
 if(laneNo){
  const across=laneNo===1?y-199.625:x+161.41,delta=laneNo===1?-x-55:y-174.5,len=laneNo===1?10:13.8
  if(Math.abs(across)>1.74)return false
  if(prior===laneNo)return true
  if(hypot(px-x,py-y)>.09)return true
  return (delta<.1&&u===0)||(delta>len-.1&&u===1)
 }
 if(prior&&hypot(px-x,py-y)<.09){
  const a=prior===1?-x-55:y-174.5
  if(a>=0&&a<=(prior===1?10:13.8))return false
 }
 if(x> -58.24&&x< -51.19&&y>23.97&&y<38.04){
  if(stair(x,y)){
   if(abs(x+55.77)>1.004&&abs(x+53.01)>1.004)return false
   const lane=x< -54.39?0:1
   if(flight>=0)return lane===flight%2
   return (lane===0?u!==4:u!==0)&&((u%2===0&&py<=27.01&&y<27.1)||(u%2===1&&py>=34.99&&y>34.9))
  }
  if(y>=27&&y<=35&&flight>=0)return false
  if((y<27&&u%2===0||y>35&&u%2===1)&&x> -57.88&&y>=24.36&&y<=37.64)return true
  if(x< -51.31)return false
 }
 if(flight!==-1)return false
 if(u&&!deck(x,y,u))return false
 const w=u>4?144:u?3200:W,arr=u?topfloor[u-1]:grid;
 const ax=Math.round(x*res+(u>4?520:u?2250:2790)),ay=Math.round(y*res+(u>4?320:u?850:1750))
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(a*a+b*b<=5){const j=ax+a+w*(ay+b);if(arr[j>>>3]&(1<<(j&7)))return false}
 return true
}
function height(x,y){
 if(!up&&(x>=-98.647&&x<=-43.669&&y>=117.736&&y<=162.319||x>=43.716&&x<=79.052&&y>=232.693&&y<=297.039))return .125
 if(up===1&&x>=-214.742&&x<=-169.826&&y>=175.514&&y<=216.443)return 8.25
 if(!up&&x< -144.3&&y> -49.34&&y<69.68){
  const h=civicLevel(x,y)
  if(typeof h==='number')return h
 }
 if(labStair(x,y)){
  const f=1.9*clamp((y+64.14)/3.42,0,1)
  if(up===1)return 3.91-f
  if(up===.5)return .11+f
  return .11-f
 }
 if(!up&&y< -76.3+.146*x&&Math.abs(x)<24)return .119
 const path=pathStair(x,y,up)
 if(path)return path.r.base+path.r.rise*path.d/path.r.len
 if(!up&&x>=-54.22&&x<-42.12&&y>89.22&&y<101.445){
  const a=clamp((y-89.25)/.894,0,1)*clamp((-42.14-x)/.82,0,1)*clamp((x+54.22)/.893,0,1)
  return .109+.223*a
 }
 if(up===2&&x> -54.54&&x< -43.38&&y>90&&y<101.55)return 7.887
 if(!up&&x< -157.1&&x> -168.8&&y>202&&y<217.36)return y>213.6&&x> -168.17&&x< -157.83?.33:.184
 if(x< -159.21&&x> -163.61&&y>=174.5&&y<=188.3)return .164+4.013*(clamp((y-174.5)/6.172,0,1)+clamp((y-182.128)/6.172,0,1))
 if(x< -140&&y>=165&&y<219)return .16+8.025*up+(up?0:hallHeight(x,y))
 if(x< -45.37&&x> -109.28&&y>164.41&&y<=202.32){
  if(!up&&y<168.71&&(abs(x+60.066)<1.9||abs(x+95.622)<1.9))
   return .111+.585*clamp((y-166.414)/1.431,0,1)
  if(x> -49&&y>168.88)return .103+.593*clamp((-45.51-x)/1.65,0,1)
  if(x<= -49&&y>168.523)return .696+5.3*up
 }
 if(!up&&x> -47.42&&x< -23.451&&y>257.927&&y<281.884)return plazaZ(x,y)
 if(y>236&&up)return .126+up*3.49
 if(up===1&&x>47.24&&x<69&&y< -5&&y> -24)return 3.914+readerHeight(x,y)
 if(up===3&&x> -89.39&&x< -73.221&&y>99.699&&y<110.51){
  const t=x+77.478
  return 11.536+.126*(clamp(t/.234+.5,0,1)+clamp((t-1.395)/.234+.5,0,1)+clamp((t-2.79)/.234+.5,0,1))
 }
 if(up||flight>=0)return .11+3.8*up
 if(x> -44.112&&x< -39.093&&y> -33.556&&y< -20.974){
  const a=Math.min(1,(x+44.112)/2.182,(-39.093-x)/.983)
  const b=clamp(Math.min(y+33.556,-20.974-y)/.402,0,1)
  return .112+.207*a*b
 }
 if(x>-45.315&&x<-24.776){
  if(y> -61.898&&y<4.76)return .101
  if(y>5.714&&y<10.432)return .112+.37*clamp((x+45.315)/1.066,0,1)
  if(x>-39.025&&x<-30.209&&y>=4.691&&y<=11.458)return .073+.41*clamp(Math.min(y-4.69,11.46-y)/1.02,0,1)
  if(x>-39.846&&x<-30.941&&y>11.454&&y<25.44)return .094
 }
 // Two shallow risers to each quay, a single horizontal span.
 if(x < -110.57 && x > -154.26){
  if(x>=-124 && x<=-114.417 && y>53.332 && y<68.812){
   return .069+.174*clamp((-114.404-x)/.357,0,1)+.151*clamp((-114.892-x)/.29,0,1)
  }
  if(x<=-137 && x>=-145.949 && y>62.593 && y<78.072){
   return .11+.133*clamp((x+145.95)/.337,0,1)+.151*clamp((x+145.432)/.29,0,1)
  }
  if(Math.abs(y-65.702)<2.94&&x< -120.72&&x> -139.02)return .394
  if(x> -116.37&&y<218.45&&y> -79.6)return .069
  if(x<-145&&y>59.3&&y<163.4)return .11
 }
 if(x>-29.607&&x< -26.378&&y>74.93&&y<87.721)return .118
 if(x<-45&&x>-109&&y>-70&&y<110)return .11
 if(x<-141&&y>163&&y<212)return .15
 if(y>163&&y<212&&x<-46||y>244||x<-46&&y>125)return .125
 if(x>=-29&&x<=-18.14&&y>=87.78&&y<=201.02)return standZ(x,y)
 if(x>=-18.74&&x<=76.38&&y>=53&&y<=230)return .097
 if(x>33.68&&x<45.324&&y> -2.347&&y<16.073){
  if(y>15.039&&(x<38.47||x>42.383))return .106
  return .107+.308*clamp(Math.min((x-33.68)/.881,(16.016-y)/.984),0,1)
 }
 if(x>=25.05&&x<26.137&&y>1.941&&y<4.743)return .11+.376*clamp((26.14-x)/1.049,0,1)
 if(x>=25.05&&x<74.6&&y> -51.31&&y<48.33)return .106
 if(abs(x)<25.05&&y> -9.074&&y<13.589){
  if(abs(x)<7.113&&y< -7.8)return .073+.413*clamp((y+9.061)/1.029,0,1)
  if(abs(x)<2.973&&y>11)return .079+.407*clamp((13.314-y)/1.052,0,1)
  if(y> -6.673&&y<9.832||y> -8.048&&y<12.212&&abs(x)<6.649)return .486
  return .089
 }
 return .064
}
function step(x,y){
 if(!can(x,y))return
 const west=westStep(x,y,up)
 if(west!==null){up=west;px=x;py=y;return}
 if(westStep(px,py,up)!==null)up=Math.round(up)
 if(labStair(x,y)){
  if(x< -104.655)up=.5
  else if(up===.5)up=1
  px=x;py=y
  return
 }
 if(labStair(px,py)&&up===.5)up=0
 const before=steps(px,py),walkUp=pathStair(px,py,up)
 lowerStand=(lowerStand||px< -28.56)&&x> -29.06&&x< -25.039&&abs(y-144.4)<12.68
 px=x;py=y
 const run=pathStair(x,y,up)
 if(run){up=run.level;return}
 if(walkUp){up=Math.round(up);return}
 let k=steps(x,y)
 if(k){up=k===1?(-x-55)/10:(y-174.5)/13.8;return}
 if(before)up=Math.round(up)
 if(stair(x,y)){
  if(flight<0)flight=up-(up%2===(x< -54.39?0:1)?0:1)
  up=flight+(flight%2?(35-y)/8:(y-27)/8)
 }else if(flight>=0){up=Math.round(up);flight=-1}
}
function move(dx,dy){
 const parts=Math.ceil(hypot(dx,dy)/.061)
 for(let j=0;j<parts;j++){
  if(dx)step(px+dx/parts,py)
  if(dy)step(px,py+dy/parts)
 }
}
function toLevel(n){
 let a=px,b=py
 if(a<-45.51&&a> -108.46&&b>-69.5&&b<62.3&&deck(a,b,n)&&can(a,b,n)&& (n!==0||deck(a,b,1))){up=n;flight=-1}
 else{px=-48.53;py=19.35;yaw=0;pitch=0;up=n;flight=-1}
 key.clear();eye=1.64+height(px,py);sheet();dirty=true;tell('教学区   ·   '+(n+1)+' 层')
}

const lights=[
 ['课间',0x508bcd,0xd1e1ef,0xfff3dc,2.679,0xc5dbf5,0xe5d8c2,1.911,.00297,[.578,.955,.523]],
 ['夕照',0x628dc0,0xf9caa8,0xffb15e,3.197,0xe2dcf6,0xeec6b4,1.631,.00361,[-1,.322,.227]],
 ['晚自习',0x142853,0x516786,0x98b3ee,.414,0x7b98d8,0x9396b5,.619,.0063,[.42,.84,-.7]]];
const tint={value:0};
const glsl=`
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 u=fract(p);u=u*u*(3.-2.*u);vec2 f=floor(p);return mix(mix(hash(f),hash(f+vec2(1,0)),u.x),mix(hash(f+vec2(0,1)),hash(f+1.),u.x),u.y);}
float ridge(vec2 p){vec2 f=abs(fract(p)-.5);vec2 t=smoothstep(vec2(.455),vec2(.497),f);return max(t.x,t.y);}
`;
const screenLife=renderPause(cv,()=>{
 key.clear();release()
},()=>{
 key.clear();release()
 // Even a completely still first-person camera has to submit a new frame.
 // Reset cached views; texture handles from the previous context are gone.
 prev=performance.now();lastX=1e6;dirty=true
 renderer.shadowMap.needsUpdate=true
 channelMirror?.invalidate();pondMirror?.invalidate()
 if(effects)resize()
})
function initGraphics(){
 renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:"high-performance"});
 screenLife.watch(renderer.getContext())
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 scene=new T.Scene();scene.fog=new T.FogExp2(0xcddddc,.0048);
 cam=new T.PerspectiveCamera(69,innerWidth/innerHeight,.053,780);cam.rotation.order="YXZ";
 scene.add(cam);hemi=new T.HemisphereLight(0xddeeff,0xe6ddcb,1.64);scene.add(hemi)
 sun=new T.DirectionalLight(0xffdfbe,2.45);scene.add(sun,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00012;sun.shadow.normalBias=.032;
 Object.assign(sun.shadow.camera,{left:-57,right:57,top:57,bottom:-57,near:2,far:270});sun.shadow.camera.updateProjectionMatrix();
 sky=new T.Mesh(new T.SphereGeometry(600,36,19),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{overcast,skyTime,windLoad:breeze,high:{value:new T.Color()},low:{value:new T.Color()},dir:{value:new T.Vector3()},tint},
 vertexShader:'varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 pos;uniform vec3 high,low,dir;uniform float tint,overcast,skyTime,windLoad;`+glsl+atmosphere}));
 scene.add(sky)
 worldmat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,roughness:.84,metalness:0});

 // Only the linear intermediate scene pass needs protection against zero face derivatives.
 // Three defines TONE_MAPPING for our direct framebuffer pass; that path stays unchanged.
 const flatNormalChunk=T.ShaderChunk.normal_fragment_begin.replace(
  'vec3 normal = normalize( cross( fdx, fdy ) );',
  `#ifdef TONE_MAPPING
   vec3 normal = normalize( cross( fdx, fdy ) );
  #else
   vec3 normalSource = cross(fdx, fdy);
   vec3 normal = dot(normalSource,normalSource)>1.e-18 ? normalize(normalSource) : vec3(0.,0.,1.);
  #endif`);
 worldmat.defaultAttributeValues={surfaceShadow:[0,0]}
 worldmat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,contactSettings,humanField,weatherField,{houseLights,tableLight})
  s.uniforms.campusLamps=lampField;s.uniforms.campusPrint=campusPrint;s.uniforms.campusDaylight=lighting.field;s.uniforms.tuning=lighting.settings;s.uniforms.sunPhase=sunPhase;s.uniforms.simpleLighting=lighting.fallback;
  s.uniforms.windLoad=breeze;s.uniforms.rainWet=wet;s.uniforms.sectionLevel=sectionLevel;s.uniforms.tod=tint;s.uniforms.sportsTitleApronMode=apronMode;
  s.vertexShader=contactVertex+'uniform float skyTime,windLoad;attribute float kind; varying float kindV; varying vec3 pWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec4 wp1=vec4(position,1.);
    #ifdef USE_INSTANCING
    wp1=instanceMatrix*wp1;
    if(kind>132.5&&kind<133.5){
     // Rotate only the three stamped blades inside the original guard.
     float spin=skyTime*(7.11+.92*fract(abs(instanceMatrix[3].x*.66)));
     float c=cos(spin),s=sin(spin);
     vec2 axle=vec2(0.,.456);
     transformed.xy=mat2(c,s,-s,c)*(position.xy-axle)+axle;
     wp1=instanceMatrix*vec4(transformed,1.);
    }
    if(kind>77.5&&kind<78.5){
     float d=length(instanceMatrix[3].xyz-cameraPosition);
     float below=smoothstep(4.991,10.41,d);
     transformed.y=mix(position.y,-.014,below);
     float gust=sin(skyTime*2.414-.935*wp1.x+.19*wp1.z);
     float wave=sin(skyTime*4.621-3.85*wp1.x+1.663*wp1.z);
     float sway=windLoad*(.123+.195*gust+.14*wave)*max(0.,transformed.y);
     transformed.xz+=sway*vec2(instanceMatrix[0].x-.411*instanceMatrix[0].z,instanceMatrix[2].x-.411*instanceMatrix[2].z);
     wp1=instanceMatrix*vec4(transformed,1.);
    }
    #endif
    pWorld=(modelMatrix*wp1).xyz;
    contactPoint();
    kindV=kind;`)
  s.fragmentShader=tableHeader+hallHeader+humanHeader+contactHeader+lampHeader+'uniform sampler2D campusPrint; varying float kindV; varying vec3 pWorld; uniform float tod; uniform float sportsTitleApronMode,sectionLevel,rainWet;\n'+cutArea+glsl+weatherHeader+detailGLSL+lightHeader+V.vv+V.XA+s.fragmentShader.replace('#include <normal_fragment_begin>',flatNormalChunk+waterNormal+'\n if(k==78){normal=vec3(viewMatrix*vec4(normalize(vec3(.156*N.x,.98,.194*N.z)),0.));}\n').replace('#include <color_fragment>',`
   #include <color_fragment>
   bool section=sectionLevel>0.&&inStudy(pWorld);
   int k=int(kindV+.5);
   vec3 N=normalize(cross(dFdx(pWorld),dFdy(pWorld)));vec3 vv=normalize(cameraPosition-pWorld);
   float dist=length(cameraPosition-pWorld);
   vec2 uv=abs(N.y)>.65?pWorld.xz:vec2(abs(N.x)>.65?pWorld.z:pWorld.x,pWorld.y);
   float nearA=1.-smoothstep(14.,60.,dist);
   float grain=mix(hash(floor(uv*190.)),.5,smoothstep(.9,19.,dist));
   vec3 emit=vec3(0.),litPool=vec3(0.);
   ${surfaceColor}if(k==10){diffuseColor.rgb*=.85+.24*grain;diffuseColor.rgb*=.93+noise(uv*90.)*.14;}else if(k==11){emit=vec3(.105,.06,.44);}else if(k==1){
     vec3 R=reflect(-vv,N);float f= .27+.56*pow(1.-abs(dot(N,vv)),3.);
     vec3 refl=mix(vec3(.042,.086,.075),vec3(.43,.64,.84),smoothstep(-.2,.6,R.y+.13*noise(uv*.55)));
     emit=refl*f*(1.-.92*tod)+vec3(1.,.58,.235)*tod*step(.44,hash(floor(uv/vec2(4.,3.8))))*.89;
     if(pWorld.y<1.74&&pWorld.z< -64.&&pWorld.z> -89.&&pWorld.x> -110.&&pWorld.x< -51.)emit=refl*f*(1.-.93*tod);
     diffuseColor.rgb*=.83;
   }else if(k==2){
     vec2 t=uv*vec2(4.1,12.);t.x+=mod(floor(t.y),2.)*.5;
     diffuseColor.rgb*=(.77+.25*hash(floor(t))+.068*grain);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.32,.24),ridge(t)*nearA*.34);
   }else if(k==3||k==${V.a2}){
     vec2 t=uv*vec2(1.14,1.67);
     float joints=fineLine(t,.005);
     float dirt=noise(.426*uv)+.369*noise(2.873*uv)+.142*noise(7.42*uv);
     float tendril=noise(9.79*uv)+.43*noise(4.188*uv)+.206*noise(uv*37.68);
     float aged=smoothstep(1.04,1.436,dirt+.39*tendril);
     float slabs=.892+.164*hash(floor(t))+.079*noise(uv*23.)+.162*(grain-.5);
     slabs-=.514*joints+.175*aged+.084*(tendril-.786)+.067*(noise(49.33*uv)-.5);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.926,.957,.793),aged*.8);
     if(k==${V.a2}){
       float blend=asphaltAtCampusApron(vec2(pWorld.x,-pWorld.z));
       float aggregate=.84+.11*noise(uv*17.)+.08*grain;
       vec3 baseGray=vec3(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
       diffuseColor.rgb=mix(diffuseColor.rgb,baseGray*vec3(1.01,1.,.985),blend*.66);
       slabs=mix(slabs,aggregate,blend);
     }
     diffuseColor.rgb*=slabs;
   }else if(k==4){diffuseColor.rgb*=.76+.16*grain+.21*noise(uv*1.7);}
   else if(k==5){
     vec2 ground=pWorld.xz;
     float slope=noise(ground*.211)+.48*noise(ground*.562)+.37*noise(ground*2.1);
     float dry=smoothstep(.981,1.493,slope+noise(ground*12.27)*.173);
     float grit=noise(ground*37.12)+.491*noise(ground*84.5);
     vec3 grass=mix(vec3(.074,.178,.019),vec3(.185,.274,.035),smoothstep(.29,1.17,slope));
     grass=mix(grass,vec3(.28,.266,.081),dry*.663);
     diffuseColor.rgb=grass*(.922+.175*noise(.74*ground)+(.54*(grit-.74)+.53*(grain-.53))*(1.-smoothstep(5.6,23.,dist)));
     float apron=sportsTitleApronWeight(pWorld,N.y);
     if(apron>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.267,.259,.248)*(.92+.12*noise(uv*13.)+.045*grain),apron);
   }
   else if(k==78){
    N=normalize(vec3(N.x*.21,.93,N.z*.17));
    if(pWorld.x> -10.&&pWorld.x<73.&&pWorld.z< -52.&&pWorld.z> -232.){
     vec2 t=pWorld.xz;
     float g=noise(t*.117)+.654*noise(t*.342)+.387*noise(t*1.133)+.206*noise(t*4.46)+.178*noise(t*24.);
     float wear=pow(clamp(1.-abs(t.x-32.42)*.074,0.,1.),3.5)*pow(max(0.,1.-abs(abs(t.y+141.17)-51.5)*.112),1.38);
     float dry=smoothstep(1.239,1.699,g+.506*wear);
     diffuseColor.rgb=mix(vec3(.161,.348,.028),vec3(.58,.36,.114),dry)*(.26+3.06*diffuseColor.g+.272*noise(t*2.74));
    }else diffuseColor.rgb*=.821+.458*noise(pWorld.xz*2.98);
   }
   else if(k==6){emit=vec3(1.,.8,.46)*(.57+1.7*tod);}
   else if(k==7){emit=vec3(.24,.38,.52)*(.14+.57*noise(uv*vec2(2.,12.)))*(1.-tod);}
   else if(k==9){diffuseColor.rgb*=.77+.39*noise(uv*vec2(8.,90.));}
   else {diffuseColor.rgb*=.94+.095*noise(uv*4.)+.037*grain;}
   ${roomLight}
   ${patina(V.a2)}
   if(section) {
    if(pWorld.y>sectionLevel)discard;
    emit+=diffuseColor.rgb*.268*(1.-tod*.6);
    if(pWorld.y>sectionLevel-.069)emit+=vec3(.371,.115,.056);
   }
   if(tod>.9){
    vec2 g=vec2(pWorld.x,-pWorld.z);
    vec3 pools=campusGlow(pWorld,N,skyFraction,.16);
    litPool=diffuseColor.rgb*pools*(.61+.336*abs(N.y));
    emit+=litPool+diffuseColor.rgb*vec3(.023,.032,.056)*skyFraction;
    // Paired floodlight pools on either side of the running track. Keep
    // the spill clear of the nearby teaching block and the dormitory rooms.
    if(g.x> -29.&&g.x<83.4&&g.y>57.&&g.y<224.&&pWorld.y<10.3){
     vec2 f=abs(g-vec2(32.42,144.13));
     vec2 q=(f-vec2(29.12,36.53))*vec2(.0303,.0261);
     float mask=(1.-smoothstep(48.,53.,f.x))*(1.-smoothstep(66.,82.,f.y));
     float beam=exp(-dot(q,q))+.29*exp(-.00051*dot(f,f));
     float spill=(.297+.48*abs(N.y)+.202*max(0.,N.x))*mask;
     emit+=diffuseColor.rgb*vec3(.679,.76,.891)*beam*spill;
    }
    if((k==58||k==31||k==59)&&abs(g.x+35.441)<2.4&&abs(g.y-269.913)<1.09){
     float h=pWorld.y;float xx=abs(g.x+35.441);
     float shine=exp(-pow(abs(xx-1.541)/(.285+.086*h),2.)-.353*h)+.412*exp(-1.44*xx*xx-16.*(h-4.46)*(h-4.46));
     emit+=vec3(.49,.28,.09)*shine;
    }
    if(g.x>-45.85&&g.x< -44.67&&abs(g.y+25.22)<2.736&&pWorld.y<3.42){
      float wash=.16+.6*pow(max(0.,pWorld.y/3.43),3.)+.21*exp(-.4*pow(abs(g.y+25.22),2.));
      emit+=diffuseColor.rgb*vec3(.84,.89,1.)*wash;
    }
    if(g.x>-108.&&g.x< -56.&&g.y>20.&&g.y<51.){
      float fade=smoothstep(-108.,-94.,g.x)*(1.-smoothstep(-59.5,-56.,g.x));
      float glow=exp(-.042*pow(abs(g.x+60.3),2.)-.013*pow(abs(pWorld.y-11.8),2.)-.016*pow(abs(g.y-33.7),2.));
      emit+=fade*diffuseColor.rgb*(vec3(1.36,1.28,1.41)*glow+vec3(.096,.115,.31));
      vec2 tile=uv*vec2(.475,.43);vec2 v=fract(tile)-.5;
      float fleck=(1.-smoothstep(.004,.072,dot(v,v)))*step(.784,hash(floor(tile)));
      emit+=vec3(.018,.025,.34)*fleck*fade*smoothstep(2.,6.,pWorld.y);
    }
    vec2 nearest=vec2(mod(g.x+175.,18.)-9.,abs(g.y+108.-g.x*.21)-14.);
    float roadLight=(abs(g.x)>9.?exp(-dot(nearest,nearest)*.055):0.);
    float entry=exp(-.009*(g.y+81.)*(g.y+81.)-.005*g.x*g.x);
    float lamps=exp(-.101*pow(abs(abs(g.x+35.5)-4.8),2.)-.1*pow(abs(mod(g.y+76.5,15.)-7.5),2.));
    emit+=vec3(1.,.64,.34)*diffuseColor.rgb*(.69*entry+1.2*roadLight+1.12*lamps)*(1.-smoothstep(.1,13.,pWorld.y));
    if(abs(g.y+81.-.146*g.x)<3.&&pWorld.y>5.2&&abs(g.x)<8.8&&k!=8)emit+=diffuseColor.rgb*vec3(1.03,.65,.29);
   }
  `).replace('#include <fog_fragment>',T.ShaderChunk.fog_fragment.replace('vFogDepth * vFogDepth','vFogDepth * vFogDepth * (k==80?.547:1.)')).replace('#include <aomap_fragment>',bakeAmbient+humanReceiver+'if(tod>.9)totalEmissiveRadiance-=litPool*(1.-sunMask);\n').replace('#include <opaque_fragment>',`
   ${hallTone}
   ${exhibitionTone}
   ${tableTone}
   ${courtTone}
   if(k!=6&&k!=11&&k!=23&&k!=24)outgoingLight*=getContact();
   #include <opaque_fragment>
   #ifndef TONE_MAPPING
   float gloss=0.;
   if(k==7)gloss=.82;
   else if(k==1)gloss=.46;
   else if(k==39)gloss=.185;
   else if(k==40)gloss=.368;
   else if(k==48)gloss=.611;
   else if(k==49)gloss=.212;
   else if(k==10||k==18||k==30)gloss=.196;
   else if(k==93)gloss=.478;
   else if(k==94)gloss=.279;
   else if(k==134)gloss=.237;
   else if(k==135||k==136)gloss=.083;
   else if(k==14||k==20)gloss=.164;
   else if(k==3)gloss=.047;
   gl_FragColor.a=1.-max(gloss,puddle*.775);
   #endif
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.139,puddle);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emit;')
 }
 effects=cameraEffects(renderer,cam,scene);setTime(0);resize()
}
function setTime(i){
 day=i;sunPhase.value=i;const [name,a,b,c,st,d,e,ht,f,vec]=lights[i]
 $('airTime').textContent=$('hour').textContent=name;sun.color.set(c);sun.intensity=st;hemi.color.set(d);hemi.groundColor.set(e);hemi.intensity=ht
 scene.fog.color.set(b);scene.fog.density=f;tint.value=i===2?1:0;
 const u=sky.material.uniforms;u.high.value.set(a);u.low.value.set(b);u.dir.value.set(...vec).normalize()
 lastX=1e6;dirty=true
}
function resize(){
 if(!renderer||screenLife.paused)return;
 let w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
 const finder=reading?.aperture
 if(finder?.isConnected&&reading.lens){
  const box=finder.getBoundingClientRect()
  if(box.width&&box.height){
   const [width,height]=inscribe(box.width,box.height,reading.lens)
   const left=box.left+(box.width-width)/2,top=box.top+(box.height-height)/2
   const face=finder.querySelector('.filmFace')
   Object.assign(cv.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
   if(face)Object.assign(face.style,{width:width+'px',height:height+'px'})
   w=Math.max(1,Math.round(width));h=Math.max(1,Math.round(height))
  }
 }else if(cv.style.width){
  for(const k of ['left','top','width','height'])cv.style.removeProperty(k)
 }
 if(reading?.lens)cam.fov=fovFor(reading.lens,w/h)
 renderer.setPixelRatio(renderRatio(graphicsProfile,w,h,devicePixelRatio));
 renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 effects.resize(cv.width,cv.height,RENDER_PROFILES[graphicsProfile].ambientOcclusion)
 dirty=true;
}
function setGraphicsProfile(profile){
 if(!Object.hasOwn(RENDER_PROFILES,profile))return;
 graphicsProfile=profile;lastX=1e6;details.profile(profile);
 for(const id of ['coverGraphics','graphics']){
  const button=$(id),smooth=profile==='smooth';
  button.setAttribute('aria-pressed',String(smooth));
  button.textContent=smooth?'画质 · 流畅':'画质 · 细节';
 }
 resize();
}
setGraphicsProfile(store.get('graphics',initialSmooth?'smooth':'detail'))
for(const id of ['coverGraphics','graphics'])$(id).onclick=()=>{
 if(booting&&!ready)return
 setGraphicsProfile(graphicsProfile==='detail'?'smooth':'detail')
 store.set('graphics',graphicsProfile)
}

let landscape=innerWidth>innerHeight;
window.addEventListener('resize',()=>{
 const nextLandscape=innerWidth>innerHeight;
 // An orientation switch replaces the touch coordinate frame. Do not
 // reuse a held stick vector or a drag origin measured before rotation.
 if(nextLandscape!==landscape){landscape=nextLandscape;resetTouch();resetLook()}
 resize()
})

async function load(meter){
 let clockSource;
 const soil=groundField(),compactBatch=campusIndex(T),solids=new WeakMap()
 const distance=horizon(T,()=>graphicsProfile==='smooth')
 const reflectOK=!matchMedia("(pointer:coarse)").matches && renderer.extensions.has("EXT_color_buffer_float")
 const contactsReady=initialShading(renderer)
 const res=await getAsset('./assets/'+firstFiles[0])
 if(!res.ok)throw Error('校园模型下载失败，请刷新页面。')
 const raw=new Uint8Array(await res.arrayBuffer())
 const feed=await openWorld(raw,__SG_STREAMS__)
 const attachContact=(await contactsReady)(feed)||(()=>{})
 const roof=rainCover()
 const cameraData=collectBoom(feed.meta,roof.add)
 const allFaces=feed.meta.blocks.reduce((v,g)=>v+g[0],0)
 let spent=performance.now()
 const meta=feed.meta,geos={}
 let totalFaces=0
 let blockIndex=-1;
 const mats=meta.mats.map((m,i)=>[...m.slice(0,3).map(c=>Math.floor(c*255)),m[3],meta.ink?.[i]])
 for(const group of meta.blocks){
  const [count,plant,skip,legacy,layer]=group
  const data=feed.block(count)
  let off=0
  blockIndex=legacy??(blockIndex+1);
  const pos=new Float32Array(count*9),col=new Uint8Array(count*9),kind=new Uint8Array(count*3)
  for(let j=0;j<count;j++,off+=10){
   const mid=data[off+9];
   let m=mats[mid];
   if(!plant&&blockIndex>=0&&blockIndex<49&&(mid===84||mid===118||mid===85||mid===113||mid===94)){
    const x=(data[off]+data[off+3]+data[off+6])/3000,y=(data[off+1]+data[off+4]+data[off+7])/3000,z=(data[off+2]+data[off+5]+data[off+8])/3000;
    if(obsoleteDormBedding(mid,x,y,z)){pos.fill(0,9*j,9*j+9);continue}
    if(mid===84||mid===118)m=standColors(mid,x,y,z,m);
   }
   for(let a=0;a<3;a++){
    let p=j*9+a*3,q=off+a*3
    pos[p]=data[q]/1000;pos[p+1]=data[q+2]/1000;pos[p+2]=-data[q+1]/1000;
    if(m[4]){
     col[p]=m[4][1+2*a];col[p+1]=m[4][2+2*a];col[p+2]=m[4][0]
    }else{col[p]=m[0];col[p+1]=m[1];col[p+2]=m[2]}
    kind[3*j+a]=m[3]
   }
   if(!plant&&!skip&&blockIndex!==43){
    let p=j*9,x=pos[p],y=-pos[p+2],z=pos[p+1],b=pos[p+3],c=-pos[p+5],d=pos[p+4],e=pos[p+6],f=-pos[p+8],g=pos[p+7]
    wall(x,y,z,b,c,d,e,f,g)
    if(Math.max(z,d,g)>19.36&&x>-51&&x< -36&&y>-32&&y< -17){for(let u=5;u<=8;u++)wall(x,y,z,b,c,d,e,f,g,u)}
    if(x> -220&&x<90&&y>-84&&y<310)for(let u=1;u<((y<119||y>236)&&x>-120?5:2);u++)wall(x,y,z,b,c,d,e,f,g,u)

   }
  }
  // The 119 reservoir lid is only 12 mm below the animated surface.
  // Move that lid down after its original footprint has been registered
  // so low-precision depth buffers never fight the live canal at a distance.
  if(!plant&&blockIndex===37&&count===108&&data[269]===71&&data[262]===-1599){
   for(let m=24*9+1;m<36*9;m+=3)pos[m]-=1.36
  }
  if(plant==='@食堂 · 壁扇与护罩'&&count===1060&&data[1369]===1008&&data[1479]===1008)kind.fill(133,136*3,148*3)
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3,true));geo.setAttribute('kind',new T.BufferAttribute(kind,1));
  const i=blockIndex;
  if(!plant||layer==='kit')attachContact(geo,totalFaces,count)
  totalFaces+=count
  const rawFaces=plant?unlace(geo,plant,data):trimOriginal(geo,i,data,skip)
  if(!rawFaces){geo.dispose();continue}
  cameraData.block(rawFaces===data?group:[rawFaces.length/10,...group.slice(1)],rawFaces)
  if(performance.now()-spent>=32){
   meter.model('搭建教学楼和球场',3+40*totalFaces/allFaces)
   await breathe();spent=performance.now()
  }
  let oldPlinthPaving;
  // Restore the 117 customizations only on the original geometry that they address.
  if(!plant&&!skip&&i>=0&&i<49){
   if(i===0&&count===43444){
    V.O7(geo,i,rawFaces);
    if(V.G7(geo,i,rawFaces))V.V7(T,scene);
    V.k7(T,scene,geo,i,rawFaces);
    V.L7(geo,i,rawFaces);
    if(V.U7(geo,i,rawFaces))V.F7(T,scene);
    if(reflectOK)clockSource=V.IA(geo,rawFaces);
    V.D7(geo,i,rawFaces,clockSource?.geometry);
   }
   if(i===7&&count===55176&&clockSource){
    V.EA(T,geo,i,rawFaces);
    if(reflectOK)reflection=V.PA(scene,sky,clockSource,rawFaces);
   }

   if(i===30){
    const n=scene.children.length;
    if(V.mv(T,scene,i,rawFaces,col))canopyControl=V.bv(T,geo,i,rawFaces,scene.children[n]);
    V.pv(geo,i,rawFaces);
   }
   if(i===9)V.q7(geo,i,rawFaces);
   if(i===14)V.J7(T,geo,i,rawFaces);
   if(i===5&&count===48110)V.Av(scene,pos,col,rawFaces);
   if(i===21||i===23)V.nb(T,geo,i,rawFaces);
   if([2,12,37,39].includes(i))V.Rv(geo,i,rawFaces);
   if(i===6){
    const mask=V.W7(i,rawFaces);
    if(mask)V.X7(T,scene,geo,mask);
   }
   if(i===44){
    const original=geo.clone();
    if(V.Cv(geo,i,rawFaces,mats[0]))oldPlinthPaving=original;
    else original.dispose();
   }
   if(i===24)V.GA(geo,i,rawFaces);
  }
  for(const g of oldPlinthPaving?[geo,oldPlinthPaving]:[geo]){
   let compact
   if(!g.index)compact=flatNormals(g.attributes.position.array)
   else{
    g.computeVertexNormals()
    compact=Int8Array.from(g.attributes.normal.array,n=>Math.round(n*127))
   }
   g.setAttribute("normal",new T.BufferAttribute(compact,3,true));
  }
  if(layer==='kit'||(!plant&&i>=49&&!layer)){
   if(!plant&&!geo.index&&!geo.groups.length){
    const panels=opaquePanels(geo.attributes.position.array)
    if(panels.length)solids.set(geo,panels)
   }
   if(!(__LOCAL_TEST__&&globalThis.__qa?.noIndex))compactBatch(geo)
   campusBounds(T,geo)
  }
  if(plant){geos[plant]=geo;continue}
  if(i!==43)soil.block(rawFaces,mats)
  if(layer==='pond'){geo.dispose();continue}
  const film=layer==='glass'||layer==='curtain'
  const o=new T.Mesh(geo,film?panels(layer,glsl):worldmat);o.castShadow=!film;o.receiveShadow=!film;if(film)o.renderOrder=layer==='glass'?3:5;o.frustumCulled=true;if(!geo.boundingSphere)geo.computeBoundingSphere();scene.add(o)
  if(i>=49&&!layer)distance.track(o,i)
  o.name=meta.names?.[i]||('block '+i);
  if(i===31&&!skip)V.j7(o,i,rawFaces);
  if(i===40&&!skip)V.Z7(o,i,rawFaces);
  if(oldPlinthPaving){
   oldPlinthPaving.computeBoundingSphere();
   campusPlinthSurfaces={mesh:o,inside:geo,outside:oldPlinthPaving};
  }
  if(i===43&&count===33718&&!skip)legacyStreet=o;
  if(i===37&&!skip)apronOK=V.WA(i,rawFaces,kind);
  if(!skip&&[5,37,45].includes(i)){
   const overlay=V.LA(geo,i,rawFaces)||V.OA(geo,i,rawFaces)||V.Ev(geo,i,rawFaces);
   if(i===45&&overlay)syncArenaOverlap=V.kA(geo,i,rawFaces);
   const banks=V.DA(T,geo,i,rawFaces,roadY,worldmat);
   if(banks)scene.add(banks);
   const xujiangangGround=V.I7(geo,i,rawFaces,worldmat);
   if(xujiangangGround)scene.add(xujiangangGround);
   if(overlay||banks||xujiangangGround)exteriorLegacyOverlays.push({mesh:o,full:worldmat,filtered:[worldmat],banks,xujiangangGround});
  }
 }
 feed.finish()
 attachContact.check?.(totalFaces)
 lightStreets(T,scene,meta,tint,overcast,sectionLevel)
 meter.model('布置看台和食堂',43);await breathe()
 showCherries=cherrySeason(scene,worldmat,tint)
 groundsLayer=await addSchool(scene,worldmat,cameraData)
 for(const edge of groundsLayer.barriers)line(...edge)
 meter.model('布置教室',44);await breathe()
 meadow=soil.finish(scene,worldmat)
 roof.finish()
 rooms=createClassroom({T,scene,meta,geos,worldmat,renderer,cameraData})
 fixedFurniture(meta);furnish=makeFurnishings(scene,geos,worldmat,meta.kits)
 let plant=0,nplants=Object.keys(meta.plants).length
 const trees=canopyMaterial(glsl,tint,sky.material.uniforms.dir)
 for(const [name,rows] of Object.entries(meta.plants)){
  let list=rows.map(vals=>new T.Matrix4().set(vals[0],vals[2],-vals[1],vals[3], vals[8],vals[10],-vals[9],vals[11], -vals[4],-vals[6],vals[5],-vals[7],0,0,0,1))
  for(let m of list){
   let x=m.elements[12],y=-m.elements[14]
   if(!/黄杨|女贞|红叶/.test(name)){line(x-.16,y,x+.16,y);line(x,y-.16,x,y+.16)}
  }
  fitTrees(name,list)
  addWingTrees(name,list,T)
  addCrowns(name,list,veget,geos,scene,trees)
  plant++
  if(performance.now()-spent>32){
   meter.model('栽种校园绿植',45+10*plant/nplants)
   await breathe();spent=performance.now()
  }
 }
 campusVisibility(scene,cam,worldmat,()=>!!reflection?.visible||!!bird.view()||sectionLevel.value>0,solids,distance)
 return {mats,signature:feed.signature}
}
let furnish,previousEye=1e6;
let shadowWidth=57
let airEnvironment=false
function shadowRange(r){
 const w=r?clamp(.82*r,57,294):57
 shadowWidth=w
 Object.assign(sun.shadow.camera,{left:-w,right:w,top:w,bottom:-w,near:2,far:r?w*4.9+24:270})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=r?.00132*w:.032
 sun.shadow.bias=r?-.00019:-.00012
}
function tiles(photo){
 const v=bird.view(),x=photo?.x??v?.x??px,y=photo?.y??v?.y??py
 if(v)shadowRange(v.r)
 furnish?.(x,y,photo?.z??(v?.cut?v.z:v?13:eye),!!v?.cut);previousEye=eye

 const daylight=sky.material.uniforms.dir.value
 sun.target.position.set(x,1,-y);sun.position.copy(sun.target.position).addScaledVector(daylight,v?shadowWidth*2.24+5:120);
 const exclude=streetShared?(tx,ty)=>{
  if(v?.cut&&tx> -114&&tx< -34&&ty> -76&&ty<120)return true
  if(tx< -134&&tx> -182&&ty< -61&&ty> -115||tx> -156&&tx< -142&&ty> -66&&ty< -45)return true
  if(commerceSuppressLegacyTree(tx,ty)||westSuppressLegacyVegetation(tx,ty)||V._7(tx,ty))return true;
  if(tx< -175||tx>116)return false;
  if(V.Uv(tx,ty))return true;
  const d=ty-roadY(tx);
  return d> -25&&d<(tx>=-135&&tx<=38?28.5:23);
 }:undefined;
 const bloom=live.motion.weather?.skyMode==='bloom'
 showCherries?.(bloom,x,y,exclude,graphicsProfile==='smooth',!!v,quietAir.matches)
 updateCrowns(veget,x,y,exclude,graphicsProfile==='smooth',!!v,bloom);
 renderer.shadowMap.needsUpdate=true;lastX=x;lastY=y
}
function locationName(){return locationAt(px,py,up,yaw,flight)}
function locationAt(px,py,up,yaw,flight){
 if(!up&&px< -27&&px> -68.6&&py> -32.83&&py< -19.95)return px> -45?'校史馆 · 路侧':'校史馆 · 一楼'
 if(up===1&&px< -70.12&&px>-89.59&&py>97.36&&py<110.55)return '综合实践楼 · 二楼机房'
 if(up===0&&px> -51.321&&px< -45.436&&py>=-21.146&&py<=5.97)return '一楼 · 校史长廊（位置待核）'
 if(px> -54.26&&px< -45.63&&py>93.84&&py<101.31&&up<2)return up?'综合实践楼 · 二楼回廊':'综合实践楼 · 校名墙'
 if(up===3&&px< -70.12&&px> -89.59&&py>97.36&&py<110.55)return px> -77.478&&px< -73.21&&py>99.69?'微格教室 1 · 听课席':'微格教室 1 · 位置待核'
 if(px<-58.3&&px>-96&&py>21.3&&py<47.7)return '三号楼南 · 喊楼内院'
 if(labStair(px,py,up))return up===0?'实验楼 · 楼梯尽头的旧门':'实验楼 · 折返楼梯'
 const lv='  ·  '+(Math.round(up)+1)+' 楼'
 if(px> -108.46&&px< -51.44)for(const s of westCores){
  if(py<s.south||py>s.c+.15)continue
  const name='一二三'[s.k-1]+'号楼 · '
  if(px<s.wall){
   if(py<s.entry-.105)return name+(px<s.divider?(px< -106.981||Math.sin(yaw)<-.708?'临河窗台':'卫生间门口'):'楼梯口')+lv
   if(px<s.divider)return name+'卫生间'+lv
   return name+'楼梯间'+(Number.isInteger(up)?lv:' · '+(1+Math.floor(up))+'–'+(2+Math.floor(up))+' 楼')
  }
  if(up>=1&&py>s.entry){
   const n=Math.floor((-51.55-px)/9.468)
   return name+(n>0?'第'+('一二三四'[Math.min(4,n)-1])+'间教室':'教师办公室')+lv
  }
 }
 if(flight>=0)return '折返楼梯  ·  '+(flight+1)+'–'+(flight+2)+' 楼'
 if(steps(px,py))return steps(px,py)===1?'食堂 · 楼梯':'体艺馆 · 楼梯'
 if(!up&&px>-169&&px<-156.8&&py>201.95&&py<217.6)return '体艺馆 · 音乐教室'
 if(px<-141&&py>166&&py<219){
  if(up)return '体艺馆 · 上层球场'
  if(px<-169&&py>174)return '体艺馆 · 报告厅'
  return px>-157?'体艺馆 · 东面':'体艺馆 · 门厅'
 }
 if(px< -121.402&&px>=-138.549&&Math.abs(py-65.702)<2.882)return '蒙子桥 · 砖桥港'
 if(px< -114.8&&px>=-121.61&&py>53.37&&py<68.811)return py<60.13?'蒙子桥 · 东岸石桌':'蒙子桥 · 东门'
 if(px< -138.46&&px> -145.81&&py>62.57&&py<78.04)return py<68.577?'蒙子桥 · 桥后门':'蒙子桥 · 西岸平台'
 if(!up&&px< -144.31&&py<69.67&&py> -49.32){
  const h=civicLevel(px,py)
  if(h)return h>4.268?'嘉善体育馆 · 环台':h>.118?'嘉善体育馆 · 台阶':'嘉善体育中心 · 环道'
 }
 if(px< -155.5&&px> -206&&py>=87.5&&py<163)return '西岸南侧场馆 · 功能待核'
 if(px<-130)return '西岸林荫道'
 if(px>=-58.5&&px< -51.32&&py>=24&&py<=38)return '内院楼梯间'+lv
 if(py< -81+.146*(px+1))return '人民大道'
 if(hypot(px+35.441,py-269.913)<9.537)return '生活区 · 门楼'
 if(py>237&&dormHere(px,py))return (px< -35.44?'女生寝室':'男生寝室')+(pathStair(px,py,up)?' · 楼梯':lv)
 if(px<-110)return '智慧路 · 河边小路'
 if(!up){
  if(px> -109.96&&px< -45.3&&py>62.53&&py<66.894)return '创新路 · 往蒙子桥'
  if(px> -29.495&&px< -26.214&&py>74.93&&py<87.749)return '西看台 · 南端砖廊（估建）'
  if(px> -40.061&&px< -29.342&&py>48.242&&py<235.82)return '蒙子路'
  if(px> -108.44&&px<72.815&&py>-78.181&&py< -70.913&&abs(px)>15)return '至善路'
  if(px> -24.705&&px<24.466&&py>14.112&&py<34.085)return '明伦园 · 行政楼后'
  if(px>=-29.342&&px<73.141&&py>46.8&&py<52.38)return '活力路 · 田径场南侧'
  if(px>71.214&&px<80.451&&py> -62.247&&py<47.48)return '尚美路'
 }
 if(py>294&&abs(px+35.5)<10)return '生活区 · 后门（位置估建）'
 if(py>237&&px<40)return '生活区'
 if(py>233)return '北区球场'
 if(py>164&&py<208&&px<-35.6)return px>-49?'食堂 · 东面':py<168.52?'食堂 · 球场一侧':'学生食堂'+lv
 if(py>124&&py<162&&px<-46)return '篮球场'
 if(py>82&&py<207&&px > -29.4&&px < -18.06)return abs(py-144.4)<14.58&&px< -23.02?'田径场 · 主席台':'田径场 · 西看台'
 if(py>53&&px>-29&&py<233)return py<87&&px>-5?'田径场 · 南弯道':'田径场'
 if(up===2&&py>90&&py<101.7&&px<-43&&px>-54.62)return '实践楼小花园  ·  估建'
 if(abs(px)<25&&py<12.49&&py>-9.671){
  if(pathStair(px,py,up))return px>0?'行政楼 · 浮雕旁楼梯':'行政楼 · 楼梯'
  if(px> -8.66&&px<14.22&&py>2.81)return '行政楼 · 中庭'+lv
  if(px> -6.52&&px<6.52&&py<1.581&&(up===1||up===2))return '行政楼 · 会议室'+lv
  return '行政楼'+lv
 }
 if(px>24.925&&px<73.36&&py>-49.37&&py<36.74){
  if(px>=33.59&&px<45.6&&py<15.383&&py> -2.64&&up===0)return py>7.623?'行政楼下 · 石窗水庭':'小花园 · 水上木桥'
  if(pathStair(px,py,up))return '东翼 · 楼梯'
  if(py>18.2&&px>27.423)return '多功能楼'+lv
  if(py< -30.63&&px>28.23)return '图书馆'+lv+' · 楼位估建'
  if(px>44.98&&px<68.523&&py> -23.741&&py< -4.93)return up?'思宇报告厅 · 估建':'阅览区 · 估建'
  if(px>29&&px<33.77||py>1.46&&py<5.242&&px<32.1)return '泮池东廊'+lv
  return '东翼内院'
 }
 if(up&&px>-47.408&&px< -39.418&&py> -33.018&&py< -20.283){
  if(up>4||pathStair(px,py,up))return pathStair(px,py,up)?'天文台 · 室内梯＊':up>7?'天文台 · 观察窗＊':'天文台 · 塔内＊'
  if(px>-45.24)return '教学楼 · 门厅'+lv
 }
 if(pathStair(px,py,up))return '综合实践楼  ·  楼梯'
 if(!up&&px< -70.12&&px> -89.59&&py>97.36&&py<110.55)return '综合实践楼 · 阶梯教室'
 if(py>89&&py<113&&px< -42)return '综合实践楼'+lv
 if(!up&&py>62.39&&py<69.1&&px> -109&&px< -45.3)return '三号楼 · 北侧'
 if(py>62.3&&py<90&&px< -46)return up?'实践楼连廊  ·  仅二楼':'停车场'
 if(px>-45.5&&px<-24&&up&&py<11&&py>5)return '跨路连廊'+lv
 if(px<-45.2&&py<62.5&&py>-70){
  if(py< -56){
   if(px< -70.8&&px> -89.19&&py> -65.998&&py< -57.091&&up<=1)return up?'生物活动教室 · 估建':'创新实验室 · 估建'
   return '实验楼'+lv
  }
  if(px> -51.4&&py<45&&py>-54)return '教学区长廊'+lv
  if(py>47)return '三号教学楼'+lv
  if(py>8&&py<22)return '二号教学楼'+lv
  if(py> -33&&py< -19)return '一号教学楼'+lv
  return (px<-52?'教学区内庭':'教学区长廊')+lv
 }

 if(px< -27&&px> -42&&py> -54&&py< -25)return '林荫道 · 天文台下'
 if(px<-25)return '林荫道'
 if(abs(px)<12.783&&py> -60.16&&py< -13.379)return '泮池 · 钟楼前庭'
 if(py< -58)return '校门广场'
 if(px>22)return '东翼'
 return py<15?'钟楼前庭':'校园北路'
}

let activeEndHint='';
function drawAir(v){
 const cut=v.cut?2.31+(v.cut-1)*3.8:0
 if(cut!==sectionLevel.value){lastX=1e6;sectionLevel.value=cut}
 $('airNorth').style.transform='rotate('+(-v.a-.20159)+'rad)'
 $('airNorth').firstElementChild.style.transform='rotate('+(v.a+.20159)+'rad)'
 showStreet(true)
 if(!airEnvironment){
  exteriorMesh.userData.prepareAt(-180,-64)
  syncArenaOverlap?.(exteriorMesh.userData.arenaVisible(),exteriorMesh.userData.sportsAnnexVisible())
  airEnvironment=true
 }
 meadow?.(v.x,v.y,105,false)
 if(hypot(v.x-lastX,v.y-lastY)>(__LOCAL_TEST__&&globalThis.__qa?.recording?16:4)||abs(clamp(v.r*.82,57,294)-shadowWidth)>(__LOCAL_TEST__&&globalThis.__qa?.recording?31:7))tiles()
 const h=cos(v.t)*v.r
 cam.position.set(v.x-sin(v.a)*h,v.z+sin(v.t)*v.r,-v.y+cos(v.a)*h)
 cam.rotation.set(-v.t,-v.a,0,'YXZ')
 sky.position.copy(cam.position);sky.scale.setScalar(1.61)
 cam.near=clamp((cam.position.y-40)*.21,.55,70);cam.far=1070;cam.fov=v.f;cam.updateProjectionMatrix()
 scene.fog.density=lights[day][8]*Math.min(.69,78/(v.r+45))
 if(reflection)reflection.visible=false
 paint();linksPlan.paint(cam,v);dirty=false
}
function draw(){
 if(screenLife.paused||renderer.getContext().isContextLost())return
 if(reading)return drawReading()
 if(bird.view())return drawAir(bird.view())
 if(showDistrict&&districtView){districtView.render(renderer);dirty=false;return}
 showStreet(exteriorActive||py<123);
 // The crossing and river balcony both see the western street line.
 // Load it only when there is a sightline. Hysteresis avoids reloading at the edge.
 if(!exteriorActive&&streetShared&&exteriorMesh){
  const westView=px< -97||px< -78&&eye>8
  if(westView&&!westStreet||westStreet&&px> -72){
   westStreet=westView
   if(westView)exteriorMesh.userData.prepareAt(-178,63)
   else exteriorMesh.userData.prepareAt(...northGate)
   syncArenaOverlap?.(exteriorMesh.userData.arenaVisible(),exteriorMesh.userData.sportsAnnexVisible())
   lastX=1e6
  }
 }
 meadow?.(px,py,eye,graphicsProfile==='detail'&&!exteriorActive)
 if(hypot(px-lastX,py-lastY)>(__LOCAL_TEST__&&globalThis.__qa?.recording?14:exteriorActive?28:5.6)||abs(eye-previousEye)>1.68)tiles()
 if(exteriorActive&&exteriorMesh){
  exteriorMesh.userData.update(px,py);
  roadTrees?.update(px,py,graphicsProfile==='smooth')
  syncArenaOverlap?.(exteriorMesh.userData.arenaVisible(),exteriorMesh.userData.sportsAnnexVisible());
 }
 cam.position.set(px,eye,-py);cam.rotation.set(pitch,-yaw,0,'YXZ');sky.position.copy(cam.position);
 let walkingArm=0
 if(tripod?.landscape)live.motion.parkActors(true);else walkingArm=live.motion.render(cam)
 if(tripod?.freeze){cam.position.copy(tripod.pos);cam.rotation.copy(tripod.rot);cam.fov=tripod.fov;cam.updateProjectionMatrix()}
 sky.position.copy(cam.position)
 if(reflection)reflection.visible=V.RA({x:px,y:py,z:eye,day,profile:graphicsProfile,coarse:matchMedia("(pointer:coarse)").matches,width:innerWidth,height:innerHeight,exterior:exteriorActive,floatTarget:true})
 if(!tripod&&live.signs.active)live.signs.capture()
 paint(exteriorActive,tripod?0:walkingArm)
 $('hand').style.transform='rotate('+(yaw+.20159)+'rad)';$('loc').textContent=exteriorActive?exteriorRouteLocation(px,py):locationName();dirty=false
 const nearEnd=exteriorActive?exteriorEndHint(px,py,activeEndHint,exteriorAllowed):'';
 if(nearEnd!==activeEndHint){activeEndHint=nearEnd;$('routeEndHint').textContent=nearEnd?'复原步道终点 · 折返':'';}
 if(!$('sheet').hidden&&!$('guide').hidden)plan()
}
let timer,prev=0,bob=0
function tell(t){$('note').textContent=t;$('note').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('note').hidden=true,2900)}
const guided=campusTrails(locs)
let tour=guided[0],walkIndex=0,still=0,panTo=null,tourDistance=0,walkFactor=1
function endWalk(message){
 if(!walkIndex)return
 walkIndex=0;panTo=null;still=0;bob=0;$('walk').textContent='自动漫游';dirty=true
 if($('trailStatus'))$('trailStatus').hidden=true
 if(message)tell(message)
}
function beginWalk(id=0){
 if(exteriorActive)toggleExterior()
 tour=guided[id];release();jump(tour.entry);previewTime(tour.time);walkIndex=1;still=1.12;panTo=null;tourDistance=0
 if(tour.start){
  ;[px,py]=tour.points[0]
  ;[yaw,pitch,up,cam.fov]=tour.start
  eye=height(px,py)+1.64;dirty=true;cam.updateProjectionMatrix()
 }
 if($('trailStatus')){
  $('trailStatus').hidden=false;$('trailTitle').textContent=tour.name
  $('trailProgress').value=0;$('distLeft').textContent=Math.round(tour.length)+' m'
 }
 $('walk').textContent='停止漫游';tell(tour.name+' · 按 W 可接管')
}
function advanceWalk(dt){
 dt=Math.min(.136,dt*walkFactor)
 if(still>0){still-=dt;return}
 if(panTo){
  const delta=Math.atan2(sin(panTo[0]-yaw),cos(panTo[0]-yaw))
  yaw+=clamp(delta,-1.64*dt,1.64*dt)
  pitch+=(panTo[1]-pitch)*Math.min(1,dt*3.1)
  dirty=true
  if(abs(delta)<.021&&abs(pitch-panTo[1])<.014){
   const hold=panTo[2];pitch=panTo[1];panTo=null
   if(walkIndex>=tour.points.length)endWalk(tour.arrival)
   else still=hold||.64
  }
  return
 }
 const [x,y]=tour.points[walkIndex],dx=x-px,dy=y-py,d=hypot(dx,dy)
 if(d<.005){
  panTo=tour.pause?.[walkIndex]
  walkIndex++
  if(walkIndex>=tour.points.length){
   if(tour.finish)panTo=tour.finish
   else endWalk(tour.arrival)
   return
  }
  if(tour.notes?.[walkIndex])tell(tour.notes[walkIndex])
  return
 }
 let target=Math.atan2(dx,dy)
 // Only look through the bend on the track. At doors the body must
 // make the turn before the camera can see around its corner.
 if(tour.run&&walkIndex+1<tour.points.length&&d<1.94){
  const [nx,ny]=tour.points[walkIndex+1]
  const correction=Math.atan2(nx-x,ny-y)-target
  target+=Math.atan2(sin(correction),cos(correction))*(1-d/1.94)
 }
 let delta=Math.atan2(sin(target-yaw),cos(target-yaw))
 if(walkIndex===1&&delta>pi-.13)delta-=2*pi
 yaw+=clamp(delta*4.47,-1.731,1.731)*dt
 if(cam.fov<61.6){cam.fov=Math.min(61.6,cam.fov+dt*5.3);cam.updateProjectionMatrix()}
 pitch+=((tour.tilt?.[walkIndex]??(tour.run?-.048:.005))-pitch)*dt*2.37
 let turn=tour.run?1:Math.min(1,.36+.48*d)
 let speed=Math.min(d,dt*(tour.pace?.[walkIndex]||tour.speed||2.53)*turn*clamp(1.36-abs(delta)*1.621,0,1))
 if(speed>.00001){
  let a=px,b=py;move(dx*speed/d,dy*speed/d)
  let ds=hypot(px-a,py-b)
  if(ds<speed*.32){endWalk('前方有障碍，已切换自由行走');return}
  tourDistance+=ds
  if($('trailProgress')){
   $('trailProgress').value=tourDistance/tour.length
   $('distLeft').textContent=Math.max(0,Math.round(tour.length-tourDistance))+' m'
  }
  elapsed+=ds;bob=(tour.run?.019:.012)*sin(elapsed*4.1)
 }
 dirty=true
}
$('walk').onclick=()=>walkIndex?endWalk('已切换自由行走'):beginWalk()
if($('trailExit')){
 $('trailExit').onclick=()=>endWalk('已切换自由行走')
 $('trailFaster').onclick=()=>{
  walkFactor=walkFactor===1?1.5:walkFactor===1.5?2:walkFactor===2?.75:1
  $('trailFaster').textContent=walkFactor+'×'
 }
}
function jump(i){
 live.motion.stand(true);live.motion.arrival()
 if(bird.view())bird.hide()
 if(!Number.isInteger(i)||!locs[i])return
 lowerStand=false
 if(__LOCAL_TEST__ && globalThis.__qa)globalThis.__qa.pin=false;
 resetTouch();endWalk()
 if(cam){cam.fov=locs[i][6]|| (i===0?55.9:i===38||i===39?41:i===30?47.34:i===13?43:i===35?32:i===25||i===3?58:69);cam.updateProjectionMatrix()}
 const [s,x,y,a,b,u]=locs[i];px=x;py=y;yaw=a;pitch=b;up=+u||0;flight=-1;key.clear();bob=0;eye=1.64+height(px,py);sheet();dirty=true
 if(!can(px,py))console.warn('Anchor blocked',i,s)
 if(opened)tell(s.replace('＊','')+(s.includes('＊')?'  ·  估建区域':''))
}
function frame(now){
 requestAnimationFrame(frame)
 if(__LOCAL_TEST__&&globalThis.__qa?.recording)return
 let dt=Math.min(.09,(now-prev)*.001);prev=now;
 // The GL loss flag can precede its DOM event by a frame.
 if(!opened||screenLife.paused||renderer.getContext().isContextLost())return
 waterClock+=dt
 if(live.motion.tick(dt,!!bird.view()||showDistrict,now))dirty=true
 if(live.race.active||live.flyer.active){
  const p=live.flyer.anchor||live.race.anchor
  if(p){px=p.x;py=p.y;up=0;eye=p.z+1.64;yaw=p.yaw;pitch=p.pitch;bob=0}
  if(dirty)draw();else effects.settle(now)
  return
 }
 const wx=reading?.x??px,wy=reading?.y??py
 if(!dirty&&!document.hidden&&!quietAir.matches&&(graphicsProfile==='detail'||live.motion.weather?.skyMode==='bloom')&&!bird.view()&&!showDistrict&&
    !live.page&&!live.hunt.inGame&&breeze.value>.2&&waterClock-greenFrame>.123){
  greenFrame=waterClock;dirty=true
 }
 if(!(reading?reading.zone==='street':exteriorActive)&&(abs(wx+130)<26||abs(wx)<20&&wy> -68&&wy<0||abs(wx-40)<12&&abs(wy-6)<21)&&
    waterClock-waterFrame>(abs(wx)<21&&live.motion.fountain.current()&&!quietAir.matches?.034:.076)&&!document.hidden&&!bird.view()&&!showDistrict){
  waterFrame=waterClock;dirty=true
 }
 if(reading){if(dirty)drawReading();else effects.settle(now);return}
 if(bird.view()){if(dirty)draw();else effects.settle(now);return}
 if(showDistrict){if(dirty)draw();return}
 const down=k=>key.has(k)?1:0;
 if(exteriorActive&&exteriorGuide){
  const [x,y]=exteriorRoute[exteriorGuide];const dx=x-px,dy=y-py,d=hypot(dx,dy);
  if(d<.055){
   if(++exteriorGuide>=exteriorRoute.length){endExteriorGuide();tell('已到绝味鸭脖 · 店面估建');}
  }else{
   const span=Math.min(d,dt*15);
   const [nx,ny]=moveExteriorRoute(px,py,dx/d*span,dy/d*span);
   if(hypot(nx-px,ny-py)<1e-6){endExteriorGuide();tell('路线有阻挡，请切换手动行走');}
   [px,py]=[nx,ny];const angle=Math.atan2(dx,dy);
   yaw+=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))*Math.min(1,dt*8);pitch=-.045;
  }
  dirty=true;
 }
 else if(walkIndex)advanceWalk(dt)
 else if((key.size||touchX||touchY)&&$('sheet').hidden&&$('viewer').hidden){
  let f=down('KeyW')-down('KeyS')+touchY,r=down('KeyD')-down('KeyA')+touchX
  let speed=(live.hunt.inGame?live.hunt.speed:live.motion.speed*(touchRun||down('ShiftLeft')||down('ShiftRight')?6.4:2.65))*dt/Math.max(1,hypot(f,r));
  yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*1.59*controls.turn;pitch=clamp(pitch+(down('ArrowUp')-down('ArrowDown'))*dt*1.14*controls.turn,-1.46,1.46)
  let a=px,b=py, dx=(sin(yaw)*f+cos(yaw)*r)*speed, dy=(cos(yaw)*f-sin(yaw)*r)*speed;
  if((f||r)&&live.motion.seat&&!live.motion.tryStand())dx=dy=0
  manualStep(dx,dy)
  let ds=hypot(px-a,py-b)
  if(ds>0){elapsed+=ds;bob=.022*sin(elapsed*6.1)}
  dirty=true
 }else bob=0
 let goal=(exteriorActive?exteriorFloorHeight(px,py):height(px,py))+1.64+(controls.bob?bob:0)+live.motion.eye;
 if(!(__LOCAL_TEST__&&globalThis.__qa?.pin)&&Math.abs(eye-goal)>.001){eye+=(goal-eye)*Math.min(1,dt*15);dirty=true}
 if(dirty)draw()
 else effects.settle(now)
}
function sheet(id){
 $('sheet').hidden=!id;$('guide').hidden=id!=='guide';$('info').hidden=id!=='info';
 if(!id){
  if($('sheet').contains(document.activeElement))document.activeElement.blur()
  return
 }
 endWalk()
 key.clear();release();$('ui').hidden=false;$('sheet').scrollTop=0;$('sheetname').textContent=id==='guide'?'校园导览':'漫游说明'
 if(id==='guide')atlas.show();else $('info').scrollTop=0
}
function toggle(id){
 const next=!$('sheet').hidden&&!$(id).hidden?null:id;
 if(next)supersedePendingDistrict();
 sheet(next);
}
const linksPlan=passages()
let airOld
const bird=makeOverlook({
 open:()=>{
  if(!ready||!opened||showDistrict||exteriorActive)return false
  supersedePendingDistrict();endWalk();release();key.clear();sheet()
  airOld={day,fov:cam.fov,hidden:$('ui').hidden}
  $('ui').hidden=true;setTime(0);return true
 },
 leave:()=>{
  $('ui').hidden=airOld.hidden;cam.fov=airOld.fov;cam.near=.053;cam.far=780;cam.updateProjectionMatrix()
  sky.scale.setScalar(1);shadowRange(0);sectionLevel.value=0;setTime(airOld.day);key.clear();cv.focus()
  if(airEnvironment){
   airEnvironment=false;exteriorMesh.userData.prepareAt(...northGate)
   syncArenaOverlap?.(exteriorMesh.userData.arenaVisible(),exteriorMesh.userData.sportsAnnexVisible())
  }
 },
 locate:(x,y,n)=>linksPlan.hit(x,y,cam,n),
 enterLevel:(n,j,point)=>{
  jump(75);setTime(0);$('ui').hidden=false
  if(point&&can(point[0],point[1],n)&&(!n||deck(point[0],point[1],n))){
   ;[px,py,yaw]=point;up=n;pitch=-.031;eye=1.64+height(px,py);flight=-1
   cam.fov=64;cam.updateProjectionMatrix();dirty=true;lastX=1e6
   tell((n+1)+' 层 · '+locationName());return
  }
  if(j===6){px=-97.27;py=49.26;yaw=-1.288;pitch=.031;toLevel(n);return}
  const targets=[[19.35,0],[-64.72,0],[n?-31.12:-24.36,-1.571],[49.26,-1.571],[59.83,n===1?-.089:3.14],[10.05,-1.571]]
  let [y,view]=targets[j]||targets[0]
  if(deck(px,y,n)&&can(px,y,n)){py=y;yaw=view;pitch=-.024}
  toLevel(n);cam.fov=66;cam.updateProjectionMatrix()
 },
 request:()=>{dirty=true},step:()=>setTime((day+1)%3),go:()=>sheet('guide'),canvas:cv
})
const atlas=makeGuide({locs,guided,jump:i=>{
 if(i===112||i===115){
  live.motion.weather?.chooseSky(i===112?'bloom':'exam')
  previewTime(i===112?1:0)
 }
 jump(i)
},beginWalk,position:()=>({x:px,y:py,a:yaw,name:locationName()})})
function plan(){atlas.paint()}
function release(){resetTouch();resetLook();if(document.pointerLockElement)document.exitPointerLock()}
async function toggleFull(){
 const doc=document,root=doc.documentElement
 try{
  if(doc.fullscreenElement||doc.webkitFullscreenElement)await (doc.exitFullscreen||doc.webkitExitFullscreen).call(doc)
  else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
 }catch{
  tell(matchMedia('(pointer:coarse)').matches?'当前浏览器不支持全屏，可以横屏游玩':'可按 F11 切换浏览器全屏')
 }
}
$('full').onclick=toggleFull;$('map').onclick=()=>toggle('guide');$('help').onclick=()=>toggle('info');$('close').onclick=()=>sheet();
$('time').onclick=()=>setTime((day+1)%3)
$('home').onclick=()=>{live.onHome();if(exteriorActive)toggleExterior();supersedePendingDistrict();sheet();release();$('cover').hidden=false;$('ui').hidden=true;opened=false;$('load').textContent='继续游戏'}
function enter(){if(!ready)return;opened=true;$('cover').hidden=true;$('ui').hidden=false;dirty=true;cv.focus()}

const album=JSON.parse($('photoList').textContent)
$('photoList').remove()
let photoNum=0,pendingPlace=null,photoTouch=null
function deepLink(){
 const p=new URLSearchParams(location.hash.slice(1)),n=Number(p.get('spot')),t=Number(p.get('time'))
 const time=[0,1,2].includes(t)?t:0
 if(Number.isInteger(n)&&n>0&&n<=locs.length)return [n-1,time]
 const walk=Number(p.get('walk'))
 if(Number.isInteger(walk)&&walk>=1&&walk<=guided.length)return [guided[walk-1].entry,time,null,null,walk-1]
 if(/^[1-5]$/.test(p.get('cut'))){
  const wing=['all','lab','1','3','link','2','river'].indexOf(p.get('wing'))
  return [0,time,2,+p.get('cut'),null,Math.max(0,wing)]
 }
 if(/^[0-9]$/.test(p.get('air')))return [0,time,+p.get('air'),0]
}
let requestedLight=-1,requestedSky=''
function previewTime(n){
 if(live.motion.weather)live.motion.weather.choose(n)
 else {requestedLight=n;setTime(n)}
}
function arrive(i,time,air,cut,walk,wing=0,position){
 if(!locs[i])return
 if(live.page)live.close()
 if(showDistrict)toggleDistrict()
 if(exteriorActive)toggleExterior()
 $('viewer').hidden=true
 if(!ready||!live.active){
  pendingPlace=[i,time,air,cut,walk,wing,position]
  if(!booting)live.start()
  return
 }
 enter()
 if(Number.isInteger(walk)&&guided[walk]){beginWalk(walk);draw();return}
 const bank=i===113&&new URLSearchParams(location.hash.slice(1)).get('pair')==='1'
 if(bank)i=live.motion.fountain.landing()
 jump(i)
 if(bank)live.motion.lineUp(0)
 if(Number.isInteger(position))live.motion.lineUp(position)
 if(air!=null){
  bird.toggle()
  if(cut)bird.part(cut,wing)
  else bird.pick(air)
 }
 if(air!=null)setTime(time);else previewTime(time)
 draw()
}
$('visitpic').onclick=()=>{
 const [, ,n,,,clock]=album[photoNum]
 arrive(n-1,clock)
}
function gridMode(yes){
 $('contactSheet').hidden=!yes
 $('photo').hidden=yes
 $('viewer').classList.toggle('overview',yes)
 $('gridpic').textContent=yes?'返回单张':'全部照片'
 $('gridpic').setAttribute('aria-pressed',String(yes))
 if(!yes)return
 if(!$('contactSheet').children.length){
  for(const [j,[title,path,n]] of album.entries()){
   const b=document.createElement('button'),img=document.createElement('img'),tag=document.createElement('span')
   img.src=path;img.alt=title;img.loading='lazy';img.decoding='async';tag.textContent=String(n).padStart(2,'0')+'　'+title
   b.append(img,tag);b.onclick=()=>showPhoto(j);$('contactSheet').append(b)
  }
 }
 Array.from($('contactSheet').children).forEach((b,j)=>{
  b.setAttribute('aria-current',String(j===photoNum))
  b.classList.toggle('hasNote',live.notes.has(j))
 })
 $('contactSheet').children[photoNum]?.scrollIntoView({block:'nearest'})
}
$('gridpic').onclick=()=>gridMode($('contactSheet').hidden)
function showPhoto(i,catalog=false){
 if($('viewer').hidden)supersedePendingDistrict()
 endWalk();release();key.clear();sheet();gridMode(false)
 photoNum=(i+album.length)%album.length
 live.notes.label(photoNum)
 const [title,path,n,url,note,time]=album[photoNum]
 $('sourcepic').hidden=!url
 if(url){$('sourcepic').href=url;$('sourcepic').title=note}
 else $('sourcepic').removeAttribute('href')
 $('visitpic').textContent='到 '+String(n).padStart(2,'0')+' 号'
 $('photo').src=path;$('photo').alt=title;$('counter').textContent=String(photoNum+1).padStart(2,'0')+' / '+album.length
 $('photoName').textContent=title+'　·　'+lights[time][0]
 $('photoStory').textContent=note
 $('viewer').hidden=false
 if(catalog){
  gridMode(true)
  $('contactSheet').children[photoNum]?.focus({preventScroll:true})
 }
}
$('exitviewer').onclick=()=>{$('viewer').hidden=true;if(opened)cv.focus();else $('prefoto').focus()}
$('photos').onclick=$('prefoto').onclick=()=>showPhoto(0)
$('nextpic').onclick=()=>showPhoto(photoNum+1)
$('photo').onclick=e=>showPhoto(photoNum+(e.clientX<innerWidth*.35?-1:1))
$('backpic').onclick=()=>showPhoto(photoNum-1)
$('photo').ontouchstart=e=>{photoTouch=e.touches[0]?.clientX}
$('photo').ontouchend=e=>{
 if(photoTouch==null)return
 const delta=e.changedTouches[0].clientX-photoTouch
 if(Math.abs(delta)>39){e.preventDefault();showPhoto(photoNum+(delta<0?1:-1))}
 photoTouch=null
}
function supersedePendingDistrict(){if(districtPending)districtIntentEpoch++;}
async function toggleDistrict(){
 if(!ready||!opened||districtPending||exteriorActive)return;
 if(!districtView){
  const requestedAt=districtIntentEpoch;
  districtPending=true;
  $('districtOpen').disabled=true;$('districtOpen').textContent='载入周边…';
  try{
   const url='./assets/district/';
   const [data,geometry]=await Promise.all([
    getAsset(url+'overview.json').then(r=>{if(!r.ok)throw Error(String(r.status));return r.json()}),
    getAsset(url+'overview.bin').then(readCoarse)
   ]);
   districtView=district(scene,data,url,geometry);districtView.onChange(()=>dirty=true);
  }catch(e){console.error(e);tell('周边地图暂未载入，校园仍可使用');return}
  finally{districtPending=false;$('districtOpen').disabled=false;$('districtOpen').textContent='周边';}
  // A later view choice takes priority even if the player has returned to campus.
  if(!opened||exteriorActive||requestedAt!==districtIntentEpoch||!$('viewer').hidden)return;
 }
 endWalk();release();key.clear();sheet();showDistrict=!showDistrict;
 $('districtPanel').hidden=!showDistrict;$('ui').hidden=showDistrict;
 if(showDistrict){districtDay=day;setTime(0)}else setTime(districtDay);
 for(const o of campusMeshes)o.visible=!showDistrict;
 showStreet(!showDistrict&&py<123,true);
 sky.visible=!showDistrict;districtView.overview(showDistrict);lastX=1e6;dirty=true;
}
function endExteriorGuide(){exteriorGuide=0;$('exteriorGuide').textContent='沿路导览';}
function beginExteriorGuide(){
 if(!exteriorActive)return;
 if(exteriorGuide){endExteriorGuide();return}
 resetTouch();key.clear();[px,py]=northGate;yaw=-Math.PI/2-.23;pitch=-.045;exteriorGuide=1;dirty=true;
 $('exteriorGuide').textContent='停止导览';
}
function toggleExterior(){
 live.motion.stand(true)
 if(!ready||!opened||showDistrict)return;
 supersedePendingDistrict();
 endWalk();endExteriorGuide();release();sheet();key.clear();
 if(!exteriorActive){
  campusReturn=[px,py,yaw,pitch,up,flight,eye];exteriorDay=day;
  [px,py]=northGate; yaw=-Math.PI/2-.23;pitch=-.06;up=0;flight=-1;eye=1.75;
 }else if(campusReturn){[px,py,yaw,pitch,up,flight,eye]=campusReturn;}
 switchWalk(!exteriorActive);
 setTime(exteriorActive?0:exteriorDay);tiles();
 tell(exteriorActive?'北校区正门 → 公交站 → 施家南路 → 绝味鸭脖 · 部分估建':'已返回校园');
 cv.focus();dirty=true;
}
let streetShared=false,westStreet=false,roadTrees;
function showStreet(visible,force=false){
 if(visible===streetShared&&!force)return
 if(!exteriorMesh){
  roadTrees=avenueTrees(veget)
  exteriorMesh=makeExteriorRoute(scene,veget,{plant:roadTrees?.plant,onVisualReady:()=>{
   if(!streetShared)return;
   renderer.shadowMap.needsUpdate=true;dirty=true;
  }})
  bindStreetCanopies(exteriorMesh,veget)
  if(roadTrees)exteriorMesh.add(roadTrees.root)
  streetWeather(exteriorMesh,glsl,tint)
 }
 streetShared=visible;lastX=1e6;westStreet=false;
 exteriorMesh.visible=visible;
 canopyControl?.setExterior(visible);apronMode.value=+(visible&&apronOK);
 if(legacyStreet)legacyStreet.visible=false;
 if(campusPlinthSurfaces){
  const {mesh,inside,outside}=campusPlinthSurfaces;
  mesh.geometry=visible?outside:inside;
 }

 for(const {mesh,full,filtered,banks,xujiangangGround} of exteriorLegacyOverlays){
  mesh.material=visible?filtered:full;
  if(banks)banks.visible=visible;
  if(xujiangangGround)xujiangangGround.visible=visible;
 }
 if(visible){
  exteriorMesh.userData.prepareAt(...northGate);
  syncArenaOverlap?.(exteriorMesh.userData.arenaVisible(),exteriorMesh.userData.sportsAnnexVisible())
 }
}
function switchWalk(on) {
 exteriorActive=on
 if(!on)endExteriorGuide();
 showStreet(on||py<123);
 $('exteriorWalk').textContent=exteriorActive?'返回校园':'校外步行';
 $('locationEra').textContent=exteriorActive?'校外 · 参考历年资料':'善高　2025';
 $('exteriorGuide').hidden=$('exteriorStops').hidden=$('exteriorCredit').hidden=!exteriorActive;$('tips').hidden=exteriorActive;
 for(const name of ['walk','districtOpen','photos','map','aerial','help'])$(name).hidden=exteriorActive;
 dirty=true;
}
function manualStep(dx,dy){
 if(live.hunt.inGame){
  const parts=Math.ceil(hypot(dx,dy)/.055)
  for(let j=0;j<parts;j++){
   const a=px+dx/parts,b=py+dy/parts
   if(live.hunt.permits(a,py))px=a
   if(live.hunt.permits(px,b))py=b
  }
  return
 }
 const cx=px+dx,cy=py+dy
 const d=cy-roadY(cx);
 if(!exteriorActive){
  if(!up&&cx> -113&&cx<82.5&&d<23.391&&(py-roadY(px)>d+.00001||abs(cx)>15.64)&&exteriorAllowed(cx,cy)){
   campusReturn=[.171,-84.827,-.017,.142,0,-1,1.762];exteriorDay=day
   switchWalk(true);tell('人民大道 · 转身可步行回校园')
  }else{
   if(cx> -115&&cx<83.5&&d<23.4&&py-roadY(px)>=d&&!exteriorAllowed(cx,cy))return
   move(dx,dy);return
  }
 }
 if(d>25.04&&Math.abs(cx)<21.1&&can(cx,cy,0)){
  switchWalk(false);move(dx,dy);tell('善高 · 北校区正门');return
 }
 const [ex,ey]=moveExteriorRoute(px,py,dx,dy);
 if(Math.abs(ex)<23.4&&ey-roadY(ex)>23.05&&!can(ex,ey,0))return;
 px=ex;py=ey
}
$('exteriorWalk').onclick=toggleExterior;$('exteriorGuide').onclick=beginExteriorGuide;
const walkCheckpoints=[
 ['北校门',...northGate,-1.80],['高级中学公交站',-54.4,roadY(-54.4)+19.15,1.15],
 ['施家南路',-284.5,-150,-.08],['大润发',-370,694,-1.24],
 ['绝味鸭脖',-424.85,1332,-.492],['日晖桥',-668,920.13,-1.75],['青龙桥港',-150,1022.34,1.35],['嘉善体育馆',-204.24,91.5,Math.PI],['原农工商',-310.4,387,.76],['永安里公交站',-502.7,1299.74267,-1.83],['解放东路桥段',-697.2,1280.17029,-1.68],
 ['砖桥港桥',-132,-127.86,-.28],['康济桥',-394.755,932,-1.20],
 ['柳洲书院',...academyView,academyHeading],['高级中学公交站（南侧）',...southStopView,2.12],
 ['柳洲公园西前场',120.1,-101.66,.62],['柳洲公园南轴',174.3,-93.64,1.18],['徐家港南步桥',244.5,-65.73,-1.79],
 ['施家路桥',-434.861,1403,-.30],['施家路农贸市场',-442.02,1458.4,-.82],['柳洲公园桥东前场',287.1,-63.86,1.347],
 ['紫薇园沿街',-384.7,1038.5,-1.64],
 ['施家南路北段',-407.2,1296.8,-2.75],
 ['体育中心南前场',-212.8,westRoadY(-212.8)+19.9,.237],
 ['人民大道弧角楼',-328,westRoadY(-328)-19,.22],['罗星路西弧楼',-344.25,646,-1.65],
 ['施家南路中段',-398,1208,-1.63],
 ['罗星桥公交站（西侧）',-393.85,1163,-1.537],
 ['施家南路临街连桥',-337.39,563,-1.57],
 ['罗星桥公交站（东侧）',-408.18,1127.8,1.575],
 ['大润发对街步道',-352.05654,742,-.12],['施家南路街缘',-417.9,1241.8,1.54],
 ['解放东路东桥头',-686.1,1298.193256,1.47],
 ['人民大道南侧步道',-271,westRoadY(-271)-19.7,1.399],
 ['农贸市场北侧步道',-448.2839,1497,-.147],
 ['康济滨河公园西入口',-396.6,873,-1.60],
 ['全民健身中心沿街',-331.6377203,197,1.61],
 ['施家南路中段东步道',-333.50178001,517,-.075],
 ['晋阳东路东南角立面',-341.4,334,1.63],['晋阳路口以南西步道',-339.7,314,3.08],
 ['康济东园临路石栏',-368.83745819397996,883,0.92],
 ['罗星路东南廊柱',-343.296,635,1.2812],['罗星路口对街',-365.301,637.5,1.5586],
 ['嘉善塘北岸东步道',-381.1,1006,-.071],
 ['净云路口北侧东步道',-388.75,1104,-.079],['施家路桥南西步道',-430.5,1372,-.12],
 ['解放东路西桥头旧底商',-750,1290.7545120633645,3.105],
 // Append manual spur starts without changing old option IDs or the guide.
 // Both positions are on the original sidewalk, facing the extension.
 ['体育中心南幅站 · 起点',-339,westRoadY(-339)-20.6,Math.atan2(-1,-.227),0],
 ['财富广场南侧步道 · 起点',-370,682.5,Math.atan2(-1,-.095),3]];
const landmarkPicker=$('exteriorStops');
const landmarkGroups=['人民大道 · 北校区正门','柳洲公园与书院','体育中心与健身中心',
 '晋阳东路 · 罗星路','嘉善塘与康济公园','北段、解放东路与市场'].map(label=>{
 const group=document.createElement('optgroup');group.label=label;
 landmarkPicker.append(group);return group;
});
const landmarkRows=landmarkGroups.map(()=>[]);
for(const [i,[label,x,y,_,group]] of walkCheckpoints.entries()){
 const area=group??(/^(北校门|高级中学|人民大道|砖桥港)/.test(label)?0:
  /^(柳洲|徐家港)/.test(label)?1:y<260?2:y<814?3:y<1030?4:5);
 const progress=area===0?-x:area===1?x:y;
 landmarkRows[area].push({i,label,progress});
}
for(const [area,rows] of landmarkRows.entries()){
 rows.sort((a,b)=>a.progress-b.progress||a.i-b.i);
 for(const {i,label} of rows){
  const option=document.createElement('option');option.value=String(i+1);option.textContent=label;
  landmarkGroups[area].append(option);
 }
}
landmarkPicker.onchange=()=>{
 const p=walkCheckpoints[Number(landmarkPicker.value)-1];
 if(!p||!exteriorActive||!exteriorAllowed(p[1],p[2]))return;
 exteriorMesh?.userData.prepareAt(p[1],p[2]);
 endExteriorGuide();resetTouch();key.clear();[,px,py,yaw]=p;pitch=p[0]==='绝味鸭脖'?.16:p[0]==='嘉善体育馆'?.27:p[0]==='施家路农贸市场'?.21:p[0]==='柳洲公园桥东前场'?-.073:p[0]==='紫薇园沿街'?.17:p[0]==='罗星路西弧楼'?.14:.02;
 lastX=1e6;dirty=true;landmarkPicker.value='';landmarkPicker.blur();cv.focus();
};

$('districtOpen').onclick=toggleDistrict;$('districtClose').onclick=toggleDistrict;
$('districtTurn').onclick=()=>districtView.rotate(Math.PI/3);
$('districtFacade').onclick=()=>districtView.facade();
addEventListener('keydown',e=>{
 if(bird.view()){if(e.code==='KeyF'&&!e.repeat&&!e.ctrlKey)toggleFull();else bird.key(e);return}
 if(showDistrict){
  if(e.code==='KeyC'||e.code==='Escape')toggleDistrict();
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();districtView.rotate(e.code==='ArrowLeft'?-.24:.24)}
  return
 }
 if(!$('viewer').hidden){
  if(!$('contactSheet').hidden&&e.code==='Escape'){gridMode(false);return}
  if(e.code==='Escape'||e.code==='KeyP')$('exitviewer').click()
  if(e.code==='ArrowRight')$('nextpic').click()
  if(e.code==='ArrowLeft')$('backpic').click()
  return
 }
 if(e.target===$('placeQuery')){
  if(e.code==='Escape'){e.preventDefault();sheet();cv.focus()}
  return
 }
 if(e.code==='KeyP'&&!exteriorActive){showPhoto(0);return}
 if(!opened){if(e.code==='Enter'&&e.target===document.body)$('start').click();return}
 if(e.ctrlKey||e.altKey||e.metaKey||e.target===landmarkPicker)return;
 if(e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyE'){toggleExterior();return;}
 if(exteriorActive){
  if(e.code==='KeyH'){resetTouch();sheet();$('ui').hidden=!$('ui').hidden;return}
  if(e.code==='KeyG'){beginExteriorGuide();return;}
  if(e.code==='Escape'){toggleExterior();return;}
  if(e.code==='KeyF'){toggleFull();return;}
  if(/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){if(exteriorGuide)endExteriorGuide();key.add(e.code);}
  return
 }
 if(walkIndex&&e.code!=='KeyG'&&e.code!=='KeyT'&&e.code!=='KeyF'&&e.code!=='KeyH')endWalk('已切换自由行走')
 if(/^Digit[1-5]$/.test(e.code)){toLevel(+e.code.slice(-1)-1);return}
 switch(e.code){
 case 'Escape':if(!document.pointerLockElement)supersedePendingDistrict();sheet();$('ui').hidden=false;break
 case 'KeyM':toggle('guide');break
 case 'KeyO':bird.toggle();break
 case 'KeyC':toggleDistrict();break
 case 'KeyG':$('walk').click();break
 case 'KeyR':jump(0);break
 case 'KeyJ':beginWalk(1);break
 case 'KeyK':beginWalk(2);break
 case 'KeyL':beginWalk(13);break
 case 'KeyV':live.motion.action('view');break
 case 'KeyN':jump(25);previewTime(0);break
 case 'KeyB':jump(28);previewTime(2);break
 case 'KeyH':resetTouch();sheet();$('ui').hidden=!$('ui').hidden;break
 case 'KeyT':$('time').click();break
 case 'KeyF':toggleFull();break
 case 'KeyI':toggle('info');break
 default: if($('sheet').hidden)key.add(e.code)
 }
})
addEventListener('keyup',e=>key.delete(e.code));
addEventListener('blur',()=>{key.clear();resetTouch();resetLook();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){key.clear();resetTouch();resetLook();}});
let drag=null,delta=0;
touchPad.onpointerdown=e=>{
 if(e.pointerType!=='touch'||touchPointer!==null||!opened||showDistrict||!$('sheet').hidden||!$('viewer').hidden)return;
 e.preventDefault();if(exteriorGuide)endExteriorGuide();endWalk('已切换自由行走');
 touchPointer=e.pointerId;touchPad.setPointerCapture(e.pointerId);
 touchPad.classList.add('active');positionStick(e);
};
touchPad.onpointermove=e=>{if(e.pointerId===touchPointer)positionStick(e);};
touchPad.onpointerup=touchPad.onpointercancel=touchPad.onlostpointercapture=e=>{if(e.pointerId===touchPointer)resetTouch();};
cv.addEventListener('wheel',e=>{
 if(live.playing)return
 if(bird.view())return bird.wheel(e)
 if(!opened||showDistrict||!$('sheet').hidden||!$('viewer').hidden)return
 e.preventDefault()
 cam.fov=clamp(cam.fov*Math.exp(e.deltaY*(e.deltaMode===0?.00117:.031)),27,86)
 cam.updateProjectionMatrix();dirty=true
},{passive:false})
cv.ondblclick=()=>{if(live.playing)return;if(opened&&!showDistrict&&!bird.view()){cam.fov=65;cam.updateProjectionMatrix();dirty=true}}
cv.onpointerdown=e=>{
 if(live.playing)return
 if(bird.view())return bird.press(e)
 if(exteriorGuide)endExteriorGuide();if(showDistrict){districtView.pick(e);return;}
 if(lookPointer!==null||document.pointerLockElement)return;
 endWalk('已切换自由行走');if(!$('sheet').hidden){sheet();return;}
 lookPointer=e.pointerId;drag=[e.clientX,e.clientY];delta=0;cv.setPointerCapture(e.pointerId);
};
cv.onpointerup=e=>{
 if(bird.view())return bird.up(e)
 if(e.pointerId!==lookPointer)return;
 if(drag&&delta<4&&e.pointerType==='mouse'&&cv.requestPointerLock)try{cv.requestPointerLock()?.catch(()=>tell('按住鼠标拖动即可环顾'))}catch{}
 resetLook();
};
cv.onpointercancel=cv.onlostpointercapture=e=>{if(bird.view())return bird.up(e);if(e.pointerId===lookPointer)resetLook();};
document.addEventListener('mousemove',e=>{
 if(document.pointerLockElement===cv){yaw+=e.movementX*.0021*controls.turn;pitch=clamp(pitch-e.movementY*.0021*controls.turn*controls.vertical,-1.46,1.46);dirty=true}
});
cv.onpointermove=e=>{
 if(bird.view())return bird.shift(e)
 if(e.pointerId!==lookPointer||!drag||document.pointerLockElement)return;
 const a=e.clientX-drag[0],b=e.clientY-drag[1];drag=[e.clientX,e.clientY];delta+=abs(a)+abs(b);
 yaw+=a*.0042*controls.turn;pitch=clamp(pitch-b*.0042*controls.turn*controls.vertical,-1.46,1.46);dirty=true;
};
document.addEventListener('pointerlockchange',()=>{resetLook();if(document.pointerLockElement&&!live.hunt.inGame)tell('按 Esc 释放鼠标，按 M 打开导览')});
async function boot(open=false){
 if(booting||ready)return;
 booting=true;$('start').disabled=true;$('load').textContent='正在载入校园…';
 try{
  $('intro').hidden=true;$('arrival').hidden=false
  $('bootBar').style.width='0%';$('bootInfo').textContent=''
  $('bootLabel').textContent='准备画面'
  await breathe()
  initGraphics()
  const before=new Set(scene.children)
  const meter=entryMeter()
  loading(meter.network,firstFiles)
  let world
  try{[world]=await Promise.all([load(meter),initialPrints(renderer)])}finally{loading(null)}
  meter.complete();meter.model('布置街景',56)
  await breathe()
  await screenLife.wait()
  channelMirror=canal(renderer,scene,sky,cam,glsl,false,waterCourse);pondMirror=canal(renderer,scene,sky,cam,glsl,true);
  campusMeshes=scene.children.filter(o=>!before.has(o));jump(0);setTime(0)
  showStreet(true);tiles()
  cam.position.set(px,eye,-py);cam.rotation.set(pitch,-yaw,0,'YXZ')
  sky.position.copy(cam.position)
  await prepareView(T,renderer,cam,sun,scene,effects,meter,[lighting.field.value,contactSettings.contactAtlas.value,campusPrint.value],screenLife)
  await screenLife.wait()
  draw();ready=true;meter.model('进校',100)
  $('load').textContent='走进校园';requestAnimationFrame(frame);
  if(pendingPlace){const goal=pendingPlace;pendingPlace=null;arrive(...goal)}
  else if(open&&$('viewer').hidden)enter();
  details.begin({renderer,screenLife,world,veget,refresh:k=>{
   if(k==='tree'){roadTrees?.refresh();lastX=1e6;renderer.shadowMap.needsUpdate=true}
   dirty=true
  }})
 }catch(e){
  console.error(e);$('load').textContent='载入未完成 · 刷新重试';
  $('entryHint').textContent=(location.protocol==='file:'?'请打开单文件离线版，或用本地服务器启动项目。':'请用支持 WebGL 的新版 Chrome 或 Edge 打开。')+e.message;
 }finally{booting=false;$('start').disabled=false;$('arrival').hidden=true;$('intro').hidden=false;}
}

// Render the party in the actual 3-D campus for one exposure only. Never
// overwrite the player's world coordinates, floor, seat, or network pose.
async function graduationFrame(data,progress=()=>true){
 const stage=await assemble(data.students,data.where,progress)
 if(!stage)return null
 if(!progress(data.students.length,data.students.length)||tripod||bird.view()||showDistrict||!opened||exteriorActive){
  stage.dispose();return null
 }
 const {group,layout}=stage,{width,height,fov,rot,cam:spot}=layout
 const before={fov:cam.fov,pos:cam.position.clone(),rot:cam.rotation.clone(),day,clouds:overcast.value,mirror:reflection?.visible}
 const output=Object.assign(document.createElement('canvas'),{width,height})
 try{
  live.motion.parkActors()
  rooms.focus('')
  scene.add(group);setTime(0);overcast.value=0
  renderer.setDrawingBufferSize(width,height,1);effects.resize(width,height,RENDER_PROFILES[graphicsProfile].ambientOcclusion)
  cam.fov=fov;cam.aspect=width/height;cam.updateProjectionMatrix()
  cam.position.set(spot.x,spot.z,-spot.y);cam.rotation.set(rot.pitch,-rot.yaw,0,'YXZ')
  sky.position.copy(cam.position)
  if(reflection)reflection.visible=false
  meadow?.(spot.x,spot.y,spot.z,graphicsProfile==='detail')
  tiles(spot)
  paint();effects.finishNow(3)
  output.getContext('2d').drawImage(cv,0,0)
  return output
 }finally{
  stage.dispose()
  if(reflection)reflection.visible=before.mirror
  cam.fov=before.fov;cam.position.copy(before.pos);cam.rotation.copy(before.rot)
  sky.position.copy(cam.position)
  setTime(before.day);overcast.value=before.clouds
  live.motion.weather.tick(0,false,before.day)
  resize();lastX=1e6;dirty=true
 }
}
if(__LOCAL_TEST__)globalThis.__qa={
 createStudent,paperPlane,shuttleMesh,pitchBall,
 graduationFrame,stationPhoto,portrait,
 T,walkingLens,contactSettings,campusPrint,details:details.status,roofAt,traceStatus,humanShade:()=>live.motion.shadowStats(),bird,getStreet:()=>exteriorMesh,getRoadTrees:()=>roadTrees,guided,walk:()=>({walkIndex,still,tourDistance}),
 manualStep,settle:()=>effects.finishNow(),lighting,jump,locs,move,can,steps,height,draw,setTime,toggleExterior,toggleDistrict,walkCheckpoints,beginWalk,advanceWalk,
 get:()=>({px,py,up,yaw,pitch,eye,day,flight,opened,ready,exteriorActive,showDistrict,location:locationName(),stats:renderer?.info.render}),
 scene:()=>scene,cam:()=>cam,renderer:()=>renderer,grounds:()=>groundsLayer,
 cinema(i,clock,light,samples,air,A,atStart){
  globalThis.__qa.recording=true
  if(air){
   if(!bird.view())bird.toggle()
   const [cx,cy,cz,r,a,t,f,cut]=A
   if(atStart)bird.pick(i%10)
   Object.assign(bird.view(),{x:cx,y:cy,z:cz,r,a,t,f,cut,lines:!!cut,zone:0})
  }else{
   if(bird.view())bird.hide()
   ;[px,py,eye,yaw,pitch,cam.fov]=A
   cam.updateProjectionMatrix();up=0
  }
  if(day!==light||atStart)setTime(light)
  elapsed=clock
  draw();effects.finishNow(samples)
 },
 pos(x,y,a=0,b=0,u=0,z=0,f=69){
  resetTouch();endWalk();key.clear();
  globalThis.__qa.pin=!!z;px=x;py=y;up=u;flight=-1;lowerStand=false;yaw=a;pitch=b;eye=z||(1.64+height(x,y));cam.fov=f;cam.updateProjectionMatrix();
  lastX=1e6;dirty=true;draw()
 },
}

// The shared campus borrows the exact locomotion, meshes, floor grids and
// camera headings of 119. Snapshots use east/north/up, never Three coordinates.
let tripod=null,reading=null
// A story has its own camera. Never move px/py/up, claim a seat, send the
// author's pose or include a bystander's avatar in this private scene.
function beginReading(p){
 if(tripod||reading||!opened||bird.view()||showDistrict||live.playing||
    !p||![p.x,p.y,p.z,p.yaw,p.pitch,p.u].every(Number.isFinite)||
    !['street','campus'].includes(p.zone)||p.z< -12||p.z>70||
    (p.zone==='street'?!exteriorAllowed(p.x,p.y):p.x< -270||p.x>117||p.y< -172||p.y>329))return false
 resetLook();resetTouch();endWalk();endExteriorGuide();key.clear()
 const lens=asLens(p.moment?.lens)
 const original=lens?{...p,yaw:lens.yaw,pitch:lens.pitch}:p.moment?.dish!=null?{...p,pitch:-.713}:p
 live.lunch?.reading(p)
 reading={...original,pitch:clamp(original.pitch,-1.46,1.46),action:'idle',fov:cam.fov,original,changed:true,lens}
 rooms.focus('')
 cam.fov=lens?fovFor(lens,cam.aspect):65
 cam.updateProjectionMatrix();lastX=1e6;dirty=true
 return true
}
// Frame and change projection independently of the active student. No
// street switches, network positions or changes to the player's zoom.
function setReadingLens(value,aperture){
 const lens=asLens(value)
 if(!reading||!lens)return
 const fit=reading.aperture!==aperture||reading.lens?.frame!==lens.frame
 Object.assign(reading,{lens,yaw:lens.yaw,pitch:lens.pitch,aperture})
 if(fit)resize()
 else{cam.fov=fovFor(lens,cam.aspect);cam.updateProjectionMatrix()}
 dirty=true
}
function matte(on){
 if(!reading?.lens)return
 reading.aperture=on
 resize()
}
function panReading(dx,dy,reset=false){
 if(!reading)return
 const scale=1.17/Math.max(295,Math.min(innerHeight,innerWidth))*(reading.lens?100/reading.lens.zoom:1)
 reading.yaw=reset?reading.original.yaw:reading.yaw-dx*scale
 reading.pitch=clamp(reset?reading.original.pitch:reading.pitch+dy*scale,-1.46,1.46)
 dirty=true
}
function drawReading(){
 const {x,y,z,pitch,yaw,zone,moment}=reading,h=z+(moment?.seated?1.218:1.64)
 const outside=zone==='street'
 if(reading.changed||lastX===1e6){
  showStreet(outside||y<123)
  if(streetShared&&exteriorMesh){
   if(outside)exteriorMesh.userData.prepareAt(x,y)
   else if(x< -97||x< -78&&h>8)exteriorMesh.userData.prepareAt(-178,63)
   else exteriorMesh.userData.prepareAt(...northGate)
   syncArenaOverlap?.(exteriorMesh.userData.arenaVisible(),exteriorMesh.userData.sportsAnnexVisible())
  }
  meadow?.(x,y,h,graphicsProfile==='detail'&&!outside)
  tiles({x,y,z:h});reading.changed=false
 }
 if(outside){exteriorMesh?.userData.update(x,y);roadTrees?.update(x,y,graphicsProfile==='smooth')}
 cam.position.set(x,h,-y);cam.rotation.set(pitch,-yaw,0,'YXZ');sky.position.copy(cam.position)
 if(reflection)reflection.visible=!outside&&V.RA({x,y,z:h,day,profile:graphicsProfile,coarse:matchMedia("(pointer:coarse)").matches,width:innerWidth,height:innerHeight,exterior:outside,floatTarget:true})
 if(reading.lens){
  const omit=scene.children.filter(o=>o.visible&&o.userData.omitFromNote)
  try{for(const o of omit)o.visible=false;paint(outside)}
  finally{for(const o of omit)o.visible=true}
 }else paint(outside)
 dirty=false
}
// Expose just the scenery to a private journal page. No DOM, name tags,
// bystanders or other students' live blackboard drawings enter the frame.
function readingFrame(print=false){
 if(!reading||renderer.getContext().isContextLost())throw Error('No active camera')
 const out=document.createElement('canvas')
 const lens=print&&reading.lens
 const [w,h]=lens?filmSizes[lens.frame]:[1296,864]
 out.width=w;out.height=h
 const before=cam.fov
 const omit=scene.children.filter(o=>o.visible&&o.userData.omitFromNote)
 try{
  live.motion.parkActors(true)
  for(const o of omit)o.visible=false
  renderer.setDrawingBufferSize(w,h,1)
  effects.resize(w,h,RENDER_PROFILES[graphicsProfile].ambientOcclusion)
  if(lens)cam.fov=fovFor(lens)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  drawReading()
  effects.finishNow(3)
  out.getContext('2d',{alpha:false}).drawImage(cv,0,0)
  return out
 }finally{
  for(const o of omit)o.visible=true
  cam.fov=before;resize();dirty=true
 }
}
function endReading(){
 if(!reading)return
 cam.fov=reading.fov;cam.updateProjectionMatrix()
 live.lunch?.reading(null)
 reading=null;if(cv.style.width)resize();showStreet(exteriorActive||py<123,true)
 if(exteriorActive)exteriorMesh?.userData.prepareAt(px,py)
 lastX=1e6;dirty=true
}
// Capture this station from the eye point or the opt-in portrait camera.
// Draw once to an independent canvas. Nothing is submitted to the server.
let sightCheck=null
function stationPhoto(poses){
 if(!opened||tripod||reading||live.playing||bird.view()||showDistrict||exteriorActive||renderer.getContext().isContextLost())return null
 const p=live.motion.getPose(),s=live.session
 if(poses&&(!poses.length||!poses.some(o=>o.id===s.id)||poses.some(o=>!s.players.has(o.id)||s.blocked(o.id))))return null
 const out=document.createElement('canvas'),w=out.width=1440,h=out.height=810
 const old=cam.fov,aspect=cam.aspect
 const omit=scene.children.filter(o=>o.visible&&o.userData.omitFromNote)
 try{
  cam.aspect=w/h
  for(const o of omit)o.visible=false
  rooms?.focus('')
  if(poses){
   live.motion.parkActors(true)
   sightCheck??=createSightCheck(renderer,scene)
   tripod=portrait(cam,p,s,rooms,poses,can,sightCheck)
   if(!tripod)return null
  }else tripod={landscape:true}
  renderer.setDrawingBufferSize(w,h,1)
  effects.resize(w,h,RENDER_PROFILES[graphicsProfile].ambientOcclusion)
  cam.updateProjectionMatrix()
  draw();effects.finishNow(3)
  out.getContext('2d',{alpha:false}).drawImage(cv,0,0)
  if(__LOCAL_TEST__)return {frame:out,day,plan:tripod}
  return {frame:out,day}
 }finally{
  for(const o of omit)o.visible=true
  tripod=null;cam.aspect=aspect;cam.fov=old;resize();dirty=true
 }
}
const localPhoto=seconds=>{
 if(tripod)return
 live.close();release();sheet();endWalk();key.clear()
 const group=seconds===-1,freeze=seconds>0||group
 tripod=group?portrait(cam,live.motion.getPose(),live.session,rooms):{pos:cam.position.clone(),rot:cam.rotation.clone(),fov:cam.fov,freeze}
 if(!tripod)return live.notice('周围空间太窄，请移到开阔处，或选用当前视角拍照。')
 if(freeze&&!group)tripod.pos.y=Math.max(tripod.pos.y,height(px,py)+1.44)
 let remaining=seconds
 function capture(){
  if(!tripod)return
  if(!opened||showDistrict||bird.view()){tripod=null;dirty=true;return}
  if(remaining>0){
   live.notice('相机已固定　·　'+remaining--+' 秒后拍照',1030)
   dirty=true;setTimeout(capture,1000);return
  }
  rooms?.focus('');draw();effects.finishNow()
  const name='重返善高_'+new Date(Date.now()+28800000).toISOString().slice(0,19).replace(/[T:]/g,'-')+'.jpg'
  cv.toBlob(blob=>deliverPicture(blob,name,live.notice,{title:'校园留影',success:'已拍照 · 请查看浏览器下载'}),'image/jpeg',.959)
  tripod=null;cam.fov=oldFov;cam.updateProjectionMatrix();dirty=true
 }
 const oldFov=cam.fov
 capture()
}
function placePlayer(p,exact=false,beside=false){
 if(!p||!['campus','street'].includes(p.zone)||![p.x,p.y,p.u,p.z,p.yaw,p.pitch].every(Number.isFinite)||p.u<0||p.u>8||Math.abs(p.x)>1500||Math.abs(p.y)>2200)return false
 let x=p.x,y=p.y,a=p.yaw,b=p.pitch
 const out=p.zone==='street'
 const fits=(x,y)=>out?exteriorAllowed(x,y):x>=-270&&x<117&&y>=-172&&y<329&&can(x,y,p.u)
 if(!exact&&(beside||!fits(x,y))){
  let found=false
  const visit=beside==='letter'
  for(const radius of (beside?[2.2,1.65,1.1,.7]:[.36,.64,.84,1.16,1.8])){
   for(const offset of (visit?[0,.36,-.36,1.54,-1.54,pi,2.35,-2.35]:beside?[.69,-.69,1.16,-1.16,1.57,-1.57,0,2.35,-2.35,pi]:[0,1,-1,1.57,-1.57,2.35,-2.35,pi])){
    const q=p.yaw+offset,nx=p.x+sin(q)*radius,ny=p.y+cos(q)*radius
    if(!fits(nx,ny))continue
    if(!out&&rooms?.boom&&rooms.boom(p.x,p.y,p.z+1.36,sin(q),cos(q),0,radius)<radius-.05)continue
    x=nx;y=ny;found=true
    if(beside){a=q+Math.PI-(visit?0:.50*Math.sign(offset));b=visit?-.085:p.action==='sit'?-.22:-.05}
    break
   }
   if(found)break
  }
  if(!found&&!fits(x,y))return false
 }
 if(bird.view())bird.hide()
 if(showDistrict)toggleDistrict()
 if(exteriorActive!==out)toggleExterior()
 endWalk();endExteriorGuide();sheet();resetTouch();key.clear()
 px=x;py=y;up=p.u;flight=-1;lowerStand=false;yaw=a;pitch=clamp(b,-1.46,1.46);bob=0
 if(exteriorActive)exteriorMesh?.userData.prepareAt(px,py)
 eye=(exteriorActive?exteriorFloorHeight(px,py):height(px,py))+1.64
 cam.fov=65;cam.updateProjectionMatrix()
 lastX=1e6;dirty=true
 return true
}
const live=campusPhone({
 warmEntry(){if(!ready&&!booting)warmEntry(firstFiles)},
 controls,updateHint,
 album,albumIndex:()=>photoNum,arrive,stationPhoto,followLink,showPhoto,graduationFrame,beginReading,endReading,panReading,readingFrame,setReadingLens,matte,resize,reading:()=>reading,
 unloadedSpot(){
  const number=pendingPlace?pendingPlace[0]+1:0
  pendingPlace=null;requestedSky='';requestedLight=-1
  return number
 },
 async activate(){
  const linked=!!pendingPlace
  if(!ready)await boot(true)
  if(!ready)throw Error('未能启动三维校园')
  if(!opened)enter()
  live.motion.setup({scene,cam,sky,sun,hemi,lights,worldmat,furnish,applyDay:setTime,invalidate:()=>{lastX=1e6;dirty=true}})
  if(requestedLight>=0){live.motion.weather.choose(requestedLight);requestedLight=-1}
  if(requestedSky){live.motion.weather.chooseSky(requestedSky);requestedSky=''}
  return linked
 },
 signFrame(){
  if(tripod||renderer.getContext().isContextLost())return null
  const vertical=innerWidth<innerHeight,shot=document.createElement('canvas')
  // Reuse this animation frame at the exact print aspect and pixel count.
  // Save before drawing the normal display. Avoid enlarging phone pixels.
  const w=shot.width=vertical?884:1404,h=shot.height=vertical?1144:794
  const pos=cam.position.clone(),rot=cam.quaternion.clone()
  const omit=scene.children.filter(o=>o.visible&&o.userData.omitFromNote)
  try{
   for(const o of omit)o.visible=false
   cam.aspect=w/h;cam.updateProjectionMatrix()
   if(!live.signs.camera(cam))return null
   sky.position.copy(cam.position)
   renderer.setDrawingBufferSize(w,h,1)
   effects.resize(w,h,RENDER_PROFILES[graphicsProfile].ambientOcclusion)
   paint()
   effects.finishNow(3)
   shot.getContext('2d',{alpha:false}).drawImage(cv,0,0)
   return shot
  }finally{
   for(const o of omit)o.visible=true
   cam.position.copy(pos);cam.quaternion.copy(rot);sky.position.copy(pos)
   resize()
  }
 },
 courtFrame(asSeen=false){
  // Match the current composition of a paused shot. Printed tickets
  // retain their own fixed crop, independent of phone orientation.
  const shot=document.createElement('canvas')
  const ratio=asSeen?Math.max(.38,Math.min(2.6,cam.aspect)):936/538
  shot.width=asSeen?Math.round(1600*Math.min(1,ratio)):936
  shot.height=asSeen?Math.round(1600/Math.max(1,ratio)):538
  try{
   renderer.setDrawingBufferSize(shot.width,shot.height,1)
   cam.aspect=shot.width/shot.height;cam.updateProjectionMatrix()
   effects.resize(shot.width,shot.height,RENDER_PROFILES[graphicsProfile].ambientOcclusion)
   draw()
   shot.getContext('2d').drawImage(cv,0,0)
   return shot
  }finally{resize();dirty=true}
 },
 deskFrame(first,second,mode=0){
  if(tripod||bird.view()||showDistrict||exteriorActive||!opened)return null
  const shot=document.createElement('canvas')
  shot.width=1400;shot.height=948
  const old=cam.fov
  const mx=(first.x+second.x)/2,my=(first.y+second.y)/2,z=first.z
  const v=[{d:1.22,a:0,h:1.38,focus:1.09,f:49},
           {d:1.06,a:.42,h:1.62,focus:1.11,f:58},
           {d:-1.18,a:0,h:1.57,focus:1.08,f:62}][mode]
  const from=new T.Vector3(mx+v.d,z+v.h,-my+v.a)
  const at=new T.Vector3(mx,z+v.focus,-my)
  const rot=new T.Euler().setFromRotationMatrix(new T.Matrix4().lookAt(from,at,new T.Vector3(0,1,0)),'YXZ')
  const party=new Set([live.session.id,live.session.fixtures[second.id]])
  const seats=new Map([[live.session.id,first],[live.session.fixtures[second.id],second]])
  tripod={pos:from,rot,fov:v.f,party,freeze:true,desks:seats}
  try{
   rooms.focus('')
   renderer.setDrawingBufferSize(shot.width,shot.height,1)
   cam.aspect=shot.width/shot.height;cam.updateProjectionMatrix()
   effects.resize(shot.width,shot.height,RENDER_PROFILES[graphicsProfile].ambientOcclusion)
   draw();effects.finishNow()
   shot.getContext('2d').drawImage(cv,0,0)
   return shot
  }finally{tripod=null;cam.fov=old;resize();dirty=true}
 },
 courtEnd(){cam.fov=65;cam.updateProjectionMatrix();dirty=true},
 enter,day:()=>day,opened:()=>opened,rooms:()=>rooms,
 home:()=>$('home').click(),
 park:()=>{release();key.clear();opened=false;$('cover').hidden=false;$('ui').hidden=true;$('accounts').textContent='登录 / 注册'},
 busy:()=>$('strollBook')?.open||$('spine')?.open||$('sgPaperWalk')?.open||$('sgFilm')?.open||$('sgLens')?.open||$('sgRoute')?.open||$('findGame')?.open||$('sgBook')?.open||$('photoNote')?.open||bird.view()||showDistrict||!$('sheet').hidden||!$('viewer').hidden,
 labels:()=>!$('ui').hidden&&!live.page&&!tripod&&!live.race?.on(),
 invalidate:()=>dirty=true,go:placePlayer,
 steering:()=>!!(touchX||touchY||key.size||exteriorGuide||walkIndex),
 walkWith(x,y,dt){
  const a=Math.atan2(x,y)-yaw
  if(!lookPointer&&!document.pointerLockElement)yaw+=Math.atan2(sin(a),cos(a))*Math.min(1,dt*5.9)
  manualStep(x,y);dirty=true
 },
 faceKick(a,b){yaw=a;pitch=b;dirty=true},
 seekBall(b,dt,gap=1.07){
  const dx=b.x-px,dy=b.y-py,dist=hypot(dx,dy)
  if(dist<.001)return
  const a=Math.atan2(dx,dy)-yaw
  const k=1-Math.exp(-dt*12)
  yaw+=Math.atan2(sin(a),cos(a))*k
  pitch+=((dist>7?-.09:-.234)-pitch)*k
  const step=Math.max(0,Math.min(dt*6.38,dist-gap))/dist
  if(step>0)manualStep(dx*step,dy*step)
  dirty=true
 },
 cameraName:p=>(p.zone==='street'?exteriorRouteLocation(p.x,p.y):locationAt(p.x,p.y,p.u,p.yaw,-1)).replace('＊','').slice(0,47),
 cycleAt(p){
  px=p.x;py=p.y;eye=p.z+1.64;yaw=p.yaw;pitch=p.pitch;bob=0
 },
 stop:()=>{endWalk();endExteriorGuide();release();key.clear();sheet()},
 jump:i=>{if(exteriorActive)toggleExterior();jump(i)},
 pose:()=>({x:px,y:py,z:exteriorActive?exteriorFloorHeight(px,py):height(px,py),yaw,pitch,u:up,
  zone:exteriorActive?'street':'campus',place:(exteriorActive?exteriorRouteLocation(px,py):locationName()).replace('＊','').slice(0,47)}),
 inside:p=>p.u>0,photo:localPhoto,photographing:()=>!!tripod?.freeze,portrait:()=>tripod?.party?tripod:null,
 landingFloor:(x,y)=>!exteriorActive&&can(x,y,up)?height(x,y):NaN,
 shiftAt(v){
  if(exteriorActive||!can(v.x,v.y,up))return false
  px=v.x;py=v.y;eye=height(px,py)+1.64;dirty=true;return true
 },
 tracing:(x,y,p,seated)=>exteriorActive?exteriorAllowed(x,y):seated||can(x,y,p.u)
})
if(__LOCAL_TEST__)Object.assign(globalThis.__qa,{live,rooms:()=>rooms,tripod:()=>tripod})


function followLink(){
 const targetPlace=deepLink()
 if(targetPlace){
  const sky=new URLSearchParams(location.hash.slice(1)).get('sky')
  if(isSky(sky)){
   if(live.motion.weather)live.motion.weather.chooseSky(sky)
   else requestedSky=sky
  }else requestedSky=''
  supersedePendingDistrict();arrive(...targetPlace)
 }
}
addEventListener('hashchange',followLink)
followLink()
