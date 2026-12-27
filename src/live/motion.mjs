import {netBetween} from '../../shared/football.mjs'
import {storyVicinity} from './story-near.mjs'
import {NET} from '../../shared/shuttle.mjs'
import {T} from '../vendor/district117.mjs'
import {byId,fixtures,roomAt} from '../../shared/fixtures.mjs'
import {distance,goods,store} from './session.mjs'
import {roomLabel} from './seats.mjs'
import {meetingSpots,nearby,vacancy} from './meeting-spots.mjs'
import {createAmbient} from './ambient.mjs'
import {createActors} from './actors.mjs'
import {createWeather,weatherText} from './weather.mjs'

const {min,max,cos,sin,hypot,abs,PI}=Math

export function createMotion(api,s,ui){
 const ambient=createAmbient(),stories=storyVicinity(s,api)
 let arriving=null
 let lastRender=-1,sound=false
 let weather,actors,clock=0,dt=0,start=-10,waved=-10,last=-1,frame=null,prev,here,away,chair,before,third=store.get('third',true)
 let playerAction='idle',motion=0,leap=0,crouch=false,short=0,hidden=true,corner=-1,selectAt=0,loaded=false
 let lastSent='',mostRecent=-1,holding=false,pendingSeat=null
 const getPose=()=>{
  if(s.rideActors?.has(s.id))return s.rideActors.get(s.id)
  const p=api.pose()
  p.action=chair?'sit':leap>.001?'jump':crouch?'crouch':clock-waved<2.3?'wave':clock-motion<.125?playerAction:'idle'
  const room=p.zone==='campus'&&roomAt(p.x,p.y,p.u)
  if(room)p.place=roomLabel(room)+(chair?' · '+chair.label:'')
  if(chair)p.yaw=chair.yaw
  if(leap>0)p.z+=leap
  return p
 }
 const playerTarget=()=>[...s.players.values()].filter(w=>w.id!==s.id&&!w.away&&!s.blocked(w.id))
 function lineUp(rank){
  const p=api.pose()
  if(p.zone!=='campus'||!s.ready)return
  const spots=meetingSpots(p,api.landingFloor,api.rooms()?.boom)
  const free=vacancy(p,spots,rank,playerTarget().map(w=>w.pose))
  if(free&&free!==spots[0])api.shiftAt(free)
  const now=performance.now()
  arriving={p,spots,at:api.pose(),after:now+140,until:now+1750}
 }
 function settle(){
  const t=performance.now(),a=arriving
  if(t<a.after)return
  const p=api.pose()
  if(t>a.until||chair||crouch||leap||ui.on()||api.busy()||ui.court.playing||a.at.zone!==p.zone||
     a.at.x!==p.x||a.at.y!==p.y||a.at.u!==p.u||a.at.yaw!==p.yaw||a.at.pitch!==p.pitch){
   arriving=null;return
  }
  // Two simultaneous arrivals through a plain URL can still choose one
  // mark before the first pose packets arrive. Keep the lower id still.
  a.after=t+180
  const peers=playerTarget()
  if(!peers.some(w=>w.id<s.id&&nearby(p,w.pose,.19)))return
  const free=vacancy(a.p,a.spots,0,peers.map(w=>w.pose))
  if(free&&api.shiftAt(free)){
   a.at=api.pose();sendLocation(true)
  }
 }
 function sendLocation(force=false,record=false){
  if(!loaded||!s.ready||ui.hunt?.inGame||!force&&(clock-mostRecent<.097))return
  const pose=getPose()
  if(record&&chair)pose.yaw=api.pose().yaw
  const val=[...['x','y','z','yaw','pitch','u'].map(k=>pose[k].toFixed(3)),pose.action,pose.zone].join(',')
  if(!force&&lastSent===val&&clock-mostRecent<6)return
  if(s.send({t:'move',pose})){lastSent=val;mostRecent=clock}
 }
 function near(){
  const p=getPose(),list=[]
  const room=roomAt(p.x,p.y,p.u)
  const rate=(f,h)=>{
   const d=distance(p,f),projection=(sin(p.yaw)*(f.x-p.x)+cos(p.yaw)*(f.y-p.y))/Math.max(.02,d)
   const ax=T.MathUtils.clamp((p.z+h-p.z-1.55)/Math.max(d,.2),-2.5,1)
   return d*.34+(1-projection)*1.48+Math.abs(p.pitch-Math.atan(ax))*.93
  }
  ui.mail?.nearby(p,list)
  ui.pitch?.nearby(p,list)
  if(p.zone==='campus'&&p.u===0&&Math.abs(p.x-NET.x)<7.4&&abs(p.y-NET.y)<6.9){
   const d=abs(p.y-NET.y)
   list.push({t:'bird',id:'net',label:'打羽毛球',d,score:1.44+d*.107+(cos(p.yaw)*(NET.y-p.y)<-1?.4:0)})
  }
  const hoop=ui.court?.near(p)
  if(hoop)list.push(hoop)
  if(chair)list.push({id:chair.id,t:'stand',label:'起身 · '+chair.label,d:0,score:-10})
  if(p.zone==='campus')for(const f of fixtures){
   if(p.u!==f.u||abs(f.x-p.x)>3.2||abs(f.y-p.y)>3.2||abs(f.z-p.z)>1.6)continue
   const d=hypot(f.x-p.x,f.y-p.y)
   if(d>3.19||f.kind!=='door'&&room!==f.room)continue
   const value=s.fixtures[f.id]
   if(f.kind==='seat'&&(chair||value))continue
   const label=f.kind==='seat'?'坐下 · '+f.label:(!!value===(f.kind!=='fan')?'打开':'关闭')+f.label
   const h=f.kind==='seat'?.66:f.kind==='door'?1.1:1.33
   const score=rate(f,h)+(f.kind==='seat'?.22:0)
   list.push({t:'use',label,d,id:f.id,on:!value,score,kind:f.kind})
  }
  for(const a of s.drops.values()){
   const d=distance(p,a.pose)
   if(d<3.18&&abs(a.pose.z-p.z)<1.6)list.push({t:'pickup',id:a.id,d,label:'拾取'+goods[a.item][0],score:rate(a.pose,.26)-.72})
  }
  for(const a of stories.update(p)){
   const n=a.entries.length
   list.push({t:'read',id:a.id,d:a.d,stories:a.entries.map(e=>e.id),
    label:n===1?'阅读 · '+a.entries[0].title:'这里有 '+n+' 篇故事',score:rate(a.pose,1.14)+.62})
  }
  for(const a of playerTarget()){
   const d=distance(p,a.pose)
   if(d<4&&abs(a.pose.z-p.z)<1.6)list.push({t:'peer',id:a.id,d,label:'同学 · '+a.name,score:rate(a.pose,1.31)+.42})
  }
  list.sort((a,b)=>a.score-b.score)
  return list
 }
 function interact(a){
  if(!a){ui.open('near');return}
  if(a.t==='pitch')return ui.pitch.join()
  if(a.t==='bird')return ui.bird()
  if(a.t==='hoops'){ui.open('hoops',a.id);return}
  if(a.t==='stand')return stand()
  if(a.t==='letter')return ui.mail.read(a.id)
  if(a.t==='read'&&a.stories?.length>1)return ui.atSpot(a.stories)
  if(a.t==='read'||a.t==='peer'){ui.open(a.t,a.id);return}
  if(a.t==='pickup'){sendLocation(true);s.send({t:'pickup',id:a.id});return}
  if(a.t==='use'){
   api.stop();sendLocation(true)
   if(a.kind==='seat')pendingSeat=a.id
   s.send({t:'use',id:a.id,on:a.on})
  }
 }
 function stand(silent=false){
  if(!chair)return
  const f=chair
  chair=null
  if(s.ready&&s.fixtures[f.id]===s.id)s.send({t:'use',id:f.id,on:false})
  if(before){api.go(before);before=null}
  playerAction='idle';leap=0;start=-10;selectAt=0;corner=-1
  if(!silent)ui.notice('已离开座位')
 }
 function event(m){
  stories.change(m)
  if(['welcome','account','story','delete'].includes(m.t))selectAt=0
  if(m.t==='welcome'){
   if(chair)stand(true)
   if(!m.reconnect)lastSent=''
   pendingSeat=null
   if(weather){
    weather.set(m.weather)
    api.rooms().reset(ui.hunt?.inGame?{}:m.fixtures)
    if(m.reconnect)sendLocation(true)
   }
   last=-1
  }
  if(m.t==='weather')weather?.set(m.weather)
  if(m.t==='offline'){stand(true);pendingSeat=null}
  if(m.t==='chat'&&!s.blocked(m.id))actors?.subtitle(m.id,m.text)
  if(m.t==='error'&&m.request==='use')pendingSeat=null
  if(m.t==='fixture'){
   if(ui.hunt?.inGame)return
   if(loaded)ambient.event(byId.get(m.id),m.value,api.reading()||getPose())
   api.rooms()?.set(m.id,m.value);selectAt=0
   if(m.value===s.id){
    const f=byId.get(m.id)
    if(pendingSeat!==m.id||distance(f,getPose())>3.7){
     s.send({t:'use',id:f.id,on:false});return
    }
    pendingSeat=null
    before=getPose();chair=f;leap=0;crouch=false;start=-10;waved=-10
    api.go({...f,zone:'campus',pitch:-.024},true)
    ui.close();ui.notice(matchMedia('(pointer:coarse)').matches?'已入座 · 点起身或拖动摇杆离开':'已入座 · 按 Q 或移动起身');sendLocation(true)
   }else if(m.id===chair?.id&&!m.value)stand(true)
   api.invalidate()
  }
 }
 function face(){
  third=!third;store.set('third',third);corner=-1
  ui.notice(third?'第三人称 · V 切回第一人称':'第一人称 · V 查看自己')
  api.invalidate();ui.pov(third)
 }
 function action(t){
  if(t==='jump'){
   if(chair)return stand()
   if(clock-start>.61){start=clock;crouch=false}
  }
  if(t==='crouch'){if(chair)stand(true);crouch=!crouch}
  if(t==='wave'){
   if(chair)stand(true)
   waved=clock;crouch=false;ui.notice('向附近的同学挥手')
  }
  if(t==='use')interact(near()[0])
  if(t==='view')face()
  api.invalidate()
 }
 function setup(gl){
  if(loaded)return
  actors=createActors(gl.scene,gl.cam,s)
  ui.hunt.setup(gl.scene)
  ui.pitch.setup(gl.scene)
  ui.court.setup(gl.scene)
  ui.life.setup(gl.scene)
  weather=createWeather(gl)
  api.rooms()?.reset(s.fixtures)
  weather.set(s.weather);ui.pov(third);loaded=true
 }
 function tick(interval,off,frameStamp){
  if(!loaded)return false
  clock+=interval;dt=interval;hidden=off
  if(arriving){if(off||!s.ready)arriving=null;else settle()}
  let active=weather.tick(dt,off,api.day())
  if(ui.signs.tick())active=true
  if(!ui.hunt.inGame)ui.life.tick(api.day(),off)
  const reading=api.reading()
  if(ui.stroll.tick(dt,off||reading||api.photographing()))active=true
  if(ui.pitch.tick(dt,off||reading||api.photographing()))active=true
  ambient.tick(dt,off?null:reading||getPose(),weather,off||api.busy(),s.fixtures)
  if(reading){
   ui.court.hide();actors.hide()
   const inside=api.rooms()?.update(dt,reading,api.day(),false)
   sendLocation()
   return !!inside||active
  }
  if(off){ui.court.hide();actors.hide();api.rooms()?.update(dt,here||getPose(),api.day(),true);return active}
  const t=clock-start,was=leap
  leap=t<.58?max(0,7.4*t*(.58-t)):0
  if(was||leap)active=true
  const height=crouch?.46:chair?.422:0
  short=lerp(short,height,min(dt*18,1))
  if(abs(short-height)>.002)active=true
  here=getPose()
  if(prev&&dt>.0001){
   const speed=hypot(here.x-prev.x,here.y-prev.y)/dt
   if(speed>.065&&speed<26){
    playerAction=speed>4.34?'run':'walk'
    motion=clock
   }
  }
  prev=here
  if(api.rooms().update(dt,here,api.day(),false))active=true
  if(ui.hunt.inGame){
   ui.hunt.tick(here,frameStamp);ui.court.hide()
   return ui.hunt.active?clock-lastRender>=.016:active
  }
  sendLocation()
  if(clock>selectAt){
   selectAt=clock+.15
   ui.target(near(),chair)
  }
  if(clock-last>=1||last<0){
   last=clock;ui.status(weather)
  }
  const moving=ui.court.tick()||active||clock-motion<.22||clock-waved<2.45
  if(!moving&&!third&&s.players.size<=1&&!s.drops.size&&!s.me?.held&&!s.mailbox?.inbox.some(m=>!m.opened&&distance(here,m.pose)<=13))return false
  const cap=ui.on()||api.busy()?9:moving?60:s.players.size>1?30:18
  return clock-lastRender>=1/cap-.002
 }
 function render(cam){
  if(!loaded||hidden)return
  const p=getPose()
  const delta=__LOCAL_TEST__&&globalThis.__qa?.freezeActors?0:lastRender<0?dt:min(.16,clock-lastRender)
  lastRender=clock
  let show=false
  if(ui.hunt.inGame){
   const onCourt=ui.hunt.camera(cam)
   actors.step(delta,p,onCourt,!ui.hunt.active,false,null,null)
   return
  }
  if(ui.signs.camera(cam))show=true
  else if(third){
   // Shorten the camera boom before a wall. In cramped spaces return to eye level.
   const a=api.pose().yaw,ax=-sin(a),ay=-cos(a)
   const b=T.MathUtils.clamp(p.pitch-.225,-.94,.82)
   const ground=p.z,head=ground+1.41-short
   const arc=api.tracing
   let cap=chair?1.97:3.16
   if(window.innerWidth<window.innerHeight)cap*=1.1
   if(b>0)cap=min(cap,(head-ground-.38)/Math.sin(b))
   if(b<0&&p.zone==='campus'&&api.inside(p))cap=min(cap,(3.06-head+ground)/-Math.sin(b))
   if(api.rooms().boom&&p.zone==='campus'){
    // Test shoulder and both sides of the camera near plane, including at stair landings.
    const boom=api.rooms().boom,dx=ax*cos(b),dy=ay*cos(b),dz=-sin(b)
    for(const side of [0,.09,-.09]){
     const d=boom(p.x+ay*side,p.y-ax*side,head,dx,dy,dz,cap+.18)
     cap=min(cap,max(.05,d-.18))
    }
   }else for(let r=.23;r<=cap;r+=.112){
    const x=p.x+ax*r*cos(b),y=p.y+ay*r*cos(b)
    if(!arc(x,y,p,chair)){cap=Math.max(.05,r-.131);break}
   }
   corner=corner<0||cap<corner?cap:Math.min(cap,corner+delta*5.8)
   if(corner>.78){
    show=true
    cam.position.set(p.x+ax*corner*cos(b),head-corner*sin(b),-p.y-ay*corner*cos(b))
    cam.rotation.set(b,-a,0,'YXZ')
    if(ui.pitch.active){
     // Leave sight of the ball beside the kicking foot and of the far posts.
     const shift=innerWidth<innerHeight?1.39:1.71
     cam.position.x+=cos(a)*shift;cam.position.z+=sin(a)*shift
     cam.rotation.set(b+.093,-a+(innerWidth<innerHeight?.228:.242),0,'YXZ')
     if(netBetween(p,cam.position.x,-cam.position.z)){
      show=false
      cam.position.set(p.x,p.z+1.64,-p.y)
     }
    }
   }
  }
  const shots=ui.court.render(p,cam)
  if(!show&&ui.pitch.active)cam.rotation.set(max(-1.46,p.pitch-.239),-p.yaw,0,'YXZ')
  actors.step(delta,p,show||ui.court.playing||api.photographing(),false,api.labels()&&!api.photographing()&&!ui.court.playing,api.portrait(),shots)
 }
 const lerp=(a,b,k)=>a+(b-a)*k
 return {event,setup,tick,render,action,near,interact,stand,sendLocation,getPose,
  shadow(...args){actors?.shadow(...args)},shadowStats:()=>actors?.stats(),
  parkActors(keepWeather=false){actors.hide();ui.court.hide();weather.tick(0,!keepWeather,api.day())},
  get sound(){return sound},fx:ambient.cue,warmSound:ambient.warm,
  audio(on){sound=ambient.enable(on);store.set('audio',sound);return sound},
  get loaded(){return loaded},get third(){return third},get seat(){return chair},
  get weather(){return weather},get eye(){return leap-short},get speed(){return crouch?.53:1},
  lineUp,
  arrival(){arriving=null;corner=-1;selectAt=0;start=-1;crouch=false;leap=0;waved=-10},
  leave(){arriving=null;stand(true);actors?.hide();ambient.tick(0,null,weather,true,s.fixtures)},turn(){if(chair)stand(true)}
 }
}
