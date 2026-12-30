// Upstairs hall. Daylight is admitted through a high band on each side.
// The roof and low raking light are separate from the downstairs stage.
// Reflections are approximate except for the screen-space pass on desktop.
export const courtTone=`
 if(pWorld.x< -169.125&&pWorld.x> -215.721&&abs(pWorld.z+196.)<21.39&&pWorld.y>8.211&&pWorld.y<21.72){
   float side=abs(pWorld.z+196.);
   float h=pWorld.y-8.25;
   float x=pWorld.x;
   float daylight=1.-.91*tod;
   float upper=smoothstep(7.66,8.85,h);
   float cy=1.-smoothstep(13.,21.,side);
   float center=1.-smoothstep(15.,23.,abs(x+192.38));
   float px=mod(x+216.+2.95,5.9)-2.95;
   float pz=min(abs(side-6.24),abs(side-15.62));
   float pool=exp(-.095*px*px-.067*pz*pz);
   float windows=smoothstep(-205.5,-201.6,x)*(1.-smoothstep(-181.56,-178.,x))+.69*smoothstep(-176.7,-173.61,x);
   if(k!=23&&k!=38&&k!=50&&k!=6&&k!=43){
     if(k==49&&abs(N.y)>.85){
       vec2 loc=pWorld.xz;
       float roll=mod(-pWorld.z-178.109+1.0005,2.001)-1.0005;
       float grit=hash(floor(loc*427.19));
       float fine=noise(loc*vec2(15.612,6.273));
       float dull=.53*noise(loc*1.52)+.427*fine;
       float courtWear=.39*noise(loc*.46)+dull;
       float trackwear=(1.-smoothstep(2.,10.,abs(side-8.58)))*smoothstep(.918,1.266,courtWear+.18*cy);
       // A few narrow arcs of scuffing near the ends of the badminton courts.
       vec2 cell=loc*1.51;
       float pick=hash(floor(cell)-.98);
       vec2 p=fract(cell)-vec2(.42+.077*pick,.36);
       float cut=abs(length(vec2(p.x,p.y+p.x*pick))-.256);
       float scuff=step(.818,pick)*(1.-smoothstep(.009,.035,cut))*(1.-smoothstep(.068,.158,abs(p.x+.069)))*step(.0,p.y);
       float marks=(.25*scuff+.16*trackwear)*(1.-smoothstep(3.,12.,dist));
       float lip=(1.-smoothstep(.002,.032,abs(roll)))*(1.-smoothstep(1.,17.,dist));
       vec3 pigment=vec3(.049,.267,.141);

       vec3 matColor=outgoingLight*vec3(1.172,.922,.687);
       matColor+=pigment*(.061+.035*fine);
       matColor*=.853+.089*courtWear+.084*(grain-.5)+.036*(grit-.5)*nearA-.148*lip-marks;
       float lightFloor=.878+.159*pool+.047*cy+.033*center;
       matColor*=lightFloor;
       vec3 ray=reflect(-vv,N);
       vec2 hit=loc+ray.xz*(7.942/max(.02,ray.y));
       float ax=mod(hit.x+216.+2.95,5.9)-2.95,az=abs(hit.y+196.);
       float d=min(abs(az-6.24),abs(az-15.62));
       float light=exp(-1.47*ax*ax-.72*d*d)*(1.-smoothstep(22.,27.,abs(hit.x+192.3)));
       float face=abs(abs(pWorld.z+196.+ray.z*(4.62/max(.02,ray.y)))-21.);
       float along=x+ray.x*(4.62/max(.02,ray.y));
       float band=(1.-smoothstep(.37,3.16,face))*smoothstep(-205.,-202.81,along)*(1.-smoothstep(-180.67,-179.81,along));
       float streak=.473+.177*fine+.361*dull+.106*grit;
       vec3 sheen=vec3(.119,.141,.154)*(.331*band*daylight+.387*light);
       sheen+=vec3(.088,.096,.102)*pow(1.-abs(dot(vv,N)),3.51)*.306;
       outgoingLight=matColor+sheen*streak+vec3(.16,.192,.188)*.054*trackwear;
       outgoingLight+=pigment*windows*daylight*exp(-.032*(side-16.7)*(side-16.7))*.102;
     }else if(h>7.923&&k==20){
       float structure=1.-smoothstep(10.03,12.841,h);
       outgoingLight*=mix(vec3(.74,.743,.756),vec3(.282,.25,.23),structure);
       outgoingLight+=vec3(.018,.017,.014)*(1.-upper*.636);
     }else{
       float edge=1.-smoothstep(.15,1.,h);
       float glow=windows*exp(-.272*(h-4.862)*(h-4.862))*smoothstep(16.87,20.91,side);
       vec3 diffuse=diffuseColor.rgb;
       float wall=k==31||k==30?1.:0.;
       if(wall>.5){
        float chalk=noise(uv*vec2(5.,1.6))+.96*noise(uv*vec2(13.,3.9));
        float trace=smoothstep(1.28,1.88,chalk)*(.103+.077*edge);
        outgoingLight*=.974-trace+.043*noise(uv*43.);
       }
       vec3 bounce=vec3(.117,.148,.108)*exp(-.957*h)*(.69+.31*center);
       outgoingLight*=vec3(1.039,.981,.96)*(1.-.179*upper);
       outgoingLight+=diffuse*(.61*bounce+vec3(.791,.772,.728)*glow*.417*daylight);
       outgoingLight+=wall*vec3(.951,.91,.834)*(.053+.019*pool)*daylight;
       outgoingLight+=vec3(.0084,.0079,.0066)*exp(-.031*pow(abs(x+215.),2.));
     }
   }
 }
`
