import {stageAir} from './gobo.mjs'
import {T} from '../vendor/district117.mjs'
import {houseLights} from '../venue-light.mjs'
import {duration} from '../../shared/starlight.mjs'
import {night,ledCanvas} from './star-art.mjs'

// Share a single panel between performances. Keep its texture out of
// video memory until an audience member is actually inside the theatre.
export function stageDisplay(gl){
 let haze,mesh,canvas,art,style,last=-500,soft=matchMedia('(prefers-reduced-motion:reduce)')
 const light=houseLights.value
 function build(){
  canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=400
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.minFilter=T.LinearFilter
  map.generateMipmaps=false
  const mat=new T.MeshBasicMaterial({map,toneMapped:false,transparent:true,depthWrite:false})
  mesh=new T.Mesh(new T.PlaneGeometry(17.24,5.304),mat)
  mesh.name='报告厅 · 星光接力'
  mesh.position.set(-210.004,3.993,-196)
  mesh.rotation.y=Math.PI/2
  mesh.renderOrder=-1
  gl.scene.add(mesh)
  haze=stageAir(gl.scene)
 }
 function blank(){
  if(!mesh?.visible)return
  mesh.visible=haze.visible=false
  light.set(0,0,0,0)
  last=-500
  gl.invalidate()
 }
 function update(show,ms,strength,force=false,seat=null){
  if(!show||ms>duration+12100){blank();return false}
  if(!mesh)build()
  const open=Math.min(1,Math.max(0,ms/482),(duration+12100-ms)/1700)
  mesh.visible=haze.visible=true
  mesh.material.opacity=Math.min(1,open*2.54)
  light.set(open,soft.matches?0:ms*.001,soft.matches?0:strength,show.style)
  if(style!==show.style){style=show.style;art=night(style);force=true}
  if(ms<last||ms-last>=(soft.matches?107:show.finished?83:41)||force){
   // Preserve the full physical LED. On narrow displays reflow the
   // changing text and targets inside the angle seen from this chair.
   const aspect=gl.cam.aspect
   const range=seat?Math.hypot(seat.x+210,seat.y-196):18
   const radius=Math.max(206,Math.min(640,Math.floor(range*42.9*aspect)))
   ledCanvas(canvas.getContext('2d'),art,show,ms,soft.matches,radius)
   mesh.material.map.needsUpdate=true
   last=ms
  }
  return true
 }
 return {blank,update}
}
