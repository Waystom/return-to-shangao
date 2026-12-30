import {getAsset} from './assets.mjs'

// Physical plate from the orthographic Blender camera. Local X is east along
// the building grid. Building north and geographic north differ by ~11.55°.
const ortho={x:-238,y:330,w:348,h:460}
const zones=[
 ['校门与钟楼',[1,2,19,41,42,43,63,73,75,90,91,92,96,113,114,115,116],'人民大道 正门 行政楼 泮池 校门口 校门照壁'],
 ['教学区',[3,4,5,6,7,18,21,22,29,30,31,34,50,51,52,55,61,65,67,68,69,72,76,77,78,79,80,81,82,83,84,97,98,99,100,101],'教学楼 实验楼 三号楼 教室 校训'],
 ['综合实践楼',[8,9,10,33,53,54,62,70,85,86,87,88,89],'综合楼 实践楼 机房 停车场 二楼连廊'],
 ['图书馆与东翼',[20,44,45,46,47,48,49,66,71,93,94,95],'图书馆 东翼 阅览室 水庭 行政楼下花园'],
 ['食堂',[11,27,28,59],'餐厅 食堂 吃饭'],
 ['河岸与体艺馆',[12,13,23,24,25,26,32,56,60,64,74,109,110,111,112],'体艺楼 体育馆 体艺馆 过桥 蒙子桥 智慧路 砖桥港 西岸 音乐'],
 ['运动场',[14,15,17,35,36,40,58],'田径场 体育场 操场 看台 篮球'],
 ['生活区',[16,37,38,39,57],'寝室 住校 宿舍 学生公寓'],
 ['园路',[102,103,104,105,106,107,108],'明伦园 蒙子路 活力路 尚美路 至善路 创新路 看台南端 砖廊']
]
// The text layout follows a building, while the smaller locator dots refer
// to actual eye positions. At overview scale use clusters instead of coincident pins.
const overview=[
 ['正门',0,-80,1],['行政楼',0,1,41],['图书馆',48,-39,46],
 ['实验楼',-87,-63,3],['校史馆',-58.2,-24.43,4],
 ['一号楼',-94,-26,79],['二号楼',-87,14,5],['三号楼',-80,55,22],['实践楼',-81,102,70],
 ['蒙子桥',-133,66,12],['嘉善体育馆',-205,13,110],['食堂',-78,187,11],['体艺馆',-183,196,13],
 ['田径场',31,142,14],['女生寝室',-80,257,37],['男生寝室',6,257,38],
 ['多功能楼',52,27,45],['篮球场',-71.04,145.18,15],['门楼',-35.442,270,39],
 ['球场',57,266,17],['水庭',41,6,66],['明伦园',-.52,23,102],['思宇报告厅',55,-14,49],
 ['天文台',-42.8,-26,51],['泮池',0,-35.1,2],['西看台',-23,144,35]
]
// Road names taken from the alumni map. Text sits in the centre of the
// carriageway. Hide it at small scale and when a landmark would cover it.
const streets=[
 ['蒙子路',-35.5,115,1],['创新路',-72,65.7,0],['智慧路',-113.44,-7,1],
 ['活力路',17,47.91,0],['至善路',-63,-74,0],['尚美路',76.33,-9,1],
 ['砖桥港',-130,143,1],['砖桥港',-130,-48,1],
 ['人民大道',-59,-106,0,-.146],['环城东路',96,138,1]
]
const aliases={
 3:'化学 物理',4:'校史 校名墙 一号楼 历史馆',5:'中排教学楼 二号楼',6:'三号楼',7:'爬楼',8:'综合楼空中连廊',9:'计算机 信息技术',
 11:'饭堂',12:'桥头 过河桥 蒙子桥 三号楼旁桥 创新路',14:'跑道',15:'篮架',16:'四人间 床 女生宿舍 女生寝室楼',20:'图书馆',
 22:'三号教学楼 3号楼',24:'剧院 毕业典礼 剧场',25:'羽毛球 球馆',26:'体艺馆 音乐教室 钢琴',
 29:'高考 呐喊 横幅 喊楼',31:'嘉善高级中学校名墙 蓝墙 路边',32:'报告厅 礼堂',
 34:'北墙',35:'看台',37:'女生宿舍 学生公寓 女寝',38:'男生宿舍 学生公寓 男寝 男生寝室楼',39:'老校门 纪念门',43:'过街天桥',45:'东翼 场边楼',49:'图书馆报告厅 小报告厅 思宇论坛',50:'诚正为公',
 51:'望远镜 天文馆',55:'地下室 旧椅子',56:'篮球馆',58:'跑道 塑胶',59:'餐盘',
 60:'桥头 东岸 石桌 砖桥港',74:'蒙子桥 砖桥港 智慧路',61:'生物实验室',65:'生物实验室',67:'实验楼北面',69:'后门 课桌 黑板 班级',71:'杂志 阅览区',
 75:'校名墙 牌子',76:'四栋楼 1楼 架空层',
 77:'长廊 贯通 第一个房间 教师办公室',78:'老师办公室 老师 办公室 作业 备课',79:'教师办公室 老师办公室 老师 讲题',
 80:'教室 第四间教室 课桌',81:'折返楼梯 爬楼 楼道 楼梯间 上下楼',82:'转角 楼道 楼梯间 楼梯',
 83:'过道底 走廊底 窗边 河边 窗台',84:'卫生间 厕所 洗手间 WC',
 85:'微格教室一 公开课 教研 地理',86:'听课 教研 旁听 观摩',87:'微格 公开课 实践楼走廊',88:'校训 诚正为公 木饰 牌匾',89:'玻璃回廊 实践楼门厅',
 90:'行政楼 校史浮雕 采光顶',91:'行政楼 中庭 楼梯 俯瞰',92:'行政楼 穹顶 天井',
 93:'石窗水庭 行政楼下 庭院',94:'鱼池 曲桥 鲤鱼 木平台',95:'石桌 石凳 斜铺红砖',96:'行政楼 楼梯 浮雕',
 97:'校史长廊 校史馆 金色 顶灯',98:'校史长廊 校史馆 塔影 校名沿革',99:'校史馆 校徽 大厅',100:'校史馆 图绘 年鉴',101:'胡蒙子 首任校长 诚正为公 花坛',
 102:'园林 树林 小花园',103:'蒙子路 看台',104:'活力路 田径场',105:'尚美路 东路',106:'至善路 校门内',107:'创新路 三号楼北 蒙子桥',108:'看台 砖廊 田径场',
 109:'桥后门 西岸',110:'嘉善体育中心 体育馆 台阶 县体育馆',111:'体育中心 体育馆 外立面',112:'嘉善县体育中心 体育馆 二层平台',
 113:'泮池 树下 樱花 四月',114:'泮池 喷泉 两岸 挥手',115:'泮池 喷泉 两岸 挥手',116:'高考 六月 校门 人民大道 斑马线 红毯 举牌'
}
const clamp=(a,b,c)=>Math.min(c,Math.max(a,b))
const pad=n=>String(n).padStart(2,'0')
const txt=s=>s.replace('＊','')
const el=id=>document.getElementById(id)
const btn=(label,action)=>{
 const b=document.createElement('button')
 b.type='button';b.textContent=label;b.onclick=action;return b
}
const clean=s=>s.toLowerCase().replace(/([一二三123])号教学楼/g,'$1号楼').replace(/[\s·号*＊、楼]/g,'').replace(/3/g,'三').replace(/2/g,'二').replace(/1/g,'一')
export function makeGuide({locs,guided,jump,beginWalk,position}){
 const map=el('plan'),ctx=map.getContext('2d'),search=el('placeQuery'),cards=el('stops'),routes=el('routeList')
 const photo=new Image(),places=[],chips=[],traces=[],index=new Map()
 let focus=-1,preview=-1,mode='spots',filter=-1,mapScale=1,cx=-62,cy=103,pageW=0,pageH=0,s=1
 let marks=[],hits=[],request=0,over=-1,drag=null,cacheURL,fetching=false
 const visible=()=>!el('sheet').hidden&&!el('guide').hidden
 function fetchOnce(){
  if(fetching||photo.naturalWidth)return
  fetching=true
  getAsset('./assets/campus.jpg').then(a=>{if(!a.ok)throw Error('campus.jpg');return a.blob()}).then(b=>{
   cacheURL=URL.createObjectURL(b);photo.onload=()=>{URL.revokeObjectURL(cacheURL);paint()}
   photo.src=cacheURL
  }).catch(()=>{fetching=false;el('mapHint').textContent='总图载入失败，可按名称选择地点'})
 }
 const X=x=>(x-cx)*s+pageW/2,Y=y=>(cy-y)*s+pageH/2
 const world=(x,y)=>[(x-pageW*.5)/s+cx,(pageH*.5-y)/s+cy]
 function clampFrame(){
  const dw=pageW/(2*s),dh=pageH/(2*s)
  const bound=(v,a,b)=>a>b?(a+b)*.5:clamp(v,a,b)
  cx=bound(cx,ortho.x+dw-4,ortho.x+ortho.w-dw+4)
  cy=bound(cy,ortho.y-ortho.h+dh-5,ortho.y-dh+5)
 }
 function scale(f,mx=pageW/2,my=pageH/2){
  const [u,v]=world(mx,my),n=clamp(mapScale*f,1,5.8)
  s*=n/mapScale;mapScale=n
  const [a,b]=world(mx,my);cx+=u-a;cy+=v-b
  if(n<1.03)reset();else{clampFrame();paint()}
 }
 function reset(){mapScale=1;cx=-62;cy=103;paint()}
 function track(i){
  focus=i
  if(i>=0){
   const [name,x,y]=locs[i]
   if(X(x)<26||Y(y)<34||X(x)>pageW-26||Y(y)>pageH-34){cx=x;cy=y;clampFrame()}
   el('mapHint').textContent=pad(i+1)+'   '+txt(name)+(name.endsWith('＊')?'   ·  局部估建':'')
  }else hint()
  paint()
 }
 function hint(){
  const p=position()
  el('mapHint').textContent=mode==='routes'?'选一条路线查看走法':'你在 '+p.name.replace('＊','')
 }
 function seeTrail(i){
  preview=i
  if(i>=0)el('mapHint').textContent=guided[i].name+'  ·  约 '+Math.round(guided[i].length)+' m'
  else hint()
  paint()
 }
 function tab(to){
  mode=to;focus=preview=over=-1;reset()
  el('mapPlaces').setAttribute('aria-selected',String(mode==='spots'))
  el('mapRoutes').setAttribute('aria-selected',String(mode==='routes'))
  el('directory').hidden=mode!=='spots';routes.hidden=mode!=='routes'
  el('whereText').textContent=mode==='spots'?'选地点即可前往。带 ＊ 的地点含明显推测。':'选择路线后自动出发。用方向键或 WASD 接管。'
  if(mode==='routes')seeTrail(13);else hint()
  paint()
 }
 function show(){
  fetchOnce();reset();focus=preview=over=-1
  tab('spots');filter=-1;search.value='';apply()
 }
 el('mapPlaces').onclick=()=>tab('spots')
 el('mapRoutes').onclick=()=>tab('routes')
 el('mapReset').onclick=reset
 el('mapHere').onclick=()=>{
  const p=position();cx=p.x;cy=p.y;mapScale=3.1;focus=preview=-1;hint();paint()
 }
 el('mapPlus').onclick=()=>scale(1.43)
 el('mapMinus').onclick=()=>scale(1/1.43)
 const nums=zones.flatMap(z=>z[1])
 if(new Set(nums).size!==locs.length||nums.length!==locs.length)throw Error('Incomplete campus index')
 zones.forEach((z,j)=>z[1].forEach(k=>index.set(k,j)))
 for(const [i,l] of locs.entries()){
  const [name,x,y,yaw,pitch,level=0]=l
  const b=btn('',()=>jump(i))
  const lv=level>4?'塔内':!Number.isInteger(level)?'半层':level?level+1+'F':''
  b.innerHTML='<em>'+pad(i+1)+'</em><span>'+txt(name)+(name.endsWith('＊')?'<sup>＊</sup>':'')+'</span>'+(lv?'<small>'+lv+'</small>':'')
  b.title=name.replace('＊',' · 含估建')
  b.onmouseenter=b.onfocus=()=>track(i)
  b.onmouseleave=b.onblur=()=>{if(focus===i)track(-1)}
  places.push(b);cards.append(b)
 }
 for(let i=-1;i<zones.length;i++){
  const b=btn(i<0?'全部':zones[i][0],()=>{
   filter=i;search.value='';focus=over=-1;apply();hint()
   if(i<0)return reset()
   const xs=hits.map(j=>locs[j][1]),ys=hits.map(j=>locs[j][2])
   const left=Math.min(...xs),right=Math.max(...xs),top=Math.max(...ys),bottom=Math.min(...ys)
   cx=(left+right)*.5;cy=(bottom+top)*.5
   const base=s/mapScale
   mapScale=clamp(Math.min((pageW-78)/(right-left+48),(pageH-114)/(top-bottom+48))/base,1,3.1)
   paint()
  })
  chips.push(b);el('zoneFilters').append(b)
 }
 for(const i of [13,3,0,1,4,5,6,7,2,10,11,8,12,9,...guided.slice(14).map(r=>r.index)]){
  const t=guided[i],b=btn('',()=>beginWalk(i))
  const day=['课间','夕照','晚自习'][t.time]
  b.innerHTML='<span class="pathArrow">↗</span><span>'+t.name+(t.key?'<kbd>'+t.key+'</kbd>':'')+'</span><small>'+day+' · '+Math.round(t.length)+' m</small>'
  b.onfocus=b.onmouseenter=()=>seeTrail(i)
  b.setAttribute('aria-label',t.name+'，约 '+Math.round(t.length)+' 米')
  traces[i]=b;routes.append(b)
 }
 function apply(){
  const query=search.value.trim(),num=/^0*\d+$/.test(query)?+query:0
  hits=[]
  places.forEach((b,i)=>{
   const j=index.get(i+1)
   const text=locs[i][0]+' '+(aliases[i+1]||'')+' '+(i===5||i===21||i===33||i===68?'3号教学楼':'')
   const exact=num&&i+1===num
   b.hidden=!!((filter!==-1&&filter!==j)||(query&&!exact&&(!num?!clean(text).includes(clean(query)):true)))
   if(!b.hidden)hits.push(i)
  })
  chips.forEach((b,i)=>b.setAttribute('aria-pressed',String(filter===i-1)))
  el('hitCount').textContent=hits.length+' / '+locs.length
  el('emptyHits').hidden=hits.length>0
  cards.scrollTop=0;paint()
 }
 search.oninput=()=>{if(search.value)filter=-1;focus=over=-1;reset();apply();if(hits.length===1)track(hits[0]);else hint()}
 search.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Enter'&&hits.length){e.preventDefault();jump(hits[0])}}
 el('clearHits').onclick=()=>{filter=-1;search.value='';apply();reset();hint();search.focus()}
 // Make higher contrast, readable labels without covering the small-scale footprint.
 function rect(x,y,w,h,r=6){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.closePath()
 }
 function dot(x,y,rad,ink,outline,width=1.4){
  ctx.beginPath();ctx.arc(x,y,rad,0,2*Math.PI);ctx.fillStyle=ink;ctx.fill()
  if(outline){ctx.strokeStyle=outline;ctx.lineWidth=width;ctx.stroke()}
 }
 function path(points,col,w){
  ctx.beginPath()
  points.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)))
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()
 }
 function label(name,x,y,i,strong=false){
  const w=ctx.measureText(name).width+14,h=21
  if(x<-2||x>pageW+2||y<-4||y>pageH+3)return
  const x0=clamp(x,5+w/2,pageW-5-w/2),y0=clamp(y,15,pageH-16)
  let dy
  for(const d of [0,-22,22,-44,44]){
   if(y0+d<12||y0+d>pageH-12)continue
   if(marks.every(m=>Math.abs(m.x-x0)>1+(m.w+w)/2||Math.abs(m.y-y0-d)>2+(m.h+h)/2)){dy=d;break}
  }
  if(dy===undefined&&!strong)return
  const yy=y0+(dy||0)
  if(dy||Math.abs(x-x0)>8){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x0,yy);ctx.lineWidth=1.4;ctx.strokeStyle='#fcf5e2';ctx.stroke()
   dot(x,y,2.8,'#fff9ed','#293e38',1)
  }
  const active=over===i||strong
  rect(x0-w/2,yy-h/2,w,h,5)
  ctx.fillStyle=active?'#ffe3a8':'rgba(245,243,233,.947)';ctx.fill()
  ctx.lineWidth=1;ctx.strokeStyle=active?'#80552a':'rgba(21,46,43,.29)';ctx.stroke()
  ctx.fillStyle='#1d3533';ctx.fillText(name,x0,yy+.1)
  marks.push({x:x0,y:yy,w,h,i})
 }
 function paint(){
  if(request||!visible())return
  request=requestAnimationFrame(()=>{request=0;if(visible())render()})
 }
 function render(){
  pageW=map.clientWidth;pageH=map.clientHeight
  if(!pageW||!pageH)return
  const dpr=clamp(devicePixelRatio,1.5,2.5)
  if(map.width!==Math.round(pageW*dpr)||map.height!==Math.round(pageH*dpr)){
   map.width=Math.round(pageW*dpr);map.height=Math.round(pageH*dpr)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.lineJoin=ctx.lineCap='round'
  ctx.fillStyle='#dce3d8';ctx.fillRect(0,0,pageW,pageH)
  s=Math.min((pageW-10)/322,(pageH-15)/418)*mapScale;clampFrame()
  const w=ortho.w*s,h=ortho.h*s
  if(photo.naturalWidth){
   const l=X(ortho.x),top=Y(ortho.y)
   ctx.save()
   ctx.imageSmoothingQuality=drag?'low':'high'
   ctx.drawImage(photo,l,top,w,h)
   ctx.fillStyle='rgba(14,38,31,.075)';ctx.fillRect(l,top,w,h)
   ctx.restore()
  }
  ctx.textBaseline='middle';ctx.textAlign='center'
  ctx.font='600 '+(pageW<400?'11.5':'12.5')+'px "Microsoft YaHei","Noto Sans CJK SC",sans-serif'
  const p=position();let active=focus>=0?focus:over
  const tr=preview>=0?guided[preview]:null
  marks=[]
  if(mode==='spots'&&filter<0&&!search.value&&mapScale<1.83){
   const small=pageH<475||pageW<295
   // At phone scale several 40-m buildings would be no more than a
   // line-height apart. Label a few recognisable anchor points instead.
   const mini=pageH<346
   const shortlist=[
    ['正门',0,-80,1],['钟楼',0,1,41],['体艺馆',-183,196,13],
    ['食堂',-78,187,11],['生活区',-35,260,39],['田径场',32,142,14],
    ['教学区',-82,6,5],['蒙子桥',-133,66,12]
   ]
   for(let [name,x,y,j] of mini?shortlist:overview){
    if(small&&['球场','水庭','篮球场','门楼','天文台','思宇报告厅','明伦园','泮池','西看台'].includes(name))continue
    if(s<1.75&&['天文台','思宇报告厅','水庭'].includes(name))continue
    label(name,X(x),Y(y),j-1)
   }
  }else if(mode==='spots'){
   const placed=[]
   for(const i of hits){
    if(i===active)continue
    const x=X(locs[i][1]),y=Y(locs[i][2])
    if(x<0||y<0||x>pageW||y>pageH)continue
    const r=i>=99?13.1:10.6,near=placed.some(([u,v,q])=>Math.hypot(u-x,v-y)<r+q+2.8)
    if(near){dot(x,y,3,'#fff3d6','#15453d',1);continue}
    dot(x,y,r,'#20483f','#fffcef',1.25)
    ctx.fillStyle='#fff9e5';ctx.fillText(pad(i+1),x,y+.3)
    placed.push([x,y,r]);marks.push({x,y,w:2*r,h:2*r,i})
   }
  }else if(tr){
   path(tr.points,'rgba(255,251,232,.9)',6.1);path(tr.points,'#9d482e',3.28)
   const [x,y]=tr.points[0],[u,v]=tr.points.at(-1)
   dot(X(x),Y(y),6.7,'#0c7462','#fffde8',2.3)
   if(!tr.run)dot(X(u),Y(v),6.7,'#b83b1e','#fffde8',2.3)
   label(tr.run?'起点 / 终点':'出发',X(x),Y(y)+19,-1)
   if(!tr.run)label('到达',X(u),Y(v)-18,-1)
   traces.forEach((b,i)=>b.classList.toggle('tracing',i===preview))
  }
  if(mode==='spots'&&s>1.37&&!search.value&&active<0){
   ctx.save()
   ctx.font='600 '+(s>1.9?'12':'10')+'px "Microsoft YaHei","Noto Sans CJK SC",sans-serif'
   ctx.lineJoin='round'
   for(let [name,x,y,v,a] of streets){
    const w=(s>1.9?15:13)*name.length,h=14,tx=X(x),ty=Y(y)
    const rx=(v?h:w)*.5+2,ry=(v?w:h)*.5+1
    if(tx<rx||tx>pageW-rx||ty<ry||ty>pageH-ry||
       tx>pageW-58&&(ty<62||ty>pageH-197)||tx<120&&ty>pageH-47||
       marks.some(m=>Math.abs(m.x-tx)<rx+m.w*.5&&Math.abs(m.y-ty)<ry+m.h*.5))continue
    ctx.save();ctx.translate(tx,ty);ctx.rotate(a||0)
    ctx.fillStyle=name==='砖桥港'?'#e0f5f4':'#fffce8'
    ctx.strokeStyle='rgba(25,45,44,.89)';ctx.lineWidth=2.42
    for(let j=0;j<name.length;j++){
     const d=(j-(name.length-1)*.5)*(s>1.9?15:13)
     ctx.strokeText(name[j],v?0:d,v?d:0);ctx.fillText(name[j],v?0:d,v?d:0)
    }
    ctx.restore()
   }
   ctx.restore()
  }
  // Headings in the walking controls are relative to the campus axis.
  const x0=X(p.x),y0=Y(p.y)
  ctx.save();ctx.translate(x0,y0);ctx.rotate(p.a)
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,34,-2.09,-1.052);ctx.closePath()
  ctx.fillStyle='#0f625967';ctx.fill()
  ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7.5,7.5);ctx.lineTo(0,4);ctx.lineTo(-7.5,7.5);ctx.closePath()
  ctx.lineWidth=3.5;ctx.strokeStyle='#fff9de';ctx.stroke();ctx.fillStyle='#00847c';ctx.fill()
  ctx.restore()
  if(active>=0&&mode==='spots'){
   const [,x,y]=locs[active],mx=X(x),my=Y(y)
   dot(mx,my,8,'#d76129','#fff8e1',2.3)
   label(pad(active+1)+' '+txt(locs[active][0]),mx,my>39?my-24:my+24,active,true)
  }
  el('meter').style.width=(s*20)+'px';el('meter').textContent='约 20 m'
 }
 function local(e){
  const b=map.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]
 }
 function pick(x,y){
  for(let j=marks.length-1;j>=0;j--){
   const m=marks[j]
   if(Math.abs(x-m.x)<m.w*.5+1&&Math.abs(y-m.y)<m.h*.5+1)return m.i
  }
  let near=mapScale<1.4?14:23,best=-1
  for(let i of hits){
   let d=Math.hypot(X(locs[i][1])-x,Y(locs[i][2])-y)
   if(d<near){near=d;best=i}
  }
  return best
 }
 map.onwheel=e=>{
  e.preventDefault();scale(Math.exp(-e.deltaY*.00153),...local(e))
 }
 map.onpointerdown=e=>{
  if(drag)return
  e.preventDefault();map.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,pos:local(e),cx,cy,moved:false}
 }
 map.onpointermove=e=>{
  const [x,y]=local(e)
  if(drag&&drag.id===e.pointerId){
   const dx=x-drag.pos[0],dy=y-drag.pos[1]
   if(Math.hypot(dx,dy)>4)drag.moved=true
   if(!drag.moved)return
   cx=drag.cx-dx/s;cy=drag.cy+dy/s;clampFrame();map.style.cursor='grabbing'
   over=-1;paint();return
  }
  let next=mode==='spots'?pick(x,y):-1
  if(over!==next){over=next;paint()}
  map.style.cursor=over>=0?'pointer':'grab'
 }
 map.onpointerleave=()=>{over=-1;paint()}
 map.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const click=!drag.moved;drag=null;map.style.cursor='grab'
  if(!click)return paint()
  const [x,y]=local(e),i=pick(x,y)
  if(i>=0&&mode==='spots')jump(i)
  else if(mode==='spots')scale(1.74,x,y)
 }
 map.onpointercancel=map.onlostpointercapture=()=>{drag=null}
 new ResizeObserver(paint).observe(map)
 return {show,paint}
}
