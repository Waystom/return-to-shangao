import {T} from '../vendor/district117.mjs'

// Prioritise legible nearby pins. The light tab and book icon are a single
// depth-tested sprite, excluded from mirrors and every photo pass.
function bookmark(title,count){
 const el=document.createElement('canvas')
 let words=Array.from(title)
 let line=count>1?count+' 篇故事':words.length>12?words.slice(0,11).join('')+'…':title
 const g=el.getContext('2d'),face='600 38px "Noto Sans CJK SC", sans-serif'
 g.font=face;el.width=Math.ceil(g.measureText(line).width)+124;el.height=102
 const w=el.width
 g.fillStyle='#fffae8';g.strokeStyle='#9b8a5a';g.lineWidth=2
 g.beginPath();g.roundRect(1,1,w-2,80,32);g.fill();g.stroke()
 g.beginPath();g.moveTo(w/2-16,78);g.lineTo(w/2,98);g.lineTo(w/2+16,78);g.fill()
 g.fillStyle='#c4592e'
 g.beginPath();g.roundRect(15,11,60,60,25);g.fill()
 g.strokeStyle='#fff6e2';g.lineWidth=3;g.lineJoin='round'
 g.beginPath();g.moveTo(45,57);g.lineTo(45,31);g.bezierCurveTo(40,27,35,26,28,26)
 g.lineTo(28,52);g.quadraticCurveTo(38,52,45,57);g.quadraticCurveTo(52,52,62,52)
 g.lineTo(62,26);g.quadraticCurveTo(52,26,45,31);g.stroke()
 g.font=face;g.textBaseline='middle';g.fillStyle='#173f36';g.fillText(line,93,42)
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
 const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 o.center.set(.5,.04);o.layers.set(12);o.renderOrder=5;o.name='此处的故事'
 o.userData={ratio:w/el.height,count,title}
 return o
}
export function placeStories(root,markers,groups,cam,here,clear,third){
 if(!groups?.length){
  for(const o of markers.values())clear(o)
  markers.clear()
  return
 }
 const seen=new Set(),rects=[],point=new T.Vector3()
 cam.updateMatrixWorld()
 const t=Math.tan(cam.fov*Math.PI/360),width=innerWidth,height=innerHeight
 const px=Math.min(44,Math.max(32,height*.054))
 let head=null
 if(third){
  point.set(here.x,here.z+(here.action==='sit'||here.action==='crouch'?1.46:1.93),-here.y).applyMatrix4(cam.matrixWorldInverse)
  const d=-point.z
  if(d>.4)head={x:width*.5+point.x*height*.5/(d*t),y:height*.5-point.y*height*.5/(d*t),w:height*.15/(d*t)}
 }
 for(const g of groups){
  const q=g.pose
  if(q.zone!==here.zone||g.d<.41||Math.abs(q.z-here.z)>=1.66)continue
  const {id,entries}=g,count=entries.length,title=entries[0].title
  point.set(q.x,q.z+1.16,-q.y).applyMatrix4(cam.matrixWorldInverse)
  const depth=-point.z
  if(depth<=.48)continue
  const x=width*(.5+.5*point.x/(depth*t*cam.aspect));let y=height*(.5-.5*point.y/(depth*t))
  if(x<0||x>width||y<0||y>height+px)continue
  seen.add(id)
  let o=markers.get(id)
  if(o&&o.userData.count!==count){clear(o);o=null}
  if(!o){o=bookmark(title,count);markers.set(id,o);root.add(o)}
  o.visible=false
  const h=Math.min(px,width*.62/o.userData.ratio),w=h*o.userData.ratio
  if(x-w*.5<3||x+w*.5>width-3)continue
  let lift=0
  if(head&&Math.abs(x-head.x)<w*.5+head.w&&y>head.y-8){
   lift=Math.min(1.72,(y-head.y+8)*depth*2*t/height)
   y-=lift*height/(depth*2*t)
   if(y>head.y+3&&g.d<4.4)continue
  }
  if(y<h+8||rects.length===6||rects.some(r=>Math.abs(x-r.x)<(w+r.w)*.5+6&&Math.abs(y-r.y)<Math.max(h,r.h)+6))continue
  rects.push({x,y,w,h})
  const scale=depth*2*t/height
  o.scale.set(w*scale,h*scale,1);o.position.set(q.x,q.z+1.16+lift,-q.y)
  o.material.opacity=Math.min(1,(10.5-g.d)/1.7)
  o.visible=true
 }
 for(const [id,o] of markers)if(!seen.has(id)){clear(o);markers.delete(id)}
}
