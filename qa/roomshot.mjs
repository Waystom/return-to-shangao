import {run} from './basic.mjs'
await run(async p=>{
 await p.click('#start')
 await p.play()
 await p.shot('gate')
 await p.evaluate(()=>{__qa.live.motion.weather.choose(0); if(__qa.live.motion.third)__qa.live.motion.action('view')})
 for(const [x,y,a,b,u,t] of [[-74,56.53,Math.PI/2,.022,0,'board0'],[-73,16.43,Math.PI/2,.048,3,'board3'],[-78.23,57,Math.PI/2,.03,0,'classroom']]){
  await p.evaluate(([x,y,a,b,u])=>__qa.pos(x,y,a,b,u),[x,y,a,b,u])
  await p.shot(t,650)
 }
})
