import {T} from '../vendor/district117.mjs'
// Keep the full nickname in chat and on the peer card. Only the floating
// tag of an anonymous guest uses a shortened suffix. Distinguish nearby
// guests with the same suffix without changing how they are addressed.
export function guestText(p,peers){
 if(!p.name)return '同学'
 if(!p.guest||p.name!=='访客·'+p.id.slice(2,10))return p.name
 for(const end of [4,6,8]){
  const mark=p.name.slice(-end)
  let seen=false
  for(const q of peers)if(p.id!==q.id&&q.guest&&q.name?.endsWith(mark)){seen=true;break}
  if(!seen)return '访客 '+mark.toUpperCase()
 }
 return p.name
}
export function badge(text,kind='player'){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 const chat=kind==='chat',friend=kind==='friend',guest=kind==='guest'
 const font=(chat?'500 42':'600 40')+'px "Noto Sans CJK SC","Microsoft YaHei",sans-serif'
 g.font=font
 const words=Array.from(String(text).replace(/[\u0000-\u001f]/g,' ')),rows=['']
 for(const w of words){
  if(g.measureText(rows.at(-1)+w).width>(chat?545:478)){
   if(chat&&rows.length===1)rows.push(w)
   else{rows[rows.length-1]=Array.from(rows.at(-1)).slice(0,-1).join('')+'…';break}
  }else rows[rows.length-1]+=w
 }
 const pad=friend?46:0
 c.width=54+pad+Math.ceil(Math.max(...rows.map(t=>g.measureText(t).width)))
 c.height=76+(rows.length-1)*52
 g.font=font
 g.fillStyle=chat?'#fff9edf7':friend?'#164e42f5':guest?'#0b2e30c9':'#0b3234e4'
 g.beginPath();g.roundRect(2,2,c.width-4,c.height-4,chat?23:36);g.fill()
 g.strokeStyle=friend?'#ffe2a6c8':'#fffbde52';g.lineWidth=2;g.stroke()
 if(friend){
  g.fillStyle='#ffdf92';g.beginPath()
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5,r=i%2?9:18
   g.lineTo(42+r*Math.sin(a),38-r*Math.cos(a))
  }
  g.closePath();g.fill()
 }
 g.textAlign='center';g.textBaseline='middle'
 g.fillStyle=chat?'#0b3b3b':'#fffbed'
 for(const [i,row] of rows.entries())g.fillText(row,(c.width+pad)*.5,37+i*52)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 o.layers.set(12);o.renderOrder=5
 o.userData={tag:kind,text,ratio:c.width/c.height,lines:c.height/76}
 return o
}
const hits=(a,b)=>a.l<b.r+4&&a.r>b.l-4&&a.t<b.b+4&&a.b>b.t-4
// Floating names have a screen-space budget. Resolve a new utterance first,
// then friends, a facing peer and the closest neighbours. Keep a small
// preference for a label that was already displayed, to avoid flicker.
export function placeNames(cam,rows){
 if(!rows.length)return
 cam.updateMatrixWorld()
 const width=innerWidth,height=innerHeight,short=Math.min(width,height)
 const limit=width<640?5:9
 const up=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion),right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion)
 const p=new T.Vector3(),order=[],held=[],masks=[]
 const focal=cam.projectionMatrix.elements[5]*height*.5
 for(const {o,x,y,z,tag,say,buddy,priority} of rows){
  const prior=o.tag?.visible
  if(o.tag)o.tag.visible=false
  if(o.say)o.say.visible=false
  p.set(x,z,-y).applyMatrix4(cam.matrixWorldInverse)
  const depth=-p.z
  if(depth<.34)continue
  const pp=focal/depth
  const cx=width*.5+p.x*pp,cy=height*.5-p.y*pp
  if(cx<-50||cx>width+50||cy>height+109)continue
  // Do not print another name over a face nearer than the chosen peer.
  masks.push({l:cx-.159*pp,r:cx+.159*pp,t:cy-.016*pp,b:cy+.324*pp,depth})
  if((!tag&&!say)||cy<17)continue
  const score=depth+.021*Math.abs(cx-width*.5)-(say?96:0)-(buddy?33:0)-(prior?1.931:0)-priority
  order.push({o,x,y,z,tag,say,buddy,pp,cx,cy,depth,score})
 }
 order.sort((a,b)=>a.score-b.score)
 let count=0
 for(const row of order){
  const {o,x,y,z,tag,say,buddy,pp,cx,cy,depth}=row
  if(!say&&count>=limit)continue
  const faded=Math.min(1,Math.max(0,(depth-6)/17))
  const size=Math.max(19,Math.min(short<480?25:27,26-5*faded))
  let bottom=cy-Math.max(6,.078*pp)
  function fit(sprite,h,spoken){
   h=Math.min(h,width*.78/sprite.userData.ratio)
   const w=h*sprite.userData.ratio
   const at=Math.max(6+w*.5,Math.min(width-6-w*.5,cx))
   if(Math.abs(at-cx)>w*(spoken?.377:.211))return false
   const rect={l:at-w*.5,r:at+w*.5,b:bottom,t:bottom-h}
   if(rect.l<0||rect.r>width||rect.t<0||rect.b>height-8)return false
   if(held.some(r=>hits(rect,r))||masks.some(r=>r.depth<depth-.05&&hits(rect,r)))return false
   // Leave a small gap between the nickname and its balloon.
   sprite.scale.set(w/pp,h/pp,1)
   sprite.position.set(x,z,-y).addScaledVector(up,(cy-bottom+h*.5)/pp).addScaledVector(right,(at-cx)/pp)
   sprite.material.opacity=spoken||buddy?1:1-.266*faded
   sprite.visible=true
   bottom=rect.t-5;held.push(rect)
   return true
  }
  const first=!!tag&&fit(o.tag,size,false)
  const speech=!!say&&fit(o.say,o.say.userData.lines*(short<480?25:27),true)
  if(first&&!speech&&say){
   o.tag.visible=false
   bottom=held.pop().b
   if(!fit(o.say,o.say.userData.lines*25,true))fit(o.tag,size,false)
  }
  if(o.tag?.visible||o.say?.visible)count++
 }
}
