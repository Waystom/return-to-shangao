// Dev builds only. Walk along validated grid cells with natural elapsed time.
export async function walkTo(A,steps,q){
 return A.evaluate(async ({steps,q})=>{
   const game=__qa.live
   let maxDrift=0,ls
   for(let i=0;i<steps.length;i++){
    const a=steps[i]
    const p=game.motion.getPose()
    const dx=a.x-p.x,dy=a.y-p.y
    const target=Math.atan2(dx,dy)
    if(i===0||Math.abs(target-ls)>.04){
     __qa.pos(p.x,p.y,target,-.13,p.u)
     ls=target
    }
    __qa.manualStep(dx,dy)
    const b=game.motion.getPose()
    maxDrift=Math.max(maxDrift,Math.hypot(b.x-a.x,b.y-a.y))
    if(Math.hypot(b.x-q.x,b.y-q.y)<1.34)break
    await new Promise(done=>setTimeout(done,99))
   }
   const r=game.motion.getPose()
   __qa.pos(r.x,r.y,Math.atan2(q.x-r.x,q.y-r.y),-.39,r.u)
   return {maxDrift,x:r.x,y:r.y}
  },{steps,q})
}
