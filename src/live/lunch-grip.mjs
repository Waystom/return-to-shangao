// Near-camera hands in the same coordinate frame as the carried tray.
// The edge of the 462 mm tray lies 231 mm from centre, 31–41 mm above
// its underside. The thumbs go over the edge and fingers wrap underneath.
import {builder,mix,shade,sin,PI} from './student-mesh.mjs'
import {studentFabric} from './student-shadow.mjs'
import {pigment} from './student-face.mjs'
import {schoolCut} from './student-jacket.mjs'
import {uniformColors} from './student-body.mjs'
import {T} from '../vendor/district117.mjs'

export function lunchGrip(look){
 const {skin}=pigment(look),trim=uniformColors[look.trim]
 const cut=schoolCut(look)
 const wrist=cut?cut.deep:look.uniform===0?trim:look.uniform===2?0x343947:look.uniform===3?0xe5eafa:skin
 const m=builder(),{sweep}=m
 const nail=mix(skin,0xffdfcb,.4)
 for(const s of [-1,1]){
  function line(c,path,n=12,k=2,normal=[0,1,0]){
   sweep(c,path.map(([x,...p])=>[x*s,...p]),n,k,normal)
  }
  const flesh=(u,v,x,y,z)=>shade(skin,.724+.145*(1+sin(PI*v))+.072*Math.min(1,y/55))
  line(flesh,[[343,-111,304,42,41],[298,-63,180,31,33],[268,-28,116,28,24],[255,-12,84,31,22],[244,-4,57,29,25],[237,3,38,26,24],[232,1,20,21,21],[228,-3,12,13,15],[226,-7,7,1,2]],17,3)
  // The four metacarpals fan out a little. The fleshy pads contact the underside.
  for(let i=0;i<4;i++){
   const z=13+i*18.7,t=126+Math.abs(i-1)*10
   const r=10.35-i*.47
   line(flesh,[[248+i*1.3,-1.7,z+15,10],[227,-10.1,z+6,r+2],[207,-11,z,r],[t+21,-10,z-11,r*.95],[t+4,-8,z-14,r*.84],[t,-9.2,z-14,2]],9,3)
  }
  line(flesh,[[255,-9,87,17],[250,11,68,17.2],[247,26,47,15],[240,42,26,13.5],[229,52,10,12.3],[220,51,-3,11.4],[215,50,-9,8.1],[213,50,-12,2]],15,3)
  // Narrow, rounded thumbnail and cuticle sit on the dorsal side.
  line(nail,[[227,62.2,5,.4,.33],[224.7,63.22,2.4,6,1.14],[221,62.3,-2.7,7,1.45],[217.8,60.2,-6.6,6.83,1.19],[216.7,59.6,-8.1,.46,.25]],11,2)
  if(wrist!==skin){
   line((u,v)=>shade(wrist,.83+.19*sin(v*PI)),[[270,-30,119,28,25],[271,-31,122,35,29],[275,-35,133,36,30],[282,-42,151,37,31],[292,-49,168,38,31]],18)
   if(cut||!look.uniform)for(const j of [0,1])line(cut?j?cut.sky:cut.edge:0xeeeef3,[[276+4*j,-35-j*4,134+j*10,36.26,30.45],[277+j*4,-36-j*4,137+j*10,36.62,30.55]],18,1)
   line(cut?cut.deep:look.uniform===0?0xe5eafa:trim,[[286,-46,160,39,34],[289,-51,164,47,41],[298,-62,180,51,45],[302,-70,201,47,43],[326,-92,254,55,52],[382,-155,383,63,60]],19)
  }
 }
 const mesh=m.finish().scale(.001,.001,.001)
 mesh.deleteAttribute('skinIndex');mesh.deleteAttribute('skinWeight')
 const o=new T.Mesh(mesh,new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide}))
 o.material.onBeforeCompile=studentFabric
 o.layers.set(12);o.matrixAutoUpdate=false
 o.name='双手 · 餐盘'
 o.userData.key=look.skin+':'+look.uniform+':'+look.trim
 return o
}
