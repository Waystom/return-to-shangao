import {seed,sin,cos,pi} from './form.mjs'

// The 2022 photographs show blue enamel uprights and split clamps. The
// location and spacing follow the existing north-court collision survey.
// Retain the drainage grates and all of the route grid.
export function crossbars(c){
 const place='北区球场 · 引体向上'
 for(const shades of [
  ['pullBlue','训练架 · 靛蓝珐琅','2159b0',20,.37,.241],
  ['pullRing','训练架 · 卡环','1a3471',20,.43,.312],
  ['pullSeal','训练架 · 端盖','819aac',20,.604,.262],
  ['pullGrip','训练架 · 磨砂握区','89949d',20,.59,.463],
  ['pullBase','训练架 · 橡胶底垫','327e73',42,.87],
  ['pullBed','训练架 · 深色颗粒地垫','2d7369',42,.89],
 ])c.paint(...shades)
 const base=c.part(place,'北场 · 防滑垫与地钉',{range:93,shadow:false})
 const bars=c.part(place,'北场 · 高低蓝色立柱与横杠',{range:102})
 const ring=c.part(place,'北场 · 上下紧环、连接板与封盖',{range:47})
 const fasteners=c.part(place,'北场 · 销孔、锚固螺栓和防滑卡带',{range:23,low:14})
 const mark=c.part(place,'北场 · 地垫的折边与场地尽端',{range:39,low:24,shadow:false})
 const r=seed(491)
 base.box(61.1005,230.9905,.05,31.769,3.299,.054,'pullBed')
 for(let i=0;i<11;i++){
  const x=47.101+2.611*i,y=231.201+.088*sin(i),z=.11
  const h=[2.321,2.164,2.346,2.31,2.053][i%5]+.128
  // The pad joints stop just short of the north-side drain.
  for(let j=0;j<3;j++){
   const f=229.887+j*1.098
   base.box(x+1.23,f,.104,2.603,1.091,.014,i%3===1?'pullBed':'pullBase')
   mark.box(x+1.23,f-.512,.1181,2.573,.008,.001,'pullBed')
  }
  for(const edge of [-1,1]){
   const u=x+1.23+1.23*edge
   bars.post(u,y,z,h+.128-z,.056,'pullBlue',12)
   ring.lathe(u,y,z,[[.008,.103],[.035,.103],[.084,.071],[.103,.059]],'pullRing',12)
   ring.post(u,y,z+.096,.022,.061,'pullBlue',12)
   ring.lathe(u,y,h,[[.111,.058],[.141,.057],[.153,.051],[.168,.03],[.17,.014]],'pullSeal',12)
   ring.post(u,y,h+.108,.012,.059,'pullRing',12)
   ring.post(u,y,h-.069,.138,.061,'pullRing',12)
   ring.post(u,y,h-.061,.122,.062,'pullBlue',12)
   ring.box(u-.067*edge,y,h-.043,.104,.064,.086,'pullRing')
   for(const side of [-1,1]){
    ring.post(u,y,h+.054*side-.005,.01,.064,'pullSeal',12)
    fasteners.pipe([u-.09*edge,y-.043,h+.022*side],[u-.09*edge,y+.043,h+.022*side],.009,'zinc',6)
   }
   for(let m=0;m<4;m++){
    const a=pi*.5*m+pi*.25
    fasteners.post(u+.079*cos(a),y+.079*sin(a),.145,.012,.011,'steel',6)
   }
   for(let m=0;m<3;m++){
    const b=h-.139-.138*m
    fasteners.pipe([u,y-.058,b],[u,y+.058,b],.0073,'pullRing',8)
   }
   ring.pipe([u-.111*edge,y,h],[u-.189*edge,y,h],.029,'pullBlue',10)
   const wear=.525+r(-.048,.025)
   ring.pipe([u-wear*edge,y,h],[u-(wear+.431)*edge,y,h],.0189,'pullGrip',10)
  }
  bars.pipe([x+.104,y,h],[x+2.35,y,h],.0183,'steel',12)
 }
 for(const [x,w] of [[46.1205,1.802],[76.374,1.202]]){
  base.box(x,230.99,.104,w,3.294,.0142,'pullBase')
 }
}
