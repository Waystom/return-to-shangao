// A trip uses its own short-lived socket. No student, story, writer or 3D pose is attached.
const slot='sg123.trip'
function ticket(code){
 try{
  const t=JSON.parse(sessionStorage.getItem(slot))
  if(t?.code===code&&/^[\w-]{24}$/.test(t.key))return t.key
 }catch{}
}
export function companions(code,stops,station,update){
 let key=ticket(code),ws,timer,timeout,tries=0,ended=false
 const state={me:-1,people:[],paired:0,status:'wait',error:''}
 function end(notify=false){
  clearTimeout(timer);clearTimeout(timeout)
  const s=ws;ws=null
  if(!s)return
  if(notify&&state.status==='online'&&s.readyState===1)s.send(JSON.stringify({t:'find',op:'depart'}))
  s.close()
 }
 function send(op,at){
  if(state.status!=='online'||ws?.readyState!==1)return
  ws.send(JSON.stringify({t:'find',op,at}))
 }
 function fail(message){
  end()
  state.error=message;state.status='error';state.people=[]
  update(state)
 }
 function connect(){
  if(ended)return
  end()
  const url=new URL('/live',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  let s
  try{s=ws=new WebSocket(url)}catch{return fail('这个浏览器暂时无法同行。')}
  timeout=setTimeout(()=>s.close(),14000)
  s.onopen=()=>{
   if(ws!==s)return
   s.send(JSON.stringify({t:'find',op:'join',code,stops,at:station().at,...(key?{key}:{})}))
  }
  s.onclose=()=>{
   if(ws!==s)return
   clearTimeout(timeout)
   if(++tries>4)return fail('同行连接已中断，仍可自己逛。')
   state.status='wait';state.people=[]
   update(state)
   timer=setTimeout(connect,Math.min(4200,900*tries))
  }
  s.onmessage=e=>{
   if(ws!==s)return
   const m=JSON.parse(e.data)
   if(m.t==='error')return fail(m.message)
   if(m.t!=='find'||m.code!==code)return
   state.people=m.people;state.paired=m.paired||0
   if(m.op==='welcome'){
    clearTimeout(timeout);tries=0
    key=m.key
    try{sessionStorage.setItem(slot,JSON.stringify({code,key}))}catch{}
    state.me=m.me;state.status='online'
    // Include local stamps made while disconnected, once. Resending is idempotent.
    const {at,marks}=station(),own=state.people.find(p=>p.i===state.me)
    for(let j=0;j<stops.length;j++)if((marks&~own.marks)&(1<<j)){
     send('remember',j)
    }
    if(at!==own.at)send('page',at)
   }
   update(state)
  }
 }
 connect()
 return {state,send,close(){
  ended=true;end(true)
  try{if(ticket(code)===key)sessionStorage.removeItem(slot)}catch{}
 }}
}
