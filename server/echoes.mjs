// A subscription belongs to one socket and one public story. Never put replies in
// the campus-wide index or emit content before applying this reader's blocks.
import { randomUUID } from 'node:crypto'
import { requireThat,identifier,text } from './validate.mjs'
import { limiter } from './http.mjs'
const gone='这篇故事已无法查看'
const storyLimit=48,personLimit=5
export class Echoes{
 constructor(campus){
  this.school=campus
  this.db=campus.db
  this.writes=limiter(6,60000)
 }
 available(p,id){
  const db=this.db
  if(!this.school.canRead(p))return
  const row=db.q("SELECT s.owner FROM stories s JOIN students u ON u.id=s.owner WHERE s.id=? AND s.visibility='public' AND u.banned=0").get(id)
  if(!row||p.blocked.has(row.owner))return
  return row.owner
 }
 allowed(p,owner){
  return !p.guest&&!this.db.q('SELECT 1 FROM blocks WHERE owner=? AND target=?').get(owner,p.id)
 }
 items(p,id){
  // Both directions. A guest's own blocks only exist in the connection.
  return this.db.q(`SELECT e.id,e.owner,u.name,e.text,e.at
   FROM responses e JOIN students u ON e.owner=u.id
   WHERE e.story=? AND u.banned=0 AND NOT EXISTS
    (SELECT 1 FROM blocks b WHERE b.owner=e.owner AND b.target=?)
   ORDER BY e.at,e.rowid LIMIT 48`).all(id,p.id).filter(e=>!p.blocked.has(e.owner))
 }
 view(p,id,ack=''){
  const owner=this.available(p,id)
  if(!owner){
   p.thread=''
   p.channel.send({t:'thread',id,gone:true})
   return
  }
  p.channel.send({t:'thread',id,items:this.items(p,id),writable:this.allowed(p,owner),...(ack?{ack}:{})})
 }
 update(id,author,ack){
  for(const p of this.school.people.values()){
   if(p.thread&&(!id||p.thread===id))this.view(p,p.thread,p===author?ack:'')
  }
 }
 forget(id){
  for(const p of this.school.people.values())if(p.thread===id)p.thread=''
 }
 privacy(...people){
  for(const p of people)if(p?.thread)this.view(p,p.thread)
 }
 handle(p,m){
  const id=identifier(m.id)
  if(m.op==='close'){if(p.thread===id)p.thread='';return}
  if(m.op==='open')p.thread=''
  const owner=this.available(p,id)
  requireThat(owner,gone)
  if(m.op==='open'){
   p.thread=id;this.view(p,id);return
  }
  requireThat(!p.guest,'登录后才可以接写故事')
  requireThat(p.thread===id,'请先打开这篇故事')
  const db=this.db
  if(m.op==='reply'){
   requireThat(this.allowed(p,owner),'暂时不能接写这篇故事')
   const words=text(m.text,240,'接写内容',true)
   requireThat(this.writes(p.id),'写得太快了，稍后再试')
   db.atomic(()=>{
    const count=db.q('SELECT count(*) n, count(CASE WHEN owner=? THEN 1 END) mine FROM responses WHERE story=?').get(p.id,id)
    requireThat(count.n<storyLimit,'这里已经写满了，可以回到现场另写一篇')
    requireThat(count.mine<personLimit,'同一篇故事每人可以接写五段')
    const last=db.q('SELECT text FROM responses WHERE story=? AND owner=? ORDER BY at DESC,rowid DESC LIMIT 1').get(id,p.id)
    requireThat(last?.text!==words,'这段回忆已经写过了')
    db.q('INSERT INTO responses (id,story,owner,text,at) VALUES (?,?,?,?,?)').run(randomUUID(),id,p.id,words,Date.now())
   })
  }else if(m.op==='remove'){
   const target=identifier(m.response)
   const r=db.q('DELETE FROM responses WHERE story=? AND id=? AND (owner=? OR ?=?)').run(id,target,p.id,owner,p.id)
   requireThat(r.changes===1,'只能撤下自己的接写或自己故事下的接写')
  }else requireThat(false,'未识别的故事操作')
  this.update(id,p,m.op)
 }
}
