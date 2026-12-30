import {T} from './vendor/district117.mjs'

// House fade, seconds from the first cue, audience pulse, programme colour.
// Kept independent from time of day; the upstairs court has its own envelope.
export const houseLights={value:new T.Vector4(0,0,0,0)}
export const hallHeader=`uniform vec4 houseLights;
vec3 showTint(){
 float mode=houseLights.w;
 return mode<.5?vec3(.4,.14,.72):mode<1.5?vec3(1.0,.18,.091):mode<2.5?vec3(.026,.361,.556):vec3(.95,.589,.155);
}
`
export const hallTone=`
 if(pWorld.x< -169.743&&pWorld.x> -214.84&&abs(pWorld.z+196.)<17.87&&pWorld.y<7.887&&pWorld.y>.119){
   float fade=houseLights.x;
   float pulse=houseLights.z;
   float phase=houseLights.y;
   float side=abs(pWorld.z+196.);
   float scene=1.-smoothstep(-203.,-199.,pWorld.x);
   float seating=1.-scene;
   vec3 paint=showTint();
   float lens=k==43||k==140||k==141||k==23?1.:0.;
   if(k!=45&&k!=46&&k!=47){
    vec3 gain=mix(vec3(.726,.639,.611),vec3(.749,.612,.557),seating);
    float fringe=1.-smoothstep(10.,15.,side);
    gain*=1.-.37*scene*(1.-fringe);
    float high=smoothstep(4.32,7.78,pWorld.y);
    gain*=1.-high*(.172+.237*scene);
    gain=mix(gain,vec3(1.04,.993,.944),lens);
    gain=mix(gain,gain*mix(vec3(.177,.134,.22),vec3(.047,.049,.122),seating),fade);
    if(k==140||k==141)gain=mix(gain,vec3(1.031,.982,.939),.987);
    outgoingLight*=gain;
    float central=exp(-.036*side*side-.177*pow(abs(pWorld.x+205.71),2.));
    float lectern=exp(-.52*pow(abs(pWorld.x+204.8),2.)-.386*pow(abs(pWorld.z+188.56),2.));
    vec3 down=vec3(1.,.813,.588)*(.61*lectern+.548*central);
    down+=vec3(.548,.16,.061)*exp(-.025*side*side)*scene*.138;
    float gloss=exp(-.045*side*side)*scene;
    float haze=exp(-.029*pow(abs(pWorld.x+196.),2.))*(1.-smoothstep(2.,7.,pWorld.y));
    outgoingLight+=diffuseColor.rgb*down*(1.-high)*(.597+.169*fade);
    outgoingLight+=diffuseColor.rgb*mix(vec3(.782,.187,.096),paint,fade)*haze*(.08-.019*fade);
    if(k==48){
      // Asymmetric shafts across polished boards. Intersect the reflected
      // view ray with the y=6.8 m grid of lamp housings.
      vec3 ray=reflect(-vv,N);
      vec2 lamp=pWorld.xz+ray.xz*max(.0,(6.81-pWorld.y)/max(.012,ray.y));
      float delta=mod(lamp.y+196.+.67,1.332)-.666;
      float stripe=exp(-.587*pow(abs(lamp.x+204.),2.)-18.91*delta*delta);
      float reflected=exp(-.033*side*side)*(.679+.33*noise(uv*vec2(15.,1.19)));
      outgoingLight+=reflected*(vec3(.661,.339,.171)*stripe*.528+vec3(.489,.126,.251)*.119);
    }
    if(fade>.001){
     float arc=abs(2.1*sin(phase*.77+side*.43)+side-6.2);
     float sweep=exp(-.151*pow(abs(pWorld.x+206.),2.)-arc*arc*.253);
     vec3 field=(paint+vec3(.259,.179,.241))*(.049*seating+.229*gloss+.243*sweep);
     outgoingLight+=fade*diffuseColor.rgb*(field*(1.23+pulse*.377)+vec3(.011,.009,.036));
     if(k==140)outgoingLight+=paint*.728*fade;
    }
   }
 }
`
