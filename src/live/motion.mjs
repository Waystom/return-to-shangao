import {nearGate} from '../../shared/placards.mjs'
import {poolWaves} from './fountain.mjs'
import {stools,chairs,rockName,atTable} from '../../shared/stone.mjs'
import {takeView} from './window-view.mjs'
import {diningSeats,dinnerPlace} from '../../shared/restaurant.mjs'
import {netBetween} from '../../shared/football.mjs'
import {storyVicinity} from './story-near.mjs'
import {NET} from '../../shared/shuttle.mjs'
import {T} from '../vendor/district117.mjs'
import {byId,fixtures,roomAt} from '../../shared/fixtures.mjs'
import {distance,goods,store} from './session.mjs'
import {audience,seatDistance} from '../../shared/auditorium.mjs'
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
 let playerAction='idle',motion=0,leap=0,crouch=false,short=0,hidden=true,corner=-1,closeView=false,selectAt=0,loaded=false
 let lastSent='',mostRecent=-1,holding=false,pendingSeat=null
 const getPose=()=>{
  if(s.runActors?.has(s.id))return s.runActors.get(s.id)
  if(s.rideActors?.has(s.id))return s.rideActors.get(s.id)
  const p=api.pose()
  p.action=chair?'sit':leap>.001?'jump':crouch?'crouch':clock-waved<2.3?'wave':clock-motion<.125?playerAction:'idle'
  const room=p.zone==='campus'&&roomAt(p.x,p.y,p.u)
  if(room)p.place=roomLabel(room)+(chair?' · '+chair.label:'')
  if(chair?.kind==='dining')p.place=dinnerPlace(chair)
  if(chair?.kind==='stone')p.place=rockName+' · '+chair.label
  if(chair?.kind==='hall')p.place='报告厅 · '+chair.label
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
 const fountain=poolWaves(s,ui,getPose)
 function sendLocation(force=false,record=false){
  if(!loaded||!s.ready||ui.flyer?.active||ui.race?.active||ui.hunt?.inGame||!force&&(clock-mostRecent<.097))return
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
  const view=takeView(p,innerWidth<innerHeight)
  if(view)list.push(view)
  if(!chair&&weather?.skyMode==='exam'&&nearGate(p))list.push({t:'placard',id:'exam',label:'举牌留影 · 那年高考',d:0,score:1.57})
  if(!chair)fountain.nearby(p,list)
  ui.flyer?.nearby(p,list,chair)
  ui.race?.nearby(p,list,chair)
  ui.stone?.nearby(p,list,chair)
  ui.hall?.nearby(p,list,chair)
  ui.lunch?.nearby(p,list,chair)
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
  if(a.t==='placard'){if(nearGate(getPose())&&weather?.skyMode==='exam')ui.signs.cardMenu();return}
  if(a.t==='fountain'){
   if(!chair&&fountain.available(getPose())&&!api.busy()&&!api.reading()&&!ui.hunt.inGame)action('wave')
   return
  }
  if(a.t==='window'){
   const here=getPose(),view=takeView(here,innerWidth<innerHeight)
   if(!view||chair||ui.hunt.inGame||ui.court.playing||api.reading()||api.busy()||api.photographing()||ui.signs.active)return
   const {x,y,yaw,pitch,lens}=view
   if(api.go({...here,x,y,yaw,pitch})){
    arriving=null;start=-10;crouch=false;leap=short=0
    sendLocation(true)
    ui.film.open(false,{lens,viewfinder:true})
   }
   return
  }
  if(a.t==='fly')return ui.flyer.open()
  if(a.t==='race')return ui.race.open(a.id)
  if(a.t==='stone')return ui.stone.open()
  if(a.t==='hall')return ui.hall.open()
  if(a.t==='lunch')return ui.lunch.interact(a.id)
  if(a.t==='pitch')return ui.pitch.join()
  if(a.t==='bird')return ui.bird()
  if(a.t==='hoops'){ui.open('hoops',a.id);return}
  if(a.t==='stand')return tryStand(false)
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
 function tryStand(silent=true){
  if(chair?.kind==='stone'&&ui.stone.promptRise())return false
  stand(silent)
  return true
 }
 function stand(silent=false,acknowledged=false){
  if(!chair)return
  const f=chair
  chair=null
  if(f.kind==='stone'&&s.ready&&!acknowledged)s.send({t:'stone',op:'rise',id:f.id})
  if(f.kind==='hall'&&s.ready&&s.hallSeats?.get(s.id)===f.id)s.send({t:'hall',op:'rise',id:f.id})
  if(f.kind==='dining'&&s.ready&&s.meals.get(s.id)?.seat===f.id)s.send({t:'lunch',op:'rise',id:f.id})
  if(s.ready&&s.fixtures[f.id]===s.id)s.send({t:'use',id:f.id,on:false})
  if(before){api.go(before);before=null}
  playerAction='idle';leap=0;start=-10;selectAt=0;corner=-1
  if(!silent)ui.notice('已离开座位')
 }
 function sitStone(id){
  if(pendingSeat||chair||!s.ready||!stools.has(id)||!atTable(getPose()))return false
  api.stop();sendLocation(true)
  pendingSeat=id
  if(!s.send({t:'stone',op:'sit',id})){pendingSeat=null;return false}
  return true
 }
 function sitHall(id){
  if(pendingSeat||chair||!s.ready||!audience.has(id))return false
  api.stop();sendLocation(true)
  pendingSeat=id
  if(!s.send({t:'hall',op:'chair',id})){pendingSeat=null;return false}
  return true
 }
 function dining(id){
  if(pendingSeat||!s.ready||chair&&(chair.kind!=='dining'||chair.table!==diningSeats.get(id)?.table))return false
  api.stop();sendLocation(true)
  pendingSeat=id
  if(!s.send({t:'lunch',op:'seat',id})){pendingSeat=null;return false}
  return true
 }
 function event(m){
  stories.change(m)
  fountain.event(m)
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
  if(m.t==='error'&&(m.request==='use'||m.request==='stone'||m.request==='hall'||m.request==='lunch'))pendingSeat=null
  if(m.t==='stone'){
   selectAt=0;api.invalidate()
   if(m.op==='sat'){
    const f=chairs[m.mine]
    if(!f||pendingSeat!==f.id||chair||!atTable(getPose())){
     if(f&&pendingSeat===f.id)pendingSeat=null
     if(f)s.send({t:'stone',op:'rise',id:f.id})
     return
    }
    pendingSeat=null;before=f.exit
    chair=f;leap=0;crouch=false;start=-10;waved=-10;corner=-1
    api.go(f,true);sendLocation(true)
   }else if(chair?.kind==='stone'&&(m.op==='out'||m.mine!==chair.i)){
    stand(true,true)
    sendLocation(true)
   }
  }
  if(m.t==='hall'){
   selectAt=0;api.invalidate()
   if(m.id===s.id&&m.op==='seat'){
    const f=audience.get(m.seat)
    if(!f||pendingSeat!==m.seat||chair||seatDistance(getPose(),f)>=4.175){
     if(pendingSeat===m.seat)pendingSeat=null
     s.send({t:'hall',op:'rise',id:m.seat});return
    }
    pendingSeat=null;before=getPose()
    chair=f;leap=0;crouch=false;start=-10;waved=-10;corner=-1
    api.go({...f,yaw:f.eyeToScreen,pitch:f.pitch-.061},true)
    sendLocation(true)
   }else if(m.id===s.id&&m.op==='rise'&&chair?.id===m.old)stand(true)
  }
  if(m.t==='lunch'){
   selectAt=0;api.invalidate()
   if(m.id!==s.id)return
   if(m.op==='seat'){
    const f=diningSeats.get(m.seat)
    if(!f||m.changed&&!chair||pendingSeat!==m.seat||getPose().u!==f.u||distance(f,getPose())>3.69){
     pendingSeat=null
     s.send({t:'lunch',op:'rise',id:m.seat});return
    }
    pendingSeat=null
    if(!chair)before=getPose()
    chair=f;leap=0;crouch=false;start=-10;waved=-10;corner=-1
    api.go({...f,pitch:m.dish<0?-.154:-.377},true)
    ui.close();sendLocation(true)
   }else if(chair?.kind==='dining'&&!m.seat)stand(true)
  }
  if(m.t==='tableTalk')selectAt=0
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
  if(!s.meals.has(s.id)&&chair?.kind!=='stone')ui.notice(third?'第三人称 · V 切回第一人称':'第一人称 · V 查看自己')
  api.invalidate();ui.pov(third)
 }
 function action(t){
  if(t==='jump'){
   if(chair)return tryStand(false)
   if(clock-start>.61){start=clock;crouch=false}
  }
  if(t==='crouch'){if(chair&&!tryStand())return;crouch=!crouch}
  if(t==='wave'){
   if(chair&&!tryStand())return
   waved=clock;crouch=false
   if(fountain.available(getPose())&&!ui.hunt.inGame&&!ui.race?.active&&s.ready){
    sendLocation(true);s.send({t:'fountain'})
   }else ui.notice('向附近的同学挥手')
  }
  if(t==='use')interact(near()[0])
  if(t==='view')face()
  api.invalidate()
 }
 function setup(gl){
  if(loaded)return
  actors=createActors(gl.scene,gl.cam,s,gl.worldmat)
  ui.hunt.setup(gl.scene)
  ui.pitch.setup(gl.scene)
  ui.court.setup(gl.scene)
  ui.life.setup(gl.scene)
  ui.lunch?.setup(gl)
  ui.hall?.setup(gl)
  ui.stone?.setup(gl)
  ui.flyer?.setup(gl)
  ui.race?.setup(gl)
  weather=createWeather(gl)
  api.rooms()?.reset(s.fixtures)
  weather.set(s.weather);ui.pov(third);loaded=true
 }
 function tick(interval,off,frameStamp){
  if(!loaded)return false
  clock+=interval;dt=interval;hidden=off
  if(arriving){if(off||!s.ready)arriving=null;else settle()}
  let active=weather.tick(dt,off,api.day())
  if(ui.flyer?.tick(off)){
   here=ui.flyer.anchor||getPose()
   ambient.tick(dt,here,weather,false,s.fixtures)
   api.rooms()?.update(dt,here,api.day(),true)
   return true
  }
  if(ui.race?.tick(off)){
   here=getPose()
   ambient.tick(dt,ui.race.anchor||here,weather,false,s.fixtures)
   api.rooms()?.update(dt,ui.race.anchor||here,api.day(),true)
   return true
  }
  if(ui.signs.tick())active=true
  if(ui.lunch?.tick(off))active=true
  if(ui.hall?.tick(off))active=true
  if(ui.stone?.tick(off))active=true
  if(!ui.hunt.inGame)ui.life.tick(api.day(),off)
  const reading=api.reading()
  if(ui.stroll.tick(dt,off||reading||api.photographing()))active=true
  if(ui.pitch.tick(dt,off||reading||api.photographing()))active=true
  ambient.tick(dt,off?null:reading||getPose(),weather,off||api.busy(),s.fixtures,fountain.current())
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
  const height=crouch?.46:chair?.kind==='hall'?.336:chair?.422:0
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
   if(here.u===1&&here.x< -167&&abs(here.y-196)<22)active=true // 运动馆挂钟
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
  let show=false,walkingArm=0
  if(ui.flyer.active){
   const third=ui.flyer.camera(cam)
   actors.step(delta,ui.flyer.anchor||p,third,false,false,null,null)
   return
  }
  if(ui.race.active){
   const third=ui.race.camera(cam)
   actors.step(delta,ui.race.anchor||p,third,false,false,null,null)
   return
  }
  if(ui.hunt.inGame){
   const onCourt=ui.hunt.camera(cam)
   actors.step(delta,p,onCourt,!ui.hunt.active,false,null,null)
   return
  }
  if(ui.signs.camera(cam))show=true
  else if(third){
   // Shorten the camera boom before a wall. In cramped spaces return to eye level.
   const atLunch=chair?.kind==='dining',atHall=chair?.kind==='hall',atStone=chair?.kind==='stone'
   const portrait=innerWidth<innerHeight
   // Put the viewer beside the nearest shoulder when at a dining table.
   // Perform the wall check on the shifted ray itself (before yawing in).
   const side=atStone?-1:atLunch?((chair.index===0||chair.index>=4)?-1:1):0
   const swing=side*(portrait?.556:.713)
   const a=api.pose().yaw-swing,ax=-sin(a),ay=-cos(a)
   const b=T.MathUtils.clamp(p.pitch-(atStone?.201:atLunch?.123:atHall?.087:.225),-.94,.82)
   const ground=p.z,head=ground+(atHall?1.979:1.41)-short
   const arc=api.tracing
   let cap=atStone?1.572:atLunch?1.82:atHall?1.564:chair?1.97:3.16
   if(window.innerWidth<window.innerHeight)cap*=1.1
   if(b>0)cap=min(cap,(head-ground-.38)/Math.sin(b))
   if(b<0&&p.zone==='campus'&&api.inside(p))cap=min(cap,(3.06-head+ground)/-Math.sin(b))
   if(api.rooms().boom&&p.zone==='campus'){
    // Test shoulder and both sides of the camera near plane, including at stair landings.
    const boom=api.rooms().boom,dx=ax*cos(b),dy=ay*cos(b),dz=-sin(b)
    if(!chair)cap=api.rooms().garden(p.x,p.y,head,dx,dy,dz,cap)
    for(const side of [0,.09,-.09]){
     const d=boom(p.x+ay*side,p.y-ax*side,head,dx,dy,dz,cap+.18)
     cap=min(cap,max(.05,d-.18))
    }
   }else for(let r=.23;r<=cap;r+=.112){
    const x=p.x+ax*r*cos(b),y=p.y+ay*r*cos(b)
    if(!arc(x,y,p,chair)){cap=Math.max(.05,r-.131);break}
   }
   // On tall screens a shoulder can fill the entire frame well before the
   // near plane reaches the body. Remain at eye level until the corridor
   // opens by another 16 cm. Do not change the user's saved point of view.
   const walking=!chair&&!ui.pitch.active&&!ui.court.playing&&!api.photographing()
   const minArm=walking?max(.78,min(1.36,.435*cam.projectionMatrix.elements[0])):.78
   const clearance=walking&&corner>=0&&closeView ? .16 : 0
   corner=corner<0||cap<corner?cap:Math.min(cap,corner+delta*5.8)
   closeView=corner<=minArm+clearance
   if(!closeView){
    show=true
    cam.position.set(p.x+ax*corner*cos(b),head-corner*sin(b),-p.y-ay*corner*cos(b))
    if(atLunch||atStone){
     const focus=atStone?.999:portrait?.58:.685
     const aimed=Math.atan2(focus*sin(swing),corner*cos(b)+focus*cos(swing))
     const r=hypot(corner*cos(b)+focus*cos(swing),focus*sin(swing))
     cam.rotation.set(Math.atan2(corner*sin(b)-.018,r),-a-aimed,0,'YXZ')
    }else cam.rotation.set(b,-a,0,'YXZ')
    if(walking)walkingArm=corner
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
  return walkingArm
 }
 const lerp=(a,b,k)=>a+(b-a)*k
 return {event,setup,tick,render,action,fountain,dining,sitHall,sitStone,near,interact,stand,tryStand,sendLocation,getPose,
  shadow(...args){actors?.shadow(...args)},shadowStats:()=>actors?.stats(),
  parkActors(keepWeather=false){actors.hide();ui.court.hide();weather.tick(0,!keepWeather,api.day())},
  get sound(){return sound},fx:ambient.cue,warmSound:ambient.warm,
  audio(on){sound=ambient.enable(on);store.set('audio',sound);return sound},
  get loaded(){return loaded},get third(){return third},get seat(){return chair},
  get weather(){return weather},get eye(){return leap-short},get speed(){return crouch?.53:1},
  lineUp,
  arrival(){arriving=null;if(diningSeats.has(pendingSeat)||audience.has(pendingSeat)||stools.has(pendingSeat))pendingSeat=null;corner=-1;selectAt=0;start=-1;crouch=false;leap=0;waved=-10},
  leave(){arriving=null;stand(true);actors?.hide();ambient.tick(0,null,weather,true,s.fixtures)},turn(){if(chair)tryStand()}
 }
}
