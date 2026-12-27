import {T} from './vendor/district117.mjs'
import {snowCover} from './live/weather-cover.mjs'
import {wet,overcast} from './live/weather.mjs'
// A reduced-resolution reflection uses a camera mirrored in the actual canal
// level. Clip against its waterline. The result is projected in world space so
// it remains stable between small camera movements, also while climbing stairs.
export function canal(renderer,scene,sky,source,noise,pond=false){
 const level=pond?.249:-1.587
 const mirror=new T.PerspectiveCamera(),normal=new T.Vector3(0,1,0),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4()
 const matrix=new T.Matrix4()
 const half=renderer.extensions.has('EXT_color_buffer_float')
 const target=new T.WebGLRenderTarget(pond?940:672,pond?590:416,{type:half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true})
 const uni={sunward:sky.material.uniforms.dir,clouds:overcast,ice:snowCover,rainWet:wet,reflected:{value:target.texture},mirror:{value:matrix},strength:{value:0},wave:{value:0},period:{value:0},dilution:{value:1},fog:{value:new T.Color()}}
 const mat=new T.ShaderMaterial({
  uniforms:uni,
  vertexShader:[
   'varying vec3 pos; varying vec4 ndf;',
   'uniform mat4 mirror;',
   'void main(){',
   ' vec4 world=modelMatrix*vec4(position,1.);',
   ' ndf=mirror*world;pos=world.xyz;',
   ' gl_Position=projectionMatrix*viewMatrix*world;',
   '}'
  ].join('\n'),
  fragmentShader:[
   'varying vec3 pos; varying vec4 ndf;',
   'uniform sampler2D reflected;',
   'uniform float strength,period,wave,dilution,rainWet;',
   'uniform vec3 fog,sunward; uniform float clouds,ice;',
   noise,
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
    vec2 dr=vec2(abs(p.x)-3.32,p.y-18.38);
    float rad=length(dr);
    float ring=sin(66.457*rad-11.*wave)*exp(-2.341*rad);
    shift=shift*.109+vec2(.00084*ring,.0041*ring+.00072*(m-.839));
   `:'',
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
     vec2 floorUV=(p+vec2(5.967,-16.279)+vec2(b,a)*.047)/vec2(1.994,2.254);
     vec2 d=abs(fract(floorUV-.5)-.5);
     vec2 dv=max(fwidth(floorUV),vec2(.0021));float w=.0094+.0031*m;
     vec2 seam=(1.-smoothstep(vec2(0.),vec2(w)+dv,d))*min(vec2(1.),vec2(w)/dv);
     float crack=max(seam.x,seam.y);float shade=hash(floor(floorUV));
     vec3 bed=vec3(.025,.036,.024)*(.81+.57*shade+.33*m);
     float grit=smoothstep(1.07,1.381,m);
     float nearEdge=1.-smoothstep(.03,.636,min(5.97-abs(p.x),min(50.21-p.y,p.y-16.292)));
     float foggy=crack*(.28+grit*.83)+grit*(.11+nearEdge*.438);
     float rim=1.-clamp(v.y,0.,1.);
     float reflectance=.281+.611*pow(rim,2.2);
     float foam=smoothstep(.045,.51,abs(ring))*(.31+.631*small);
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
   ' if(p.x< -100.)c=mix(c,vec3(.062,.179,.167)*waterShade*(1.-.371*rimShade)*(1.-dark*.873-sunset*.362)+.156*c,fromHigh);',
   ' c+=vec3(.169,.213,.238)*splash*(1.-dark*.743);',
   ' c=mix(c,fog,1.-exp(-dist*dist*.000012*dilution));',
   ' gl_FragColor=vec4(c,1.);',
   '#include <tonemapping_fragment>',
   '#include <colorspace_fragment>',
   '}'
  ].join('\n')
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(pond?11.988:22.102,pond?34.036:408),mat)
 mesh.name=pond?'行政楼 · 泮池倒影':'砖桥港 · 河面反射';mesh.rotation.x=-Math.PI*.5;mesh.position.set(pond?0:-130,level,pond?33.232:-114);mesh.renderOrder=1;scene.add(mesh)
 let little;
 if(pond){
  little=new T.Mesh(new T.PlaneGeometry(11.361,17.377),mat)
  little.rotation.x=-Math.PI*.5;little.position.set(39.6435,level,-6.3585)
  little.name="石窗水庭 · 倒影";little.renderOrder=1;scene.add(little)
 }
 const tmp=new T.Vector3(),skyOrigin=new T.Vector3()
 let lastBodies='',glassTime=-1,wetness=-1,white=-1
 let x=1e6,z=1e6,y=1e6,dir=1e6,tilt=1e6,when=-1,fov=0,aspect=0,clouds=-1
 function update(day,exterior,detail,clock){
  const v=source.position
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
    (!bodies||Math.abs(clock-glassTime)<.282)
  if(clear&&!(__LOCAL_TEST__&&globalThis.__qa?.recording)&&clouds===overcast.value&&day===when&&Math.hypot(x-v.x,y-v.y,z-v.z)<(pond?.115:.27)&&Math.abs(source.rotation.y-dir)<.167&&Math.abs(source.rotation.x-tilt)<.147&&source.fov===fov&&aspect===source.aspect)return
  lastBodies=bodies;glassTime=clock;wetness=wet.value;white=snowCover.value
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
