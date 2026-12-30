import {jetVectors,liveJets} from './pool-spray.mjs'
import {berth} from './grounds/skiff.mjs'
import {T} from './vendor/district117.mjs'
import {snowCover} from './live/weather-cover.mjs'
import {wet,overcast} from './live/weather.mjs'
// A reduced-resolution reflection uses a camera mirrored in the actual canal
// level. Clip against its waterline. The result is projected in world space so
// it remains stable between small camera movements, also while climbing stairs.
// At each vertex carry the two lateral distances to the cut stone. Interpolating
// them is exact over every straight stretch. This also gives the slow profile a
// dark bank and dappled shallows, even without the mirror pass.
export function reach(course){
 const points=[],uv=[],index=[]
 for(const [i,[north,east,west]] of course.entries()){
  for(const x of [-141.051,-118.949]){
   points.push(x+130,north-114,0)
   uv.push(east-x,x-west)
  }
  if(i){const a=i*2;index.push(a-2,a-1,a+1,a-2,a+1,a)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index)
 return g
}
export function canal(renderer,scene,sky,source,noise,pond=false,course){
 const level=pond?.249:-1.587
 const mirror=new T.PerspectiveCamera(),normal=new T.Vector3(0,1,0),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4()
 const matrix=new T.Matrix4()
 const half=renderer.extensions.has('EXT_color_buffer_float')
 const target=new T.WebGLRenderTarget(pond?940:672,pond?590:416,{type:half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true})
 const uni={sunward:sky.material.uniforms.dir,clouds:overcast,ice:snowCover,rainWet:wet,reflected:{value:target.texture},mirror:{value:matrix},strength:{value:0},wave:{value:0},period:{value:0},dilution:{value:1},fog:{value:new T.Color()}}
 const sprayer=pond?liveJets(scene,uni.jets=jetVectors()):null
 const mat=new T.ShaderMaterial({
  uniforms:uni,
  vertexShader:[
   'varying vec3 pos; varying vec4 ndf; varying vec2 shore;',
   'uniform mat4 mirror;',
   'void main(){',
   ' vec4 world=modelMatrix*vec4(position,1.);',
   ' shore=uv;ndf=mirror*world;pos=world.xyz;',
   ' gl_Position=projectionMatrix*viewMatrix*world;',
   '}'
  ].join('\n'),
  fragmentShader:[
   'varying vec3 pos; varying vec4 ndf; varying vec2 shore;',
   'uniform sampler2D reflected;',
   'uniform float strength,period,wave,dilution,rainWet;',
   'uniform vec3 fog,sunward; uniform float clouds,ice;',
   noise,
   pond?`
    uniform vec4 jets[12];
    vec2 arcRipples(vec2 p,vec4 jet,float q){
     if(jet.w<.001)return vec2(0.);
     vec2 d=p-jet.xy;
     float r=length(d);
     float w=max(fwidth(r)*35.,.023);
     float s=sin(35.*r-74.*wave+q)+.46*cos(52.*r-wave*96.36+q*.371);
     float fade=jet.w*exp(-1.977*r)*min(1.,2.829/w);
     return vec2(s*fade,fade*exp(-5.37*r));
    }
   `:'',
   'void main(){',
   ' vec3 vv=cameraPosition-pos;float dist=length(vv);vec3 v=vv/dist;',
   ' vec2 p=pos.xz;',
   ' float dark=step(1.9,period);float sunset=step(.9,period)-dark;',
   ' float line=noise(p*vec2(.849,3.11)-vec2(.05,wave));',
   ' float ripple=noise(p*vec2(2.23,10.14)+vec2(line,wave*1.71+line*.31));',
   ' float small=noise((p+vec2(line*.12,ripple*.021))*vec2(7.33,31.92)+vec2(wave*1.75,wave*3.16));',
   ' float micro=(noise(p*vec2(20.1,70.1)-wave*2.5)-.5)*(1.-smoothstep(6.,27.,dist));',
   ' vec2 uv=vec2(.5)+ndf.xy/max(ndf.w,.001)*.5;',
   ' float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));',
   ' float visible=smoothstep(.002,.042,edge)*strength*step(.01,ndf.w);',
   ' float amp=1.-smoothstep(11.,85.,dist)*.887;',
   ' float a=.71*(line-.5)+.56*(ripple-.5)+.393*(small-.5)+micro*.206;',
   ' float b=.35*(line-.5)+.503*(small-.5)+.411*micro;',
   ' vec2 shift=amp*vec2(.034*b,.061*a);',
   pond?` vec2 highP=p*vec2(92.44,156.151)+line;
    float m=noise(highP)*.27+noise(highP*.261)*.56+noise(highP*.079)*.7;
    int strand=int(clamp(floor((p.y-18.38)/5.846+.5),0.,4.));
    float dy=p.y-18.38-5.846*float(strand);
    vec2 head=arcRipples(vec2(abs(p.x)-3.32,p.y-17.079),jets[int(step(0.,p.x))],5.3);
    vec2 east=arcRipples(vec2(p.x-3.32,dy),jets[3+2*strand],1.4+float(strand));
    vec2 west=arcRipples(vec2(p.x+3.32,dy),jets[2+2*strand],3.6+float(strand));
    float ring=head.x+west.x+east.x;
    float hits=head.y+east.y+west.y;
    shift=shift*.113+vec2(.00141*ring,.0058*ring+.00072*(m-.839));
   `:'',
   pond?'':`
    float toWall=min(shore.x,shore.y);
    float toCentre=abs(p.y+65.702);
    vec2 pier=vec2(abs(abs(p.x+129.965)-2.856),toCentre)-vec2(.422,2.542);
    float dPier=length(max(pier,0.));
    vec2 stepUV=abs(p+vec2(122.425,56.414))-vec2(.559,2.738);
    float stairs=length(max(stepUV,0.));
    vec2 rel=p-vec2(${berth[0]},-${berth[1]});
    vec2 axis=mat2(.99568,.092866,-.092866,.99568)*rel;
    // Rectangular transom, straighter sides and a narrowing bow.
    vec2 neck=vec2(abs(axis.x)-.221,abs(axis.y-.089)-1.426);
    neck.x+=.133*smoothstep(.7,1.661,-axis.y);
    float toHull=length(max(neck,0.))-.296;
    float edgeDist=max(.0,min(min(dPier,stairs),min(toHull,toWall)));
    float waveEdge=edgeDist+.087*a+.046*line+.036*small;
    float contact=exp(-3.6*edgeDist);
    float rip=sin(waveEdge*33.-wave*8.678+line*1.56)*exp(-edgeDist*1.718);
    float wake=cos(waveEdge*23.-wave*7.01+b*.79)*exp(-edgeDist*1.842);
    shift=shift*.73+vec2(.008*rip,.011*wake);
   `,
   // Phase and impact point vary by cell and by drop, in world coordinates.
   ' float splash=0.;',
   ' if(rainWet>0.&&dist<18.){',
   '  vec2 grid=p*1.462;float seed=hash(floor(grid));',
   '  float clock=wave*(9.63+seed*3.96)+seed*13.;float t=fract(clock);',
   '  vec2 drop=fract(grid)-.5-vec2(hash(floor(grid)+floor(clock)),hash(floor(grid)+floor(clock)*1.371+94.))*.365+.1825;',
   '  float r=length(drop);float front=r-.322*t;',
   '  float inner=1.-smoothstep(.002,.018,abs(front+.058));',
   '  splash=((1.-smoothstep(.002,.022,abs(front)))+.38*inner)*(1.-t)*smoothstep(.0,.13,t);',
   '  splash*=rainWet*(1.-smoothstep(9.,18.,dist));',
   '  shift+=splash*.013*drop/max(.015,r);',
   ' }',
   ' vec3 refl=texture2D(reflected,uv+shift).rgb;',
   ' vec3 fallback=mix(vec3(.076,.14,.13),vec3(.28,.389,.484),.484+.442*a);',
   ' fallback=mix(fallback,vec3(.036,.04,.062),dark);',
   ' refl=mix(fallback,refl,visible);',
   ' float fres=pow(1.-clamp(v.y,0.,1.),3.7);',
   ' vec3 water=mix(vec3(.061,.114,.09),vec3(.034,.076,.059),.388+.416*line+.111*a);',
   ' water*=vec3(1.,.903,.82)*(.83+.45*ripple);water*=1.-dark*.892-sunset*.33;',
   ' vec3 c=water*(1.-.583*fres)+refl*vec3(.728,.794,.739)*(.348+.512*fres);',
   pond?'':`
    float canopy=1.-smoothstep(1.7,7.37,toWall+(line-.5)*.923);
    float beam=1.-smoothstep(2.388,3.871,toCentre+(p.x+130.)*.067);
    float mottle=smoothstep(.073,.862,noise(p*.532+.114*line)*.778+line*.222);
    float shade=1.-.563*beam-.307*canopy*(1.-.357*mottle);
    float dust=.55*noise(.124*p+line*.043)+.21*mottle+.139*line+.101*ripple;
    vec3 tint=mix(vec3(.095,.126,.067),vec3(.271,.253,.123),dust);
    vec3 liquor=tint*mix(vec3(1.32,1.327,1.291),vec3(.949,1.13,1.123),canopy);
    liquor*=mix(vec3(1.),vec3(.96,.784,.563),sunset);
    float skyFade=(1.-dark*.928-sunset*.462)*(1.-.216*clouds);
    liquor*=skyFade*shade*(1.+.066*(a+.32*b));
    float f=.231+.562*pow(1.-clamp(v.y,0.,1.),2.56);
    vec3 reflectedTrees=mix(vec3(.135,.186,.095),vec3(.034,.088,.042),canopy*(.576+.424*mottle));
    reflectedTrees*=skyFade*(.367+.633*mottle);
    vec3 bounced=mix(mix(fallback,reflectedTrees,.88*canopy+.1),refl,visible);
    c=liquor*(1.-f*.936)+bounced*f*vec3(.812,.84,.738);
    c*=1.-.577*contact-.093*exp(-1.6*dPier)-.156*exp(-.85*max(0.,toHull));
    c+=vec3(.164,.154,.116)*(.582*rip+.53*wake)*.143*skyFade*(.244+.756*ripple);
    c+=vec3(.376,.34,.286)*(.13+.86*ripple)*(1.-smoothstep(.001,.021,abs(waveEdge-.059)))*skyFade*.128;
    c=max(c,vec3(.001));
   `,
   ' float sparkle=smoothstep(.534,.735,small+.419*ripple-.36)*smoothstep(.67,.94,line);',
   ' c+=vec3(.74,.789,.814)*sparkle*(.139-.134*dark);',
   ' if(dark<.5&&clouds<.7){',
   '   vec3 normal=normalize(vec3(b*.271,1.,a*.281));',
   '   float ray=clamp(dot(reflect(-v,normal),sunward),0.,1.);',
   '   vec3 varnish=mix(vec3(1.,.953,.82),vec3(1.52,.737,.343),sunset);',
   '   c+=varnish*(.18*pow(ray,51.)+1.41*pow(ray,586.))*(1.-clouds)*(.29+.71*amp);',
   ' }',
   ' c=mix(c,vec3(.137,.198,.218)*(1.-dark*.84),ice*.215);',
   pond?`
     // A shallow reflecting basin. Submerged dark flagstones and pale mineral
     // seams show through the sky, increasing at higher viewing angles.
     vec2 floorUV=(p+vec2(5.994,-16.214)+vec2(b,a)*.061+shift*2.38)/vec2(.74925,.75635);
     vec2 d=abs(fract(floorUV-.5)-.5);
     vec2 dv=max(fwidth(floorUV),vec2(.0021));
     float w=.0141+.0033*m;
     vec2 seam=(1.-smoothstep(vec2(0.),vec2(w)+dv,d))*min(vec2(1.),vec2(w)/dv*2.14);
     vec2 cell=floor(floorUV);
     float center=step(5.,cell.x)*step(cell.x,10.)*step(4.,cell.y)*step(cell.y,40.);
     float crack=max(seam.x,seam.y)*(1.-.754*center);float shade=hash(cell);
     vec3 bed=mix(vec3(.023,.036,.042),vec3(.019,.037,.036),center)*(.676+.495*shade+.421*m);
     float grit=smoothstep(1.07,1.381,m);
     float nearEdge=1.-smoothstep(.03,.636,min(5.97-abs(p.x),min(50.21-p.y,p.y-16.292)));
     float foggy=crack*(.543+grit*.5)+grit*(.065+nearEdge*.312);
     float rim=1.-clamp(v.y,0.,1.);
     float reflectance=.161+.711*pow(rim,1.877)+.036*center;
     float foam=clamp(hits*.93+.227*smoothstep(.046,.75,abs(ring)),0.,1.)*(.36+.841*small);
     vec3 underwater=(bed*(1.-.566*reflectance)+vec3(.294,.312,.25)*foggy*(.443+.638*rim))*(1.-.928*dark-.279*sunset);
     c=underwater+refl*reflectance*vec3(.899,.951,.871)+vec3(.48,.556,.497)*foam*(1.-dark*.75);
     if(p.x>23.){
       vec3 olive=vec3(.044,.068,.011)*(1.-.83*dark-.241*sunset);
       vec2 spot=(p+vec2(a,b)*.013)*.638;
       vec2 cell=floor(spot),q=fract(spot)-.5;
       float seed=hash(cell),t=wave*(.727+.852*seed)+seed*31.22;
       vec2 guide=vec2(cos(t),sin(t));
       vec2 rel=q-(.218+.047*cos(2.*t))*guide;
       vec2 body=vec2(dot(rel,vec2(-guide.y,guide.x)),dot(rel,guide));
       float len=.112+seed*.075;
       body/=len;
       float bend=.084*sin(23.*wave+body.x*5.57+seed*22.)*max(0.,-body.x+.28);
       body.y-=bend;
       float fish=1.-smoothstep(.874,1.09,length((body-vec2(.127,0.))*vec2(1.36,4.26-smoothstep(-.52,.541,body.x))));
       float tail=(1.-smoothstep(.148,.251,abs(body.y)))*smoothstep(-1.04,-.923,body.x)*(1.-smoothstep(-.771,-.472,body.x+abs(body.y)*1.16));
       float fin=1.-smoothstep(.061,.143,length(vec2(body.x-.164+.419*abs(body.y),abs(body.y)-.291)));
       vec3 scales=mix(vec3(.773,.048,.004),vec3(.793,.312,.038),smoothstep(.878,.985,seed));
       scales=mix(scales,vec3(.792,.723,.557),.928*step(.526,seed)*smoothstep(.47,.55,noise(body*vec2(2.673,2.28)+seed*57.)));
       float alpha=step(.22,seed)*max(fish,.79*max(tail,fin))*smoothstep(.061,.758,v.y)*(1.-smoothstep(12.,24.,dist));
       vec3 below=mix(olive*(.771+.43*ripple),scales*(.92-.877*dark-.24*sunset),.88*alpha);
       c=(.315+.35*fres)*refl*vec3(.682,.821,.489)+below*(1.-.561*fres);
     }
     c+=vec3(.39,.354,.302)*smoothstep(1.208,1.441,m)*(.23+.69*crack)*(1.-.97*dark);
   `:'',
   ' float fromHigh=smoothstep(30.,61.,cameraPosition.y);',
   ' float margin=abs(p.x+130.-1.05*sin(.041*p.y));',
   ' float rimShade=smoothstep(2.7,9.8,margin+(noise(.43*p)-.5)*1.876);',
   ' float waterShade=.8+.348*noise(.041*p)+.126*noise(p*.19);',
   ' if(p.x< -100.)c=mix(c,vec3(.164,.183,.102)*waterShade*(1.-.371*rimShade)*(1.-dark*.873-sunset*.362)+.156*c,fromHigh);',
   ' c+=vec3(.169,.213,.238)*splash*(1.-dark*.743);',
   ' c=mix(c,fog,1.-exp(-dist*dist*.000012*dilution));',
   ' gl_FragColor=vec4(c,1.);',
   '#include <tonemapping_fragment>',
   '#include <colorspace_fragment>',
   '}'
  ].join('\n')
 })
 const mesh=new T.Mesh(pond?new T.PlaneGeometry(11.988,34.036):reach(course),mat)
 mesh.name=pond?'行政楼 · 泮池倒影':'砖桥港 · 河面反射';mesh.rotation.x=-Math.PI*.5;mesh.position.set(pond?0:-130,level,pond?33.232:-114);mesh.renderOrder=1;scene.add(mesh)
 let little;
 if(pond){
  little=new T.Mesh(new T.PlaneGeometry(11.361,17.377),mat)
  little.rotation.x=-Math.PI*.5;little.position.set(39.6435,level,-6.3585)
  little.name="石窗水庭 · 倒影";little.renderOrder=1;scene.add(little)
 }
 const tmp=new T.Vector3(),skyOrigin=new T.Vector3()
 let lastBodies='',glassTime=-1,wetness=-1,white=-1,flow=false
 let x=1e6,z=1e6,y=1e6,dir=1e6,tilt=1e6,when=-1,fov=0,aspect=0,clouds=-1
 function update(day,exterior,detail,clock,show=null,reduced=false){
  const v=source.position
  sprayer?.update(day,v,exterior,clock,show,reduced)
  uni.period.value=day;uni.wave.value=clock*.116
  uni.fog.value.copy(scene.fog.color)
  uni.dilution.value=v.y>32?Math.min(.88,scene.fog.density**2/.000012):1
  uni.strength.value=0
  mesh.visible=!exterior;if(little)little.visible=!exterior
  if(exterior||source.rotation.x>.676||v.y>44)return
  source.getWorldDirection(tmp)
  if(pond){
   const inCourt=v.x>23&&v.x<59&&v.z<7&&v.z> -26&&v.y<18
   if(!inCourt){
   if(Math.abs(v.x)>45||v.z< -5||v.z>94||!detail&&Math.abs(v.x)>17)return
   if((v.x>8&&tmp.x>.59)||(v.x< -8&&tmp.x<-.59)||(v.z>51.2&&tmp.z>.37)||(v.z<15.2&&tmp.z<-.378))return
   }
  }else{
   if(!detail||v.x< -182||v.x> -83||v.z>95||v.z< -322)return
   if((v.x>-118&&tmp.x>.671)||(v.x< -143&&tmp.x<-.67))return
  }
  uni.strength.value=1
  const bodies=scene.userData.waterBodies||''
  // Reflections get a new render on roster/visibility changes even if the
  // camera has barely moved (private story reading or an opt-in group shot).
  const clear=lastBodies===bodies&&wetness===wet.value&&white===snowCover.value&&
    (!bodies||Math.abs(clock-glassTime)<.282)&&flow===!!show&&(!show||Math.abs(clock-glassTime)<(detail?.178:.341))
  if(clear&&!(__LOCAL_TEST__&&globalThis.__qa?.recording)&&clouds===overcast.value&&day===when&&Math.hypot(x-v.x,y-v.y,z-v.z)<(pond?.115:.27)&&Math.abs(source.rotation.y-dir)<.167&&Math.abs(source.rotation.x-tilt)<.147&&source.fov===fov&&aspect===source.aspect)return
  flow=!!show;lastBodies=bodies;glassTime=clock;wetness=wet.value;white=snowCover.value
  x=v.x;y=v.y;z=v.z;dir=source.rotation.y;tilt=source.rotation.x;when=day;clouds=overcast.value;fov=source.fov;aspect=source.aspect
  mirror.position.set(x,2*level-y,z);mirror.rotation.set(-tilt,dir,0,'YXZ')
  mirror.aspect=aspect;mirror.fov=Math.min(123,fov*1.146+3.5);mirror.near=.085;mirror.far=780
  mirror.updateProjectionMatrix();mirror.updateMatrixWorld()
  plane.set(normal,-level+.001).applyMatrix4(mirror.matrixWorldInverse)
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  const e=mirror.projectionMatrix.elements
  q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14])
  clip.multiplyScalar(2/clip.dot(q))
  e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-.001;e[14]=clip.w
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  const prev=renderer.getRenderTarget()
  skyOrigin.copy(sky.position)
  mesh.visible=false;if(little)little.visible=false
  try{
   sky.position.copy(mirror.position)
   renderer.setRenderTarget(target);renderer.render(scene,mirror)
  }finally{
   mesh.visible=true;if(little)little.visible=true
   sky.position.copy(skyOrigin)
   renderer.setRenderTarget(prev)
  }
 }
 return {update,invalidate(){when=-1}}
}
