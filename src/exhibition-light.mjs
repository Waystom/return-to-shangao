// Below the wooden slats. Analytic projections for the long lamp strips
// and the three coloured wall panels, in the same coordinate frame as
// annals.mjs. No mirrored scene renders, no post pass on mobile.
export const exhibitionTone=`
 if(pWorld.x> -51.96&&pWorld.x< -45.04&&pWorld.z<20.57&&pWorld.z> -21.41&&pWorld.y<3.33){
  vec3 q=pWorld;
  float line=mod(-q.z+19.618+.5875,1.175)-.5875;
  float above=q.y-2.421;
  float beam=exp(-5.93*line*line-.941*above*above);
  float spill=exp(-1.13*line*line-.89*(above-.29)*(above-.29));
  bool title=q.z>17.38&&q.z<19.225;
  if(q.x< -50.51&&q.x> -51.25){
   float lip=1.-smoothstep(-50.78,-50.708,q.x);
   if(k==110||k==145){
    outgoingLight*=title?vec3(.992,.924,.964):vec3(1.029,1.036,1.06);
    outgoingLight+=spill*(title?vec3(.034,.013,.01):vec3(.048,.048,.045));
   }else if(k==123){
    float foot=1.-smoothstep(.16,.389,q.y);
    float under=smoothstep(-19.23,-19.14,-q.z)*(1.-smoothstep(-11.806,-11.732,-q.z));
    float occlude=exp(-13.*max(.0,.81-q.y))*(1.-smoothstep(.801,.839,q.y));
    outgoingLight*=1.-.46*under*occlude-.36*foot;
    outgoingLight+=vec3(.948,.569,.255)*(.331*spill+.426*beam+.153*under*(1.-smoothstep(.736,1.,q.y)));
   }else if(k==0){
    outgoingLight+=diffuseColor.rgb*(spill*.429+beam*.872+(.164+.573*tod)*(1.-lip));
    if(q.x> -50.711)outgoingLight+=vec3(.467,.442,.415)*(.917*beam+.69*spill);
   }
  }
  if(k==129&&N.y>.48){
   vec3 ray=reflect(-vv,N);
   float width=max(.016,ray.y);
   vec2 lamp=q.xz+ray.xz*(3.082-q.y)/width;
   float d=mod(lamp.y-19.361+1.465,2.9295)-1.46475;
   float lengthFade=1.-smoothstep(16.1,20.7,abs(lamp.y));
   float streak=exp(-3.61*d*d-1.06*(lamp.x+47.96)*(lamp.x+47.96));
   float soft=exp(-.371*d*d-.535*(lamp.x+47.96)*(lamp.x+47.96));
   float sidelight=exp(-4.15*(lamp.x+50.079)*(lamp.x+50.079));
   float sideGlow=exp(-3.04*pow(abs(mod(lamp.y-19.618+.588,1.175)-.588),2.));
   vec3 gleam=vec3(1.,.924,.81)*(.331*streak+.18*soft+.068*sidelight*(.53+sideGlow));
   vec2 at=q.yz+ray.yz*(q.x+50.753)/max(.056,-ray.x);
   float mask=smoothstep(.22,1.,at.x)*(1.-smoothstep(2.26,3.51,at.x))*(1.-smoothstep(18.97,19.57,at.y));
   mask*=smoothstep(11.3,12.01,at.y)*smoothstep(.006,.4,-ray.x);
   vec3 face=mix(vec3(.989,.911,.786),vec3(.717,.04,.023),smoothstep(16.97,17.72,at.y));
   float glass=.194*mask;
   float corn=1.-smoothstep(.0,.628,abs(q.x+50.828));
   float rim=1.-smoothstep(.0,.599,abs(q.x+45.863));
   float tread=.14+.13*tod;
   float scratches=noise(uv*vec2(177.,23.4))-.5;
   outgoingLight=mix(outgoingLight,face,glass);
   outgoingLight+=gleam*lengthFade*(.519+tread+scratches*.381)*smoothstep(.0,.461,width);
   float court=exp(-1.459*pow(abs(q.x+46.587),2.))*(.45+.428*cos((q.z-1.023)*1.169));
   float cones=exp(-4.97*pow(abs(q.x+49.974),2.))*(.411+beam+.358*cos(-q.z*5.341));
   outgoingLight+=(vec3(.176,.206,.26)*court*(1.-tod)+vec3(.101,.065,.027)*cones)*(1.+scratches*.379);
   outgoingLight*=vec3(.961,.958,.95)*(.967+.113*noise(uv*3.406));
   outgoingLight*=1.-.347*corn-.148*rim;
  }
 }
`
