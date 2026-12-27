import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, realpathSync, chmodSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, resolve, sep } from 'node:path'
import { requireThat, spawn, chinaDay } from './validate.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
export const initialBag = () => ({water:0,tea:0,bread:0,book:0})

export function dbPath() {
  const dir=resolve(process.env.DATA_DIR || join(root,'data'))
  mkdirSync(dir,{recursive:true,mode:0o700})
  const docs=realpathSync(join(root,'docs'))
  if ((realpathSync(dir)+sep).startsWith(docs+sep)) throw Error('存档目录不能放在网页目录下')
  return join(dir,'campus.sqlite')
}

// One authoritative writer per world. Multi-player edits and inventory changes
// commit before any WebSocket notifications are sent.
export class Store {
  constructor(path) {
    this.db = new DatabaseSync(path)
    if(path!==':memory:' && process.platform!=='win32') chmodSync(path,0o600)
    this.queries=new Map()
    this.db.exec(`
      PRAGMA busy_timeout=3000;
      PRAGMA journal_mode=WAL;
      PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS students (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, alias TEXT NOT NULL UNIQUE,
        salt BLOB NOT NULL, verifier BLOB NOT NULL, created INTEGER NOT NULL,
        look TEXT NOT NULL, pose TEXT NOT NULL, banned INTEGER NOT NULL DEFAULT 0,
        bag TEXT NOT NULL, held TEXT NOT NULL DEFAULT '', balance INTEGER NOT NULL DEFAULT 50 CHECK(balance>=0),
        day INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        uid TEXT PRIMARY KEY REFERENCES students(id), digest TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS stories (
        id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES students(id),
        at INTEGER NOT NULL, title TEXT NOT NULL, text TEXT NOT NULL,
        visibility TEXT NOT NULL CHECK(visibility IN ('public','private')), pose TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS story_owner ON stories(owner,at);
      CREATE INDEX IF NOT EXISTS story_open ON stories(visibility,at);
      CREATE TABLE IF NOT EXISTS responses (
        id TEXT PRIMARY KEY, story TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
        owner TEXT NOT NULL REFERENCES students(id), text TEXT NOT NULL, at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS response_story ON responses(story,at);
      CREATE INDEX IF NOT EXISTS response_author ON responses(owner,at);
      CREATE TABLE IF NOT EXISTS ties (
        sender TEXT NOT NULL REFERENCES students(id), recipient TEXT NOT NULL REFERENCES students(id),
        accepted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (sender,recipient)
      );
      CREATE INDEX IF NOT EXISTS tie_target ON ties(recipient);
      CREATE TABLE IF NOT EXISTS blocks (
        owner TEXT NOT NULL REFERENCES students(id), target TEXT NOT NULL REFERENCES students(id),
        PRIMARY KEY (owner,target)
      );
      -- The only copy of the letter is a private story. A removable grant
      -- lets one friend read it. No change to story/preview visibility.
      CREATE TABLE IF NOT EXISTS envelopes (
        story TEXT PRIMARY KEY REFERENCES stories(id) ON DELETE CASCADE,
        owner TEXT NOT NULL REFERENCES students(id), peer TEXT NOT NULL REFERENCES students(id),
        opened INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0,
        CHECK (owner<>peer)
      );
      CREATE INDEX IF NOT EXISTS mail_to ON envelopes(peer,owner);
      CREATE INDEX IF NOT EXISTS mail_from ON envelopes(owner,peer);
      CREATE TABLE IF NOT EXISTS mail_pauses (uid TEXT PRIMARY KEY REFERENCES students(id));
      -- Remains active if the service is temporarily switched to v123.
      CREATE TRIGGER IF NOT EXISTS leave_letters AFTER DELETE ON ties WHEN old.accepted=1 BEGIN
        DELETE FROM envelopes WHERE (owner=old.sender AND peer=old.recipient)
                                OR (owner=old.recipient AND peer=old.sender);
      END;
      CREATE TRIGGER IF NOT EXISTS stop_letters AFTER UPDATE OF banned ON students WHEN new.banned=1 BEGIN
        DELETE FROM envelopes WHERE owner=new.id OR peer=new.id;
      END;
      CREATE TABLE IF NOT EXISTS favorites (
        uid TEXT PRIMARY KEY REFERENCES students(id), seat TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS switches (id TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS drops (
        id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES students(id),
        item TEXT NOT NULL, pose TEXT NOT NULL, at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY, at INTEGER NOT NULL, reporter TEXT NOT NULL, target TEXT NOT NULL,
        target_name TEXT NOT NULL, reason TEXT NOT NULL, resolved INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS admin_actions (id INTEGER PRIMARY KEY, event TEXT NOT NULL, target TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS forecasts (id INTEGER PRIMARY KEY, data TEXT NOT NULL);
      PRAGMA user_version=120;
    `)
    this.expire()
  }
  q(sql){
    if(!this.queries.has(sql)) this.queries.set(sql,this.db.prepare(sql))
    return this.queries.get(sql)
  }
  atomic(fn) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const result=fn()
      this.db.exec('COMMIT')
      return result
    } catch (err) {
      this.db.exec('ROLLBACK')
      throw err
    }
  }
  close(){this.db.close()}
  expire(){this.q('DELETE FROM sessions WHERE expires<=?').run(Date.now())}
  student(row) {
    requireThat(row && !row.banned,'账号暂时不可用')
    const {id,name,balance,held,day}=row
    return {id,name,balance,held,day,guest:false,look:JSON.parse(row.look),bag:JSON.parse(row.bag),pose:JSON.parse(row.pose)}
  }
  register({id,name,alias,verifier,salt,look}) {
    const pose=spawn()
    const result=this.q(`INSERT INTO students (id,name,alias,verifier,salt,created,look,pose,bag,day)
      VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(alias) DO NOTHING`)
      .run(id,name,alias,verifier,salt,Date.now(),JSON.stringify(look),JSON.stringify(pose),JSON.stringify(initialBag()),chinaDay())
    requireThat(result.changes===1,'这个昵称已经有人使用了')
    return this.student(this.q('SELECT * FROM students WHERE id=?').get(id))
  }
  identity(id) {
    return this.q('SELECT id,name FROM students WHERE id=? AND banned=0').get(id)
  }
  savePoint(p) {
    if (!p.guest) this.q('UPDATE students SET pose=? WHERE id=?').run(JSON.stringify(p.safe),p.id)
  }
  ledger(p) {
    if (!p.guest) this.q('UPDATE students SET balance=?,day=?,held=?,bag=? WHERE id=?')
      .run(p.balance,p.day,p.held,JSON.stringify(p.bag),p.id)
  }
  friends(id){
    return this.q(`SELECT s.id,s.name,CASE WHEN t.accepted THEN 'friend' ELSE 'out' END AS status
      FROM ties t JOIN students s ON s.id=t.recipient WHERE t.sender=? AND NOT s.banned
      UNION ALL
      SELECT s.id,s.name,CASE WHEN t.accepted THEN 'friend' ELSE 'in' END AS status
      FROM ties t JOIN students s ON s.id=t.sender WHERE t.recipient=? AND NOT s.banned
      ORDER BY name`).all(id,id)
  }
  blockList(id){
    return this.q('SELECT s.id,s.name FROM blocks b JOIN students s ON s.id=b.target WHERE b.owner=? ORDER BY s.name').all(id)
  }
  unfriend(a,b) {
    this.q('DELETE FROM ties WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)').run(a,b,b,a)
  }
  friend(a,b,op) {
    requireThat(this.identity(b),'未找到这位同学')
    if (op==='remove') return this.unfriend(a,b)
    requireThat(!this.q('SELECT 1 FROM blocks WHERE (owner=? AND target=?) OR (owner=? AND target=?)').get(a,b,b,a),'暂时不能发送申请')
    const incoming=this.q('SELECT accepted FROM ties WHERE sender=? AND recipient=?').get(b,a)
    if (op==='accept') {
      requireThat(incoming && !incoming.accepted,'未找到这条申请')
      this.q('UPDATE ties SET accepted=1 WHERE sender=? AND recipient=?').run(b,a)
      return
    }
    requireThat(op==='add','未知的好友操作')
    requireThat(!incoming && !this.q('SELECT 1 FROM ties WHERE sender=? AND recipient=?').get(a,b),'请查看现有好友和申请')
    requireThat(this.friends(a).length<300 && this.friends(b).length<300,'好友和申请数量已达上限')
    this.q('INSERT INTO ties (sender,recipient) VALUES (?,?)').run(a,b)
  }
  block(a,b,on) {
    this.atomic(()=>{
      if(on) {
        this.unfriend(a,b)
        this.q('INSERT OR IGNORE INTO blocks VALUES (?,?)').run(a,b)
      } else this.q('DELETE FROM blocks WHERE owner=? AND target=?').run(a,b)
    })
  }
  // Use one visibility policy for archive, unblocking and individual reads.
  // The optional columns and predicates are fixed SQL. Values are always bound.
  stories(uid,author='',indexOnly=false,id='') {
    const args=[uid,uid]
    if(author)args.push(author)
    if(id)args.push(id)
    const rows=this.q(`SELECT s.id,s.owner,p.name,s.at,s.visibility,s.pose,s.title${indexOnly?'':',s.text'}
      FROM stories s JOIN students p ON s.owner=p.id
      WHERE p.banned=0 AND (s.owner=? OR s.visibility='public')
        AND NOT EXISTS (SELECT 1 FROM blocks WHERE owner=? AND target=s.owner)
        ${author?'AND s.owner=?':''} ${id?'AND s.id=?':''}
      ORDER BY s.at DESC`).all(...args)
    return rows.map(s=>({...s,pose:JSON.parse(s.pose)}))
  }
  addStory(s) {
    // Never silently evict old posts.
    requireThat(this.q('SELECT COUNT(*) AS n FROM stories WHERE owner=?').get(s.owner).n<100,'个人故事已满 100 篇，请先整理')
    if (s.visibility==='public') requireThat(this.q("SELECT COUNT(*) AS n FROM stories WHERE visibility='public'").get().n<2000,'服务器公开故事空间已满，请联系管理员')
    this.q('INSERT INTO stories (id,owner,at,title,text,visibility,pose) VALUES (?,?,?,?,?,?,?)')
      .run(s.id,s.owner,s.at,s.title,s.text,s.visibility,JSON.stringify(s.pose))
  }
  deleteStory(uid,id) {
    const res=this.q('DELETE FROM stories WHERE id=? AND owner=? RETURNING visibility').get(id,uid)
    requireThat(res,'只能删除自己发表的故事')
    return res.visibility
  }
  drops(){
    return this.q('SELECT id,item,owner,pose FROM drops ORDER BY at').all().map(d=>({...d,pose:JSON.parse(d.pose)}))
  }
  addDrop(d){
    this.q('INSERT INTO drops VALUES (?,?,?,?,?)').run(d.id,d.owner,d.item,JSON.stringify(d.pose),Date.now())
  }
  removeDrop(id){
    requireThat(this.q('DELETE FROM drops WHERE id=?').run(id).changes===1,'这件物品已被取走')
  }
  favorite(uid) {
    return this.q('SELECT seat FROM favorites WHERE uid=?').get(uid)?.seat || ''
  }
  saveFavorite(uid,id) {
    if(id) this.q('INSERT OR REPLACE INTO favorites (uid,seat) VALUES (?,?)').run(uid,id)
    else this.q('DELETE FROM favorites WHERE uid=?').run(uid)
  }
  switches(){
    return this.q('SELECT id FROM switches').all().map(r=>r.id)
  }
  toggle(id,on){
    this.q(on?'INSERT OR IGNORE INTO switches VALUES (?)':'DELETE FROM switches WHERE id=?').run(id)
  }
  report(reporter,target,targetName,reason) {
    this.q('INSERT INTO reports (at,reporter,target,target_name,reason) VALUES (?,?,?,?,?)')
      .run(Date.now(),reporter,target,targetName,reason)
  }
}
