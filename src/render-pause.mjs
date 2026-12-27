// Only the main scene can suspend walking. Portrait previews have independent
// WebGL contexts and dialog fields must retain focus and IME composition.
export function renderPause(canvas,onLoss,onRestore){
 const panel=document.getElementById('renderAlert')
 let resume=null,signal=null,linger,show,gl=null,epoch=0
 function lost(e){
  e?.preventDefault()
  if(signal)return
  epoch++
  signal=new Promise(ok=>{resume=ok})
  onLoss()
  show=setTimeout(()=>{panel.hidden=false},210)
  linger=setTimeout(()=>{panel.querySelector('small').hidden=false},10000)
 }
 function restore(){
  if(!signal)return
  clearTimeout(show);clearTimeout(linger)
  panel.hidden=true;panel.querySelector('small').hidden=true
  signal=null
  const next=resume;resume=null
  try{onRestore()}finally{next()}
 }
 // Register before game shortcuts. Plain text, editing, dialogs and the
 // non-WebGL album stay usable. Key releases still reach the controls.
 addEventListener('keydown',e=>{
  if(!signal||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.target?.closest?.('input,textarea,select,dialog,[contenteditable],#liveModal,#viewer'))return
  if(/^(Arrow|Key|Digit|Shift|Space)/.test(e.code)){
   e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 return {
  watch(context){
   // WebGLRenderer installs its own listeners in the constructor. Let it
   // replace the driver state before resetting the projection and shadows.
   if(gl)return
   gl=context
   canvas.addEventListener('webglcontextlost',lost)
   canvas.addEventListener('webglcontextrestored',restore)
  },
  get paused(){return signal!==null},
  get epoch(){return epoch},
  async wait(){
   // Browser task order varies. GPU calls can already be disabled while
   // the event is waiting behind a chain of high-priority scheduler yields.
   while(signal||gl?.isContextLost()){
    if(!signal)lost()
    await signal
   }
  }
 }
}
