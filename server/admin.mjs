// Local-only database tools. No WebSocket or HTTP admin API.
import { existsSync } from 'node:fs'
import { backup } from 'node:sqlite'
import { resolve } from 'node:path'
import { Store, dbPath } from './store.mjs'
import { identifier, requireThat } from './validate.mjs'

const [cmd,target]=process.argv.slice(2)
const help=`node server/admin.mjs reports             待处理的举报，最多显示 100 条
node server/admin.mjs resolve 报告序号     标为已处理
node server/admin.mjs posts 学生编号       此人写的公开故事
node server/admin.mjs delete 故事编号      删除指定的公开故事
node server/admin.mjs replies 学生编号     此人最近的 100 条公开接写
node server/admin.mjs unreply 接写编号     删除指定的公开接写
node server/admin.mjs ban 学生编号         停用账号，或中止访客的本次会话
node server/admin.mjs unban 学生编号       恢复账号
node server/admin.mjs backup 本地文件名    在线备份到新文件`
function log(values) {
  for(const row of values) console.log(JSON.stringify(row))
  console.log('共 '+values.length+' 条')
}
function announce(db,event,target) {
  db.q('INSERT INTO admin_actions (event,target) VALUES (?,?)').run(event,target)
}
async function run() {
  if (!cmd || cmd==='help' || cmd==='--help') return console.log(help)
  const path=dbPath()
  requireThat(existsSync(path),'没有找到存档，请核对 DATA_DIR')
  const db=new Store(path)
  try {
    if(cmd==='reports') return log(db.q('SELECT * FROM reports WHERE resolved=0 ORDER BY id LIMIT 100').all())
    if(cmd==='backup') {
      requireThat(target && !existsSync(target),'请指定一个新的备份文件名')
      await backup(db.db,resolve(target))
      console.log('备份完成')
      return
    }
    identifier(target)
    if(cmd==='replies')return log(db.q("SELECT id,story,text,at FROM responses WHERE owner=? ORDER BY at DESC LIMIT 100").all(target))
    if(cmd==='posts')return log(db.q("SELECT id,title,text,at FROM stories WHERE owner=? AND visibility='public' ORDER BY at DESC").all(target))
    db.atomic(()=>{
      if(cmd==='ban'||cmd==='unban'){
        requireThat(!target.startsWith('g-') || cmd==='ban','访客没有持久账号')
        if(!target.startsWith('g-')){
          requireThat(db.q('UPDATE students SET banned=? WHERE id=?').run(+(cmd==='ban'),target).changes===1,'未找到学生编号')
          if(cmd==='ban') db.q('DELETE FROM sessions WHERE uid=?').run(target)
        }
        announce(db,cmd,target)
      } else if(cmd==='delete'){
        requireThat(db.q("DELETE FROM stories WHERE visibility='public' AND id=?").run(target).changes===1,'未找到公开故事')
        announce(db,'delete',target)
      } else if(cmd==='unreply') {
        const row=db.q('DELETE FROM responses WHERE id=? RETURNING story').get(target)
        requireThat(row,'未找到接写')
        announce(db,'unreply',row.story)
      } else if(cmd==='resolve') {
        requireThat(db.q('UPDATE reports SET resolved=1 WHERE id=?').run(target).changes===1,'未找到报告')
      } else throw Error(help)
    })
    console.log('已处理 '+target)
  } finally {db.close()}
}

run().catch(e=>{console.error(e.message);process.exitCode=1})
