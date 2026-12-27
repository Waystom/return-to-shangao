// A suspended page must be allowed to wake up before its connection is
// judged. Probe again on foregrounding, never charge hidden time as RTT.
export function pulse(send,lost,sample,clock=performance){
 let timer,n=0,last=-Infinity,miss=0,waiting=false,stopped=false
 function arm(ms,fn){
  clearTimeout(timer)
  timer=setTimeout(fn,ms)
 }
 function issue(){
  if(stopped||document.hidden)return
  last=clock.now();waiting=true
  n=(n+1)&65535
  arm(5500,timeout)
  send(n)
 }
 function timeout(){
  if(stopped||document.hidden||!waiting)return
  if(!miss++){issue();return}
  stop();lost()
 }
 function wake(){
  if(stopped||document.hidden||clock.now()-last<850&&waiting)return
  miss=0;issue()
 }
 function visibility(){
  if(document.hidden){waiting=false;clearTimeout(timer)}
  else wake()
 }
 function stop(){
  stopped=true;waiting=false;clearTimeout(timer)
  document.removeEventListener('visibilitychange',visibility)
 }
 function receive(seq){
  if(stopped||document.hidden||!waiting||seq!==n)return
  waiting=false;miss=0
  sample(Math.max(1,Math.round(clock.now()-last)))
  arm(8500,issue)
 }
 document.addEventListener('visibilitychange',visibility)
 arm(900,issue)
 return {wake,stop,receive}
}
