// node qa/crowd.mjs [--desktop|--mobile] [--smooth] [--seconds=5]
// One real WebGL scene at a time. The mobile case emulates touch, DPR and
// viewport on this host GPU; it does not estimate a particular phone's FPS.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {setTimeout as wait} from 'node:timers/promises'
import {WebSocket} from 'ws'
import {chromium} from 'playwright-core'
import {start} from '../server/start.mjs'

const flag=k=>process.argv.includes('--'+k)
const seconds=Number(process.argv.find(a=>a.startsWith('--seconds='))?.split('=')[1]||5)
assert.ok(seconds>=2&&seconds<=40&&! (flag('desktop')&&flag('mobile')))
const round=x=>Math.round(x*10)/10
const pct=(values,q)=>round([...values].sort((a,b)=>a-b)[Math.max(0,Math.ceil(values.length*q)-1)]||0)
// Browser-side timing. Count main-camera renders of actual skinned student
// meshes, not RAF callbacks, scene nodes, nametags or just connected sockets.
function probe(){
  const q=globalThis.__qa,cam=q.cam(),renderer=q.renderer(),scene=q.scene()
  const {T,live}=q,gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
  const gates=q.locs[0]
  q.pos(gates[1],gates[2],0,.135,0,0,64)
  cam.updateMatrixWorld(true)
  const origin=live.motion.getPose(),spots=[]
  // Stand only on walkable paving. Leave room for a short moving loop. Check
  // both ends lie inside the camera, including the narrow portrait viewport.
  for(let j=0;j<24;j++)for(let k=-6;k<=6;k++){
    const x=origin.x+(k+(j%2?.25:-.25))*1.26,y=origin.y+2.43+j*1.32,z=q.height(x,y)
    const fits=[-1,1].every(a=>[-1,1].every(b=>{
      const u=x+a*.48,v=y+b*.43,p=new T.Vector3(u,z+1.05,-v).project(cam)
      return q.can(u,v,0)&&Math.abs(q.height(u,v)-z)<.11&&Math.abs(p.x)<.91&&Math.abs(p.y)<.89&&Math.abs(p.z)<1
    }))
    if(fits&&q.can(x,y,0))spots.push({x,y,z})
  }
  spots.sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y))
  const frames=[],long=[]
  if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
    new PerformanceObserver(batch=>{
      for(const entry of batch.getEntries())long.push({at:entry.startTime,ms:entry.duration})
    }).observe({type:'longtask'})
  }
  const before=live.motion.render
  const bodies=new Map()
  let frame=null
  live.motion.render=function(...args){
    const t=performance.now()
    const result=before.apply(this,args)
    frame={at:t,actors:performance.now()-t,online:live.session.players.size}
    bodies.clear()
    return result
  }
  const meshBefore=T.SkinnedMesh.prototype.onAfterRender
  T.SkinnedMesh.prototype.onAfterRender=function(r,s,c,g,...args){
    meshBefore.call(this,r,s,c,g,...args)
    if(frame&&c===cam&&scene===s){
      let group=this
      while(group&&group.name!=='同学')group=group.parent
      if(group)bodies.set(group.id,(g.index?.count||g.attributes.position.count)/3)
    }
  }
  const end=scene.onAfterRender
  scene.onAfterRender=function(r,s,c){
    end.call(this,r,s,c)
    if(!frame||cam!==c)return
    const tris=[...bodies.values()]
    frames.push({...frame,drawn:tris.length,high:tris.filter(n=>n>15000).length,
      triangles:tris.reduce((a,b)=>a+b,0),total:r.info.render.triangles,calls:r.info.render.calls,
      ids:[...bodies.keys()],submit:performance.now()-frame.at})
    frame=null
  }
  globalThis.crowd={frames,read(since){
    const ps=[...live.session.players.values()]
    return {frames:frames.filter(f=>f.at>=since),long:long.filter(e=>e.at>=since).map(e=>e.ms),
      live:ps.length,walking:ps.filter(p=>p.pose.action==='walk').length,geos:renderer.info.memory.geometries,
      heap:performance.memory?.usedJSHeapSize/1048576,visible:document.visibilityState}
  }}
  return {origin,spots:spots.slice(0,59),gpu:gl.getParameter(dbg?.UNMASKED_RENDERER_WEBGL||gl.RENDERER),
    drawSize:[gl.drawingBufferWidth,gl.drawingBufferHeight],profile:document.querySelector('#graphics').textContent,
    transferMB:performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)/1048576}
}

function summary(sample){
  const {frames,live,walking,geos,heap,long,visible}=sample
  assert.equal(visible,'visible')
  assert.ok(frames.length>=3,'Not enough scene renders: '+frames.length)
  const gaps=frames.slice(1).map((f,i)=>f.at-frames[i].at)
  const fields=(key,q=.5)=>pct(frames.map(f=>f[key]),q)
  return {live,walking,frames:frames.length,drawn:fields('drawn'),minDrawn:fields('drawn',0),
    high:fields('high'),unique:new Set(frames.flatMap(f=>f.ids)).size,
    avatarTris:fields('triangles'),sceneTris:fields('total'),calls:fields('calls'),geos,heapMB:round(heap),
    fps:round(1000*gaps.length/(frames.at(-1).at-frames[0].at)),gap50:pct(gaps,.5),gap95:pct(gaps,.95),
    gapMax:pct(gaps,1),actors50:fields('actors'),actors95:fields('actors',.95),actorsMax:fields('actors',1),
    submit50:fields('submit'),longTasks:long.length,worstTask:pct(long,1)}
}

async function run(browser,mobile){
  const tmp=mkdtempSync(join(tmpdir(),'sg124-crowd-'))
  const peers=[],errors=[]
  const device=mobile?'mobile-emulation':'desktop'
  const config=mobile?{viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true}
    :{viewport:{width:1420,height:810},deviceScaleFactor:1}
  let app,page,timer,spots,url
  const emit=(name,values)=>console.log(JSON.stringify({device,name,...values}))
  async function joinPeer(i){
    const ws=new WebSocket(url+'/live',{origin:url})
    const guest={ws,i}
    peers.push(guest)
    ws.on('error',e=>errors.push(e.message))
    await once(ws,'open',{signal:AbortSignal.timeout(10000)})
    const hello=once(ws,'message',{signal:AbortSignal.timeout(10000)})
    ws.send(JSON.stringify({t:'guest',look:{shape:i%4,hair:i%9,tint:i%5,stature:i%7,skin:i%6,
      uniform:(i*3)%4,trim:(i*5)%6,glasses:i%5,bag:(i*5)%6}}))
    const data=JSON.parse(String((await hello)[0]))
    assert.equal(data.t,'welcome',data.message)
    ws.on('message',raw=>{
      if(raw[6]===101||raw[6]===98){
        const m=JSON.parse(String(raw))
        if(m.t==='error'||m.t==='bye')errors.push(m.message)
      }
    })
    move(guest)
  }
  function move({i,ws},time=null){
    const p=spots[i],moving=time!==null,a=(time||0)*3.5+i*2.4
    const pose={...p,u:0,pitch:.04,zone:'campus',place:'校门广场',yaw:Math.PI,action:moving?'walk':'idle'}
    if(moving){pose.x+=.46*Math.sin(a);pose.y+=.41*Math.cos(a);pose.yaw=a+Math.PI*.5}
    ws.send(JSON.stringify({t:'move',pose}))
  }
  const clock=()=>page.evaluate(()=>performance.now())
  const readSample=since=>page.evaluate(t=>crowd.read(t),since)
  async function measure(n,moving){
    if(moving){
      const t0=performance.now()
      timer=setInterval(()=>peers.forEach(p=>move(p,(performance.now()-t0)/1000)),100)
    }
    try{
      await wait(900)
      const from=await clock()
      await wait(1000*seconds)
      const report=summary(await readSample(from))
      emit(moving?'moving':'idle',report)
      assert.equal(report.live,n+1)
      assert.ok(report.drawn>=(n?8:1),'Missing avatar draws')
      if(moving)assert.equal(report.walking,n)
    }finally{
      clearInterval(timer)
      if(moving)for(const guest of peers)move(guest)
    }
  }
  try{
    app=await start({host:'127.0.0.1',port:0,capacity:64,path:join(tmp,'temp.sqlite'),origin:'',weatherEnabled:false})
    url='http://127.0.0.1:'+app.port
    page=await browser.newPage(config)
    page.setDefaultTimeout(60000)
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,240));console.error(m.text().slice(0,240))}})
    const entry=performance.now()
    await page.goto(url+'/')
    if(flag('smooth'))await page.locator('#coverGraphics').evaluate(b=>b.click())
    const load=performance.now()
    assert.ok(await page.evaluate(()=>!!window.__qa),'Requires a development build (npm run dev)')
    await page.click('#start')
    await page.waitForFunction(()=>window.__qa?.get().opened&&window.__qa?.live.session.ready)
    const boot=performance.now()
    if(flag('sun'))await page.evaluate(()=>{
      __qa.live.motion.weather.chooseSky('clear')
      __qa.live.motion.weather.choose(0)
      __qa.live.motion.render(__qa.cam())
    })
    const {spots:places,transferMB,...info}=await page.evaluate(probe)
    spots=places
    emit('boot',{...info,places:spots.length,transferMB:round(transferMB),
      coverMs:round(load-entry),startMs:round(boot-load),port:app.port})
    assert.equal(spots.length,59)
    await page.waitForFunction(()=>crowd.frames.length>2)
    await measure(0,false)
    for(const n of [29,59]){
      const from=await clock()
      const count=peers.length
      await Promise.all(Array.from({length:n-count},(_,i)=>joinPeer(count+i)))
      await page.waitForFunction(n=>crowd.frames.at(-1)?.online===n+1&&crowd.frames.at(-1).drawn>7,n)
      await wait(1600)
      const r=await readSample(from)
      const first=r.frames.find(f=>f.online===n+1&&f.drawn>7)
      const last=r.frames.at(-1)
      const full=r.frames.find(f=>f.online===n+1&&f.drawn>=last.drawn)
      emit('join',{online:n+1,firstDrawMs:round(first.at+first.submit-from),stableDrawMs:round(full.at+full.submit-from),
        drawn:last.drawn,actorSumMs:round(r.frames.reduce((t,f)=>t+f.actors,0)),
        actorMaxMs:pct(r.frames.map(f=>f.actors),1),longMaxMs:pct(r.long,1)})
      await measure(n,false)
      await measure(n,true)
      assert.deepEqual(errors,[])
    }
  }finally{
    clearInterval(timer)
    for(const p of peers)p.ws.terminate()
    await page?.close().catch(()=>{})
    await app?.stop()
    rmSync(tmp,{recursive:true,force:true})
  }
}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/google-chrome',
  args:['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage','--disable-background-timer-throttling',
    '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--enable-precise-memory-info']})
try{
  if(!flag('mobile'))await run(browser,false)
  if(!flag('desktop'))await run(browser,true)
  console.log('PASS · 124 crowd')
}finally{await browser.close()}
