// No remote media, microphone or background playback. Decode on an explicit tap.
// A single source is shared by the break bell and the sound rounds in this tab.
export function makePlayer(){
 const buffers=new Map(),$=s=>document.getElementById(s)
 let ctx,turn=0,current=null,rest,raf=0
 function stop(complete=false){
  turn++;clearTimeout(rest);cancelAnimationFrame(raf)
  if(current){
   current.node.onended=null
   current.node.stop();current.node.disconnect()
   current=null
  }
  const button=$('tune')
  if(button){
   const played=button.dataset.state==='playing'
   if(played||button.dataset.state==='loading'){
    button.dataset.state=played?'replay':'ready'
    $('tuneStatus').textContent=played?'再听一次':button.dataset.start
    button.setAttribute('aria-pressed','false')
    const hand=$('tuneHand')
    if(hand)hand.style.left=complete?'100%':'0%'
   }
  }
  if(ctx)rest=setTimeout(()=>{if(ctx.state==='running')ctx.suspend().catch(()=>{})},1200)
 }
 async function load(id,signal){
  if(buffers.has(id))return buffers.get(id)
  const res=await fetch('assets/radio/'+id+'.mp3',{signal})
  if(!res.ok)throw Error('load')
  const sound=await ctx.decodeAudioData(await res.arrayBuffer())
  buffers.set(id,sound)
  return sound
 }
 function display(buffer){
  const canvas=$('tuneLine')
  if(!canvas)return
  const g=canvas.getContext('2d'),samples=buffer.getChannelData(0)
  g.clearRect(0,0,canvas.width,canvas.height)
  g.fillStyle='#fae5b1'
  const size=Math.ceil(samples.length/84)
  for(let i=0;i<84;i++){
   let peak=0
   for(let j=i*size;j<(i+1)*size&&j<samples.length;j++)peak=Math.max(peak,Math.abs(samples[j]))
   const height=Math.max(2,Math.round(63*Math.pow(peak,.46)))
   g.fillRect(i*5,(68-height)/2,3,height)
  }
 }
 async function play(id){
  const b=$('tune')
  if(!b)return
  if(['playing','loading'].includes(b.dataset.state))return stop()
  stop();clearTimeout(rest)
  const at=turn
  b.dataset.state='loading';b.setAttribute('aria-pressed','true')
  $('tuneStatus').textContent='正在载入…'
  let alarm
  const abort=new AbortController()
  try{
   const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
   if(!ctx||ctx.state==='closed')ctx=new Audio()
   const [sound]=await Promise.race([
    Promise.all([load(id,abort.signal),ctx.resume()]),
    new Promise((_,reject)=>alarm=setTimeout(()=>{abort.abort();reject(Error('timeout'))},9500))
   ])
   if(at!==turn||!b.isConnected||document.hidden)return
   if(ctx.state!=='running')throw Error('paused')
   display(sound)
   const node=ctx.createBufferSource();node.buffer=sound
   node.connect(ctx.destination)
   current={node}
   node.onended=()=>{if(at===turn)stop(true)}
   b.dataset.state='playing';$('tuneStatus').textContent='停止播放'
   const hand=$('tuneHand'),start=ctx.currentTime
   node.start()
   const update=()=>{
    if(at!==turn||!hand?.isConnected)return
    hand.style.left=100*Math.min(1,(ctx.currentTime-start)/sound.duration)+'%'
    raf=requestAnimationFrame(update)
   }
   update()
  }catch{
   if(at!==turn||!b.isConnected)return
   stop()
   b.dataset.state='error';$('tuneStatus').textContent='点此重试'
   const sub=$('tuneText')
   if(sub){
    sub.hidden=false
    $('tuneSub')?.setAttribute('aria-expanded','true')
    $('tuneWarning').textContent='音频暂不可用，读字幕也能得满分。'
   }else $('tuneWarning').textContent='铃声暂不可用，可直接看下方广播。'
  }finally{clearTimeout(alarm)}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {play,stop}
}

const notices=[
 ['食堂前球场','下课了，去投三球。可以自己练，也可以把对决链接发给同学。','去球场','court=c1','ball'],
 ['三号楼临河窗台','想起那间靠河的教室了吗？留一句话，写给当时的自己。','在窗边写','note=83','note'],
 ['钟楼前的泮池','闭上眼，听听那场雨。在水面的倒影前，试写一段回忆。','去泮池','spot=2&time=1&sky=rain&write=1','story'],
 ['蒙子桥南','从三号楼走过来，隔着一条河就是体艺馆。还记得那次课后吗？','在桥边写','note=74','note'],
 ['教学楼走廊','从办公室出发，经过四间教室，去河边的窗台看看。','走一遍','walk=14&time=0','walk'],
 ['北校区图书馆','那些后来没读完的书，你还记得书名吗？','在书架旁写','note=47','note']
]
export const startingNotice=()=>Math.floor(Date.now()/600000)%notices.length
export const todaysNotice=n=>notices[n%notices.length]
export const radioIcon='<svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.65" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M3 9 18 2M7 13h3m-3 3h3"/><rect x="3" y="8" width="18" height="13" rx="2"/><circle cx="16" cy="14.5" r="2.6"/></svg>'
const button=(action,label,cls='',extra='')=>'<button type="button" data-find="'+action+'" class="'+cls+'" '+extra+'>'+label+'</button>'
const tuner=(bell,index=0)=>{
 const text=bell?'听下课铃':'播放声音'
 return '<div class="airBox"><div class="airCase">'+
  '<div class="airSpeaker" aria-hidden="true"></div><div class="airDial"><div class="airScale" aria-hidden="true"><canvas width="420" height="68" id="tuneLine"></canvas><i id="tuneHand"></i></div>'+
  '<div class="airMeter"><span>SHANGAO</span><b>'+(bell?'课 间 铃':'第 0'+(index+1)+' 段')+'</b></div></div>'+
  button('listen','<span class="airKnob"><i></i></span><span id="tuneStatus" aria-live="polite">'+text+'</span>','airSwitch','id="tune" data-start="'+text+'" data-state="ready" aria-pressed="false"')+
  '</div></div><small id="tuneWarning" role="status"></small>'
}
export function broadcast(n){
 const [place,copy,name]=todaysNotice(n)
 return '<div class="airNews"><div><b>'+place+'</b>'+button('tuneNext','换一条 ↻')+'</div><div><p>'+copy+'</p>'+button('tuneGo',name+' ›')+'</div></div>'
}
export function station(n,invited,again,record){
 return '<section class="airStation">'+tuner(true)+
  (invited?'':'<aside id="airBulletin" aria-live="polite">'+broadcast(n)+'</aside>')+
  '<div class="findIntro"><h3>'+(invited?'同学喊你来听五段声音。':'听声猜校园')+'</h3>'+
  '<p>五段声音，各选一个最像的地点。答对得 100 分，可以重听，也可以看字幕。</p>'+
  (invited?button('join','加入同学局','findPrimary')+'<small>最多 8 人，各自作答。只显示颜色、进度和分数。</small>':
  '<div class="findOptions">'+button('today','<b>'+(again?'继续今天的题':'今日五段')+'</b><small>'+record+'</small>','findPrimary')+button('create','<b>约同学比一局</b><small>发链接　·　最多 8 人</small>','findFriend')+'</div>')+
  '<small>铃声和题目均为游戏拟音，手动点播。无需登录或加载三维校园。</small></div></section>'
}
export function listening(card,index,image,opt){
 const {shared,hint,pick,row}=opt
 const rank=shared?'<div id="findRank"></div>':''
 if(row){
  return '<section class="airReveal"><img alt="'+card.name+'" src="'+image(card)+'"><div class="findVerdict"><div><b>'+card.name+'</b><p>'+
   (row.correct?'听出来了':('你选了'+card.options[row.pick].name))+(row.hint?' · 用过提示':'')+'</p></div><strong>+'+row.points+'</strong></div>'+
   '<p class="airMemory">'+card.memory+'</p><div class="findCommands">'+button('next',index===4?'看成绩单':'下一段　→','findPrimary')+'</div>'+rank+'</section>'
 }
 return '<section class="airListen">'+tuner(false)+
  '<div class="airQuestion"><b>你觉得这是哪儿？</b>'+button('caption','声音字幕','airSub','id="tuneSub" aria-controls="tuneText" aria-expanded="false"')+'</div>'+
  '<p id="tuneText" hidden>'+card.caption+'</p>'+
  '<div class="airChoices" role="group" aria-label="选择一个地点">'+card.options.map((v,i)=>button('pick'+i,'<img alt="" src="'+image(v)+'"><span>'+v.name+'</span>','airChoice','aria-pressed="'+(pick===i)+'"')).join('')+'</div>'+
  (hint?'<p class="airClue">'+card.hint+' <small>本题最高 80 分</small></p>':'')+
  '<div class="findCommands">'+(hint?'':button('hint','提示 · 八折','findFriend','id="findHint"'))+button('pin','先选一个地点','findPrimary','id="findConfirm" disabled')+'</div>'+
  rank+'</section>'
}
export const soundTitle=n=>n===500?'每一声，你都记得。':n>=360?'一听就知道是哪里。':n>=200?'还有几声，想再听一遍。':'重温那些课间的声音。'
