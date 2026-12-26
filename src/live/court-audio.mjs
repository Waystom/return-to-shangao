// One-shot court sounds. Generate short mono buffers locally after a gesture.
// A single impact is rendered per call. Flight timing and rebound strength
// belong to the shared simulation, not to a pre-recorded series of bounces.
const rate=32000, tau=2*Math.PI, rnd=(a,b)=>a+(b-a)*Math.random()
const sounds={
 // duration, peak amplitude
 throw:[.22,.074],rim:[.51,.173],board:[.31,.157],net:[.34,.149],
 floor:[.28,.147],start:[.24,.043],end:[.51,.041]
}

function render(ctx,kind){
 const [seconds,peak]=sounds[kind]
 const buffer=ctx.createBuffer(1,Math.ceil(rate*seconds),rate)
 const out=buffer.getChannelData(0)
 // Filtered friction and contact transients. Q sets the bandwidth of the
 // resonating material. Durations are specified independently of frame rate.
 function rub(at,hz,q,volume,attack,decay){
  const w=tau*hz/rate,a=Math.sin(w)/(2*q),b=Math.sqrt(a/(1+a))
  const p=2*Math.cos(w)/(1+a),r=(1-a)/(1+a)
  const first=Math.round(at*rate),end=Math.min(out.length,first+Math.ceil((attack+5*decay)*rate))
  const envelope=Math.exp(-1/(rate*decay)),rise=rate*attack
  let v=0,v1=0,n1=0,n2=0,gain=volume
  for(let i=first;i<end;i++){
   const n=Math.random()*2-1,t=i-first
   const next=b*(n-n2)+p*v-r*v1
   out[i]+=next*(t<rise?t/rise*volume:gain)
   if(t>=rise)gain*=envelope
   n2=n1;n1=n;v1=v;v=next
  }
 }
 // Freely decaying mechanical resonances. The pitch transient is strongest
 // when the ball flattens against a hard surface, then relaxes in ~15 ms.
 function impact(hz,volume,decay,bend=0){
  const envelope=Math.exp(-1/(rate*decay)),settle=Math.exp(-1/(rate*.015)),step=tau*hz/rate
  let phase=0
  for(let i=0;i<out.length&&i<6*decay*rate;i++){
   out[i]+=Math.sin(phase)*volume*Math.min(1,i/(.0012*rate))
   phase+=step*(1+bend);bend*=settle;volume*=envelope
  }
 }
 if(kind==='throw'){
  rub(0,363,.83,.48,.044,.029)
  rub(.022,1170,1.32,.29,.053,.025)
  rub(.072,3660,1.05,.24,.01,.025)
  rub(.083,210,1.8,.34,.004,.011)
 }else if(kind==='net'){
  // Brushed nylon, then loose strands snapping back against one another.
  rub(0,1950,.63,.75,.023,.074)
  rub(.031,4790,.86,.61,.037,.05)
  rub(.065,892,.77,.44,.038,.062)
  for(let i=0;i<27;i++){
   const at=rnd(.009,.237)
   rub(at,rnd(2200,8050),rnd(1.4,5),rnd(.25,1)*(1-at*3),.001,rnd(.002,.009))
  }
 }else if(kind==='start'||kind==='end'){
  // A pea whistle has unstable air flow and a rough, beating upper register.
  rub(0,2720,2.3,.085,.015,.018)
  let flutter=0,phase=0
  for(let i=0;i<out.length;i++){
   const t=i/rate,tail=seconds-t
   const env=Math.min(1,t/.019,tail/.046)
   flutter+=tau*(36+6*Math.sin(57*t))/rate
   phase+=tau*(3010+49*Math.sin(flutter)+rnd(-82,82)-305*(1-env))/rate
   out[i]+=env*(.68+.24*Math.sin(flutter))*(Math.sin(phase)+.26*Math.sin(phase*1.071))
  }
 }else{
  const rim=kind==='rim',board=kind==='board'
  impact(144,rim?.66:1,.051,.33)
  rub(0,678,1.07,.55,.0012,.014)
  rub(.001,2170,1.43,.31,.001,.009)
  if(rim){
   // Welded steel and net hooks. The modes intentionally decay at different rates.
   impact(724,.72,.061)
   impact(1251,.47,.086)
   impact(2209,.37,.042)
   impact(3181,.32,.028)
   rub(.017,3270,2.77,.31,.002,.034)
   rub(.052,2740,2.15,.14,.002,.027)
  }else if(board){
   impact(231,.69,.046)
   impact(474,.43,.039)
   rub(.003,1160,.89,.28,.003,.046)
   rub(.039,428,2.68,.24,.006,.026)
  }else{
   impact(83,.67,.038,.12)
   impact(342,.28,.029,.32)
   rub(.008,216,1.9,.42,.002,.033)
  }
 }
 let high=.001
 for(const n of out)high=Math.max(high,Math.abs(n))
 for(let i=0;i<out.length;i++)out[i]*=peak/high*Math.min(1,(out.length-1-i)/180)
 return buffer
}

export function createCourtAudio(){
 const bank=new Map(),active=new Set()
 let ctx,enabled=false,sleep,warming=false
 const queue=Object.keys(sounds)
 function preload(){
  if(warming||!enabled||!queue.length||!globalThis.requestIdleCallback)return
  warming=true
  requestIdleCallback(()=>{
   warming=false
   if(!enabled)return
   const key=queue.shift()
   if(!bank.has(key))bank.set(key,render(ctx,key))
   preload()
  },{timeout:60})
 }
 function quiet(){
  if(!ctx)return
  const now=ctx.currentTime
  for(const src of active){
   src.gain.setTargetAtTime(0,now,.005)
   src.node.stop(now+.03)
  }
  active.clear()
  clearTimeout(sleep)
  sleep=setTimeout(()=>{
   if(!active.size&&ctx.state==='running')ctx.suspend().catch(()=>{})
  },90)
 }
 function stop(){enabled=false;quiet()}
 function enable(on){
  if(!on){stop();return false}
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Context)return false
  clearTimeout(sleep)
  try{
   if(!ctx||ctx.state==='closed')ctx=new Context({latencyHint:'interactive'})
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   enabled=true
   preload()
  }catch{enabled=false}
  return enabled
 }
 function play(kind,volume=1){
  if(!enabled||globalThis.document?.hidden||!Object.hasOwn(sounds,kind)||
      !Number.isFinite(volume)||volume<=0||active.size>=12)return
  clearTimeout(sleep)
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  if(!bank.has(kind))bank.set(kind,render(ctx,kind))
  const node=ctx.createBufferSource(),amp=ctx.createGain()
  node.buffer=bank.get(kind)
  node.playbackRate.value=rnd(.959,1.041)
  amp.gain.value=Math.min(1,volume)
  node.connect(amp).connect(ctx.destination)
  const src={node,gain:amp.gain}
  active.add(src)
  node.onended=()=>{active.delete(src);amp.disconnect()}
  node.start()
 }
 globalThis.document?.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()})
 return {enable,play,stop}
}
