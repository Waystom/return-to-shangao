import {atLetter} from '../shared/letters.mjs'
import {identifier,requireFlag,requireThat} from './validate.mjs'
import {limiter} from './http.mjs'

// Queries for both read and list must enforce the same access policy.
// In particular, an id in a client cache is never proof of access.
const active=` FROM envelopes e
 JOIN stories s ON s.id=e.story AND s.owner=e.owner AND s.visibility='private'
 JOIN students a ON a.id=e.owner AND a.banned=0
 JOIN students b ON b.id=e.peer AND b.banned=0
 WHERE EXISTS (SELECT 1 FROM ties t WHERE t.accepted=1 AND
   ((t.sender=e.owner AND t.recipient=e.peer) OR (t.sender=e.peer AND t.recipient=e.owner)))
 AND NOT EXISTS (SELECT 1 FROM blocks z WHERE
   (z.owner=e.owner AND z.target=e.peer) OR (z.owner=e.peer AND z.target=e.owner))`
const missing='这封信已经无法查看'
export class PostOffice{
 constructor(campus){
  this.campus=campus
  this.db=campus.db
  this.stamps=limiter(4,60000)
 }
 recipient(p,id){
  return this.db.q('SELECT peer FROM envelopes WHERE owner=? AND story=?').get(p.id,id)?.peer
 }
 paused(id){
  return !!this.db.q('SELECT 1 FROM mail_pauses WHERE uid=?').get(id)
 }
 index(p){
  // Even opened letters have no title, body or scene settings here.
  // A sender is never told whether/when a letter was opened or hidden.
  const inbox=this.db.q(`SELECT e.story AS id,e.owner AS peer,a.name,s.at,s.pose,e.opened
     ${active} AND e.peer=? AND NOT e.hidden ORDER BY s.at DESC`).all(p.id).map(row=>{
   const {x,y,z,u,zone,place,yaw,pitch}=JSON.parse(row.pose)
   return {...row,pose:{x,y,z,u,zone,place,yaw,pitch},opened:!!row.opened}
  })
  const outbox=this.db.q(`SELECT e.story AS id,e.peer,b.name
    ${active} AND e.owner=? ORDER BY s.at DESC`).all(p.id)
  return {paused:this.paused(p.id),inbox,outbox}
 }
 sync(p){
  if(p?.mailReady&&this.campus.canRead(p))p.channel.send({t:'mail',op:'index',box:this.index(p)})
 }
 send(p,m,id){
  const db=this.db
  requireThat(p.pose.action!=='jump','请先落地，再从这里寄信')
  const story=this.campus.makeStory(p,m,'private')
  db.atomic(()=>{
   requireThat(id!==p.id&&db.identity(id)&&db.q(`SELECT 1 FROM ties WHERE accepted=1 AND
    ((sender=? AND recipient=?) OR (sender=? AND recipient=?))`).get(p.id,id,id,p.id)&&
    !db.q(`SELECT 1 FROM blocks WHERE (owner=? AND target=?) OR (owner=? AND target=?)`)
     .get(p.id,id,id,p.id),'只可以寄给已经互加的好友')
   requireThat(!this.paused(id)&&db.q('SELECT COUNT(*) AS n FROM envelopes WHERE peer=? AND NOT hidden').get(id).n<100,
     '对方暂时无法收信，请晚些再试')
   requireThat(this.stamps(p.id),'刚刚寄出的信太多了，请稍后再试')
   db.addStory(story)
   db.q('INSERT INTO envelopes(story,owner,peer) VALUES (?,?,?)').run(story.id,p.id,id)
  })
  p.channel.send({t:'mail',op:'sent',peer:id,story,box:this.index(p)})
  this.sync(this.campus.people.get(id))
 }
 open(p,id){
  const db=this.db
  const story=db.atomic(()=>{
   const row=db.q(`SELECT s.id,s.owner,a.name,s.title,s.text,s.at,s.visibility,s.pose,e.opened
     ${active} AND e.peer=? AND e.story=? AND NOT e.hidden`).get(p.id,id)
   requireThat(row,missing)
   const {opened,...story}=row
   story.pose=JSON.parse(story.pose)
   if(!opened){
    requireThat(atLetter(p.pose,story.pose),'第一次拆信，请先回到寄信的地方')
    db.q('UPDATE envelopes SET opened=1 WHERE story=? AND peer=?').run(id,p.id)
   }
   return story
  })
  p.channel.send({t:'mail',op:'paper',story})
 }
 handle(p,m){
  requireThat(!p.guest&&this.campus.canRead(p),'请登录后使用校园信箱')
  p.mailReady=true
  const db=this.db
  if(m.op==='index')return this.sync(p)
  if(m.op==='pause'){
   db.q(requireFlag(m.on)?'INSERT OR IGNORE INTO mail_pauses(uid) VALUES (?)':'DELETE FROM mail_pauses WHERE uid=?').run(p.id)
   return this.sync(p)
  }
  const id=identifier(m.id)
  if(m.op==='send')return this.send(p,m,id)
  if(m.op==='open')return this.open(p,id)
  if(m.op==='recall'){
   const row=db.q('DELETE FROM envelopes WHERE story=? AND owner=? RETURNING peer').get(id,p.id)
   requireThat(row,missing)
   this.sync(p);this.sync(this.campus.people.get(row.peer));return
  }
  if(m.op==='discard'){
   requireThat(db.q('UPDATE envelopes SET hidden=1 WHERE story=? AND peer=? AND NOT hidden').run(id,p.id).changes,missing)
   return this.sync(p)
  }
  requireThat(false,'请检查信箱操作')
 }
}
