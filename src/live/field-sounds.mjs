// Original dry Sound ambience edited to seamless loops. All media
// stays on this origin. Nothing fetched or decoded until audio is enabled.
const paths={ring:'sound/ring',wheel:'sound/wheel',palm:'sound/palm',bell:'radio/bell',fold:'sound/fold',leaves:'sound/leaves',eaves:'sound/eaves',canal:'sound/canal'}
export function fieldSounds(ctx,out,emit){
 const buffers=new Map(),pending=new Map(),layers=new Map()
 const nudge=(node,k,t,delay)=>node.setTargetAtTime(k,t,delay)
 function load(id){
  if(!Object.hasOwn(paths,id)||buffers.has(id)||pending.has(id))return
  const request=new AbortController()
  const timer=setTimeout(()=>request.abort(),12000)
  pending.set(id,true)
  fetch('assets/'+paths[id]+'.mp3',{signal:request.signal}).then(r=>{
   if(!r.ok)throw Error('sound unavailable')
   return r.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
   buffers.set(id,buffer);pending.delete(id)
  }).catch(()=>{
   // Retain the built-in environment if a device cannot decode MP3.
   pending.set(id,false)
  }).finally(()=>clearTimeout(timer))
 }
 function blend(id,t,value,pan=0,rate=1){
  const amount=value>.004?value:0
  let layer=layers.get(id)
  if(!layer){
   if(amount===0)return
   if(!buffers.has(id)){load(id);return}
   const gain=ctx.createGain(),source=ctx.createBufferSource(),side=ctx.createStereoPanner?.()
   source.buffer=buffers.get(id)
   source.loop=true
   source.connect(gain)
   if(side)gain.connect(side).connect(out)
   else gain.connect(out)
   gain.gain.value=0
   source.playbackRate.value=rate
   source.start(t,Math.random()*source.buffer.duration)
   layer={source,level:gain.gain,pan:side?.pan,zero:0,last:-1}
   layers.set(id,layer)
  }
  if(amount===0){
   layer.zero||=t
   if(t-layer.zero>4.5){
    layer.source.stop()
    layer.source.disconnect()
    layers.delete(id)
    return
   }
  }else layer.zero=0
  if(layer.last!==amount){
   nudge(layer.level,amount,t,amount===0?.28:.57)
   layer.last=amount
  }
  if(amount){
   if(layer.pan)nudge(layer.pan,pan,t,.18)
   nudge(layer.source.playbackRate,rate,t,id==='wheel'?.19:1.3)
  }
 }
 function area(t,space,w,gust){
  const {water,trees,cover,pan}=space
  const dry=1-w.rain,open=1-.93*cover
  if(space.roll>0||layers.has('wheel'))blend('wheel',t,.32*Math.min(1,space.roll/4.9),-.06,.46+.116*space.roll)
  blend('canal',t,.419*water*open*(.65+.35*dry),pan,.976+.04*gust)
  blend('leaves',t,(.092+.165*w.wind)*trees*open*dry*(w.birds?1:.35),.083,.942+.098*gust)
  blend('eaves',t,w.rain*(cover===1?.185:cover?.486:.326),.09,.94+.089*w.rain)
 }
 function hit(id,v,pan=0,rate=1){
  const buffer=buffers.get(id)
  if(!buffer){load(id);return false}
  const node=ctx.createBufferSource(),gain=ctx.createGain(),side=ctx.createStereoPanner?.()
  node.buffer=buffer;node.playbackRate.value=rate
  gain.gain.value=v
  node.connect(gain)
  if(side){side.pan.value=pan;gain.connect(side).connect(out)}
  else gain.connect(out)
  emit(node,ctx.currentTime+.005,buffer.duration/rate)
  return true
 }
 return {area,hit,load}
}
