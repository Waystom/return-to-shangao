// A heat is anchored to the server's monotonic clock. Only local, unacknowledged
// edges are speculated. Other lanes always follow the applied edge stream.
import {advance,power,gesture,heat,clamp} from '../../shared/track.mjs'

function copy(h){
 return {...h,rows:h.rows.map(a=>({...a,marks:a.marks.slice()}))}
}
function apply(h,e){
 advance(h,e.tick)
 if(e.value===2)return gesture(h,e.who)
 return power(h,e.who,e.value,e.tick)
}
export function shift(now=()=>performance.now()){
 let group,base,guess,origin=0,paused=null,me=0,mine=[],seq=0
 let inputs=[],verified=false,last=-5000
 function clock(){
  if(paused!=null)return paused
  const t=now()-origin
  return last=Math.max(last,t)
 }
 function reset(data,dt,full){
  const fresh=full&&(!group||data.game!==group.game)
  const t=data.elapsed+clamp(data.lag||dt*.5||0,0,172)
  const time=now()
  if(fresh||paused!=null||data.paused||Math.abs(time-origin-t)>220){
   origin=time-t
   last=-5000
  }else origin+=(time-origin-t)*.22
  if(!full&&!data.h)return
  base=data.h||heat(data.mode,data.group.length)
  if(full){
   me=data.me;group=data
   paused=data.phase==='lobby'||data.paused?data.elapsed:null
  }
  if(fresh){
   seq=0;mine=[]
   verified=false;inputs=[]
  }
  if(group.phase!=='run'||paused!=null)mine=[]
  seq=Math.max(seq,data.seq||0)
  // Losing the connection means part of the race might be missing. Never
  // fabricate a replay to fill that gap, even if the result is still valid.
  if(data.paused||full&&data.phase==='run'&&fresh&&data.h?.time>0)inputs=null
  if(full&&data.phase==='done'&&inputs&&!verified){
   const proof=film(data.h.end)
   verified=data.h.rows.every((r,i)=>{
    const q=proof.rows[i]
    return !r.cut&&q.finish===r.finish&&q.exchange===r.exchange&&q.marks.join()===r.marks.join()
   })
  }
  mine=mine.filter(p=>p.seq>data.seq)
  guess=null
 }
 function edge(m){
  if(!group||group.phase!=='run'||m.game!==group.game)return
  if(m.who===me)mine=mine.filter(e=>e.seq>m.seq)
  if(m.ok){
   if(inputs){
    if(inputs.length>=1230)inputs=null
    else inputs.push({tick:m.tick,who:m.who,value:m.value})
   }
   apply(base,m)
  }
  guess=null
 }
 function predict(t=clock()){
  if(!base)return null
  if(!guess){
   guess=copy(base)
   for(const e of mine)apply(guess,e)
  }
  return advance(guess,t)
 }
 function input(value){
  if(!group||group.phase!=='run'||paused!=null)return null
  const tick=Math.floor(clock())
  const e={who:me,tick,value,seq:seq+1}
  if(!apply(predict(tick),e))return null
  mine.push(e);seq++
  return value===2?{op:'finish',seq}:{op:'hold',seq,down:value}
 }
 function film(t){
  const n=heat(group.mode,group.group.length)
  for(const e of inputs){
   if(e.tick>t)break
   apply(n,e)
  }
  return advance(n,t)
 }
 function clear(){group=null;base=guess=null;mine=[];inputs=null;verified=false}
 return {reset,predict,clock,clear,input,edge,film,
  get verified(){return verified},get events(){return inputs?.length}}
}
