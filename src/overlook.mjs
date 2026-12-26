// Oblique campus survey using the live scene. Save the walker separately.
// Each preset targets a building group and remains independent of floor heights.
const stations=[
 ['全校',-61,103,8,409,-1.557,1.263,46],
 ['正门和钟楼',-4,-36,8,123,.459,.621,47],
 ['实验楼与教学楼',-75,-2,7,165,-1.252,.897,44],
 ['连廊和实践楼',-76,69,6,99,-1.081,.885,45],
 ['桥与河岸',-126,87,4,147,.424,.863,47],
 ['隔河相望',-139,192,7,161,.112,.868,47],
 ['田径场',20,143,5,187,-1.352,.932,47],
 ['学生公寓',-30,266,5,143,.397,.732,47],
 ['图书馆与多功能楼',39,-13,5,119,-.87,.874,48],
 ['三号楼南院',-72,35,5,69,1.468,.776,43]
]
const clamp=(n,a,b)=>Math.min(b,Math.max(n,a))
const {cos,sin,abs,hypot}=Math
const $=k=>document.getElementById(k)
export function makeOverlook({open,leave,request,step,go,enterLevel,locate,canvas}){
 let v=null,pointer=null,spread=0,lines=true;const touches=new Map(),buttons=[]
 const floors=[],zones=[]
 const details=[['全区',-72,21,160,-1.575,1.346,46],['实验楼',-72,-56,65,-1.525,1.322,43],['一号楼',-78.4,-26,54,0,1.217,43],['三号楼',-78.4,54.75,54,0,1.217,43],['连廊',-64,78,65,-1.625,1.186,47],['二号楼',-78.4,14.25,54,0,1.217,43],['河端',-100.14,53.8,25.17,.21,1.117,41]]
 function refresh(){
  v.lines=lines
  if(zones[2])zones[2].textContent=v.cut===1?'校史馆':'一号楼'
  $('cutTrace').setAttribute('aria-pressed',String(lines))
  $('airStudy').hidden=!v.cut
  $('airSlice').setAttribute('aria-pressed',String(!!v.cut))
  $('airSlice').textContent=v.cut?'合上楼顶':'剖开教学区'
  $('airTip').textContent=v.cut?(lines?'点击通路线到达该处　·　黄线为四栋通道　·　青线为支路　·　X 合上楼顶':'房间布置为估算　·　滚轮放大　·　X 合上楼顶'):'左键环绕　·　右键平移　·　滚轮缩放　·　H 隐藏界面　·　O 回到原位'
  if(v.cut&&lines&&[2,3,5,6].includes(v.zone)){
   $('airTip').textContent='点房间名或通路线走到该处　·　'+(v.cut===1?'一楼单独布置':'教室从长廊数起')+'　·　房间尺寸为估建'
  }
  floors.forEach((b,i)=>b.setAttribute('aria-pressed',String(v.cut===i+1)))
  zones.forEach((b,i)=>b.setAttribute('aria-pressed',String(v.zone===i)))
  request()
 }
 function part(n=1,j=0,adjust=true){
  if(!v)return
  if(adjust){
   const [label,x,y,r,a,t,f]=details[j]
   Object.assign(v,{x,y,r,a,t,f,zone:j})
   if([2,3,5].includes(j)){
    if(innerWidth/innerHeight<1.085){
     v.a=-Math.PI*.5;v.r=clamp(92+8040/innerHeight,98,113);v.f=51;v.t=1.48;v.x=-72.54
    }else{
     v.r=clamp(90.6*innerHeight/innerWidth,42.1,92)
    }
   }else if(j===6){
    if(innerWidth<innerHeight){
     v.a=0;v.t=1.371;v.y=51;v.r=29.3*innerHeight/innerWidth
    }
   }else if(innerWidth/innerHeight<1.45){
    v.a=0;v.r=j===0?219:Math.max(81,62*innerHeight/innerWidth)
    v.t=1.516;v.f=60
   }
  }
  v.cut=n;v.z=(n-1)*3.8+.64
  refresh()
 }
 function cut(){
  if(v.cut){pick(v.previous??2);return}
  let old=v.i;pick(2);v.previous=old;part(1)
 }
 function pick(i){
  const [name,x,y,z,r,a,t,f]=stations[i]
  v={name,x,y,z,r,a,t,f,i,match:true}
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  $('airIndex').value=String(i)
  if(!i&&innerWidth/innerHeight<1.1){
   v.a=0;v.r=clamp(442*1.04*innerHeight/innerWidth,515,582);v.f=66
  }
  refresh()
 }
 function changeZoom(k){
  v.r=clamp(v.r*k,v.cut?14:48,607);v.t=Math.max(v.t,Math.asin(Math.min(.685,32/v.r)))
  request()
 }
 function move(x,y){
  const fac=v.r/Math.max(innerHeight,1)*.915
  v.x=clamp(v.x-fac*(cos(v.a)*x-sin(v.a)*y),-189,68)
  v.y=clamp(v.y+fac*(sin(v.a)*x+cos(v.a)*y),-76,295)
  request()
 }
 function orbit(x,y){
  v.a-=x*.00543;v.t=clamp(v.t+y*.00413,Math.max(.323,Math.asin(Math.min(.631,32/v.r))),1.562)
  request()
 }
 function wheel(e){if(!v)return;e.preventDefault();changeZoom(Math.exp(e.deltaY*(e.deltaMode===0?.0011:.036)))}
 function press(e){
  if(!v)return
  e.preventDefault();canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,[e.clientX,e.clientY])
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,pan:e.button!==0||e.shiftKey}
  if(touches.size===2){
   const [[a,b],[c,d]]=touches.values()
   spread=hypot(a-c,b-d)
  }
 }
 function shift(e){
  if(!v||!pointer||!touches.has(e.pointerId))return
  touches.set(e.pointerId,[e.clientX,e.clientY])
  if(touches.size>1){pointer.moved=30;
   const [[a,b],[c,d]]=touches.values(),k=hypot(a-c,b-d)
   if(k>4&&spread>4)changeZoom(spread/k)
   spread=k;return
  }
  if(e.pointerId!==pointer.id)return
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
  pointer.moved+=Math.abs(dx)+Math.abs(dy)
  if(pointer.pan)move(dx,dy);else orbit(dx,dy)
  pointer.x=e.clientX;pointer.y=e.clientY
 }
 function up(e){
  if(v?.cut&&v.lines&&pointer&&pointer.id===e.pointerId&&!pointer.pan&&pointer.moved<4&&e.type==='pointerup'){
   const spot=locate(e.clientX,e.clientY,v.cut)
   if(spot){const n=v.cut;hide();enterLevel(n-1,0,spot);return}
  }
  touches.delete(e.pointerId)
  const pt=touches.entries().next().value
  pointer=pt?{id:pt[0],x:pt[1][0],y:pt[1][1],pan:false,moved:50}:null
 }
 function hide(){
  const old=v
  if(!old)return
  pointer=null;touches.clear();v=null
  $('overlook').hidden=true
  leave()
 }
 function toggle(){
  if(v)return hide()
  if(!open())return
  $('overlook').hidden=false
  pick(0)
 }
 function key(e){
  if(!v)return
  if(e.target===$('airIndex')&&e.code!=='Escape')return
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code.startsWith('Arrow'))e.preventDefault()
  switch(e.code){
   case 'KeyO':case 'Escape':if(!e.repeat)hide();break
   case 'KeyM':if(!e.repeat){hide();go()}break
   case 'KeyT':if(!e.repeat)step();break
   case 'KeyH':if(!e.repeat)$('overlook').hidden=!$('overlook').hidden;break
   case 'KeyX':if(!e.repeat)cut();break
   case 'KeyW':move(0,18);break
   case 'KeyS':move(0,-18);break
   case 'KeyA':move(18,0);break
   case 'KeyD':move(-18,0);break
   case 'ArrowLeft':orbit(13,0);break
   case 'ArrowRight':orbit(-13,0);break
   case 'ArrowUp':orbit(0,-10);break
   case 'ArrowDown':orbit(0,10);break
   case 'Minus':case 'NumpadSubtract':changeZoom(1.12);break
   case 'Equal':case 'NumpadAdd':changeZoom(.89);break
   default:if(v.cut&&/^Digit[1-5]$/.test(e.code))part(+e.code.slice(5),v.zone,false);else if(/^Digit\d$/.test(e.code))pick(+e.code.slice(5))
  }
 }
 for(const [i,[name]] of stations.entries()){
  const b=document.createElement('button')
  b.textContent=name;b.onclick=()=>pick(i);b.title=name+' · '+i
  $('airStops').append(b);buttons.push(b)
  const sel=new Option(name,String(i))
  $('airIndex').add(sel)
 }
 for(let i=1;i<=5;i++){
  let b=document.createElement('button');b.textContent=i+' 层';b.onclick=()=>part(i,v.zone,false);floors.push(b);$('cutFloors').append(b)
 }
 for(let i=0;i<details.length;i++){
  let b=document.createElement('button');b.style.order=[0,1,2,4,6,3,5][i];b.textContent=details[i][0];b.title=i===6?'放大三号楼靠河的一端':details[i][0];b.onclick=()=>part(v.cut,i);zones.push(b);$('cutStops').append(b)
 }
 $('airSlice').onclick=cut
 $('cutTrace').onclick=()=>{lines=!lines;refresh()}
 $('airEnter').onclick=()=>{const {cut,zone}=v;hide();enterLevel(cut-1,zone)}
 $('airIndex').onchange=e=>{pick(+e.target.value);e.target.blur()}
 $('aerial').onclick=$('fromMap').onclick=toggle
 $('airTime').onclick=step;$('airExit').onclick=hide;$('airReset').onclick=()=>v.cut?part(v.cut,v.zone):pick(v.i)
 $('airPlus').onclick=()=>changeZoom(.77);$('airMinus').onclick=()=>changeZoom(1.333)
 $('airTurn').onclick=()=>orbit(-83,0)
 canvas.oncontextmenu=e=>{if(v)e.preventDefault()}
 return {toggle,key,press,shift,up,wheel,pick,part,hide,view:()=>v}
}
