import {T} from './vendor/district117.mjs'

// A focused beam lives on the road surface. Two slots suffice even in a
// busy session, because the camera follows one visitor (and one companion).
const lamps=[new T.Vector4(),new T.Vector4()]
export const cycleLamps={riderBeams:{value:lamps},beamCount:{value:0}}
export function clearLights(){cycleLamps.beamCount.value=0}
export function lightBicycle(p){
 const i=cycleLamps.beamCount.value
 if(i>=2||p.zone!=='street')return
 const a=p.yaw+p.bike.steer*.73
 lamps[i].set(p.x+Math.sin(p.yaw)*.731,p.y+Math.cos(p.yaw)*.731,Math.sin(a),Math.cos(a))
 cycleLamps.beamCount.value++
}

export const laneLight=`
 uniform vec4 riderBeams[2];
 uniform int beamCount;
 vec3 bicycleLamp(vec3 p,vec3 N){
  float power=0.;
  for(int j=0;j<2;j++){
   if(j>=beamCount)break;
   vec4 f=riderBeams[j];
   vec2 dp=vec2(p.x,-p.z)-f.xy;
   float along=dot(dp,f.zw);
   if(along<.13||along>12.)continue;
   float side=dot(dp,vec2(f.w,-f.z));
   float width=.261+.226*along;
   float wide=side*side/(width*width);
   float lobe=exp(-1.6*wide-.09*(along-2.95)*(along-2.95));
   float face=max(0.,N.y-dot(f.zw,vec2(N.x,-N.z))*.8);
   power+=face*(.78*lobe+.114*exp(-.36*wide))*(1.-smoothstep(6.,12.,along))*smoothstep(.13,1.41,along);
  }
  return vec3(1.,.905,.723)*min(power,1.18);
 }
`

// Infer only rectangular glass inserts from the dimensions and cold
// blue-grey glass colours used by the legacy street builder. Keep the
// features fixed in object space when a cyclist passes a window.
export const paneVertex=`
 lanePane=vec4(0.);
 #ifdef USE_INSTANCING_COLOR
  if(instanceColor.b>instanceColor.r*1.13&&instanceColor.g>instanceColor.r*1.09&&instanceColor.r<.271){
   float depth=length(instanceMatrix[2].xyz),h=length(instanceMatrix[1].xyz);
   if(depth<.281&&h>1.36&&h<3.75){
    float span=length(instanceMatrix[0].xyz);
    if(span>.57){
     vec3 room=instanceMatrix[3].xyz;
     float seed=fract(sin(dot(room,vec3(21.91,-44.7,8.728)))*3771.83);
     lanePane=vec4((position.x+.5)*max(1.,floor(span*.43+.51)),position.y+.5,seed,
       abs(normal.z)*(room.y<3.3?2.:1.));
    }
   }
  }
 #endif
`
export const paneFragment=`
 if(lanePane.w>.5){
  float x=fract(lanePane.x),y=lanePane.y;
  float frost=lanePane.z;
  float shade=mix(.44,1.,smoothstep(.12,.94,y));
  float frame=1.-step(.021,min(min(x,1.-x),min(y,1.-y)));
  float awning=mix(.58,1.,smoothstep(.012,.18,1.-y));
  float bay=step(1.5,lanePane.w);
  float office=step(mix(.713,.457,bay),frost);
  vec3 warmth=mix(vec3(.65,.78,.94),vec3(1.,.682,.347),.38+.62*fract(frost*4.1));
  float ribs=1.-smoothstep(.406,.425,abs(y-.55));
  float slats=.889+.111*sin(y*176.)*(1.-smoothstep(6.,49.,length(cameraPosition-pWorld)));
  float vertical=.38+.62*smoothstep(.012,.15,min(x,1.-x));
  float edge=1.-smoothstep(.80,.99,y);
  float strip=step(.854,y)*step(y,.891)*step(.16,x)*step(x,.83);
  float room=(.119+.324*y+.28*bay)*awning*vertical*slats*(.75+.25*ribs)*(.72+.28*edge);
  emit+=tod*office*warmth*(room+strip*.52)*(1.-frame);
  emit+=vec3(.093,.136,.161)*shade*(.53+frost*.42)*(1.-.79*tod)*(1.-frame);
  diffuseColor.rgb*=mix(.78,1.24,y);
 }
`
