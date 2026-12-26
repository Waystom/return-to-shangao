import {periods} from '../../shared/moment.mjs'
const num=n=>String(n).padStart(2,'0')
const section=(parent,tag,content='',className='')=>{
 const el=document.createElement(tag)
 if(content)el.textContent=content
 if(className)el.className=className
 parent.appendChild(el)
 return el
}
const art=(el,item)=>{
 const img=section(el,'img')
 img.alt=item.place
 img.src=item.src
 return img
}
function leaf(root,title,chapter){
 const page=section(root,'section','','paperLeaf')
 const head=section(page,'div','','paperMark')
 section(head,'b','重返善高')
 section(head,'span',title)
 const foot=section(page,'div','','paperNumber')
 section(foot,'span',chapter)
 section(foot,'b',num(root.childElementCount))
 return page
}
function cover(root,places,entries){
 const page=leaf(root,'嘉善高级中学　／　北校区','2025　·　初夏校园　／　模型取景')
 page.classList.add('bookFront')
 const hero=section(page,'div','','bookFrontHero')
 art(hero,places.get(2)||places.get(entries[0][0]))
 const text=section(page,'div','','paperLead')
 section(text,'small','嘉 善 高 级 中 学')
 section(text,'h2','我的校园手记')
 section(text,'span','共 '+entries.length+' 处回忆')
 const strip=section(page,'div','','paperStrip')
 for(const [n]of entries.slice(0,3)){
  const item=places.get(n),slot=section(strip,'div')
  art(slot,item)
  section(slot,'span',num(n)+'　'+item.place)
 }
}
function sheet(root,item,entry,index,cont){
 const page=leaf(root,'我的校园手记　/　'+num(index+1),'嘉善高级中学　·　北校区　／　模型取景 '+num(item.n))
 const body=section(page,'div','','paperStory')
 if(!cont)art(body,item)
 const over=section(body,'div','','paperLocation')
 section(over,'b',item.place)
 section(over,'span',cont?'接上页':periods[item.day+1]||'初夏')
 const heading=entry.title.trim()
 if(heading||cont)section(body,'h2',heading||item.place)
 return section(body,'p')
}
function segments(s){
 return globalThis.Intl?.Segmenter?Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(s),x=>x.segment):Array.from(s)
}
// Measure the real font at paper size. Continuation sheets use the full text
// area. Keep a safety margin for print renderers that round line boxes differently.
function fill(p,graphemes,from){
 const bottom=p.parentNode.getBoundingClientRect().bottom-6
 function fits(k){
  p.textContent=graphemes.slice(from,k).join('')
  return p.getBoundingClientRect().bottom<=bottom
 }
 if(fits(graphemes.length))return graphemes.length
 let lo=from,hi=graphemes.length
 while(hi-lo>1){
  const k=(lo+hi)>>1
  if(fits(k))lo=k
  else hi=k
 }
 if(lo===from)throw Error('没有足够空间')
 let end=lo
 // Leave enough for the next sheet. Prefer ending at a sentence boundary.
 if(hi+36>=graphemes.length&&lo-from>72)end=graphemes.length-38
 for(let i=end;i>from+(end-from)*.79;i--){
  if(/[。！？」”….!?\n]$/.test(graphemes[i-1])){end=i;break}
 }
 while(end>from+1&&/^[，。！、？；：”’）》】…!?,.]/.test(graphemes[end]))end--
 p.textContent=graphemes.slice(from,end).join('')
 return end
}
export function disposeBooklet(){
 document.body.classList.remove('printingNotes')
 document.getElementById('sgProof')?.remove()
}
export async function composeBooklet(pages,places,active){
 disposeBooklet()
 const root=section(document.body,'div')
 root.id='sgProof';root.setAttribute('aria-hidden','true')
 try{
  if(document.fonts)await document.fonts.ready
  const list=Array.from(pages)
  if(list.length>1)cover(root,places,list)
  for(const [i,[n,entry]]of list.entries()){
   if(!root.isConnected||!active())return
   // Preserve the unmodified text in the backup. Limit blank vertical space on paper.
   const parts=segments(entry.text.trim().replace(/\n{3,}/g,'\n\n'))
   let from=0
   do{
    const p=sheet(root,places.get(n),entry,i,from>0)
    from=fill(p,parts,from)
   }while(from<parts.length)
   if(i%3===2)await new Promise(r=>setTimeout(r,0))
  }
  const imgs=[...root.querySelectorAll('img')]
  await Promise.all(imgs.map(a=>a.decode()))
  if(!root.isConnected||!active())return
  document.body.classList.add('printingNotes')
  return root
 }catch(error){
  if(root.isConnected)disposeBooklet()
  throw error
 }
}
