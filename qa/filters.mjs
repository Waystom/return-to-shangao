import {run} from './basic.mjs'
import assert from 'node:assert/strict'

const pick=(p,id)=>p.click('#recess [data-picks="'+id+'"]')
const link=(p,id)=>p.locator('#recess [data-choice="'+id+'"]').getAttribute('href')
const empty=p=>p.evaluate(()=>performance.getEntriesByType('resource').every(e=>!/(?:world(?:121|124|125)?|first125|leaves125|shade125s?)\.bin|assets\/textures/.test(e.name)))
await run(async(A,next)=>{
 const desk=new URL(A.url()).origin
 await A.click('#coverPlay');await pick(A,'friends')
 await A.context().grantPermissions(['clipboard-read','clipboard-write'])
 const phones=[]
 for(const [k,h,expected] of [['bird','#bird=rally','#sgBird [data-style=rally]'],['planes','#planes=shelf&team=1','#sgHunt [data-hunt=coop]']]){
  assert.equal(await link(A,k),h)
  await A.click('#recess [data-copy-choice='+k+']')
  await A.waitForFunction(async target=>await navigator.clipboard.readText()===target,desk+'/'+h)
  const p=await next(h,true);phones.push(p)
  await p.waitForSelector(expected+'[aria-pressed=true]')
  assert.ok(await empty(p))
 }
 const P=phones[0]
 await P.click('#sgBird [data-bird=close]');await P.click('#coverPlay')
 for(const [w,h] of [[320,568],[375,667],[390,844],[430,932],[568,320],[640,360],[667,900],[671,850],[1024,768]]){
  await P.setViewportSize({width:w,height:h})
  for(const k of ['alone','friends','stroll','all']){
   await pick(P,k)
   if(k==='alone'){assert.equal(await link(P,'bird'),'#bird=solo');assert.equal(await link(P,'planes'),'#planes=shelf')}
   if(k==='friends')assert.equal(await link(P,'bird'),'#bird=rally')
   if(k==='stroll')assert.equal(await P.locator('#recess [data-choice="bird"]').count(),0)
   const dims=await P.evaluate(()=>[...document.querySelectorAll('#recess,.recessList,.recessTabs,.recessTabs button,.recessPhoto,.recessList a b,.recessList a small')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent.slice(0,16)))
   assert.deepEqual(dims,[],[w,h,k,dims].join(' '))
   if(w===390||w===320&&k==='all'||k==='friends'&&w===568)await P.shot('choices'+w+k,115)
  }
 }
 assert.ok(await empty(A)&&await empty(P))
 console.log('✓ team/solo link defaults, clipboard, four filters × 9 sizes before world decode')
})
