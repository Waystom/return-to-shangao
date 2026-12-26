import {deliverPicture} from './keep.mjs'
import {T} from '../vendor/district117.mjs'
import {CHALK,rooms} from '../../shared/rooms.mjs'
import {roomLabel} from './seats.mjs'
import {when} from './session.mjs'

const {w,h,colors,sizes,words}=CHALK
function canvas(width,height){
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 return c
}
// A fixed grain pattern keeps draws deterministic when a late visitor joins.
let base,dust
function surface(){
 if(base)return base
 base=canvas(w,h);dust=canvas(w,h)
 const ctx=base.getContext('2d'),g=dust.getContext('2d')
 const bg=ctx.createRadialGradient(w*.44,10,9,w*.45,20,700)
 bg.addColorStop(0,'#245450');bg.addColorStop(.6,'#183e3c');bg.addColorStop(1,'#143534')
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
 let seed=627
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 for(let i=0;i<180;i++){
  ctx.fillStyle='rgba(215,231,197,.006)'
  ctx.beginPath();ctx.ellipse(random()*w,random()*h,16+random()*116,random()*16,random()*.28-.14,0,2*Math.PI);ctx.fill()
 }
 const img=g.createImageData(w,h),arr=img.data
 for(let i=0;i<arr.length;i+=4){
  const v=random()
  arr[i]=25;arr[i+1]=55;arr[i+2]=51;arr[i+3]=v>.86?(v-.86)*1120:v*17
 }
 g.putImageData(img,0,0)
 const grain=ctx.getImageData(0,0,w,h)
 for(let i=0;i<grain.data.length;i+=4){
  const v=random()*11-5
  for(let k=0;k<3;k++)grain.data[i+k]+=v
 }
 ctx.putImageData(grain,0,0)
 return base
}
const writing='"Kaiti SC","STKaiti","KaiTi","Noto Serif CJK SC","Songti SC",serif'
function mark(ctx,line){
 const {c,size,xy:a,label}=line
 ctx.strokeStyle=ctx.fillStyle=colors[c]
 ctx.lineWidth=sizes[size]
 if(label){
  const sz=words[size]
  ctx.font='bold '+sz+'px '+writing
  ctx.textBaseline='middle'
  ctx.textAlign='center'
  const width=Math.min(w-22,ctx.measureText(label).width)
  const x=Math.max(8+width/2,Math.min(w-8-width/2,a[0])),y=Math.min(h-sz*.55,Math.max(sz*.55,a[1]))
  ctx.fillText(label,x,y,w-22)
  return
 }
 ctx.beginPath()
 if(a.length===2){ctx.arc(a[0],a[1],sizes[size]*.51,0,Math.PI*2);ctx.fill();return}
 ctx.moveTo(a[0],a[1])
 for(let i=2;i<a.length-2;i+=2)ctx.quadraticCurveTo(a[i],a[i+1],(a[i]+a[i+2])*.5,(a[i+1]+a[i+3])*.5)
 ctx.lineTo(a.at(-2),a.at(-1));ctx.stroke()
}
export function drawChalk(target,lines){
 const ctx=target.getContext('2d')
 ctx.save()
 ctx.setTransform(target.width/w,0,0,target.height/h,0,0)
 ctx.drawImage(surface(),0,0)
 ctx.lineCap='round';ctx.lineJoin='round'
 for(const a of lines)mark(ctx,a)
 ctx.drawImage(dust,0,0)
 ctx.restore()
}
export function slateSurface(scene){
 // Identical clear opening on both kits of the front screen. Measured against
 // the two 119 classroom assets, origin 160 mm from room.east. Face west.
 let plane,map,paper,id=''
 return {
  show(room,lines){
   if(!lines.length||!rooms.has(room)){
    if(plane)plane.visible=false
    return
   }
   if(!plane){
    paper=canvas(w,h)
    map=new T.CanvasTexture(paper)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    plane=new T.Mesh(new T.PlaneGeometry(2.042,1.23),new T.MeshBasicMaterial({map,toneMapped:false}))
    plane.userData.omitFromNote=true
    plane.name='同学们的黑板';plane.rotation.y=-Math.PI/2
    scene.add(plane)
   }
   plane.visible=true
   if(room!==id){
    id=room
    const r=rooms.get(id)
    // Previous static graduation image is located exactly 321 mm behind the wall datum.
    plane.position.set(r.east-.329,r.z+1.761,-(r.north+r.south)/2)
   }
   drawChalk(paper,lines);map.needsUpdate=true
  },
  light(on,day){
   if(plane?.visible)plane.material.color.setScalar(!on&&day===2?.48:day===2?.76:.86)
  },
  hide(){if(plane)plane.visible=false}
 }
}
export function saveImage(out,title,notice){
 out.toBlob(blob=>deliverPicture(blob,'重返善高_'+title+'_'+when(Date.now()).slice(0,10)+'.png',notice,{title}),'image/png')

}
export function chalkCard(lines,room,g,notice){
 const paper=canvas(1600,1200),ctx=paper.getContext('2d')
 ctx.fillStyle='#fff5da';ctx.fillRect(0,0,1600,1200)
 ctx.textBaseline='middle';ctx.fillStyle='#174039'
 ctx.font='bold 52px '+writing
 ctx.fillText('重返善高',62,78)
 ctx.font='bold 31px sans-serif'
 ctx.textAlign='right'
 ctx.fillText(roomLabel(room),1536,80)
 const pic=canvas(1500,900)
 drawChalk(pic,lines)
 ctx.fillStyle='#ae764a';ctx.fillRect(43,141,1514,914)
 ctx.drawImage(pic,50,148)
 ctx.fillStyle='#174039';ctx.textAlign='left'
 ctx.font='bold 40px '+writing
 ctx.fillText(g?.answer?'这一轮画的是「'+g.answer+'」':'我们在黑板上，留下这一天。',62,1121)
 ctx.font='29px sans-serif';ctx.textAlign='right';ctx.fillStyle='#537164'
 ctx.fillText('嘉善高级中学　/　'+when(Date.now()).replaceAll('-','.'),1536,1124)
 saveImage(paper,'教室黑板',notice)
}
