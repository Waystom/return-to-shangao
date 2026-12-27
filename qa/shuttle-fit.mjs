import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const sizes=[[320,568],[360,640],[375,812],[393,852],[414,896],[480,854],[520,960],[768,1024],[1024,768],[916,412],[844,390],[640,360],[568,320],[480,320],[1024,600],[1366,768]]
await run(async p=>{
 const host=new URL(p.url()).origin
 await p.goto(host+'/#bird=solo')
 const inspect=async menu=>{
  const bad=[]
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await p.waitForTimeout(83)
   const issues=await p.evaluate(menu=>{
    const list=[],view=document.querySelector(menu?'#sgBird':'#birdHUD')
    const elems=menu?['.huntClose','.huntHero h2','.huntBtns .main','.huntBtns .subtle','.huntTabs button:first-child','.huntTabs button:last-child']:['.birdPad','.birdTiming','.birdSwing','.birdClock','.birdCorner','.birdBoard']
    const pos=elems.map(q=>view.querySelector(q).getBoundingClientRect())
    if(view.scrollWidth>view.clientWidth+2)list.push('horizontal')
    for(const [i,r] of pos.entries()){
     if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)list.push([elems[i],'clipped'])
     for(let j=0;j<i;j++){
      const v=pos[j]
      const x=Math.min(r.right,v.right)-Math.max(r.left,v.left),y=Math.min(r.bottom,v.bottom)-Math.max(r.top,v.top)
      if(x>1&&y>1)list.push([elems[i],elems[j],x,y].join(' '))
     }
    }
    if(!menu){
     const cam=__qa.cam()
     const p=cam.position.clone()
     const group=__qa.scene().getObjectByName('课间羽毛球')
     for(const y of [-4,0,4]){
      p.copy(group.position);p.z-=y;p.y+=6.272;p.project(cam)
      const yScreen=(1-p.y)*innerHeight/2
      if(yScreen<pos.at(-1).bottom+8)list.push('clear hidden at '+Math.round(yScreen))
     }
     for(const x of [-2.633,0,2.633]){
      p.copy(group.position)
      p.x+=x;p.z+=5.91;p.y+=.46
      p.project(cam)
      const ix=(1+p.x)*innerWidth/2,iy=(1-p.y)*innerHeight/2
      if(Math.abs(p.x)>.99||Math.abs(p.y)>.99)list.push('edge '+p.x.toFixed(2)+' '+p.y.toFixed(2))
      if(pos.some(r=>ix>r.left&&ix<r.right&&iy>r.top&&iy<r.bottom))list.push('actor occlusion '+x+' '+Math.round(iy))
     }
    }
    return list
   },menu)
   if(issues.length)bad.push([width,height,issues])
   if(issues.length||[320,393,568,768].includes(width))await p.shot('birdFit'+(menu?'Menu':'View')+width,45)
  }
  console.log(menu?'Menu':'HUD',sizes.length,JSON.stringify(bad))
  return bad
 }
 await p.waitForSelector('#sgBird[open]')
 const menu=await inspect(true)
 await p.click('[data-bird=start]')
 await p.waitForSelector('#birdHUD:visible',{timeout:55000})
 await p.waitForTimeout(440)
 const hud=await inspect(false)
 assert.deepEqual(menu.concat(hud),[])
},true)
