import {correctCampusClockAppearance} from './campus-clock-appearance.mjs';
import {addCourtyardLamps,courtyardLampMask} from './courtyard-lamps.mjs';
import {useCourtFloorShadows} from './court-floor-shadows.mjs';
import * as T from "three";
import {useCampusEastWalkShadow} from "./campus-east-walk-shadow.mjs";
import { district, readCoarse } from "./district.mjs";
import { standColors, dormDetails, obsoleteDormBedding } from "./campus-evidence.mjs";
import { refineStandCanopy } from './stand-canopy.mjs';
import { detailCampusFrontage, tilePaintEdges, prepareExteriorScreenPlanter, trimCampusPlinthSeam } from "./exterior-walk.mjs";
import { commerceSuppressLegacyTree } from "./exterior-commerce.mjs";
import { northGate, roadY, exteriorRoute, moveExteriorRoute, exteriorRouteLocation, exteriorAllowed, makeExteriorRoute, exteriorFloorHeight } from "./exterior-route.mjs";
import {academyHeading,academyView,southStopView} from './exterior-south-academy.mjs';
import {vegetationPatches,fitVegetationPatch} from './vegetation-spatial.mjs';
import {refreshVegetation} from './vegetation-refresh.mjs';
import {walkingStick} from './touch-move.mjs';
import {renderRatio,RENDER_PROFILES} from './render-profile.mjs';
import {prepareExteriorParkLegacy} from './exterior-legacy-park.mjs';
import {prepareExteriorBrickBridgeBanks} from './exterior-brick-bridge-legacy.mjs';
import {prepareExteriorFitnessLegacy,prepareArenaOverlap} from './exterior-legacy-fitness.mjs';
import {westRoadY,westSuppressLegacyVegetation} from './exterior-west.mjs';
import {exteriorEndHint} from './exterior-end-hint.mjs';
let exteriorMesh, exteriorActive=false, campusReturn, exteriorDay=0, legacyStreet, exteriorGuide=0;
const exteriorLegacyOverlays=[];
let syncArenaOverlap;
let districtIntentEpoch=0;
let campusPlinthSurfaces;
let districtView, districtPending=false, showDistrict=false,districtDay=0, booting=false,campusMeshes=[];
function leafy(){
 let c=document.createElement('canvas');c.width=c.height=256;
 let ct=c.getContext('2d');ct.fillStyle='black';ct.fillRect(0,0,256,256)
 let seed=42
 const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
 function leaf(x,y,a,w,l){
  ct.save();ct.translate(x,y);ct.rotate(a);let v=145+Math.floor(rand()*110);ct.fillStyle='rgb('+v+','+v+','+v+')'
  ct.beginPath();ct.moveTo(0,0);ct.bezierCurveTo(-w,-l*.3,-w,-l*.68,0,-l);ct.bezierCurveTo(w,-l*.65,w,-l*.3,0,0);ct.fill()
  ct.strokeStyle='rgba(240,240,240,.67)';ct.lineWidth=1;ct.beginPath();ct.moveTo(0,0);ct.lineTo(0,-l*.75);ct.stroke();ct.restore()
 }
 for(let i=0;i<8;i++){
  let x=128,y=242-i*4,X=32+i*27,Y=50+abs(i-3.5)*49
  ct.beginPath();ct.moveTo(x,y);ct.lineTo(X,Y);ct.lineWidth=3;ct.strokeStyle='#ccc';ct.stroke()
  for(let j=0;j<15;j++){
   let t=j/15,k=j%2?-1:1
   leaf(x+(X-x)*t,y+(Y-y)*t,Math.atan2(X-x,y-Y)+k*(.48+rand()*.79),7+rand()*7,22+rand()*29)
  }
 }
 for(let i=0;i<125;i++){
  let y=50+rand()*178,x=128+(rand()-.5)*(y-20)*.79;
  leaf(x,y,(rand()-.5)*3.2,6+rand()*7,19+rand()*22)
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex
}
let post,buffer,screenCam,graphicsProfile='detail';
function addAO(){
 buffer=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:2,type:T.HalfFloatType});
 screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);post=new T.Scene();
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{source:{value:buffer.texture},depths:{value:buffer.depthTexture},ratio:{value:innerWidth/innerHeight}},
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;uniform sampler2D source,depths;uniform float ratio;
 float Z(vec2 q){return 41.34/(780.-texture2D(depths,q).x*779.947);}
 vec3 viewPos(vec2 q){return vec3((q-.5)*vec2(ratio,1.)*1.37456,-1.)*Z(q);}
 void main(){
 vec3 col=texture2D(source,st).rgb;vec3 v=viewPos(st);float z=-v.z;
 vec3 norm=normalize(cross(dFdx(v),dFdy(v)));
 if(z<95.&&dot(norm,norm)>.35){
 float occ=0.;float t=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;
 vec2 rot=vec2(cos(t),sin(t));mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
 float radius=min(.98,.38+z*.03);
 for(int j=0;j<18;j++){
   float x=(float(j)+1.)/18.;vec2 off=rot*(.025+x*x)*radius/(1.37456*z*vec2(ratio,1.));
   vec3 dif=viewPos(st+off)-v;float len=length(dif)+1.e-5;
   occ+=max(0.,(dot(norm,dif)-.007)/len-.064)*(1.-smoothstep(.06,radius*1.54,len));
   rot=turn*rot;
 }
 col*=1.-min(.62,occ*.161)*(1.-smoothstep(50.,95.,z));}
 vec2 uv=st-.5;col*=1.-.24*dot(uv,uv);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
 depthTest:false,depthWrite:false})))
}
function paint(){
 if(buffer&&RENDER_PROFILES[graphicsProfile].ambientOcclusion){renderer.setRenderTarget(buffer);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,screenCam)}
 else renderer.render(scene,cam)
}


const $=x=>document.getElementById(x),cv=$('render'),clamp=T.MathUtils.clamp,pi=Math.PI,{cos,sin,abs,hypot}=Math;
const touchPad=$('touchWalk'),touchThumb=$('touchThumb');
let touchPointer=null,lookPointer=null,touchX=0,touchY=0;
function resetTouch(){
 const id=touchPointer;
 touchPointer=null;touchX=touchY=0;
 touchThumb.style.transform='translate(0px, 0px)';
 touchPad.classList.remove('active');
 if(id!==null&&touchPad.hasPointerCapture(id))touchPad.releasePointerCapture(id);
}
function positionStick(e){
 const {left,top,width,height}=touchPad.getBoundingClientRect();
 [touchX,touchY]=walkingStick(e.clientX-left-width/2,e.clientY-top-height/2,width*.35);
 touchThumb.style.transform='translate('+(touchX*width*.29)+'px,'+(-touchY*width*.29)+'px)';
}
function resetLook(){
 const id=lookPointer;
 lookPointer=null;drag=null;
 if(id!==null&&cv.hasPointerCapture(id))cv.releasePointerCapture(id);
}

const locs=[
 ['校门 · 人民大道',.3,-97,-.026,.128],['钟楼前庭',7.32,-45.4,-.17,.21],
 ['实验楼＊',-80,-68.51,0,.027],['校史馆内＊',-50.34,-24.32,-1.571,.004],
 ['中排教学楼＊',-57,10.03,-1.43,.023],['三号楼教室＊',-71.89,51.78,-.95,-.03],
 ['内院楼梯＊',-55.77,25.36,0,.36],['二楼连廊＊',-49,64,0,-.043,1],
 ['综合楼二楼＊',-81.92,91.63,0,.023,1],['停车场＊',-88.6,76.16,1.59,.15],
 ['食堂东面＊',-37.2,181.2,-1.41,.14],['三号楼旁桥＊',-120.8,65.55,-1.55,.015],
 ['体艺馆入口＊',-148.8,193.4,-1.3,.157],['田径场',37,103,-.81,.02],
 ['篮球场',-77,139,.35,.074],['四人宿舍＊',-74.35,251.16,2.04,-.091],
 ['北区球场',57.2,266.6,2.52,.073],['河边小路＊',-113.33,24,-.05,.03],
 ['天文台下',-35.42,-50,-.48,.6],['东翼转角楼＊',24,-53,.7,.24],
 ['一楼长廊＊',-48.48,-28.31,-.053,.005],['三号楼架空厅＊',-53.93,49.26,-1.561,.002],
 ['桥后门＊',-140.2,65.69,-1.57,.042],['报告厅＊',-176.4,196,-1.57,-.033],
 ['上层球场＊',-170.5,189,-1.27,.115,1],['馆内音乐教室＊',-163.2,203.18,0,-.024],
 ['食堂一楼＊',-52.13,182.08,-1.476,-.015],['食堂二楼＊',-70,185,-1.59,.015,1],
 ['三号楼南 · 喊楼内院',-81.6,34.18,1.586,.302],
 ['二楼教室外廊＊',-95.45,49.05,1.548,-.018,1],['校史馆 · 路侧视角',-30.30,-30.73,-1.17173,-.09407],
 ['舞台前看座席＊',-201.13,190.2,1.29,.084],['综合楼机房＊',-82,95.05,.006,-.015,1],['三号楼北侧＊',-86.2,68.45,1.93,-.012]
];
let px=.3,py=-97,yaw=0,pitch=.12,up=0,flight=-1,eye=1.71,day=0,opened=false,ready=false,dirty=true;
let renderer,scene,cam,sun,hemi,sky,worldmat,veget=[],lastX=1e6,lastY=1e6,elapsed=0;
const W=4000,H=5100,res=10,grid=new Uint8Array(W*H),topfloor=Array.from({length:4},()=>new Uint8Array(2300*3150))
const key=new Set();
function line(x,y,X,Y,u=0){
 const w=u?2300:W,h=u?3150:H,arr=u?topfloor[u-1]:grid;
 x=Math.round(x*res+(u?2250:2500));X=Math.round(X*res+(u?2250:2500));y=Math.round(y*res+(u?850:1750));Y=Math.round(Y*res+(u?850:1750));
 let n=Math.max(abs(X-x),abs(Y-y),1);
 for(let i=0;i<=n;i++){
  const a=Math.round(x+(X-x)*i/n),b=Math.round(y+(Y-y)*i/n);
  if(a>=0&&b>=0&&a<w&&b<h)arr[a+w*b]=1;
 }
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
 const base=u?u*rise(x,y):hallHeight(x,y);if(hi<base+.41||low>base+1.86)return
 line(x,y,b,c,u);line(b,c,e,f,u);line(e,f,x,y,u);
}
function rise(x,y){return x< -140?8.025:y>148?4.45:3.8}
function stair(x,y){return y>=27&&y<=35&&x> -57.29&&x< -51.64}
function steps(x,y){
 if(x<=-55&&x>=-65&&y>=197.5&&y<=201.75)return 1
 if(y>=174.5&&y<=188.3&&x>=-163.61&&x<=-159.21)return 2
 return 0
}
function deck(x,y,u){
 if(x< -140)return u===1&&x> -215.68&&x< -157.3&&y>174.86&&y<217.21
 if(y>147)return u===1&&x>=-108.7&&x<=-49.29&&y>=168.3&&y<=201.7
 if(x>=-51.48&&x<=-45.49&&y>=-69.47&&y<=62.3)return true
 if(x>=-108.22&&x<=-50.92&&((y>=-69.46&&y<=-66.13)||(y>=-32.62&&y<=-29.19)||(y>=8.4&&y<=11.91)||(y>=47.89&&y<=50.53)))return true
 if(x>=-45.66&&x<=-24.95&&y>=6.41&&y<=9.78&&u<=2)return true
 if(u!==1)return false
 return x>=-79.9&&x<=-70.75&&y>=50&&y<62.24||
 x>=-89.6&&x<=-70.4&&y>=-66.65&&y<=-57.31||
 x>=-50.75&&x<=-47.24&&y>61&&y<=92||
 x>=-109.69&&x<=-47.24&&y>=90.24&&y<=93.72||
 x>=-89.2&&x<=-74.8&&y>93.23&&y<109.55
}
function can(x,y,isup=up){
 let u=Math.round(isup)
 if(!u&&x<-202.38&&x>-203.04&&abs(y-196)>1.96&&abs(y-196)<17.62)return false
 if(!u&&x>-174.66&&x<-169.71&&abs(y-196)>2.15&&abs(y-196)<17.42)return false
 if(x< -219||x>109.85||y>312.56||y< -126+.21*x||x>84&&y>-69||x< -119&&x> -141&&abs(y-65.7)>1.94)return false
 if(abs(x)<6.25&&y< -13.12&&y>-57.37)return false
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
 const w=u?2300:W,arr=u?topfloor[u-1]:grid;
 const ax=Math.round(x*res+(u?2250:2500)),ay=Math.round(y*res+(u?850:1750))
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(a*a+b*b<=5&&arr[ax+a+w*(ay+b)])return false;
 return true
}
function height(x,y){
 if(!up&&x< -157.1&&x> -168.8&&y>202&&y<217.36)return y>213.6&&x> -168.17&&x< -157.83?.33:.184
 if(x< -140&&y>=165&&y<219)return .16+8.025*up+(up?0:hallHeight(x,y))
 if(x< -47&&x> -110&&y>167.8&&y<=202.3)return .25+4.45*up
 if(up||flight>=0)return .11+3.8*up
 if(y>62.45&&y<68.2&&x< -110)return .13
 if(x<-45&&x>-109&&y>-70&&y<110)return .11
 if(x<-141&&y>163&&y<212)return .15
 if(y>163&&y<212&&x<-46||y>244||x<-46&&y>125)return .125
 if(x>=-22&&x<=72&&y>=54&&y<=234)return .092
 if(x>-25.4&&x<25.6&&y>-8.86&&y<13)return .44
 return .064
}
function step(x,y){
 if(!can(x,y))return
 const before=steps(px,py)
 px=x;py=y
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
 ['午后',0x639cd3,0xe8eee6,0xffe4be,2.19,0xc1dcfc,0xd3c3a5,1.72,.0045,[.64,.86,.49]],
 ['夕照',0x788db4,0xffce97,0xffb163,2.63,0xf5d5c1,0xdcaf9e,1.33,.006,[-1,.38,.24]],
 ['晚自习',0x0e2044,0x56688a,0x98b3ee,.68,0x7391ce,0x999ac1,.72,.0075,[.42,.84,-.7]]];
const tint={value:0};
const glsl=`
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 u=fract(p);u=u*u*(3.-2.*u);vec2 f=floor(p);return mix(mix(hash(f),hash(f+vec2(1,0)),u.x),mix(hash(f+vec2(0,1)),hash(f+1.),u.x),u.y);}
float ridge(vec2 p){vec2 f=abs(fract(p)-.5);vec2 t=smoothstep(vec2(.455),vec2(.497),f);return max(t.x,t.y);}
`;
function initGraphics(){
 renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 scene=new T.Scene();scene.fog=new T.FogExp2(0xcddddc,.0048);
 cam=new T.PerspectiveCamera(69,innerWidth/innerHeight,.053,780);cam.rotation.order="YXZ";
 scene.add(cam);hemi=new T.HemisphereLight(0xddeeff,0xe6ddcb,1.64);scene.add(hemi)
 sun=new T.DirectionalLight(0xffdfbe,2.45);scene.add(sun,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00012;sun.shadow.normalBias=.032;
 Object.assign(sun.shadow.camera,{left:-57,right:57,top:57,bottom:-57,near:2,far:270});sun.shadow.camera.updateProjectionMatrix();
 sky=new T.Mesh(new T.SphereGeometry(600,36,19),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{high:{value:new T.Color()},low:{value:new T.Color()},dir:{value:new T.Vector3()},tint},
 vertexShader:'varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 pos;uniform vec3 high,low,dir;uniform float tint;`+glsl+`
 void main(){vec3 d=normalize(pos);float h=max(.001,d.y);vec2 uv=d.xz/(h+.12)*3.3;float n=.52*noise(uv)+.26*noise(uv*2.12)+.15*noise(uv*4.35)+.07*noise(uv*9.);
 vec3 c=mix(low,high,pow(smoothstep(.0,.82,h),.49));c=mix(c,low*1.42,smoothstep(.525,.822,n)*smoothstep(0.,.19,h)*.62);
 float f=max(dot(d,dir),0.);c+=vec3(1.,.79,.48)*(pow(f,67.)*.56+pow(f,1000.)*1.35+smoothstep(.99984,.99994,f)*6.)*(1.-.93*tint);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 scene.add(sky)
 worldmat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,roughness:.84,metalness:0});
 const leafTex=leafy()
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
 worldmat.onBeforeCompile=s=>{
  s.uniforms.tod=tint;s.uniforms.twig={value:leafTex}
  s.vertexShader='attribute float kind; varying vec2 twigUV; varying float kindV; varying vec3 pWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec4 wp1=vec4(position,1.);
    #ifdef USE_INSTANCING
    wp1=instanceMatrix*wp1;
    #endif
    pWorld=(modelMatrix*wp1).xyz;
    kindV=kind;twigUV=(gl_VertexID%3==0?vec2(0.,0.):gl_VertexID%3==1?vec2(1.,0.):vec2(.5,1.));`)
  s.fragmentShader='varying float kindV; varying vec3 pWorld; varying vec2 twigUV; uniform sampler2D twig; uniform float tod;\n'+glsl+s.fragmentShader.replace('#include <normal_fragment_begin>',flatNormalChunk).replace('#include <color_fragment>',`
   #include <color_fragment>
   int k=int(kindV+.5);
   vec3 N=normalize(cross(dFdx(pWorld),dFdy(pWorld)));vec3 vv=normalize(cameraPosition-pWorld);
   float dist=length(cameraPosition-pWorld);
   vec2 uv=abs(N.y)>.65?pWorld.xz:vec2(abs(N.x)>.65?pWorld.z:pWorld.x,pWorld.y);
   float nearA=1.-smoothstep(14.,60.,dist);
   float grain=mix(hash(floor(uv*190.)),.5,smoothstep(.9,19.,dist));
   vec3 emit=vec3(0.);
   if(k==10){diffuseColor.rgb*=.85+.24*grain;diffuseColor.rgb*=.93+noise(uv*90.)*.14;}else if(k==11){emit=vec3(.105,.06,.44);}else if(k==1){
     vec3 R=reflect(-vv,N);float f= .27+.56*pow(1.-abs(dot(N,vv)),3.);
     vec3 refl=mix(vec3(.042,.086,.075),vec3(.43,.64,.84),smoothstep(-.2,.6,R.y+.13*noise(uv*.55)));
     emit=refl*f*(1.-.92*tod)+vec3(1.,.58,.235)*tod*step(.44,hash(floor(uv/vec2(4.,3.8))))*.89;
     if(pWorld.y<1.74&&pWorld.z< -64.&&pWorld.z> -89.&&pWorld.x> -110.&&pWorld.x< -51.)emit=refl*f*(1.-.93*tod);
     diffuseColor.rgb*=.83;
   }else if(k==2){
     vec2 t=uv*vec2(4.1,12.);t.x+=mod(floor(t.y),2.)*.5;
     diffuseColor.rgb*=(.77+.25*hash(floor(t))+.068*grain);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.32,.24),ridge(t)*nearA*.34);
   }else if(k==3){
     vec2 t=uv*vec2(1.14,1.67);diffuseColor.rgb*=.88+.155*hash(floor(t))-.235*nearA*ridge(t)+.108*grain;
   }else if(k==4){diffuseColor.rgb*=.76+.16*grain+.21*noise(uv*1.7);}
   else if(k==5){diffuseColor.rgb*=.61+.44*noise(uv*1.5)+.26*grain;}
   else if(k==6){emit=vec3(1.,.8,.46)*(.57+1.7*tod);}
   else if(k==7){emit=vec3(.24,.38,.52)*(.14+.57*noise(uv*vec2(2.,12.)))*(1.-tod);}
   else if(k==8){
    float leaf=texture2D(twig,twigUV).r;
    if(leaf<.41)discard;
    diffuseColor.rgb*=.45+.56*leaf;diffuseColor.rgb.g*=.94;
   }
   else if(k==9){diffuseColor.rgb*=.77+.39*noise(uv*vec2(8.,90.));}
   else {diffuseColor.rgb*=.94+.095*noise(uv*4.)+.037*grain;}
   float inside=0.;
   if(pWorld.x< -74.5&&pWorld.x> -89.5&&pWorld.z< -93.9&&pWorld.z> -109.6&&pWorld.y>3.8&&pWorld.y<7.65){inside=.73;if(k==1)emit=vec3(.055,.094,.149);}
   if(pWorld.x< -51.&&pWorld.x> -109.&&((pWorld.z< -50.6&&pWorld.z> -62.4)||(pWorld.z>57.&&pWorld.z<66.))&&pWorld.y<7.66)inside=.86;
   if(pWorld.x< -48.&&pWorld.x> -110.&&pWorld.z< -168.&&pWorld.z> -202.&&pWorld.y<9.)inside=.67;
   if(pWorld.x> -216.&&pWorld.x< -156.&&pWorld.z< -174.&&pWorld.z> -218.&&pWorld.y<16.)inside=.72;
   if(pWorld.z< -247.&&pWorld.z> -303.&&pWorld.x<31.&&pWorld.x> -107.&&pWorld.y<3.4&&((abs(pWorld.z+254.)<8.||abs(pWorld.z+289.)<7.)&&(abs(pWorld.x+79.)<26.||abs(pWorld.x-5.)<26.)))inside=.66;
   if(pWorld.x< -45.&&pWorld.x> -109.&&pWorld.z<70.&&pWorld.z> -62.&&pWorld.y<3.65)inside=max(inside,.27);if(pWorld.x> -69.5&&pWorld.x< -51.&&pWorld.z>20.51&&pWorld.z<28.04&&pWorld.y<3.51)inside=.49;if(pWorld.x< -157.&&pWorld.x> -169.&&pWorld.z< -202.&&pWorld.z> -217.5&&pWorld.y<4.6)inside=.74; if(tod>.9){
    vec2 g=vec2(pWorld.x,-pWorld.z);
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
   emit+=diffuseColor.rgb*inside*vec3(1.,.88,.72)*(.42+.55*tod);
   diffuseColor.rgb*=mix(.81,1.,smoothstep(.0,.7,pWorld.y)+step(.7,abs(N.y))*(1.-smoothstep(.0,.7,pWorld.y)));
  `).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emit;')
 }
 if(renderer.extensions.has("EXT_color_buffer_float"))addAO();setTime(0);resize()
}
function setTime(i){
 day=i;const [name,a,b,c,st,d,e,ht,f,vec]=lights[i]
 $('hour').textContent=name;sun.color.set(c);sun.intensity=st;hemi.color.set(d);hemi.groundColor.set(e);hemi.intensity=ht
 scene.fog.color.set(b);scene.fog.density=f;tint.value=i===2?1:0;
 const u=sky.material.uniforms;u.high.value.set(a);u.low.value.set(b);u.dir.value.set(...vec).normalize()
 lastX=1e6;dirty=true
}
function resize(){
 if(!renderer)return;
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
 renderer.setPixelRatio(renderRatio(graphicsProfile,w,h,devicePixelRatio));
 renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 if(buffer){
  const useAO=RENDER_PROFILES[graphicsProfile].ambientOcclusion;
  buffer.setSize(useAO?cv.width:1,useAO?cv.height:1);
  post.children[0].material.uniforms.ratio.value=cam.aspect;
 }
 dirty=true;
}
function setGraphicsProfile(profile){
 if(!Object.hasOwn(RENDER_PROFILES,profile))return;
 graphicsProfile=profile;
 for(const id of ['coverGraphics','graphics']){
  const button=$(id),smooth=profile==='smooth';
  button.setAttribute('aria-pressed',String(smooth));
  button.textContent=smooth?'画质：流畅':'画质：细节';
 }
 resize();
}
for(const id of ['coverGraphics','graphics'])$(id).onclick=()=>setGraphicsProfile(graphicsProfile==='detail'?'smooth':'detail');

let landscape=innerWidth>innerHeight;
window.addEventListener('resize',()=>{
 const nextLandscape=innerWidth>innerHeight;
 // An orientation switch replaces the touch coordinate frame. Do not
 // reuse a held stick vector or a drag origin measured before rotation.
 if(nextLandscape!==landscape){landscape=nextLandscape;resetTouch();resetLook()}
 resize()
})

async function load(){
 const tag=$('data'),embedded=tag.textContent.trim()
 tag.remove()
 let raw
 if(embedded){
  const s=atob(embedded)
  raw=Uint8Array.from(s,c=>c.charCodeAt(0))
 }else{
  const res=await fetch('./assets/world.bin')
  if(!res.ok)throw Error('校园模型下载失败，请刷新页面。')
  raw=new Uint8Array(await res.arrayBuffer())
 }
 const bytes=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
 let len=new Uint32Array(bytes,0,1)[0],meta=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,len)))
 let data=new Int32Array(bytes,4+Math.ceil(len/4)*4),off=0,geos={}
 let blockIndex=-1;
 const mats=meta.mats.map(m=>[...m.slice(0,3).map(c=>Math.floor(c*255)),m[3]])
 for(let [count,plant,skip] of meta.blocks){
  ++blockIndex;
  const pos=new Float32Array(count*9),col=new Uint8Array(count*9),kind=new Uint8Array(count*3)
  for(let j=0;j<count;j++,off+=10){
   const mid=data[off+9];
   let m=mats[mid];
   if(!plant&&(mid===84||mid===118||mid===85||mid===113||mid===94)){
    const x=(data[off]+data[off+3]+data[off+6])/3000,y=(data[off+1]+data[off+4]+data[off+7])/3000,z=(data[off+2]+data[off+5]+data[off+8])/3000;
    if(obsoleteDormBedding(mid,x,y,z)){pos.fill(0,9*j,9*j+9);continue}
    if(mid===84||mid===118)m=standColors(mid,x,y,z,m);
   }
   for(let a=0;a<3;a++){
    let p=j*9+a*3,q=off+a*3
    pos[p]=data[q]/1000;pos[p+1]=data[q+2]/1000;pos[p+2]=-data[q+1]/1000;
    col[p]=m[0];col[p+1]=m[1];col[p+2]=m[2];kind[3*j+a]=m[3]
   }
   if(plant&&m[3]===8){
     let q=j*9,lim=/女贞|黄杨|红叶/.test(plant)?.27:plant.endsWith('|0')?.65:1.47;
     const vx=pos[q+3]-pos[q],vy=pos[q+4]-pos[q+1],vz=pos[q+5]-pos[q+2],len=hypot(vx,vy,vz);
     if(len>0){
      let n=Math.min(len*1.84,lim)
      let ax=pos[q+6]-pos[q],ay=pos[q+7]-pos[q+1],az=pos[q+8]-pos[q+2],h=(vx*ax+vy*ay+vz*az)/len**2;
      ax-=h*vx;ay-=h*vy;az-=h*vz;
      const h2=hypot(ax,ay,az)
      if(h2>.0001)for(let t=0;t<3;t++){
       let m=q+t,u=(pos[m]+pos[m+3]+pos[m+6])/3,xx=(pos[m+3]-pos[m])*(n/len)*.57,yy=(t===0?ax:t===1?ay:az)*n/h2
       pos[m]=u-xx-yy*.333;pos[m+3]=u+xx-yy*.333;pos[m+6]=u+yy*.667
      }
     }
    }
   if(!plant&&!skip){
    let p=j*9,x=pos[p],y=-pos[p+2],z=pos[p+1],b=pos[p+3],c=-pos[p+5],d=pos[p+4],e=pos[p+6],f=-pos[p+8],g=pos[p+7]
    wall(x,y,z,b,c,d,e,f,g)
    if(x> -220&&x<0&&y>-84&&y<223)for(let u=1;u<(y<119&&x>-120?5:2);u++)wall(x,y,z,b,c,d,e,f,g,u)

   }
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3,true));geo.setAttribute('kind',new T.BufferAttribute(kind,1));
  if(blockIndex===0&&!plant&&!skip)correctCampusClockAppearance(geo,blockIndex,data.subarray(off-count*10,off));
  if(blockIndex===30&&!plant&&!skip)refineStandCanopy(T,scene,blockIndex,data.subarray(off-count*10,off),col);
  if(blockIndex===5&&count===48110&&!plant&&!skip)detailCampusFrontage(scene,pos,col,data.subarray(off-count*10,off));
  if(!plant&&!skip&&(blockIndex===2||blockIndex===12||blockIndex===37||blockIndex===39))tilePaintEdges(geo,blockIndex,data.subarray(off-count*10,off));
  if(!plant&&!skip&&blockIndex===6){
   const mask=courtyardLampMask(blockIndex,data.subarray(off-count*10,off));
   if(mask)addCourtyardLamps(T,scene,geo,mask);
  }
  let oldPlinthPaving;
  if(blockIndex===44&&!plant&&!skip){
   const original=geo.clone();
   if(trimCampusPlinthSeam(geo,blockIndex,data.subarray(off-count*10,off),mats[0]))oldPlinthPaving=original;
   else original.dispose();
  }
  for(const g of oldPlinthPaving?[geo,oldPlinthPaving]:[geo]){
   g.computeVertexNormals();
   const norm=g.getAttribute("normal").array,compact=new Int8Array(norm.length);
   for(let q=0;q<compact.length;q++)compact[q]=Math.round(norm[q]*127);
   g.setAttribute("normal",new T.BufferAttribute(compact,3,true));
  }
  if(plant){geos[plant]=geo;continue}
  const o=new T.Mesh(geo,worldmat);o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true;geo.computeBoundingSphere();scene.add(o)
  if(blockIndex===31&&!plant&&!skip)useCourtFloorShadows(o,blockIndex,data.subarray(off-count*10,off));
  if(blockIndex===40&&!plant&&!skip)useCampusEastWalkShadow(o,blockIndex,data.subarray(off-count*10,off));
  if(oldPlinthPaving){
   oldPlinthPaving.computeBoundingSphere();
   campusPlinthSurfaces={mesh:o,inside:geo,outside:oldPlinthPaving};
  }
  // The supplied v06 world groups the old road, cars and median in one non-colliding mesh.
  if(blockIndex===43&&count===33718&&!plant&&!skip)legacyStreet=o;
  if(!plant&&!skip&&(blockIndex===5||blockIndex===37||blockIndex===45)){
   const raw=data.subarray(off-count*10,off);
   const overlay=prepareExteriorParkLegacy(geo,blockIndex,raw)||prepareExteriorFitnessLegacy(geo,blockIndex,raw)||
      prepareExteriorScreenPlanter(geo,blockIndex,raw);
   if(blockIndex===45&&overlay)syncArenaOverlap=prepareArenaOverlap(geo,blockIndex,raw);
   const banks=prepareExteriorBrickBridgeBanks(T,geo,blockIndex,raw,roadY,worldmat);
   if(banks)scene.add(banks);
   if(overlay||banks)exteriorLegacyOverlays.push({mesh:o,full:worldmat,filtered:[worldmat],banks});
  }
 }
 for(const [name,rows] of Object.entries(meta.plants)){
  let list=rows.map(vals=>new T.Matrix4().set(vals[0],vals[2],-vals[1],vals[3], vals[8],vals[10],-vals[9],vals[11], -vals[4],-vals[6],vals[5],-vals[7],0,0,0,1))
  for(let m of list){
   let x=m.elements[12],y=-m.elements[14]
   if(!/黄杨|女贞|红叶/.test(name)){line(x-.16,y,x+.16,y);line(x,y-.16,x,y+.16)}
  }
  for(const patch of vegetationPatches(name,list)){
   const meshes=[0,1].map(i=>{
    let o=new T.InstancedMesh(geos[name+'|'+i],worldmat,patch.list.length)
    o.frustumCulled=false;o.castShadow=!i;o.receiveShadow=true;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if(patch.spatial)fitVegetationPatch(o,patch.list);
    scene.add(o);return o
   })
   veget.push({name,list:patch.list,meshes})
  }
 }
}
function tiles(){
 const daylight=sky.material.uniforms.dir.value
 sun.target.position.set(px,1,-py);sun.position.copy(sun.target.position).addScaledVector(daylight,120);
 const exclude=exteriorActive?(tx,ty)=>{
  if(commerceSuppressLegacyTree(tx,ty)||westSuppressLegacyVegetation(tx,ty))return true;
  if(tx< -175||tx>116)return false;
  const d=ty-roadY(tx);
  return d> -25&&d<(tx>=-135&&tx<=38?28.5:23);
 }:undefined;
 for(const {list,meshes} of veget)refreshVegetation(list,meshes,px,py,exclude);
 renderer.shadowMap.needsUpdate=true;lastX=px;lastY=py
}
function locationName(){
 if(!up&&px< -27&&px> -68.6&&py> -32.83&&py< -19.95)return px> -45?'校史馆 · 路侧':'校史馆 · 一楼'
 if(up===1&&px< -75&&px>-89&&py>94&&py<109.55)return '综合楼 · 二楼机房'
 if(px<-58.3&&px>-96&&py>21.3&&py<47.7)return '三号楼南 · 喊楼内院'
 const lv='  ·  '+(Math.round(up)+1)+' 楼'
 if(flight>=0)return '折返楼梯  ·  '+(flight+1)+'–'+(flight+2)+' 楼'
 if(steps(px,py))return steps(px,py)===1?'食堂 · 楼梯':'体艺馆 · 楼梯'
 if(!up&&px>-169&&px<-156.8&&py>201.95&&py<217.6)return '体艺馆 · 音乐教室'
 if(px<-141&&py>166&&py<219){
  if(up)return '体艺馆 · 上层球场'
  if(px<-169&&py>174)return '体艺馆 · 报告厅'
  return px>-157?'体艺馆 · 东面':'体艺馆 · 门厅'
 }
 if(px<-119&&px>=-139)return '三号楼旁 · 过河桥'
 if(px< -139&&py>55&&py<74)return '桥后门'
 if(px<-141)return '西岸林荫道'
 if(px>=-58.5&&px< -51.32&&py>=24&&py<=38)return '内院楼梯间'+lv
 if(py< -81+.146*(px+1))return '人民大道'
 if(px<-110)return '河边小路'
 if(py>237&&px<36)return '学生公寓'
 if(py>233)return '北区球场'
 if(py>164&&py<208&&px<-35.6)return px>-49?'食堂 · 东面':'学生食堂'+lv
 if(py>124&&py<162&&px<-46)return '篮球场'
 if(py>53&&px>-29&&py<237)return '田径场'
 if(py>89&&py<113&&px< -46)return '综合楼'+lv
 if(!up&&py>62.39&&py<69.1&&px> -109&&px< -45.3)return '三号楼 · 北侧'
 if(py>62.3&&py<90&&px< -46)return up?'综合楼连廊  ·  仅二楼':'停车场'
 if(px>-45.5&&px<-24&&up&&py<11&&py>5)return '跨路连廊'+lv
 if(px<-45.2&&py<62.5&&py>-70){
  if(py< -56)return '实验楼'+lv
  if(px> -51.4&&py<45&&py>-54)return '教学区长廊'+lv
  if(py>47)return '三号教学楼'+lv
  if(py>8&&py<22)return '中排教学楼'+lv
  if(py> -33&&py< -19)return '南排教学楼'+lv
  return (px<-52?'教学区内庭':'教学区长廊')+lv
 }

 if(px< -27&&px> -42&&py> -54&&py< -25)return '林荫道 · 天文台下'
 if(px<-25)return '林荫道'
 if(py< -58)return '校门广场'
 if(px>22)return '东翼'
 return py<15?'钟楼前庭':'校园北路'
}

let activeEndHint='';
function draw(){
 if(showDistrict&&districtView){districtView.render(renderer);dirty=false;return}
 if(hypot(px-lastX,py-lastY)>(exteriorActive?28:5.6))tiles()
 if(exteriorActive&&exteriorMesh){
  exteriorMesh.userData.update(px,py);
  syncArenaOverlap?.(exteriorMesh.userData.arenaVisible());
 }
 cam.position.set(px,eye,-py);cam.rotation.set(pitch,-yaw,0,'YXZ');sky.position.copy(cam.position);paint()
 $('hand').style.transform='rotate('+(yaw+.20159)+'rad)';$('loc').textContent=exteriorActive?exteriorRouteLocation(px,py):locationName();dirty=false
 const nearEnd=exteriorActive?exteriorEndHint(px,py,activeEndHint,exteriorAllowed):'';
 if(nearEnd!==activeEndHint){activeEndHint=nearEnd;$('routeEndHint').textContent=nearEnd?'复原步道终点 · 折返':'';}
 if(!$('sheet').hidden&&!$('guide').hidden)plan()
}
let timer,prev=0,bob=0
function tell(t){$('note').textContent=t;$('note').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('note').hidden=true,2900)}
const route04=[[-81.6,34.18],[-88.58,34.18],[-88.58,49.26],[-113.45,49.26],[-113.45,65.7],[-128.6,65.7],[-150.6,65.7],[-150.6,112],[-150.6,180],[-150.6,196],[-163.2,196],[-176.4,196]]
const guided=[
 {points:route04,entry:28,time:0,opening:'内院经三号楼过桥到体艺馆 · 按 W 随时接管',arrival:'到达体艺馆报告厅 · 座席和层高估建'},
 {points:[[-30.30,-30.73],[-48.52,-30.73],[-48.52,-24.43],[-55.15,-24.43],[-62.91,-24.43]],entry:30,time:2,opening:'从校名墙左边进入教学楼 · 按 W 随时接管',arrival:'校史馆 · 展墙和陈设为示意'},
 {points:[[-148.8,193.4],[-154.16,196],[-163.2,196],[-163.2,202.95],[-163.2,209.83]],entry:12,time:0,opening:'从体艺馆门厅走进音乐教室 · 按 W 随时接管',arrival:'音乐教室 · 楼层和陈设为示意'}
]
let tour=guided[0],walkIndex=0,still=0
function endWalk(message){
 if(!walkIndex)return
 walkIndex=0;bob=0;$('walk').textContent='自动漫游';dirty=true
 if(message)tell(message)
}
function beginWalk(id=0){
 tour=guided[id];release();jump(tour.entry);setTime(tour.time);walkIndex=1;still=1.45
 $('walk').textContent='停止漫游';tell(tour.opening)
}
function advanceWalk(dt){
 if(still>0){still-=dt;return}
 const [x,y]=tour.points[walkIndex],dx=x-px,dy=y-py,d=hypot(dx,dy)
 if(d<.004){
  walkIndex++
  if(walkIndex>=tour.points.length){endWalk(tour.arrival);return}
  if(tour!==guided[0]){
   if(tour===guided[1]&&walkIndex===2)tell('沿连廊右转，再往左看')
   if(tour===guided[2]&&walkIndex===3)tell('门厅向右 · 音乐教室的具体房间为估建')
   return
  }
  if(walkIndex===3)tell('三号楼 · 向河边走')
  if(walkIndex===5)tell('桥头 · 过桥后经过门，再右转')
  if(walkIndex===7)tell('河对岸 · 沿西岸走向体艺馆')
  if(walkIndex===10)tell('体艺馆 · 入口位置估建')
  if(walkIndex===11)tell('沿中间的台阶进入报告厅')
  return
 }
 let target=Math.atan2(dx,dy)
 let delta=Math.atan2(sin(target-yaw),cos(target-yaw))
 if(walkIndex===1&&delta>pi-.13)delta-=2*pi
 yaw+=clamp(delta*3.9,-1.6,1.6)*dt
 if(tour!==guided[0]&&cam.fov<62){cam.fov=Math.min(62,cam.fov+dt*3);cam.updateProjectionMatrix()}
 pitch+=((walkIndex===11?-.035:walkIndex===10?.115:walkIndex===3?.018:-.02)-pitch)*dt*2.2
 let turning=[5,7,8].includes(walkIndex)?1:Math.min(1,.25+.4*d)
 let speed=Math.min(d,dt*(tour!==guided[0]?2.47:walkIndex===11?2.45:walkIndex===8?5.3:3.7)*turning*clamp(1.3-abs(delta)*1.5,0,1))
 if(speed>.00001){
  let a=px,b=py;move(dx*speed/d,dy*speed/d)
  let ds=hypot(px-a,py-b)
  if(ds<speed*.3){endWalk('前方有障碍，已切换自由行走');return}
  elapsed+=ds;bob=.011*sin(elapsed*4.1)
 }
 dirty=true
}
$('walk').onclick=()=>walkIndex?endWalk('已切换自由行走'):beginWalk()
$('route04').onclick=()=>beginWalk()
$('toMuseum').onclick=()=>beginWalk(1)
$('toMusic').onclick=()=>beginWalk(2)
function jump(i){
 resetTouch();endWalk()
 if(cam){cam.fov=i===30?47.34:i===25||i===3?58:69;cam.updateProjectionMatrix()}
 const [s,x,y,a,b,u]=locs[i];px=x;py=y;yaw=a;pitch=b;up=+u||0;flight=-1;key.clear();bob=0;eye=1.64+height(px,py);sheet();dirty=true
 if(!can(px,py))console.warn('Anchor blocked',i,s)
 if(opened)tell(s.replace('＊','')+(s.includes('＊')?'  ·  估建区域':''))
}
function frame(now){
 requestAnimationFrame(frame)
 let dt=Math.min(.09,(now-prev)*.001);prev=now;
 if(!opened)return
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
  let speed=(down('ShiftLeft')||down('ShiftRight')?6.4:2.65)*dt/Math.max(1,hypot(f,r));
  yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*1.59;pitch=clamp(pitch+(down('ArrowUp')-down('ArrowDown'))*dt*1.14,-1.46,1.46)
  let a=px,b=py, dx=(sin(yaw)*f+cos(yaw)*r)*speed, dy=(cos(yaw)*f-sin(yaw)*r)*speed;
  if(exteriorActive)[px,py]=moveExteriorRoute(px,py,dx,dy);else move(dx,dy)
  let ds=hypot(px-a,py-b)
  if(ds>0){elapsed+=ds;bob=.022*sin(elapsed*6.1)}
  dirty=true
 }else bob=0
 let goal=(exteriorActive?exteriorFloorHeight(px,py):height(px,py))+1.64+bob;
 if(Math.abs(eye-goal)>.001){eye+=(goal-eye)*Math.min(1,dt*15);dirty=true}
 if(dirty)draw()
}
function sheet(id){
 $('sheet').hidden=!id;$('guide').hidden=id!=='guide';$('info').hidden=id!=='info';
 if(!id)return
 endWalk()
 key.clear();release();$('ui').hidden=false;$('sheet').scrollTop=0;$('sheetname').textContent=id==='guide'?'校园导览':'漫游说明'
 if(id==='guide')plan()
}
function toggle(id){
 const next=!$('sheet').hidden&&!$(id).hidden?null:id;
 if(next)supersedePendingDistrict();
 sheet(next);
}
const P=$('plan'),ctx=P.getContext('2d'),markers=[]
function plan(){
 const c=ctx;c.save();c.scale(2,2)
 const s=.78,X=x=>241+s*x,Y=y=>253-s*y
 c.fillStyle='#f5f1e6';c.fillRect(0,0,455,364)
 function rect(x,y,w,h,color,a=0){c.save();c.translate(X(x),Y(y));c.rotate(-a);c.fillStyle=color;c.fillRect(-w*s/2,-h*s/2,w*s,h*s);c.restore()}
 const lawn='#c8d9bc',blue='#78afb4',path='#fffdf5',bld='#b77f5a',teal='#5d9982',link='#da9b32'
 rect(-17,122,202,383,lawn);rect(-130,110,22,467,blue);rect(-182,189,80,72,lawn)
 rect(98,104,18,458,'#d2cfc3');rect(-51,-119,308,25,'#d2cfc3',.207);rect(-51,-119,308,3,lawn,.207)
 rect(-18,-76,193,29,lawn,.145);rect(-16,-83,201,1.75,'#7f8d76',.145)
 for(let p of [[-35,114,9,392],[-16,116,192,6],[-16,220,192,6],[-16,271,192,6],[-113,115,6,380],[-14,36,187,5],[0,-44,47,78],[-130,65.7,41,5],[-150,131,5,131],[-155,196,12,5]])rect(...p,path)
 rect(0,-32,12,37,blue);rect(-1,-81,21,4,'#933d2b',.145)
 for(let b of [[-78,254,52,14],[4,254,52,14],[-84,289,52,14],[5,289,52,14],[-79,185,60,34],[-82,102,56,16],[-186,196,59,43],[0,3,50,20],[44,-17,19,47],[58,-37,17,16],[48,27,41,17]])rect(...b,bld)
 for(let y of [-63,-26,15,55])rect(-80,y,57,14,bld)
 rect(-79,76,61,25,'#d8d3c9');rect(-48.5,-3.7,6.43,132,'#336b59');rect(-35,8,21,4,'#336b59')
 rect(-163,209.6,12,14.74,blue);rect(-56.9,-24.5,23,7.9,blue)
 rect(-49,76.1,4.2,28,link);rect(-78.4,92,63.4,4,link);rect(-130,65.7,23,5,link)
 c.beginPath();c.lineWidth=2.5;c.strokeStyle='#b65a31';c.setLineDash([3,2])
 for(let [x,y] of route04)c.lineTo(X(x),Y(y))
 c.stroke();c.setLineDash([])

 for(let t of [[-78,143,53,34],[61,268,37,67]])rect(...t,teal)
 for(let [a,d] of [[46,'#b96e54'],[36,'#85a877']]){
  c.fillStyle=d;c.beginPath();c.roundRect(X(25-a),Y(186+a),2*a*s,(84+2*a)*s,a*s);c.fill()
 }
 rect(-26,144,7,91,'#758c97')
 c.save();c.translate(389,40);c.rotate(-.202);c.textAlign='center';c.fillStyle='#2d544a';c.font='bold 12px sans-serif';c.fillText('N',0,-10);c.beginPath();c.moveTo(0,-6);c.lineTo(-6,11);c.lineTo(0,7);c.lineTo(6,11);c.fill();c.restore()
 c.fillStyle='#3a635a';c.font='12px sans-serif';c.textAlign='left'
 for(let [label,y] of [['生活区',44],['田径场',148],['教学区',242],['校门',315]])c.fillText(label,330,y)
 c.save();c.translate(243,349);c.rotate(-.207);c.fillText('人民大道',0,0);c.restore()
 c.fillStyle='#336b59';c.fillRect(330,262,14,4);c.fillText('逐层相通',350,268);c.fillStyle='#976124';c.fillRect(330,280,14,4);c.fillText('连廊 / 过桥',350,286)
 c.fillStyle='#3a635a';c.fillRect(329,93,39,2);c.fillText('50 m',377,98)
 c.textAlign='center'
 markers.length=0
 let offsets=[[253,316],[262,283],[147,313],[146,278],[147,245],[146,212],[232,236],[231,191],[150,170],[122,167],[238,109],[120,215],[139,104],[267,153],[166,144],[162,53],[293,46],[110,241],[224,293],[287,290],[224,266],[182,202],[90,204],[67,110],[61,80],[69,52],[180,112],[180,81],[185,252],[99,265],[310,288],[69,140],[81,177],[78,231]]
 for(let [i,l] of locs.entries()){
  let [x,y]=offsets[i];c.strokeStyle='#34554e';c.lineWidth=.82;c.beginPath();c.moveTo(X(l[1]),Y(l[2]));c.lineTo(x,y);c.stroke()
  markers.push([x,y]);c.fillStyle=[7,11,20,21,22,12,28].includes(i)?'#a56520':'#1d453e';c.beginPath();c.arc(x,y,10.3,0,pi*2);c.fill();c.fillStyle='#fff9ea';c.font='bold 10px sans-serif';c.fillText(i+1,x,y+3.7)
 }
 c.translate(X(px),Y(py));c.rotate(yaw);c.fillStyle='#c34432';c.strokeStyle='white';c.lineWidth=1.8;c.beginPath();c.moveTo(0,-10);c.lineTo(6,8);c.lineTo(0,4);c.lineTo(-6,8);c.closePath();c.fill();c.stroke();c.restore()
}

P.onclick=e=>{
 let b=P.getBoundingClientRect(),sc=Math.min(b.width/455,b.height/364)
 let x=(e.clientX-b.left-b.width*.5)/sc+227.5,y=(e.clientY-b.top-b.height*.5)/sc+182
 let i=markers.findIndex(([xx,yy])=>hypot(x-xx,y-yy)<13)
 if(i>=0)jump(i)
}
for(let [i,l] of locs.entries()){
 let b=document.createElement('button');b.innerHTML='<em>'+String(i+1).padStart(2,'0')+'</em>'+l[0];b.onclick=()=>jump(i);$('stops').append(b)
}
for(let e of document.querySelectorAll('[data-go]'))e.onclick=()=>jump(+e.dataset.go)
function release(){resetTouch();resetLook();if(document.pointerLockElement)document.exitPointerLock()}
function toggleFull(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>tell('可按 F11 切换浏览器全屏'))}
$('full').onclick=toggleFull;$('map').onclick=()=>toggle('guide');$('help').onclick=()=>toggle('info');$('close').onclick=()=>sheet();
$('time').onclick=()=>setTime((day+1)%3)
$('home').onclick=()=>{if(exteriorActive)toggleExterior();supersedePendingDistrict();sheet();release();$('cover').hidden=false;$('ui').hidden=true;opened=false;$('load').textContent='继续漫游'}
function enter(){if(!ready)return;opened=true;$('cover').hidden=true;$('ui').hidden=false;dirty=true;cv.focus()}
$('start').onclick=()=>{if(ready)enter();else void boot(true)}
const album=JSON.parse($('photoList').textContent)
const checkedRefs=[
 [30,'https://www.sohu.com/a/197969698_667371','旧照仅用于校史展板样式，位置与朝向按校友截图'],
 [29,'https://www.sohu.com/a/640178319_121123704','教室外廊实拍'],
 [23,'https://www.sohu.com/a/828245011_121124007','2025 届首考誓师大会'],
 [31,'https://www.sohu.com/a/782654941_121124007','2024 届毕业典礼'],
 [32,'https://www.sohu.com/a/677370211_121124007','机房楼层记录'],
 [7,'https://with.fish/posts/my-life-with-jiashan-senior-high-school/','校友实拍'],
 ...[28,28,28,29].map(i=>[i,'https://tidenews.com.cn/news.html?id=3144259','2025 届喊楼现场']),
 [25,'https://www.sohu.com/a/677370211_121124007','馆内音乐教室使用记录，房间估建'],
 [3,'https://www.sohu.com/a/212711974_667371','展墙与标带参考照片'],
 [33,null,'三号楼北侧'],[12,null,'体艺馆'],null,[11,null,'站在桥上'],...[0,1,5,13,24,26,15,10].map(n=>[n,null,''])
]
let photoNum=0
$('visitpic').onclick=()=>{
 let to=checkedRefs[photoNum]?.[0]
 if(to===undefined||!ready)return
 $('viewer').hidden=true;enter();jump(to);setTime(photoNum===6?2:0);draw()
}
function showPhoto(i){
 if($('viewer').hidden)supersedePendingDistrict();
 endWalk();release();key.clear();sheet()
 photoNum=(i+album.length)%album.length
 const link=checkedRefs[photoNum]
 $('sourcepic').hidden=!link?.[1];$('visitpic').hidden=!link||!ready
 if(link?.[1]){$('sourcepic').href=link[1];$('sourcepic').title=link[2]}
 $('photo').src=album[photoNum][1];$('counter').textContent=String(photoNum+1).padStart(2,'0')+' / '+album.length;$('photoName').textContent=album[photoNum][0];$('viewer').hidden=false
}
$('exitviewer').onclick=()=>{$('viewer').hidden=true}
$('photos').onclick=$('prefoto').onclick=()=>showPhoto(0)
$('nextpic').onclick=$('photo').onclick=()=>showPhoto(photoNum+1)
$('backpic').onclick=()=>showPhoto(photoNum-1)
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
    fetch(url+'overview.json').then(r=>{if(!r.ok)throw Error(String(r.status));return r.json()}),
    fetch(url+'overview.bin').then(readCoarse)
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
 districtView.overview(showDistrict);lastX=1e6;dirty=true;
}
function endExteriorGuide(){exteriorGuide=0;$('exteriorGuide').textContent='沿路导览';}
function beginExteriorGuide(){
 if(!exteriorActive)return;
 if(exteriorGuide){endExteriorGuide();return}
 resetTouch();key.clear();[px,py]=northGate;yaw=-Math.PI/2-.23;pitch=-.045;exteriorGuide=1;dirty=true;
 $('exteriorGuide').textContent='停止导览';
}
function toggleExterior(){
 if(!ready||!opened||showDistrict)return;
 supersedePendingDistrict();
 endWalk();endExteriorGuide();release();sheet();key.clear();
 if(!exteriorMesh)exteriorMesh=makeExteriorRoute(scene,veget,{onVisualReady:()=>{
  if(!exteriorActive)return;
  renderer.shadowMap.needsUpdate=true;dirty=true;
 }});
 if(!exteriorActive){
  campusReturn=[px,py,yaw,pitch,up,flight,eye];exteriorDay=day;
  [px,py]=northGate; yaw=-Math.PI/2-.23;pitch=-.06;up=0;flight=-1;eye=1.75;
 }else if(campusReturn){[px,py,yaw,pitch,up,flight,eye]=campusReturn;}
 exteriorMesh.visible=exteriorActive=!exteriorActive;
 if(legacyStreet)legacyStreet.visible=!exteriorActive;
 if(campusPlinthSurfaces){
  const {mesh,inside,outside}=campusPlinthSurfaces;
  mesh.geometry=exteriorActive?outside:inside;
 }

 for(const {mesh,full,filtered,banks} of exteriorLegacyOverlays){
  mesh.material=exteriorActive?filtered:full;
  if(banks)banks.visible=exteriorActive;
 }
 $('exteriorWalk').textContent=exteriorActive?'返回校园':'校外步行';
 $('locationEra').textContent=exteriorActive?'校外 · 参考历年资料':'善高　2025';
 $('exteriorGuide').hidden=$('exteriorStops').hidden=$('exteriorCredit').hidden=!exteriorActive;$('tips').hidden=exteriorActive;
 for(const name of ['walk','districtOpen','photos','map','help'])$(name).hidden=exteriorActive;
 setTime(exteriorActive?0:exteriorDay);tiles();
 tell(exteriorActive?'北校门 → 公交站 → 施家南路 → 绝味鸭脖 · 部分估建':'已返回校园');
 cv.focus();dirty=true;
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
const landmarkGroups=['人民大道 · 北校门','柳洲公园与书院','体育中心与健身中心',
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
 if(showDistrict){
  if(e.code==='KeyC'||e.code==='Escape')toggleDistrict();
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();districtView.rotate(e.code==='ArrowLeft'?-.24:.24)}
  return
 }
 if(!$('viewer').hidden){
  if(e.code==='Escape'||e.code==='KeyP')$('exitviewer').click()
  if(e.code==='ArrowRight')$('nextpic').click()
  if(e.code==='ArrowLeft')$('backpic').click()
  return
 }
 if(e.code==='KeyP'&&!exteriorActive){showPhoto(0);return}
 if(!opened){if(e.code==='Enter')$('start').click();return}
 if(e.ctrlKey||e.altKey||e.metaKey||e.target===landmarkPicker)return;
 if(e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyE'){toggleExterior();return;}
 if(exteriorActive){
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
 case 'KeyC':toggleDistrict();break
 case 'KeyG':$('walk').click();break
 case 'KeyR':jump(0);setTime(0);break
 case 'KeyJ':beginWalk(1);break
 case 'KeyK':beginWalk(2);break
 case 'KeyV':jump(30);setTime(2);break
 case 'KeyN':jump(25);setTime(0);break
 case 'KeyB':jump(28);setTime(2);break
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
cv.onpointerdown=e=>{
 if(exteriorGuide)endExteriorGuide();if(showDistrict){districtView.pick(e);return;}
 if(lookPointer!==null||document.pointerLockElement)return;
 endWalk('已切换自由行走');if(!$('sheet').hidden){sheet();return;}
 lookPointer=e.pointerId;drag=[e.clientX,e.clientY];delta=0;cv.setPointerCapture(e.pointerId);
};
cv.onpointerup=e=>{
 if(e.pointerId!==lookPointer)return;
 if(drag&&delta<4&&e.pointerType==='mouse'&&cv.requestPointerLock)try{cv.requestPointerLock()?.catch(()=>tell('按住鼠标拖动即可环顾'))}catch{}
 resetLook();
};
cv.onpointercancel=cv.onlostpointercapture=e=>{if(e.pointerId===lookPointer)resetLook();};
document.addEventListener('mousemove',e=>{
 if(document.pointerLockElement===cv){yaw+=e.movementX*.0021;pitch=clamp(pitch-e.movementY*.0021,-1.46,1.46);dirty=true}
});
cv.onpointermove=e=>{
 if(e.pointerId!==lookPointer||!drag||document.pointerLockElement)return;
 const a=e.clientX-drag[0],b=e.clientY-drag[1];drag=[e.clientX,e.clientY];delta+=abs(a)+abs(b);
 yaw+=a*.0042;pitch=clamp(pitch-b*.0042,-1.46,1.46);dirty=true;
};
document.addEventListener('pointerlockchange',()=>{resetLook();if(document.pointerLockElement)tell('按 Esc 释放鼠标，按 M 打开导览')});
async function boot(open=false){
 if(booting||ready)return;
 booting=true;$('start').disabled=true;$('load').textContent='正在载入校园…';
 try{
  initGraphics();const before=new Set(scene.children);await load();dormDetails(scene);
  campusMeshes=scene.children.filter(o=>!before.has(o));jump(30);setTime(2);draw();ready=true;
  $('load').textContent='走进校园';requestAnimationFrame(frame);
  if(open&&$('viewer').hidden)enter();
 }catch(e){
  console.error(e);$('load').textContent='载入未完成 · 刷新重试';
  $('intro').textContent=(location.protocol==='file:'?'请解压后运行启动脚本，不要直接双击网页。':'请用支持 WebGL 的新版 Chrome 或 Edge 打开。')+e.message;
 }finally{booting=false;$('start').disabled=false;}
}
