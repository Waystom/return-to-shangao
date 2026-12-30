import {T} from './vendor/district117.mjs'
import {getAsset} from './assets.mjs'
import {readField} from './field-reader.mjs'
// A 2-channel field sampled in world space, 0.5 m at full density.
// Red stores diffuse sky visibility, green stores the irradiance of nearby lamps.
// Filtering in 3D keeps the lighting continuous across editable mesh batches.
export const lighting={field:{value:texture(new Uint8Array([225,0]),1,1,1)},fallback:{value:1},settings:{value:new T.Vector4(1.,1.,1.,1.)}}
function texture(bytes,w,h,d){
 const t=new T.Data3DTexture(bytes,w,h,d)
 t.format=T.RGFormat;t.type=T.UnsignedByteType
 t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1
 t.needsUpdate=true
 return t
}
export function firstLighting(renderer,preview){
 const gl=renderer.getContext(),max=gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)
 if(max<216)return
 const {field,width,height,depth}=preview.daylight()
 lighting.field.value.dispose()
 lighting.field.value=texture(field,width,height,depth)
 lighting.fallback.value=0
}
export async function dayTexture(renderer,file){
 const gl=renderer.getContext(),max=gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)
 const input=await getAsset('./assets/'+file)
 if(!input.ok)throw Error('Missing '+file)
 const field=await readField(input,false)
 const [w,h,d]=new Uint32Array(field.buffer,field.byteOffset,3)
 if(!w||!h||!d||field.byteLength!==12+2*w*h*d||Math.max(w,h,d)>max)throw Error('Invalid light volume')
 return texture(field.subarray(12),w,h,d)
}
export const lightHeader=[
 'uniform highp sampler3D campusDaylight;',
 'uniform float simpleLighting;',
 'uniform float sunPhase;',
 'uniform vec4 tuning;',
 'vec2 readLight(vec3 p, vec3 n){',
 '  vec3 a=p+n*vec3(.268,.241,.268);',
 '  vec3 uv=(vec3(a.x,-a.z,a.y)-vec3(-224.,-112.,.035))/vec3(320.,432.,24.);',
 '  vec2 r=texture(campusDaylight,uv).rg;',
 '  vec3 q=min(uv,1.-uv);',
 '  float fade=smoothstep(.0,.019,min(q.y,q.x))*(1.-smoothstep(.88,1.,uv.z));',
 '  r=mix(vec2(.96,0.),r,fade);',
 '  return vec2(r.x,r.y/max(.15,1.-r.y));',
 '}'
].join('\n')+'\n'
export const roomLight=[
 'vec2 irr=readLight(pWorld,N);',
 'float skyFraction=irr.r;',
 'float desks=1.-smoothstep(.31,.77,skyFraction);',
 'float brightness=mix(.88,.665,skyFraction);',
 'float deep=1.-smoothstep(.1,.43,skyFraction);',
 'float lampLevel=min(1.29,sqrt(irr.g)*.756+irr.g*.29)*(.164+.222*desks+.435*tod+.083*min(sunPhase,1.));',
 'lampLevel*=.9-.53*max(0.,-N.y);',
 'vec3 lampRGB=mix(vec3(1.,.642,.343),vec3(1.,.933,.811),desks);',
 'vec3 ambientLamp=lampRGB*lampLevel*tuning.y;',
 'float contact=.83+.17*smoothstep(0.,.49,pWorld.y);',
 'float ambientVisibility=clamp(.121+skyFraction*.962,.08,1.02);',
 'ambientVisibility=mix(ambientVisibility,1.,simpleLighting*.612);',
 'if(k==8)ambientVisibility=mix(ambientVisibility,1.,.57);',
 'if(k==1&&tod<.5)emit*=.35+.61*skyFraction;',
 'if(k==6||k==11||k==23||k==24)ambientLamp=vec3(0.);',
 'emit+=diffuseColor.rgb*ambientLamp;',
 'if(pWorld.x< -173.9&&pWorld.x> -210.4&&pWorld.z< -178.24&&pWorld.z> -213.8&&pWorld.y<7.801){',
 ' vec3 offset=pWorld-vec3(-208.,3.72,-196.);',
 ' float reach=(1.-smoothstep(.0,35.11,offset.x))*(.629+.371*smoothstep(.0,1.,-N.x));',
 ' float height=smoothstep(1.73,7.512,pWorld.y);',
 ' vec2 t=vec2(abs(pWorld.z+196.)-16.491,pWorld.x+184.123);',
 ' float doors=exp(-.19*t.x*t.x-.14*t.y*t.y);',
 ' vec3 stage=vec3(.371,.126,.534)*reach*(1.-smoothstep(10.8,20.,abs(offset.z)));',
 ' vec3 wash=vec3(.441,.264,.095)*height*height*(.69+.182*noise(uv*.258));',
 ' vec3 bounce=vec3(.206,.207,.471)*doors+vec3(.144,.148,.181)+stage+wash;',
 ' if(k!=43&&k!=45&&k!=46&&k!=47&&k!=77)emit+=bounce*diffuseColor.rgb;',
 '}',
 'if(simpleLighting>.5)emit+=diffuseColor.rgb*vec3(.173,.155,.119);'
].join('\n')+'\n'
export const bakeAmbient=[
 '#include <aomap_fragment>',
 'reflectedLight.indirectDiffuse*=mix(.34,ambientVisibility,tuning.x);',
 'reflectedLight.directDiffuse*=mix(.74,1.,smoothstep(.03,.31,skyFraction));',
 'reflectedLight.indirectSpecular*=ambientVisibility;',
 'reflectedLight.directSpecular*=.842;',
 'reflectedLight.indirectDiffuse+=diffuseColor.rgb*deep*vec3(.081,.078,.076)*(.98-.59*tod);'
].join('\n')
