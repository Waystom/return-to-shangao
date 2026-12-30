import {coverField,coverGLSL,snowCover,breeze} from './weather-cover.mjs'
import {T} from '../vendor/district117.mjs'
import {lighting} from '../daylight.mjs'
import {currentClock} from './session.mjs'

const clamp=T.MathUtils.clamp
export function weatherText(w){
 if(w?.season==='exam')return '高考日'
 if(w?.season==='bloom')return '樱花季'
 if(w?.code==null)return '天气待更新'
 const k=w.code
 return k<1?'晴':k<3?'多云':k===3?'阴':k<=48?'雾':k<60?'毛毛雨':k<70?({61:'小雨',63:'雨',65:'大雨'}[k]||'冻雨'):k<80?'降雪':k<=82?'阵雨':k<90?'阵雪':'雷雨'
}
export const overcast={value:0},wet={value:0}
import {skies,isSky} from '../../shared/moment.mjs'
export {skies}
const isSnow=c=>(c>=71&&c<=77)||c===85||c===86
export const rainAmount=c=>!c||c<51||isSnow(c)?0:c<60?.25:c<=61||c===80?.46:c===63||c===81?.7:1
function precipitation(scene,snow){
 const geo=new T.BufferGeometry(),n=snow?1250:2100
 const pos=new Float32Array(n*(snow?3:6))
 for(let i=0;i<pos.length;i++)pos[i]=Math.random()
 if(!snow)for(let i=0;i<n;i++)pos.copyWithin(i*6+3,i*6,i*6+3)
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 const m=new T.ShaderMaterial({
  uniforms:{highCover:coverField,tick:{value:0},wind:{value:1},vol:lighting.field,skyOnly:lighting.fallback},
  transparent:true,depthWrite:false,
  vertexShader:[
  coverGLSL,
  'uniform float tick,wind,skyOnly; uniform highp sampler3D vol; varying float fade;',
  'void main(){',
  ' float s='+ (snow?'1.16':'11.24')+'*(1.+0.48*position.y);',
  ' vec3 p=mod(position*vec3(28.,17.,28.)+vec3(wind*tick,-s*tick,wind*tick*.38)-cameraPosition,vec3(28.,17.,28.))-vec3(14.,6.,14.);',
  snow?' p.x+=.24*sin(2.3*tick+position.z*86.);gl_PointSize=clamp(28./max(1.,length(p)),1.,6.);':' if(gl_VertexID % 2==1)p+=vec3(-wind,s,-.38*wind)*.021;',
  ' vec3 w=p+cameraPosition; vec3 uv=(vec3(w.x,-w.z,w.y)-vec3(-224.,-112.,.035))/vec3(320.,432.,24.);',
  ' float visible=1.; if(skyOnly<.5&&all(greaterThan(uv,vec3(0.)))&&all(lessThan(uv,vec3(1.))))visible=.37+.63*smoothstep(.061,.72,texture(vol,uv).r);',
  ' visible*=smoothstep(-.164,.063,w.y-topSurface(w));',
  ' fade=visible*smoothstep(.45,2.,length(p))*(1.-smoothstep(8.,14.,length(p)));',
  ' gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);',
  '}'].join('\n'),
  fragmentShader:'varying float fade;void main(){gl_FragColor=vec4(.84,.91,1.,fade*'+(snow?'.88*(1.-smoothstep(.16,.5,distance(gl_PointCoord,vec2(.5))))':'.36')+');}'
 })
 const o=snow?new T.Points(geo,m):new T.LineSegments(geo,m)
 o.frustumCulled=false;o.visible=false;scene.add(o)
 return o
}
export function createWeather({scene,sky,sun,hemi,lights,applyDay,invalidate}){
 let local=null,w=null,skyMode='live',offset=0,mode=-1,last=-1,air=false,rain,snow,was=0
 const time=()=>Date.now()+offset
 function updateSky(){
  const [, ,code,wind]=skies.find(a=>a[0]===skyMode)
  w=code===null?local:{sunrise:local?.sunrise,sunset:local?.sunset,code,wind,source:'preview',season:skyMode}
  sync()
 }
 function sync(){
  if(air)return
  const now=time(),m=(now+28800000)/60000%1440
  const mins=(t,d)=>t?(t+28800000)/60000%1440:d
  const rise=mins(w?.sunrise,360),set=mins(w?.sunset,1080)
  const edge=Math.min(m-rise,set-m)
  const period=mode>=0?mode:edge< -24?2:edge<48?1:0
  applyDay(period)
  last=Math.floor(now/60000)
  if(mode<0&&period!==2){
   const morning=m<(rise+set)/2
   const f=clamp((m-rise)/(set-rise),0,1),dusk=clamp((65-edge)/65,0,1)
   const dir=sky.material.uniforms.dir.value
   dir.set(1.13*Math.cos(f*Math.PI),.21+Math.sin(f*Math.PI),.48-.27*dusk).normalize()
   const col=(i)=>new T.Color(lights[0][i]).lerp(new T.Color(lights[1][i]),dusk)
   sun.color.copy(col(3));hemi.color.copy(col(5));hemi.groundColor.copy(col(6))
   const u=sky.material.uniforms;u.high.value.copy(col(1));u.low.value.copy(col(2))
   if(morning&&dusk)u.low.value.lerp(new T.Color(0xc9bee0),.18*dusk)
   scene.fog.color.copy(u.low.value)
   if(edge<0)sun.intensity*=clamp((edge+30)/30,.12,1)
  }
  const code=w?.code??0
  const clouds=code<2?0:code===2?.25:code===3?.5:code<=48?.72:.9
  overcast.value=clouds;wet.value=rainAmount(code)
  snowCover.value=isSnow(code)?code===71?.59:code===73?.88:1:0
  breeze.value=clamp((w?.wind||4)/12,.13,1.75)
  sun.intensity*=1-.81*clouds
  if(clouds){
   const u=sky.material.uniforms
   u.high.value.lerp(new T.Color(period===2?0x26344c:0x8ea4b2),clouds)
   u.low.value.lerp(new T.Color(period===2?0x40566d:0xbac9ce),clouds)
   scene.fog.color.copy(u.low.value)
   scene.fog.density+=(code>=45&&code<=48?.012:.0022)*clouds
  }
  was=period;invalidate()
 }
 function tick(dt,hidden,day){
  if(air!==hidden){air=hidden;last=-1;if(air){wet.value=0;overcast.value=0;snowCover.value=0}}
  if(!air&&(Math.floor(time()/60000)!==last||day!==was))sync()
  const c=w?.code??0
  const snowing=isSnow(c)
  if(c>=51&&!air){
   if(snowing)snow??=precipitation(scene,true)
   else rain??=precipitation(scene,false)
  }
  for(const o of [rain,snow])if(o){
   o.visible=!hidden&&c>=51&&snowing===(o===snow)
   if(o.visible){
    o.material.uniforms.tick.value+=dt
    o.material.uniforms.wind.value=clamp((w?.wind||2)/8,.1,4.7)
    if(o===rain)o.geometry.setDrawRange(0,2*Math.round(2100*wet.value))
   }
  }
  return rain?.visible||snow?.visible
 }
 return {set(v){local=v;offset=v?.now?v.now-Date.now():0;updateSky()},get data(){return w},
  get local(){return local},get skyMode(){return skyMode},
  chooseSky(id){if(isSky(id)){skyMode=id;updateSky()}},
  reset(){mode=-1;skyMode='live';updateSky()},
  get mode(){return mode},choose(n){if([-1,0,1,2].includes(n)){mode=n;sync()}},tick,time,clock:()=>currentClock(time()),restore:sync}
}
