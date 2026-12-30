// Paper nose points along local +Y, wings run along X and keel hangs below
// Z=0. Lines, wing tips and the graphite numerals follow their own fold.
import {mix,pi} from './form.mjs'
const room='西看台 · 一架纸飞机'
const names=['横线纸','方格纸','信笺']
export function stationery(c){
 for(const [k,title,color] of [
  ['pageFold','纸翼 · 谷折','ddded8'],['pagePlain','纸张 · 暖白','fffcf1'],
  ['fineGrid','纸纹 · 浅蓝','95b8c8'],['pencil','铅芯 · 石墨','2b4056'],['pencilRed','红织带','a22f28'],
  ['binding','蓝皮本 · 封面','21486e'],['jotter','绿皮本 · 封面','27634e'],
  ['crease','纸翼 · 压线','929899'],['hull','纸翼 · 折入','a0adbc'],
  ['ink0','翼尖 · 珊瑚','e2452f'],['ink1','翼尖 · 海蓝','0077b3'],['ink2','翼尖 · 玉绿','04966a']
 ])c.paint(k,title,color,0,.77)
}
export function gliderPart(c,fold=0,style=0){
 const p=c.part(room,'纸飞机 · '+(fold?'尖翼':'宽翼')+' · '+names[style],{moving:true,range:27,optionsForGame:true})
 const nose=fold?.207:.161,back=fold?-.136:-.125,span=fold?.103:.144
 const ink='ink'+style
 for(const s of [-1,1]){
  const point=(x,y,z=0)=>[s*x,y,z]
  const A=point(.0015,nose,.002),B=point(span,back+(fold?.041:.132),.02),C=point(span*.955,back,.024),D=point(.002,back,.002)
  const E=point(.0004,back+.002,-.031)
  p.quad(A,B,C,D,'pagePlain')
  p.tri(A,D,E,'pageFold')
  p.tri([A[0],A[1],.001],E,point(.00041,nose-.041,-.017),'hull')
  const L=mix(B,A,.312),M=mix(C,D,.29)
  const P=point(s*M[0],M[1]-.0005,M[2]+.003)
  p.tri(A,L,P,'pageFold')
  p.beam(A,P,.0011,.0011,'crease')
  p.beam(B,C,.0011,.0011,ink)
  // Each page line is clipped to this side of the dihedral wing.
  for(let j=1;j<=15;j++){
   const u=j/16
   const x=mix(D,A,u),tip=B[1]>x[1]?mix(C,B,(x[1]-C[1])/(B[1]-C[1])):mix(B,A,(x[1]-B[1])/(A[1]-B[1]))
   const a=mix(x,tip,.745),b=mix(x,tip,.973)
   a[2]+=.001;b[2]+=.001
   if(j%3!==1||style!==2)p.beam(a,b,.00053,.00062,'fineGrid')
   if(style===1&&j<5)p.beam(mix(M,C,j*.208),mix(L,B,j*.197),.00054,.00072,'fineGrid')
  }
  const raised=p=>[p[0],p[1],p[2]+.0019]
  for(const [u,v] of [[0,.234],[.291,.349]]){
   p.quad(...[mix(C,B,u),mix(C,B,v),mix(M,L,v),mix(M,L,u)].map(raised),ink)
  }
  const d=raised(C),a=raised(B)
  p.quad(a,d,point(span*.933,back,.051),point(span*.992,B[1]-.006,.038),ink)
  p.tri(point(.0004,nose,.0026),point(.003,nose-.035,.003),point(.012,nose-.037,.007),ink)
 }
 return p
}
// A folded sample, pencil and an open ruled notebook on a small board
// supported by the rail. All stay clear of the existing collision strip.
export function paperShelf(c){
 stationery(c)
 const tray=c.part(room,'西看台中间 · 托板与两本练习本',{range:34})
 tray.box(0,0,.011,.882,.362,.024,'wood')
 tray.box(0,.179,.014,.882,.008,.047,'timber')
 for(const x of [-.313,.313]){
  tray.box(x,-.026,-.177,.048,.034,.203,'steel')
  tray.box(x,0,-.005,.052,.312,.016,'steel')
  tray.beam([x,-.025,-.161],[x,.117,-.009],.019,.019,'steel')
 }
 for(const side of [-1,1]){
  const ox=-.211+side*.098
  tray.box(ox,-.006,.036,.199,.268,.012,'binding')
  tray.box(ox,-.006,.048,.192,.263,.013,'pageFold')
  tray.box(ox,-.006,.061,.192,.263,.001,'pagePlain')
  for(let i=0;i<18;i++)tray.box(ox,.1-i*.012,.062,.165,.00092,.0011,i===1?'ink0':'fineGrid')
  for(let i=0;i<5;i++)tray.box(ox-.048,.05-i*.012,.063,.058-.009*(i%2),.002,.0009,'pencil')
 }
 tray.box(-.211,-.023,.064,.008,.286,.001,'pencilRed')
 tray.box(.188,-.025,.036,.206,.27,.006,'jotter',-.193)
 tray.box(.188,-.024,.042,.2,.261,.018,'pageFold',-.193)
 tray.box(.188,-.025,.06,.206,.27,.004,'jotter',-.193)
 tray.pipe([.033,-.136,.043],[.012,.04,.043],.006,'pencilRed',6)
 tray.pipe([.012,.04,.043],[.011,.054,.043],.006,'wood',6,.00073)
 tray.pipe([.011,.054,.043],[.01,.057,.043],.001,'pencil',6,.0006)
 const x=-21.833,y=142.28,z=5.563
 tray.put(x,y,z,-pi/2+.022)
 const paper=gliderPart(c,0,0)
 paper.options={range:31}
 paper.put(x+.005,y-.18,z+.104,-pi*.365)
}
