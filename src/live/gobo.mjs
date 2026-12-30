import {T} from '../vendor/district117.mjs'
import {houseLights,hallHeader} from '../venue-light.mjs'

// Positions follow the two pipes in grounds/auditorium. A cross section
// of thin haze reads best from the seating, facing the clock-tower screen.
// Draw the twelve shafts in one pass after the opaque stage and LED.
export function stageAir(scene){
 const points=[],uvs=[],ids=[]
 for(const i of [3,4,5,6,7,8,9,10,11,12,13,14]){
  const y=184.624+1.332*i
  const start=i%2?-205.328:-208.172
  const delta=i%2?1:-1
  const n=20
  for(let j=0;j<n;j++)for(const [k,h] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const theta=(j+k)*2*Math.PI/n
   const r=h?1.164:.108
   points.push(start+(h?1.483*delta:0)+Math.cos(theta)*r,6.597-5.592*h,-y-Math.sin(theta)*r)
   uvs.push(theta,h);ids.push(i)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 geo.setAttribute('lamp',new T.Float32BufferAttribute(ids,1))
 const mat=new T.ShaderMaterial({name:'星光 · 面光束',uniforms:{houseLights},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:hallHeader+`
   attribute float lamp;
   varying float focus;
   varying vec3 tint;
   void main(){
    float theta=uv.x;
    vec3 side=vec3(cos(theta),.191,-sin(theta));
    vec3 p=position;
    float phase=houseLights.y*.91+lamp*.69;
    p.z+=uv.y*(.54*sin(phase)+.71*sin(lamp));
    focus=abs(dot(side,normalize(cameraPosition-p)));
    focus*=mix(1.,.034,uv.y);
    tint=mix(showTint(),vec3(1.,.756,.426),mod(lamp,2.)*.66);
    tint*=.54+.31*cos(phase*1.51)+.18*houseLights.z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:hallHeader+`
   varying float focus;
   varying vec3 tint;
   void main(){
    gl_FragColor=vec4(tint,.131*pow(max(.0,focus),2.)*houseLights.x);
   }
  `
 })
 const haze=new T.Mesh(geo,mat)
 haze.name='报告厅 · 舞台面光'
 haze.renderOrder=0
 haze.visible=false
 scene.add(haze)
 return haze
}
