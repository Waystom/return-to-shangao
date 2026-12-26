import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { text,name, password, appearance, requireThat, spawn, chinaDay } from './validate.mjs'
import { initialBag } from './store.mjs'

const derive=promisify(scrypt)
const costs={N:65536,r:8,p:2,maxmem:96*1024*1024}
const unknown={salt:randomBytes(16), verifier:randomBytes(32)}
const lifetime=14*86400000

function digest(token){return createHash('sha256').update(token).digest('hex')}

let active=0
async function verifier(secret,salt) {
  requireThat(active<4,'当前有其他同学正在登录，请稍后重试')
  active++
  try {return await derive(secret,salt,32,costs)}
  finally {active--}
}

// authenticate() does the asynchronous work without writing to SQLite. Complete the
// returned callback synchronously, after checking that the socket is still waiting.
export async function authenticate(db,input) {
  const {t}=input
  if (t==='guest'){
    const look=appearance(input.look)
    const nick=input.nick?text(input.nick,8,'访客昵称').normalize('NFC'):''
    if(nick)name(nick)
    return ()=>{
      const id='g-'+randomUUID()
      return {id,guest:true,name:'访客·'+(nick||id.slice(2,10)),look,pose:spawn(),balance:50,day:chinaDay(),
        bag:initialBag(),held:'',token:'',expires:Infinity}
    }
  }
  if (t==='resume'){
    const {token}=input
    requireThat(typeof token==='string' && /^[A-Za-z0-9_-]{43}$/.test(token),'登录已过期，请重新登录')
    return ()=>{
      const row=db.q('SELECT s.*,t.expires FROM sessions t JOIN students s ON t.uid=s.id WHERE t.digest=? AND t.expires>?')
        .get(digest(token),Date.now())
      requireThat(row && !row.banned,'登录已过期，请重新登录')
      return {...db.student(row),token,expires:row.expires}
    }
  }
  requireThat(t==='login'||t==='register','请先登录')
  const {key,value}=name(input.name)
  if(t==='register')requireThat(!key.startsWith('访客·'),'请换个昵称，当前前缀为访客保留')
  const secret=password(input.password)
  const look=t==='register'?appearance(input.look):null
  const row=db.q('SELECT salt,verifier,id FROM students WHERE alias=?').get(key)
  const salt=t==='register'?randomBytes(16):(row||unknown).salt
  const hash=await verifier(secret,salt)
  if(t==='login') requireThat(timingSafeEqual(hash,(row||unknown).verifier) && row,'昵称或密码不正确')
  const token=randomBytes(32).toString('base64url')
  return ()=>db.atomic(()=>{
    const student=t==='register'?
      db.register({id:randomUUID(),name:value,alias:key,salt,verifier:hash,look}):
      db.student(db.q('SELECT * FROM students WHERE id=?').get(row.id))
    const expires=Date.now()+lifetime
    db.q('INSERT OR REPLACE INTO sessions (uid,digest,expires) VALUES (?,?,?)').run(student.id,digest(token),expires)
    return {...student,token,expires}
  })
}
