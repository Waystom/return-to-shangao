// Procedural Foley plus optional, locally hosted ambient loops.
import {fieldSounds} from './field-sounds.mjs'
import {rainAmount} from './weather.mjs'
import {roomAt} from '../../shared/fixtures.mjs'
const {abs,hypot,min,max,cos,sin,random}=Math
const rand=(a,b)=>a+(b-a)*random()
const unit=x=>max(0,min(1,x))
const proximity=(distance,reach)=>unit(1-max(distance,0)/reach)**2

// Geometric bounds from the 119 school grounds. The open galleries get some
// reflections, but unlike the enclosed rooms still let weather through.
function surroundings({x,y,z,u,zone,yaw=0,place='',bike},fixtures){
 const street=zone==='street'
 const id=street?'':roomAt(x,y,u)
 const garden=!street&&!u&&x>34&&x<45.3&&y> -2.36&&y<15.09
 const wing=x> -108.5&&x< -45&&y> -70&&y<62.55
 const building=!street&&!garden&&(id||
   /寝室|办公室|卫生间|楼梯|馆内|报告厅|上层球场|门厅|音乐教室|阅读区|阅览区|天文台 · /.test(place)||
   /^(图书馆|多功能楼|行政楼|学生食堂|实验楼|创新实验室|生物活动教室|综合实践楼)/.test(place)||
   wing&&x< -51.5&&(y> -66&&y< -57||u>0&&(y> -29.1&&y< -20.1||y>12&&y<20.9||y>50.6)))
 const roof=!street&&(wing&&(x> -51.5||y< -57||y>47.5||y>8&&y<21||y> -33&&y< -20)||
   /连廊|东廊|石窗|看台 · 南端/.test(place))
 const cover=building?1:roof?.53:0
 // Modelled oval with 84.4 m straights and 36.5 m inner radius.
 const dy=abs(y-141.17),radius=hypot(x-32.42,max(0,dy-42.2))
 const grass=!street&&radius<36.5&&dy<54
 const track=!street&&(radius<47.4||x> -18.7&&x<80&&y>81.8&&y<206||
   x>43.7&&x<79.1&&y>232.7&&y<297||place==='篮球场')
 const floor=grass?'grass':track?'rubber':garden&&y<7.68||place.includes('上层球场')?'wood':
   cover?'tile':street||/大道|停车场|路$/.test(place)?'asphalt':'stone'
 const river=proximity(abs(x+129.7)-8.8,17)*(y> -146&&y<331)
 const pond=proximity(hypot(max(0,abs(x)-6.04),max(0,abs(y+33.26)-17.1)),10)
 const jets=proximity(hypot(x,y+18.38),15)
 const water=street?river:max(river,pond*.5,jets,garden?.52:0)*proximity(z-1,12)
 const trees=/林荫|公园|小花园|河边|明伦园|内庭|内院|西岸/.test(place)?1:
   street?.18:max(river*.9,pond*.72,radius<33?.16:.51)
 const bank=river>=max(pond,jets)
 const dx=bank?-129.7-x:garden?40.2-x:-x,waterY=bank?0:garden?5.9-y:-33.26-y
 const pan=.79*(dx*cos(yaw)-waterY*sin(yaw))/max(hypot(dx,waterY),1.5)
 return {cover,floor,water,trees,pan,roll:bike?.speed||0,fan:!!(id&&fixtures?.[id+':fan'])}
}

function conditions(weather){
 const w=weather?.data??weather
 const c=w?.code??0
 const rain=rainAmount(c)
 const now=weather?.time?.()??Date.now()
 const minutes=t=>(t+28800000)/60000%1440
 const phase=weather?.mode??-1
 const light=phase<0?minutes(now)>(w?.sunrise?minutes(w.sunrise):360)-12&&
   minutes(now)<(w?.sunset?minutes(w.sunset):1080)+10:phase!==2
 return {rain,wind:unit((w?.wind??7)/28),birds:light&&rain<.4}
}

// A small set of continuously filtered noise bands. One buffer is read at
// different offsets and rates so even a long walk has no short, repeated cue.
function soundscape(ctx){
 const now=()=>ctx.currentTime
 const master=ctx.createGain()
 master.gain.value=0
 master.connect(ctx.destination)
 const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*4.73),ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=rand(-1,1)
 const panTo=(node,x)=>{
  if(!ctx.createStereoPanner){node.connect(master);return}
  const side=ctx.createStereoPanner()
  node.connect(side).connect(master)
  side.pan.value=x
 }
 const colored=(hz,q,pan)=>{
  const input=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
  input.buffer=noise
  filter.type='bandpass'
  filter.frequency.value=hz
  filter.Q.value=q
  amp.gain.value=0
  input.connect(filter).connect(amp)
  panTo(amp,pan)
  return {input,amp:amp.gain,freq:filter.frequency}
 }
 const bed=(hz,q,side,rate)=>{
  const {input,amp,freq}=colored(hz,q,side)
  input.loop=true
  input.playbackRate.value=rate
  input.start(0,random()*noise.duration)
  return (t,target,lag=.35,h)=>{
   amp.setTargetAtTime(target,t,lag)
   if(h)freq.setTargetAtTime(h,t,lag)
  }
 }
 const air=bed(225,.72,.04,.773)
 const leaves=bed(1100,.81,-.44,.941)
 const rainWash=bed(965,.6,.32,.813)
 const rainTop=bed(3850,.81,-.32,.979)
 const current=bed(1440,.97,.1,.857)
 const motor=bed(142,3,.05,.719)
 const fanAir=bed(432,.92,-.21,.912)

 // Short-lived sounds end on the audio clock, independently of the frame rate.
 // Stop queued sounds on pause so a door latch cannot replay on returning.
 const active=new Set()
 function emit(src,t,len,offset=0){
  active.add(src)
  src.onended=()=>active.delete(src)
  src.start(t,offset)
  src.stop(t+len+.005)
 }
 function pulse(t,hz,q,len,level,pan=0,attack=.003,end=hz){
  if(level<.0001||active.size>=48)return
  const {input,amp,freq}=colored(hz,q,pan)
  amp.setValueAtTime(0,t)
  amp.linearRampToValueAtTime(level,t+attack)
  amp.exponentialRampToValueAtTime(level*.008,t+len*.91)
  amp.linearRampToValueAtTime(0,t+len)
  if(end!==hz){
   freq.setValueAtTime(hz,t)
   freq.exponentialRampToValueAtTime(end,t+len*.6)
  }
  emit(input,t,len,random()*(noise.duration-len-.01))
 }
 function bird(t,level){
  // Irregular, very short whistle glides above diffuse rustling.
  const side=rand(-.89,.89),base=rand(2850,4100),count=1+Math.floor(random()*3)
  for(let i=0;i<count;i++){
   const o=ctx.createOscillator(),gain=ctx.createGain()
   o.connect(gain)
   panTo(gain,side)
   const d=rand(.064,.143),f=base*rand(.91,1.05)
   o.frequency.setValueAtTime(f*rand(.61,.94),t)
   o.frequency.exponentialRampToValueAtTime(f,t+d*rand(.29,.64))
   o.frequency.exponentialRampToValueAtTime(f*rand(.59,.88),t+d)
   gain.gain.setValueAtTime(0,t)
   gain.gain.linearRampToValueAtTime(level*rand(.64,1),t+d*.24)
   gain.gain.linearRampToValueAtTime(0,t+d)
   emit(o,t,d)
   pulse(t,f,5,d,level*2.1,side,.012)
   t+=d+rand(.026,.103)
  }
 }

 const sounds=fieldSounds(ctx,master,emit)
 let nextBird=rand(3,8),nextWater=0,nextRain=0,nextGust=0,gust=.6
 function environment(area,w){
  const t=now(),{wind,rain,birds}=w,{cover,water,trees,fan}=area
  if(t>=nextGust){gust=rand(.35,1.05);nextGust=t+rand(1,4.3)}
  sounds.area(t,area,w,gust)
  const breeze=gust*(.22+wind*.84),open=1-.87*cover
  air(t,.019+open*(.041+.092*breeze),.58,176+124*breeze)
  leaves(t,open*trees*(.011+.039*breeze),.68,817+761*breeze)
  rainWash(t,rain*(1-.44*cover)*.103,.28,1080-710*cover)
  rainTop(t,rain*open*.041,.33)
  current(t,water*open*rand(.037,.061),.28,rand(925,1480))
  motor(t,fan?.193:0,fan?.47:.78,fan?132:81)
  fanAir(t,fan?.087+.009*sin(t*24.3):0,fan?.42:.74,fan?470:206)
  if(rain&&t>nextRain){
   pulse(t,rand(1400,4350),rand(2,6),rand(.051,.16),rand(.024,.085)*open,rand(-.87,.87))
   nextRain=t+rand(.025,.201)/rain
  }
  if(water>.04&&t>nextWater){
   const side=rand(-.71,.71)
   pulse(t,rand(610,1720),2.4,.56,.18*open*water,side,.086,2110)
   pulse(t+.084,2050,5.3,.17,.124*open*water,side,.012,rand(2940,4310))
   nextWater=t+rand(.2,1.47)
  }
  if(t>nextBird){
   if(birds&&!cover&&trees>.24){
    bird(t,.012*trees)
    nextBird=t+rand(5,17)/trees
   }else nextBird=t+rand(1.1,3)
  }
 }
 function step(area,rain,side,strength,delay=0){
  const t=now()+.003+delay,{floor,cover}=area
  const turf=floor==='grass',soft=turf||floor==='rubber',wood=floor==='wood'
  const impact=rand(1.13,1.48)*strength
  const h=(wood?205:soft?106:140)*rand(.86,1.11)
  pulse(t,h,wood?3.9:1.09,wood?.29:.182,(soft?.65:wood?1.42:1)*impact,side,.006,h*.68)
  // Heel contact, then the sole scuffs forward. Hard corridors give a short return.
  const grit=turf?2460:soft?827:floor==='asphalt'?1810:wood?966:2350
  pulse(t+.005,grit*rand(.86,1.12),1.32,soft?.136:.081,(turf?.117:soft?.101:.148)*impact,side,soft?.017:.002)
  pulse(t+rand(.036,.063),grit*.67,.82,turf?.272:.132,(turf?.113:.085)*impact,side,.016)
  if(cover)pulse(t+.066,524,1,.317,.12*impact*cover,-side,.009)
  if(rain&&!cover)pulse(t+.026,3800,1.48,.231,.12*rain*impact,-side,.03,1550)
 }
 function event(f,value,here){
  if(!f||!here||here.zone==='street'||abs(here.z-f.z)>2.8)return
  const x=f.x-here.x,y=f.y-here.y,d=hypot(x,y),door=f.kind==='door'
  const a=1.57*proximity(d-1,door?11:6)
  if(!a)return
  const yaw=here.yaw??0,side=.76*(x*cos(yaw)-y*sin(yaw))/max(1,d)
  const t=now()+.003
  if(door){
   // In the shared fixture state true means the door is CLOSED. Travel takes 465 ms.
   const latch=value?t+.439:t
   pulse(latch,2130,2.97,.12,.316*a,side)
   pulse(latch+.029,890,2.3,.111,.342*a,side)
   pulse(latch+.011,166,1.61,.41,(value?1.56:.84)*a,side,.005,98)
   pulse(t+.047,value?524:303,10,.437,.289*a,side,.107,value?326:591)
  }else if(f.kind==='seat'){
   pulse(t,910,1.46,.32,.182*a,side,.041,511)
   pulse(t+.095,230,2.2,.23,.583*a,side)
  }else{
   pulse(t,1670,1.51,.061,.21*a,side)
   pulse(t+.021,758,1.1,.082,.147*a,side)
  }
 }
 function cue(id,pan=0,band=0){
  const t=now()+.003
  if(id==='step'||id==='lure'){
   const pace=rand(.24,.29),v=(id==='lure'?.57:[1.4,1,.71][band]||1)
   for(let i=0;i<3;i++)step({floor:'tile',cover:.91},0,pan+(i%2?.08:-.08),v*(1-i*.083),i*pace)
  }else if(id==='kick'){
   const gain=.67/(1+band*.12)
   pulse(t,960,1.01,.036,gain*.58,pan,.001,470)
   pulse(t+.002,281,2.9,.111,gain,pan,.002,122)
   pulse(t+.009,139,4.1,.194,gain*.91,pan,.008,68)
  }else if(id==='post'){
   pulse(t,2870,4.4,.054,.17,pan,.001,1410)
   pulse(t+.002,574,28,.345,.275,pan,.003,502)
  }else if(id==='racket'){
   const strong=band===2?1.3:band===1?.94:.65
   pulse(t,2350,1.2,.064,.217*strong,pan,.001,1716)
   pulse(t+.004,810,3.65,.084,.277*strong,pan,.002,482)
   pulse(t+.021,3360,3.1,.083,.092*strong,pan)
  }else if(id==='ring'){
   const gain=.49/(1+Math.max(0,band)*.108)
   if(!sounds.hit(id,gain,pan))pulse(t,3000,18,.245,gain,pan,.002)
  }else if(id==='palm'){
   if(!sounds.hit('palm',.522,pan,1))pulse(t,1263,1.3,.151,.239,pan)
   pulse(t+.025,364,1.32,.17,.331,pan)
  }else if(id==='clap'){
   if(sounds.hit('palm',.238,pan,rand(.84,1.02)))return
   pulse(t,1240,1.28,.136,.162,pan)
   pulse(t+.012,461,2.03,.071,.204,pan)
   pulse(t+.046,2600,1.28,.119,.071,-pan)
  }else if(id==='tag'){
   pulse(t,870,1.6,.096,.334,pan)
   pulse(t+.036,251,2.2,.24,.62,pan,.005,152)
   pulse(t+.086,1570,2.23,.21,.123,-pan)
  }else if(id==='bell'){
   if(!sounds.hit('bell',.086))pulse(t,1960,9,.48,.29,0,.005)
  }else if(id==='fold'){
   if(!sounds.hit(id,.355,pan,rand(.932,1.097)))pulse(t,2570,.71,.32,.235,pan,.035,1530)
  }
 }
 function mute(off){
  const t=now()
  if(off)for(const src of active)src.stop(t+.072)
  master.gain.cancelScheduledValues(t)
  master.gain.setTargetAtTime(off?0:.8,t,off?.012:.105)
 }
 return {step,event,environment,mute,cue,load:sounds.load}
}

export function createAmbient(){
 let ctx,audio,sleep,enabled=false,playing=false,paused=true
 let previous=null,area,weatherState,updateAt=0,side=.125,remaining=.2,lastStep= -1
 function visibility(force=false){
  const play=!!(enabled&&!paused&&!globalThis.document?.hidden)
  if(!audio||!force&&play===playing)return
  playing=play
  previous=null
  remaining=.2
  updateAt=0
  clearTimeout(sleep)
  if(play&&ctx.state!=='running')ctx.resume().catch(()=>{})
  audio.mute(!play)
  if(!play)sleep=setTimeout(()=>{
   if(!playing&&ctx?.state==='running')ctx.suspend().catch(()=>{})
  },170)
 }
 function enable(on){
  if(on){
   const Context=globalThis.AudioContext||globalThis.webkitAudioContext
   if(!Context)return false
   try{
    if(!ctx||ctx.state==='closed'){
     ctx=new Context({latencyHint:'interactive'})
     audio=soundscape(ctx)
     globalThis.document?.addEventListener('visibilitychange',visibility)
    }
    // Unlock from the gesture even if the settings screen is paused.
    if((paused||globalThis.document?.hidden)&&ctx.state!=='running')ctx.resume().catch(()=>{})
   }catch{
    ctx?.close().catch(()=>{})
    ctx=audio=null
    enabled=playing=false
    return false
   }
  }
  enabled=!!on
  visibility(enabled)
  return enabled
 }
 function tick(dt,p,weather,off,fixtures){
  paused=!!off||!p
  visibility()
  if(!playing||ctx.state!=='running')return
  const t=ctx.currentTime
  if(t>=updateAt){
   area=surroundings(p,fixtures)
   weatherState=conditions(weather)
   audio.environment(area,weatherState)
   updateAt=t+.094
  }
  const prev=previous
  previous=p
  if(!prev||p.bike||prev.bike||p.zone!==prev.zone||prev.action==='sit'||p.action==='sit'||p.action==='jump'){
   remaining=.19
   return
  }
  const d=hypot(p.x-prev.x,p.y-prev.y)
  if(d>1.6||abs(p.z-prev.z)>1.1){remaining=.2;return}
  const land=prev.action==='jump'
  if(!land&&d<.001){
   if(t-lastStep>.71)remaining=.18
   return
  }
  remaining-=d
  if(!land&&(remaining>0||t-lastStep<.226))return
  const run=p.action==='run'||d>max(.25,4.4*dt),crouch=p.action==='crouch'
  side=-side
  audio.step(area,weatherState.rain,side,land?1.53:crouch?.44:run?1.26:1)
  remaining=(crouch?.85:run?1.83:1.13)*rand(.96,1.046)
  lastStep=t
 }
 function event(f,value,here){
  if(playing&&ctx.state==='running')audio.event(f,value,here)
 }
 function cue(...a){if(playing&&ctx.state==='running')audio.cue(...a)}
 function warm(id){if(enabled&&audio&&!globalThis.document?.hidden)audio.load(id)}
 return {enable,tick,event,cue,warm}
}
