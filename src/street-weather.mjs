import {humanHeader,humanReceiver,humanField} from './live/student-shadow.mjs'
import {weatherHeader,weatherField,patina,waterNormal} from './live/ground-weather.mjs'
import {cycleLamps,laneLight,paneVertex,paneFragment} from './lane-light.mjs'
import {lampHeader,lampField} from './lamps.mjs'
import {wet} from './live/weather.mjs'

// The walkway, zebra crossing and tarmac have their own instanced shaders.
// Do not replace their texture maps, material sharing or draw batches.
// Several route sections are built after the first frame.
export function streetWeather(root,functions,tint){
 const bound=new WeakSet(),watching=new WeakSet()
 function attach(o){
  if(watching.has(o))return
  watching.add(o)
  if(!o.isMesh){
   o.addEventListener('childadded',e=>attach(e.child))
   for(const c of o.children)attach(c)
   return
  }
  const m=o.material,a=o.geometry.attributes
  if(bound.has(m)||!(m?.isMeshStandardMaterial||m?.isMeshLambertMaterial)||m.transparent||a.wallSide||a.kind||
    /水面|河面|池面/.test(o.name))return
  bound.add(m)
  const before=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-avenue-night-2'
  m.onBeforeCompile=(shader,renderer)=>{
   before.call(m,shader,renderer)
   Object.assign(shader.uniforms,humanField,weatherField,cycleLamps,{rainWet:wet,tod:tint,campusLamps:lampField})
   shader.vertexShader='varying vec4 lanePane; varying vec3 lanePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 lane=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     lane=instanceMatrix*lane;
    #endif
    lanePoint=(modelMatrix*lane).xyz;
    ${paneVertex}
   `)
   shader.fragmentShader='varying vec4 lanePane; varying vec3 lanePoint; uniform float rainWet,tod;\n'+functions+laneLight+weatherHeader+lampHeader+humanHeader+
    shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 pWorld=lanePoint;
     vec3 emit=vec3(0.);
     vec3 roadLux=vec3(0.);
     if(tod>.93&&pWorld.y<10.6){
      vec3 upLane=normalize(cross(dFdx(pWorld),dFdy(pWorld)));
      roadLux=campusGlow(pWorld,upLane,1.,.146);
      if(beamCount>0&&pWorld.y<2.75)roadLux+=bicycleLamp(pWorld,upLane);
      emit+=diffuseColor.rgb*roadLux*.916;
     }
     ${paneFragment}
     float wetStreet=0.;
     vec2 rainDelta=vec2(0.);
     if((rainWet>0.||snowCover>0.)&&pWorld.y<3.54&&pWorld.y>-.59){
      vec3 N=normalize(cross(dFdx(pWorld),dFdy(pWorld)));
      vec3 vv=normalize(cameraPosition-pWorld);
      float dist=length(cameraPosition-pWorld);
      float grain=mix(hash(floor(pWorld.xz*190.)),.5,smoothstep(.9,19.,dist));
      float skyFraction=.89;
      vec3 ambientLamp=vec3(.011)+roadLux*.27;
      int k=4;
      ${patina(4)}
      wetStreet=puddle;rainDelta=tinyWaves;
     }
    `).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+waterNormal.replaceAll('tinyWaves','rainDelta'))
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.145,wetStreet);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emit;')
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+humanReceiver+'\ntotalEmissiveRadiance-=diffuseColor.rgb*roadLux*.714*(1.-sunMask);')
    .replace('#include <opaque_fragment>',`
     #include <opaque_fragment>
     #ifndef TONE_MAPPING
      gl_FragColor.a=1.-wetStreet*.772;
     #endif
    `)
  }
  m.needsUpdate=true
 }
 attach(root)
}
