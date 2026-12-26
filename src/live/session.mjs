import {poseVersion,PoseStream} from '../../shared/pose-stream.mjs'
// One room on the same origin. Never ship a password in a link or save it locally.
export const store={
 get(k,fallback=null){try{return JSON.parse(localStorage.getItem('sg120.'+k))??fallback}catch{return fallback}},
 set(k,v){try{if(v==null)localStorage.removeItem('sg120.'+k);else localStorage.setItem('sg120.'+k,JSON.stringify(v));return true}catch{return false}}
}
export class Session{
 constructor(notify){
  this.notify=notify;this.id='';this.active=false;this.ready=false
  this.players=new Map();this.stories=new Map();this.drops=new Map()
  this.fixtures={};this.weather=null;this.account={balance:0,bag:{},friends:[],blocked:[]}
  this.nick='';this.courts=new Map();this.here=0;this.fails=0;this.token=store.get('token','')
  addEventListener('online',()=>{if(!this.ready&&this.retry)this.reopen()})
  addEventListener('pagehide',()=>{if(this.ws)this.ws.close()})
  addEventListener('pageshow',e=>{if(e.persisted&&this.active&&!this.ready)this.reopen()})
 }
 get me(){return this.players.get(this.id)}
 blocked(id){return !!this.account.blocked?.some(f=>f.id===id)}
 send(data){
  if(!this.ready||this.ws?.readyState!==1){
   if(data.t!=='move')this.notify({t:'error',request:data.t,message:'未连接校园，请稍后再试'})
   return false
  }
  if(data.t==='move'&&this.ws.bufferedAmount>24576)return false
  this.ws.send(JSON.stringify(data));return true
 }
 close(logout=false){
  clearTimeout(this.retry);this.retry=null;this.active=false
  if(logout){
   if(this.ready)this.send({t:'logout'})
   store.set('token',null);this.token=''
  }
  this.ready=false
  this.ws?.close();this.ws=null
 }
 reopen(){this.open(!this.guest&&this.token?{t:'resume',token:this.token}:{t:'guest',nick:this.nick,look:this.me?.look||{}})}
 open(auth){
  this.nick=auth.t==='guest'?auth.nick||'':''
  clearTimeout(this.retry);this.retry=null
  this.ws?.close();this.ready=false
  const ws=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live')
  ws.binaryType='arraybuffer'
  const stream=new PoseStream()
  const deadline=setTimeout(()=>{if(ws.readyState!==3)ws.close()},17000)
  let pending=true,done=false
  ws.onopen=()=>{if(this.ws===ws){ws.send(JSON.stringify({...auth,storyIndex:true,poseFormat:this.plain?0:poseVersion}));auth=null}}
  ws.onmessage=e=>{
   if(this.ws!==ws)return
   let m
   try{
    if(typeof e.data==='string'){m=JSON.parse(e.data);stream.event(m)}
    else m=stream.read(e.data)
   }catch{
    // Never apply a partial or stale frame. Rebuild the full session in
    // legacy mode if this environment cannot decode the optional stream.
    this.plain=true
    ws.close(4000,'reset positions')
    return
   }
   if(m.t==='bye'||(pending&&m.t==='error')){
    clearTimeout(deadline);done=true
    if(m.retryable){
     this.ready=false;ws.close();this.ws=null
     if(!this.active){this.notify({...m,t:'denied'});return}
     this.notify({...m,t:'offline'})
     this.retry=setTimeout(()=>this.reopen(),Math.max(2000,(+m.retryAfter||4)*1000)+Math.random()*1200)
     return
    }
    if(m.t==='bye'||m.request==='resume'){if(m.t!=='bye'&&store.get('token')===this.token)store.set('token',null);this.token=''}
    const previous=this.active;this.close()
    this.notify({...m,t:previous?'ended':'denied'});return
   }
   if(m.t==='welcome'){
    clearTimeout(deadline);pending=false
    m.reconnect=this.active;this.active=this.ready=true
    this.fails=0;this.id=m.id;this.guest=m.guest
    if(!m.guest){this.token=m.token||this.token;store.set('token',this.token)}
    this.courts=new Map((m.hoops||[]).map(g=>[g.id,g]))
    this.account=m.account;this.weather=m.weather
    this.players=new Map(m.players.map(p=>[p.id,p]))
    this.stories=new Map(m.stories.map(s=>[s.id,s]))
    this.drops=new Map(m.drops.map(d=>[d.id,d]));this.fixtures=m.fixtures
   }
   if(m.t==='hoop'){
    m.previousKind=this.courts.get(m.id)?.kind
    if(m.game)this.courts.set(m.id,m.game)
    else this.courts.delete(m.id)
   }
   if(m.t==='poses'){
    for(const {id,...p} of m.poses){
     const who=this.players.get(id)
     if(who&&id!==this.id){who.pose=p;who.received=performance.now()}
    }
    return
   }
   if(m.t==='player'){
    const prev=this.players.get(m.player.id)
    if(prev&&JSON.stringify(prev.look)===JSON.stringify(m.player.look))m.player.look=prev.look
    this.players.set(m.player.id,m.player)
   }
   if(m.t==='leave'){m.name=this.players.get(m.id)?.name;this.players.delete(m.id)}
   if(m.t==='account'){this.account=m.account;if(this.me)this.me.held=m.account.held||''}
   if(m.t==='weather')this.weather=m.weather
   if(m.t==='story'||m.t==='reading'&&this.stories.has(m.story.id)&&!this.blocked(m.story.owner))this.stories.set(m.story.id,m.story)
   if(m.t==='delete')this.stories.delete(m.id)
   if(m.t==='fixture'){
    m.before=this.fixtures[m.id]
    if(m.value)this.fixtures[m.id]=m.value
    else delete this.fixtures[m.id]
   }
   if(m.t==='drop')this.drops.set(m.drop.id,m.drop)
   if(m.t==='pickup')this.drops.delete(m.id)
   this.notify(m)
  }
  ws.onclose=()=>{
   clearTimeout(deadline)
   if(done||this.ws!==ws)return
   this.ready=false
   if(!this.active){this.notify({t:'denied',message:'暂时无法连接校园服务器，请检查网络后重试。'});return}
   this.notify({t:'offline'})
   this.retry=setTimeout(()=>this.reopen(),Math.min(14000,900*Math.pow(1.6,this.fails++))*(.8+Math.random()*.4))
  }
 }
}
export const distance=(a,b)=>!a||!b?Infinity:Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export function currentClock(t){return new Date(t+28800000).toISOString().slice(11,16)}
export const when=t=>new Date(t+28800000).toISOString().slice(0,16).replace('T',' ')
export const goods={water:['矿泉水',2,'喝掉'],tea:['柠檬茶',4,'喝掉'],bread:['红豆面包',5,'吃掉'],book:['方格本',6,'']}
