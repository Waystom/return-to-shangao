import {PaperField} from './glider.mjs'
import {Races} from './races.mjs'
import {Stone} from './stone.mjs'
import {stools} from '../shared/stone.mjs'
import {Hall} from './hall.mjs'
import {audience,inHall} from '../shared/auditorium.mjs'
import {Fountain} from './fountain.mjs'
import {Restaurant} from './restaurant.mjs'
import {diningSeats,tableFor,dinnerPlace} from '../shared/restaurant.mjs'
import {isLunch} from '../shared/lunch.mjs'
import {GuestPasses} from './guest-pass.mjs'
import {Strolls} from './stroll.mjs'
import {Football} from './football.mjs'
import {pickupBoard} from './pickup-games.mjs'
import {Rides} from './rides.mjs'
import {away} from './breaks.mjs'
import { randomUUID } from 'node:crypto'
import {asLens,validMoment} from '../shared/moment.mjs'
import {PostOffice} from './mail.mjs'
import {Echoes} from './echoes.mjs'
import {poseVersion,poseRecord,poseBatch} from '../shared/pose-stream.mjs'
import {Rendezvous} from './rendezvous.mjs'
import {Gestures} from './gestures.mjs'
import {ShuttleGames} from './shuttle.mjs'
import {Hunts} from './hunt.mjs'
import {Snapshots} from './snapshot.mjs'
import {Graduation} from './graduation.mjs'
import {Blackboard} from './blackboard.mjs'
import { Hoops } from './hoops.mjs'
import { byId,roomAt } from '../shared/fixtures.mjs'
import { requireThat,identifier,requireFlag,location,near,safePose,text,appearance,chinaDay } from './validate.mjs'
import { limiter } from './http.mjs'

const prices = {water:2,tea:4,bread:5,book:6}
function publicProfile(p) {
  const {id,name,pose,look,held,guest}=p
  return {id,name,pose,look,held,guest,...(p.runner?{racing:p.runnerBaton?2:1}:{}),...(p.cycle?{cycling:p.cycle.lane+1}:{}),...(away(p)?{away:true}:{})}
}
function mutualMute(a,b) {return a.blocked.has(b.id)||b.blocked.has(a.id)}
function checkItem(item) {
  requireThat(typeof item==='string' && Object.hasOwn(prices,item),'找不到这个物品')
}
function change(p,item,amount) {
  const count=p.bag[item]+amount
  requireThat(count>=0,'背包里没有这件物品')
  requireThat(count<=99,'每种物品最多携带 99 件')
  const held=count===0 && p.held===item?'':p.held
  return {balance:p.balance,bag:{...p.bag,[item]:count},held}
}

// One immutable representation per changed peer. Use full precision in the
// database, for room boundaries and for interactions. The visual stream rounds
// only positions and angles; the floor coordinate can be fractional on stairs.
const quantize=n=>Math.round(n*1000)/1000
const visible=65**2
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2
function prepare(p){
  const {x,y,z,u,yaw,pitch,zone,action,place}=p.pose
  const raw=JSON.stringify({id:p.id,x:quantize(x),y:quantize(y),z:quantize(z),
    u,yaw:quantize(yaw),pitch:quantize(pitch),zone,action,place})
  if(raw===p.wire?.raw) return false
  p.wire={raw,x,y,z,zone,action,place,record:poseRecord(p.slot,p.pose)}
  return true
}

export class Campus {
  constructor(db,weather){
    this.db=db
    this.weather=weather
    this.people=new Map()
    this.passes=new GuestPasses()
    this.drops=new Map(db.drops().map(d=>[d.id,d]))
    this.states=new Map(db.switches().filter(id=>byId.has(id)&&byId.get(id).kind!=='seat').map(id=>[id,true]))
    this.changed=new Set()
    this.frame=0
    this.pending=false
    this.lastAdmin=db.q('SELECT max(id) AS n FROM admin_actions').get().n||0
    this.throttle={
      stroll:limiter(24,5000), pitch:limiter(40,5000), snap:limiter(10,5000), call:limiter(16,5000), photo:limiter(15,5000), thread:limiter(40,5000), chalk:limiter(30,1500), chat:limiter(7,7000), read:limiter(20,5000), use:limiter(12,2000), story:limiter(4,60000), report:limiter(4,600000),
      fly:limiter(82,5000),race:limiter(68,5000),stone:limiter(32,5000), hall:limiter(28,5000), lunch:limiter(24,5000), mail:limiter(26,5000), gesture:limiter(12,5000), friend:limiter(12,30000), block:limiter(8,30000), look:limiter(12,10000), other:limiter(30,5000)
    }
    this.hoops=new Hoops(this)
    this.board=new Blackboard(this)
    this.photo=new Graduation()
    this.snap=new Snapshots()
    this.restaurant=new Restaurant(this)
    this.fountain=new Fountain(this)
    this.hall=new Hall(this)
    this.stone=new Stone(this)
    this.races=new Races(this)
    this.air=new PaperField(this)
    this.pitch=new Football(this)
    this.strolls=new Strolls(this)
    this.rides=new Rides(this)
    this.hunts=new Hunts(this)
    this.shuttles=new ShuttleGames(this)
    this.gestures=new Gestures(this)
    this.calls=new Rendezvous(this)
    this.echoes=new Echoes(this)
    this.post=new PostOffice(this)
  }
  // Only sanitized public data goes to other students. No access tokens, inventory
  // or private posts in this path.
  broadcast(message,filter=()=>true) {
    const raw=JSON.stringify(message)
    for (const person of this.people.values()) if (filter(person)) person.channel.raw(raw)
  }
  enter(student,channel,storyIndex=false,format=0,mail=false,continuity=false){
    const {token,...p}=student
    if(p.guest&&p.name&&[...this.people.values()].some(peer=>peer.id!==p.id&&peer.name===p.name)){
      const base=p.name
      let i=2
      do{p.name=base+'·'+i++}while([...this.people.values()].some(peer=>peer.id!==p.id&&peer.name===p.name))
    }
    const previous=this.people.get(p.id)
    if (previous) {
      p.pose=previous.safe
      this.end(previous,'同一学生已在其他窗口登录',true)
    }
    p.safe=safePose(p.pose)
    p.blocked=p.guest?new Map(p.blocked):new Map(this.db.blockList(p.id).map(b=>[b.id,b.name]))
    p.channel=channel
    p.storyIndex=storyIndex===true
    p.mailReady=mail&&!p.guest
    const slots=new Set([...this.people.values()].map(q=>q.slot))
    p.slot=0
    while(slots.has(p.slot))p.slot++
    requireThat(p.slot<128,'校园已满员')
    p.compact=format===poseVersion
    p.seat=''
    const saved=p.guest?'':this.db.favorite(p.id)
    p.favorite=byId.get(saved)?.kind==='seat'?saved:''
    this.credit(p)
    // Both welcome and player include the initial pose; avoid resending it.
    p.seen=new Map()
    prepare(p)
    for (const other of this.people.values()) {
      p.seen.set(other.id,{at:this.frame,wire:other.wire})
      other.seen.set(p.id,{at:this.frame,wire:p.wire})
    }
    this.people.set(p.id,p)
    try {
      p.channel.send({
        t:'welcome',id:p.id,guest:p.guest,token,players:[...this.people.values()].map(publicProfile),
        ...(continuity?{probe:1,pass:this.passes.issue(p)}:{}),
        ...(p.compact?{poseStream:{version:poseVersion,slots:[...this.people.values()].map(q=>[q.slot,q.id])}}:{}),
        ...(p.mailReady?{mailbox:this.post.index(p)}:{}),
        stories:this.db.stories(p.id,'',p.storyIndex),weather:this.weather.snapshot(),account:this.statement(p),
        ...this.restaurant.greeting(p),
        ...this.fountain.greeting(),
        fixtures:Object.fromEntries(this.states),drops:[...this.drops.values()],hoops:this.hoops.snapshot()
      })
    } catch(err) {
      this.people.delete(p.id)
      for (const other of this.people.values()) other.seen.delete(p.id)
      throw err
    }
    this.broadcast({t:'player',player:publicProfile(p),slot:p.slot},r=>r!==p)
    if(p.lunch)this.restaurant.publish(p,'sync')
    if(inHall(p.pose))this.hall.watch(p)
    this.stone.watch(p)
    this.races.onEnter(p)
    this.air.onEnter(p)
    return p
  }
  rest(p,away){
    if(away)this.hall.forget(p);else this.hall.watch(p)
    if(away)this.stone.forget(p);else this.stone.watch(p)
    if(away){
      this.restaurant.move(p)
      this.gestures.leave(p)
      this.photo.leave(p);this.snap.leave(p);this.board.leave(p);this.calls.leave(p)
    }
    this.broadcast({t:'player',player:publicProfile(p)})
  }
  leave(p,disconnect=true) {
    if(!p || this.people.get(p.id)!==p) return
    this.people.delete(p.id)
    this.races.disconnect(p,disconnect)
    this.air.disconnect(p,disconnect)
    this.strolls.leave(p)
    this.pitch.leave(p,true)
    this.rides.disconnect(p)
    this.hunts.leave(p)
    this.shuttles.leave(p)
    this.gestures.leave(p)
    this.hoops.leave(p)
    this.board.leave(p)
    this.photo.leave(p)
    this.snap.leave(p)
    this.calls.leave(p)
    for (const other of this.people.values()) other.seen.delete(p.id)
    this.changed.delete(p)
    this.hall.forget(p)
    this.stone.forget(p,disconnect)
    this.restaurant.leave(p)
    this.release(p)
    this.broadcast({t:'leave',id:p.id})
    this.db.savePoint(p)
    this.passes.drop(p)
  }
  end(p,message,continuing=false) {
    this.passes.forget(p)
    p.channel.send({t:'bye',message})
    p.channel.close()
    this.leave(p,continuing)
  }
  statement(p) {
    const friends=p.guest?[]:this.db.friends(p.id)
    const blocked=Array.from(p.blocked,([id,name])=>({id,name}))
    return {balance:p.balance,bag:p.bag,held:p.held,friends,blocked,favorite:p.favorite}
  }
  account(p) {if (p) p.channel.send({t:'account',account:this.statement(p)})}
  credit(p,day=chinaDay()){
    if (p.guest || p.day>=day) return false
    const update={day,balance:p.balance+50}
    this.db.ledger({...p,...update})
    Object.assign(p,update)
    return true
  }
  tick(){
    this.hall.tick()
    this.stone.tick()
    if(this.frame%20===0)this.fountain.state()
    this.races.tick()
    this.air.tick()
    this.pitch.tick()
    if(this.frame%4===0)this.strolls.tick()
    this.rides.tick()
    this.hunts.tick()
    this.shuttles.tick()
    this.gestures.tick()
    this.hoops.tick()
    this.board.tick()
    this.photo.tick()
    if(this.frame%8===0){this.calls.tick();this.snap.tick();this.restaurant.tick()}
    const frame=++this.frame
    if(!this.changed.size && !this.pending) return
    let work=this.pending
    for (const p of this.changed) if(prepare(p)) work=true
    this.changed.clear()
    this.pending=false
    if(!work || this.people.size<2) return
    // Per receiver: 12 nearest with full 10 Hz within 25 m, remainder of
    // the visible 25 at 5 Hz, nearby crowd at 2 Hz, beyond 65 m at 1 Hz.
    // Track the last sent sample, not a FIFO. Deferred samples stay pending
    // even if every client stopped sending after one last movement.
    const peers=[...this.people.values()]
    for (const viewer of peers) {
      if(viewer.channel.busy?.()) {
        this.pending=true
        continue
      }
      const near=[],far=[],packet=[]
      for(const p of peers){
        if(viewer===p || viewer.blocked.has(p.id))continue
        // Active runners follow their own heat's authoritative edge stream.
        // Never mix simultaneous heats or pay for duplicate 10 Hz poses.
        // Keep the previous entry intact. Detach requests the final sample.
        if(viewer.runner&&p.runner)continue
        const distance=dist2(viewer.pose,p.wire)
        if(distance<=visible) near.push({p,distance})
        else far.push({p,distance})
      }
      near.sort((a,b)=>a.distance-b.distance)
      function queue({p,distance},rank) {
        const old=viewer.seen.get(p.id)
        const w=p.wire
        if(old?.wire===w) return true
        const step=distance>visible?10:rank>=25?5:rank<12 && distance<=625?1:2
        if(old && frame-old.at<step){
          const wasClose=dist2(viewer.pose,old.wire)<=visible
          const change=old.wire.action!==w.action
          const urgent=old.wire.zone!==w.zone || wasClose!==(distance<=visible) ||
            change && (distance<=visible || w.action==='idle' || w.action==='sit')
          if(!urgent) return false
        }
        packet.push(viewer.compact?w.record(!old?.sent||old.wire.place!==w.place):w.raw)
        viewer.seen.set(p.id,{at:frame,wire:w,sent:true})
        return true
      }
      for (let i=0;i<near.length;i++) if(!queue(near[i],i))this.pending=true
      for (const part of far) if(!queue(part))this.pending=true
      if(packet.length) viewer.channel.raw(viewer.compact?poseBatch(packet):'{"t":"poses","poses":['+packet.join(',')+']}')
    }
  }
  maintain() {
    this.passes.expire()
    const now=Date.now(),day=chinaDay(now)
    const actions=this.db.q('SELECT id,event,target FROM admin_actions WHERE id>? ORDER BY id').all(this.lastAdmin)
    for (const {id,event,target} of actions){
      if (event==='ban') {
        const active=this.people.get(target)
        if(active) this.end(active,'账号已停用，请联系管理员')
      }
      if(event==='delete'){
        this.echoes.forget(target)
        this.broadcast({t:'delete',id:target})
      }
      if(event==='unreply')this.echoes.update(target)
      if(event==='ban'||event==='unban'){
        this.echoes.update()
        if(event==='ban')for(const peer of this.people.values())this.post.sync(peer)
      }
      this.lastAdmin=id
    }
    for(const p of this.people.values()){
      if(p.expires<=now){this.end(p,'登录已过期，请重新登录');continue}
      if(this.credit(p,day)) this.account(p)
      if(p.unsaved){
        this.db.savePoint(p)
        p.unsaved=false
      }
    }
  }
  fixture(id,value) {
    if(value) this.states.set(id,value)
    else this.states.delete(id)
    this.broadcast({t:'fixture',id,value})
  }
  release(p) {
    if(!p.seat) return
    const id=p.seat
    p.seat=''
    const dining=diningSeats.get(id)
    if(dining)this.restaurant.release(p,dining)
    const stage=audience.get(id)
    if(stage)this.hall.release(p,stage)
    const stool=stools.get(id)
    if(stool)this.stone.release(p,stool)
    if(this.states.get(id)===p.id) this.fixture(id,false)
    if(p.pose.action==='sit') {
      p.pose=p.safe
      if(this.people.has(p.id)) this.changed.add(p)
    }
  }
  use(p,m) {
    const id=identifier(m.id), on=requireFlag(m.on), f=byId.get(id)
    requireThat(f,'未找到这件设施')
    if(f.kind==='seat' && !on){
      if (!this.states.has(id)) return
      requireThat(p.seat===id,'只能离开自己的座位')
      this.release(p)
      return
    }
    const {x,y,z,u,zone}=p.pose
    requireThat(zone==='campus' && Math.hypot(x-f.x,y-f.y)<=3.2 && Math.abs(z-f.z)<=1.6 && Math.abs(u-f.u)<.1,
      '请靠近同层的设施再操作')
    requireThat(f.kind==='door'||roomAt(x,y,u)===f.room,'请先进入这间教室')
    if(f.kind==='seat'){
      requireThat(!this.states.has(id)||this.states.get(id)===p.id,'这个座位已经有人了')
      if(p.seat!==id) this.release(p)
      p.seat=id
      p.sittingFrom=Date.now()
      p.pose={...p.pose,x:f.x,y:f.y,z:f.z,yaw:f.yaw,action:'sit'}
      this.changed.add(p)
      this.fixture(id,p.id)
      return
    }
    this.db.toggle(id,on)
    this.fixture(id,on)
  }
  move(p,m) {
    const pose=location(m.pose)
    const seat=byId.get(p.seat)||diningSeats.get(p.seat)||audience.get(p.seat)||stools.get(p.seat)
    // During a long round trip a final standing pose may already be in flight.
    // Keep the reservation until the sit confirmation, an explicit stand or a move away.
    if (seat && pose.action!=='sit' && Date.now()-p.sittingFrom<1200 && near(p.safe,pose,.45)) return
    if(seat && p.oldDiningSeat && pose.action==='sit'){
      const old=p.oldDiningSeat
      if(Date.now()-p.sittingFrom<1200&&Math.hypot(pose.x-old.x,pose.y-old.y,pose.z-old.z)<.15)return
      delete p.oldDiningSeat
    }
    if(seat && pose.action==='sit' && pose.zone==='campus' &&
       Math.hypot(pose.x-seat.x,pose.y-seat.y,pose.z-seat.z)<.8) {
      pose.x=seat.x;pose.y=seat.y;pose.z=seat.z;pose.u=seat.u
    } else {
      if(seat) this.release(p)
      if(pose.action==='sit') pose.action='idle'
      if(pose.action!=='jump' && Number.isInteger(pose.u)){
        p.safe=safePose(pose)
        p.unsaved=true
      }
    }
    p.pose=pose
    if(p.lunch)this.restaurant.move(p)
    if(inHall(pose)||this.hall.listeners.has(p))this.hall.watch(p)
    this.stone.watch(p)
    this.board.move(p)
    this.photo.move(p)
    if(p.snapshot)this.snap.move(p)
    this.changed.add(p)
  }
  social(p,m) {
    const id=identifier(m.id)
    requireThat(id!==p.id,'请选择其他同学')
    const other=this.people.get(id)
    const target=other||this.db.identity(id)
    if(m.t==='report'){
      requireThat(target,'未找到这位同学')
      this.db.report(p.id,id,target.name,text(m.reason,500,'举报原因',true))
      p.channel.send({t:'reported',id})
    } else if(m.t==='block'){
      const on=requireFlag(m.on)
      if(on) {
        requireThat(target,'未找到这位同学')
        requireThat(p.blocked.size<500,'屏蔽列表已满')
      } else requireThat(p.blocked.has(id),'对方未被屏蔽')
      if(!p.guest && !id.startsWith('g-')) this.db.block(p.id,id,on)
      if(on) p.blocked.set(id,target.name)
      else {
        p.blocked.delete(id)
        p.seen.delete(id)
        this.pending=true
      }
      this.account(p)
      this.account(other)
      if(on&&!p.guest&&!id.startsWith('g-')){this.post.sync(p);this.post.sync(other)}
      if(on){this.air.privacy(p,id);this.races.privacy(p,id);this.rides.privacy(p,id);this.hunts.privacy(p,id);this.shuttles.privacy(p,id);this.gestures.privacy(p,id)}
      this.board.privacy(p,other)
      this.photo.privacy(p,other)
      this.snap.privacy(p,other)
      this.calls.tick()
      this.strolls.tick()
      this.echoes.privacy(p,other)
      this.restaurant.privacy(p,other)
      this.hall.privacy(p,other)
      this.stone.privacy(p,other)
      if(!on && !id.startsWith('g-')){
        for(const story of this.db.stories(p.id,id,p.storyIndex)) p.channel.send({t:'story',story})
      }
    } else {
      requireThat(!p.guest && !target?.guest,'请双方注册后再添加好友')
      this.db.friend(p.id,id,m.op)
      if(m.op==='remove'){this.post.sync(p);this.post.sync(other)}
      this.account(p)
      this.account(other)
    }
  }
  canRead(p) {
    // An admin may have disabled either account since the index was sent.
    // Guest blocks are in memory only. Disclose no reason for a missing story.
    const active=p.guest?!this.db.q("SELECT 1 FROM admin_actions WHERE id>? AND event='ban' AND target=?").get(this.lastAdmin,p.id)
      :this.db.identity(p.id)
    return !!active && p.expires>Date.now()
  }
  read(p,m) {
    const id=identifier(m.id)
    const unavailable='这篇故事已无法查看'
    requireThat(this.canRead(p),unavailable)
    const [story]=this.db.stories(p.id,'',false,id)
    requireThat(story && !p.blocked.has(story.owner),unavailable)
    p.channel.send({t:'reading',story})
  }
  story(p,m) {
    requireThat(!p.guest,'注册后即可在校园留下故事')
    if(m.t==='delete'){
      const id=identifier(m.id)
      const peer=this.post.recipient(p,id)
      const visibility=this.db.deleteStory(p.id,id)
      if(peer){this.post.sync(p);this.post.sync(this.people.get(peer))}
      this.echoes.forget(id)
      this.broadcast({t:'delete',id},r=>r===p || (visibility==='public'&&!r.blocked.has(p.id)))
      return
    }
    const {visibility}=m
    requireThat(visibility==='public'||visibility==='private','请选择可见范围')
    const story=this.makeStory(p,m,visibility)
    this.db.addStory(story)
    this.broadcast({t:'story',story},r=>r===p || (visibility==='public'&&!r.blocked.has(p.id)))
  }
  makeStory(p,m,visibility){
    const story={id:randomUUID(),owner:p.id,name:p.name,title:text(m.title,40,'标题'),
      text:text(m.text,1500,'故事',true),at:Date.now(),visibility,pose:safePose(p.pose)}
    if(m.moment!==undefined)requireThat(validMoment(m.moment),'请选择故事里的时光和天气')
    const time=m.moment?.time??-1,sky=m.moment?.sky??'live'
    const lens=asLens(m.moment?.lens)
    if(m.moment?.lens!==undefined)requireThat(lens,'请重新选择取景范围')
    if(p.seat||time>=0||sky!=='live'||lens)story.pose.moment={time,sky,seated:!!p.seat,...(lens?{lens}:{})}
    // The client may explicitly ask for this player's dish to be
    // reconstructed. Never include another player's details or answers.
    const dining=tableFor(p.seat)
    if(dining){
      story.pose.place=dinnerPlace(dining)
      story.pose.moment.tableSeat=p.seat
    }
    if(m.moment?.dish!==undefined){
      requireThat(dining&&isLunch(m.moment.dish)&&p.lunch?.dish===m.moment.dish,'餐盘或座位已变化，请检查后再保存')
      story.pose.moment.dish=p.lunch.dish
    }
    return story
  }
  inventory(p,m) {
    const {item,t}=m
    if(t!=='pickup' && !(t==='hold' && item==='')) checkItem(item)
    if(this.credit(p)) this.account(p)
    let to,pickup,drop
    const changes=new Map()
    if(t==='buy'){
      requireThat(p.balance>=prices[item],'校园卡余额不足')
      changes.set(p,{...change(p,item,1),balance:p.balance-prices[item]})
    } else if(t==='hold'){
      requireThat(!item || p.bag[item]>0,'背包里没有这件物品')
      changes.set(p,{held:item})
    } else if(t==='consume'){
      requireThat(item!=='book','方格本可手持或赠送')
      changes.set(p,change(p,item,-1))
    } else if(t==='give'){
      requireThat(!p.guest,'注册后才能赠送物品')
      to=this.people.get(identifier(m.id))
      requireThat(to && !away(to) && to!==p && !mutualMute(p,to) && near(p.pose,to.pose,5),'请靠近要赠送的同学')
      changes.set(p,change(p,item,-1))
      changes.set(to,change(to,item,1))
    } else if(t==='drop'){
      requireThat(!p.guest,'注册后才能放下物品')
      requireThat(!p.seat && p.pose.action!=='jump','请站稳后再放下物品')
      requireThat(this.drops.size<512,'地上的物品太多了，请先拾取一些')
      requireThat([...this.drops.values()].filter(d=>d.owner===p.id).length<20,'最多同时放置 20 件物品')
      changes.set(p,change(p,item,-1))
      drop={id:randomUUID(),item,pose:safePose(p.pose),owner:p.id}
    } else {
      pickup=this.drops.get(identifier(m.id))
      requireThat(pickup,'这件物品已经被捡走了')
      requireThat(near(p.pose,pickup.pose,3.2) && Math.abs(p.pose.z-pickup.pose.z)<1.6,'请走近物品')
      changes.set(p,change(p,pickup.item,1))
    }
    this.db.atomic(()=>{
      if(drop)this.db.addDrop(drop)
      if(pickup)this.db.removeDrop(pickup.id)
      for(const [person,delta] of changes) this.db.ledger({...person,...delta})
    })
    for(const [person,delta] of changes){
      const held=person.held
      Object.assign(person,delta)
      this.account(person)
      if(held!==person.held) this.broadcast({t:'player',player:publicProfile(person)})
    }
    if(drop){
      this.drops.set(drop.id,drop)
      this.broadcast({t:'drop',drop})
    }
    if(pickup){
      this.drops.delete(pickup.id)
      this.broadcast({t:'pickup',id:pickup.id})
    }
  }
  handle(p,m) {
    requireThat(this.people.get(p.id)===p,'登录失效')
    if(m.t==='call'||m.op==='visit'&&['bird','hunt','ride','fly','race'].includes(m.t)){
      requireThat(this.throttle.call(p.id),'邀约操作太快了，稍后再试')
      if(m.t==='call')return this.calls.handle(p,m)
      requireThat(!p.runner&&!p.gliding&&!this.races.reserve.has(p.id),'先结束手里的活动吧')
      return this.calls.visit(p,m)
    }
    if(m.t==='race'){
      requireThat(this.throttle.race(p.id),'跑道操作太频繁了')
      return this.races.handle(p,m)
    }
    if(p.runner||this.races.reserve.has(p.id)){
      if(['move','snap','chalk','photo'].includes(m.t))return
      requireThat(['chat','logout','block','report'].includes(m.t),'请先离开跑道')
    }
    if(m.t==='fly'){
      requireThat(this.throttle.fly(p.id),'指令太快，稍等一下')
      return this.air.handle(p,m)
    }
    if(p.gliding){
      if(['move','snap','chalk','photo'].includes(m.t))return
      requireThat(['logout','block','report'].includes(m.t),'请先收好纸飞机')
    }
    if(m.t==='ride')return this.rides.handle(p,m)
    if(p.cycle){
      if(['move','snap','chalk','photo'].includes(m.t))return
      requireThat(['chat','logout','block','report'].includes(m.t),'请先下车再继续')
    }
    if(m.t==='bird')return this.shuttles.handle(p,m)
    if(m.t==='hunt')return this.hunts.handle(p,m)
    if(m.t==='move')return away(p)?undefined:this.move(p,m)
    if(away(p)&&!['logout','block','report'].includes(m.t)&&!(m.t==='gesture'&&m.op==='quiet')){
      if((m.t==='snap'&&m.op==='out')||m.t==='chalk'&&m.op==='unwatch'||m.t==='photo'&&m.op==='leave')return
      requireThat(false,'请先结束课间活动')
    }
    if(m.t==='snap'&&m.op==='out')return this.snap.leave(p)
    const check=Object.hasOwn(this.throttle,m.t)?this.throttle[m.t]:this.throttle.other
    if(m.t!=='logout') requireThat(check(p.id),'操作过于频繁，请稍后再试')
    switch(m.t){
      case 'logout':
        if (!p.guest)this.db.q('DELETE FROM sessions WHERE uid=?').run(p.id)
        this.end(p,'已退出登录')
        return
      case 'fountain':return this.fountain.wave(p)
      case 'stone':return this.stone.handle(p,m)
      case 'hall':return this.hall.handle(p,m)
      case 'lunch':return this.restaurant.handle(p,m)
      case 'stroll':return this.strolls.handle(p,m)
      case 'pitch':return this.pitch.handle(p,m)
      case 'play':return p.channel.send({t:'play',online:this.people.size,games:pickupBoard(this,p)})
      case 'gesture':return this.gestures.event(p,m)
      case 'look': {
        this.gestures.leave(p)
        const look=appearance(m.look)
        if(!p.guest) this.db.q('UPDATE students SET look=? WHERE id=?').run(JSON.stringify(look),p.id)
        p.look=look
        this.broadcast({t:'player',player:publicProfile(p)})
        return
      }
      case 'chat': {
        const message={t:'chat',id:p.id,name:p.name,text:text(m.text,180,'消息'),at:Date.now()}
        this.broadcast(message,r=>!away(r)&&near(p.pose,r.pose,32)&&!mutualMute(p,r))
        return
      }
      case 'mail':return this.post.handle(p,m)
      case 'read': return this.read(p,m)
      case 'thread': return this.echoes.handle(p,m)
      case 'story': case 'delete': return this.story(p,m)
      case 'use': return this.use(p,m)
      case 'hoop': return this.hoops.handle(p,m)
      case 'chalk': return this.board.handle(p,m)
      case 'snap': return this.snap.handle(p,m)
      case 'photo': return this.photo.handle(p,m)
      case 'favorite': {
        requireThat(!p.guest,'请先注册再保存常用座位')
        const id=m.id===''?'':identifier(m.id)
        requireThat(!id || (p.seat===id && this.states.get(id)===p.id),'请先在想保存的座位上坐下')
        this.db.saveFavorite(p.id,id)
        p.favorite=id
        this.account(p)
        return
      }
      case 'report': case 'block': case 'friend': return this.social(p,m)
      case 'buy': case 'hold': case 'consume': case 'give': case 'drop': case 'pickup':
        return this.inventory(p,m)
      default: requireThat(false,'未识别的操作')
    }
  }
}
