import {coverGLSL,coverField,snowCover,skyTime} from './weather-cover.mjs'
import {stepGLSL,printUniforms} from './footprints.mjs'

export const weatherField={...printUniforms,highCover:coverField,snowCover,skyTime}
export const weatherHeader=coverGLSL+stepGLSL+`
uniform float snowCover,skyTime;
// Keep each disturbance inside a single seeded cell. Decaying rings follow
// the ground as the camera moves. Rain intensity varies frequency and radius.
vec3 impact(vec2 point,float t,float strength,float footprintWidth){
 vec2 cell=floor(point);
 float phase=hash(cell+.3);
 float clock=t*(1.38+.825*phase)*(.59+.58*strength)+phase*7.833;
 float u=fract(clock);
 vec2 hit=vec2(hash(cell+floor(clock)),hash(cell+12.5+floor(clock)*.713));
 vec2 drop=fract(point)-.5+(hit-.5)*.35;
 float amp=smoothstep(.0,.13,u)*(1.-u)*smoothstep(.0,.35,strength)*(.61+.517*phase);
 float r=length(drop);
 float delta=r-(.157+.11*hit.x)*u;
 float facing=.5+.5*dot(drop/max(.016,r),vec2(.52,.85));
 float gleam=(.59+.41*hit.y)*(.21+.79*facing*facing);
 float crest=(1.-smoothstep(.001,.012+footprintWidth,abs(delta)));
 float rim=(1.-smoothstep(.001,.014+footprintWidth,abs(delta+.041)));
 float rise=(1.-smoothstep(.003,.035+footprintWidth,abs(delta-.014)));
 float wave=(crest-.613*rise+.47*rim)*amp;
 return vec3(wave*drop/max(.024,r),(crest+rim*.26-.37*rise)*amp*gleam);
}
`
export const patina=apron=>`
 float puddle=0.;
 vec2 tinyWaves=vec2(0.);
 if((rainWet>0.||snowCover>0.)&&N.y>.70){
  bool turf=k==5||k==78||k==53;
  bool rubber=k==51||k==122||k==52;
  bool paving=k==3||k==4||k==${apron}||k==0||k==18||k==14||k==30||k==31||k==54||k==64||k==116||k==119||k==114||k==123;
  float openAir=smoothstep(-.22,-.075,pWorld.y-topSurface(pWorld));
  float wetness=openAir*(.43+.57*smoothstep(.035,.78,skyFraction));
  if((turf||rubber||paving)&&wetness>.01){
   vec2 p=pWorld.xz;
   float paths=footprint(pWorld);
   float wide=noise(p*.532),coarse=noise(p*1.837),fine=noise(p*8.46);
   if(rainWet>0.){
    float rainCover=rainWet*wetness;
    float pools=wide+.32*coarse+.101*fine+.063*(grain-.5);
    float smoothWater=smoothstep(.843,1.012,pools+rainWet*.098);
    float angle=pow(1.-clamp(dot(vv,N),0.,1.),2.91);
    float dew=rainCover*(.24+.76*smoothWater);
    puddle=dew*(turf?.075:rubber?.88:1.);
    diffuseColor.rgb*=1.-rainCover*(turf?.19:.215+.314*smoothWater);
    if(!turf&&dist<15.&&puddle>.055){
     float fineWidth=clamp(.0023*dist,.0004,.039);
     vec3 a=impact(p*1.844,skyTime,rainWet,fineWidth);
     vec3 b=impact(p*2.742+17.51,skyTime*.872,rainWet,fineWidth);
     vec3 ripple=(a+.77*b)*(1.-smoothstep(8.,15.,dist))*min(1.,1.21*puddle)*(.61+.43*fine);
     tinyWaves=.053*ripple.xy;
     emit+=vec3(.089,.113,.142)*ripple.z*(1.-tod*.58);
     diffuseColor.rgb*=1.+.306*ripple.z;
    }
    float trail=paths*rainCover*(1.-.75*smoothWater);
    puddle=clamp(puddle+.48*trail,0.,1.);
    diffuseColor.rgb*=1.-trail*.22;
    vec3 waterTone=mix(vec3(.179,.237,.299),vec3(.021,.031,.056),tod);
    emit+=puddle*(.147+angle*.947)*(waterTone+ambientLamp*.22);
   }else{
    float flecks=noise(p*43.7);
    float base=turf?.89:rubber?.69:k==116?.64:.779;
    float cover=clamp(base+.379*(wide-.41)+.326*(coarse-.46)+.325*(fine-.5)+.25*(flecks-.5),.02,.995);
    cover*=snowCover*smoothstep(.33,1.,wetness+.23)*smoothstep(.70,.985,N.y);
    float soft=smoothstep(.72,.99,cover);
    vec3 white=mix(vec3(.515,.623,.716),vec3(.829,.873,.936),soft);
    white*=.901+.108*flecks+.085*grain;
    if(turf&&k==78)white*=.735;
    diffuseColor.rgb=mix(diffuseColor.rgb,white,cover*(1.-.825*paths));
    diffuseColor.rgb*=1.-.29*paths;
    emit+=white*(.021+.038*tod)*cover*(1.-paths);
   }
  }
 }
`
export const waterNormal=`
 if(abs(tinyWaves.x)+abs(tinyWaves.y)>.00001)
  normal=normalize(normal+(viewMatrix*vec4(tinyWaves.x,0.,tinyWaves.y,0.)).xyz);
`
