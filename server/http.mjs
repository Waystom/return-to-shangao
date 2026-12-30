import {chunkBytes} from '../shared/chunk.mjs'
import { createHash } from 'node:crypto'
import { createReadStream, readFileSync, statSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { pipeline } from 'node:stream'

const docs = fileURLToPath(new URL('../docs/', import.meta.url))
const types = {
  'bin':'application/octet-stream', 'jpg':'image/jpeg','webp':'image/webp','png':'image/png',
  'json':'application/json', 'svg':'image/svg+xml', 'js':'text/javascript', 'mjs':'text/javascript',
  'css':'text/css', 'woff2':'font/woff2', 'mp3':'audio/mpeg', 'ogg':'audio/ogg', 'wav':'audio/wav', 'glb':'model/gltf-binary'
}

// Cache the compressed shell and its inline script hashes together. Re-read after a build.
let shell
function loadShell() {
  const file = join(docs, 'index.html')
  const {mtimeMs, size} = statSync(file)
  if (mtimeMs === shell?.mtimeMs && size === shell.size) return shell
  const html = readFileSync(file, 'utf8')
  const hashes = Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi), m =>
    "'sha256-"+createHash('sha256').update(m[1].replace(/\r\n?/g,'\n')).digest('base64')+"'")
  const etag='W/"'+createHash('sha256').update(html).digest('hex').slice(0,24)+'"'
  shell = {mtimeMs, size, etag, raw:Buffer.from(html), compressed:gzipSync(html), scripts:hashes.join(' ')}
  return shell
}

export class Fault extends Error {
  constructor(message, status=400){super(message); this.status = status}
}

export function json(res, status, data) {
  const raw = Buffer.from(JSON.stringify(data))
  res.writeHead(status, {'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','Content-Length':raw.length})
  res.end(raw)
}

export function serve(req,res,pathname) {
  if (!['GET','HEAD'].includes(req.method)) throw new Fault('不支持此方法',405)
  if (pathname==='/' || pathname==='/index.html') {
    const {compressed, raw, scripts, etag} = loadShell()
    const zip = /(?:^|,)\s*gzip\s*(?:,\s*|$)/i.test(req.headers['accept-encoding']||'')
    const buf = zip ? compressed : raw
    // Static HTML contains the compiled game. Player data is never substituted here.
    const policy = [
      "default-src 'self'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'self'",
      "object-src 'none'", "script-src 'self' "+scripts, "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:", "media-src 'self' blob: data:", "font-src 'self' data:",
      "worker-src 'self' blob:", "connect-src 'self' blob: data: "+(req.secure?'wss://':'ws://')+req.headers.host
    ]
    res.setHeader('ETag',etag)
    if(req.headers['if-none-match']===etag){
      res.writeHead(304,{'Cache-Control':'no-cache',Vary:'Accept-Encoding','Content-Security-Policy':policy.join('; ')})
      return res.end()
    }
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8', 'Content-Security-Policy':policy.join('; '),
      'Cache-Control':'no-cache', 'Content-Length':buf.length, Vary:'Accept-Encoding', ...(zip ? {'Content-Encoding':'gzip'} : {})})
    return res.end(req.method==='HEAD' ? undefined : buf)
  }
  if (pathname==='/favicon.ico') {res.writeHead(204);return res.end()}
  // Only the built assets are exposed. No directory traversal, scripts, source tree or save files.
  const ext = /^\/assets\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)*\.(\w+)$/.exec(pathname)?.[1]
  if (!Object.hasOwn(types,ext)) throw new Fault('未找到资源',404)
  const file = join(docs,pathname)
  const info = statSync(file,{throwIfNoEntry:false})
  if (!info?.isFile()) throw new Fault('未找到资源',404)
  const versioned=/^\/assets\/(?:world12[145]\.bin|(?:first125|leaves125|shade125s?)\.bin|ink125\.webp|daylightp?[24]?\.bin|contactp?2?\.bin|paper\.png|paper2?\.webp)\?v=[a-f0-9]{16}(?:&part=(\d{1,4}))?$/.exec(req.url)
  const part=versioned?.[1], start=part==null?0:Number(part)*chunkBytes
  if(part!=null&&start>=info.size)throw new Fault('没有此分段',404)
  const length=part==null?info.size:Math.min(info.size-start,chunkBytes)
  if(part!=null)res.setHeader('X-Asset-Part',part)
  const tag = 'W/"'+info.size+'-'+Math.trunc(info.mtimeMs)+'-'+start+'-'+length+'"' 
  res.setHeader('Cache-Control',versioned?'public, max-age=31536000, immutable':'public, no-cache')
  res.setHeader('ETag',tag)
  if (req.headers['if-none-match']===tag) {res.writeHead(304);return res.end()}
  res.writeHead(200,{'Content-Type':part==null?types[ext]:'application/octet-stream','Content-Length':length})
  if (req.method==='HEAD') return res.end()
  pipeline(createReadStream(file,part==null?{}:{start,end:start+length-1}),res,()=>{})
}

export function guards(host,port,publicOrigin) {
  const localHosts = new Set()
  if (['127.0.0.1','0.0.0.0','::','localhost'].includes(host)) localHosts.add('127.0.0.1')
  if (['::','::1'].includes(host)) localHosts.add('[::1]')
  if (localHosts.size) localHosts.add('localhost')
  if (host==='0.0.0.0' || host==='::'){
    for(const item of Object.values(networkInterfaces()).flat())
      if (item.family==='IPv4') localHosts.add(item.address)
  } else if (/^[\w.-]+$/.test(host)) localHosts.add(host)
  else if (/^[a-f0-9:]+$/i.test(host)) localHosts.add('['+host+']')
  const local = [...localHosts].map(h=>new URL('http://'+h+':'+port).origin)
  const allowed = new Set(local)
  if (publicOrigin) {
    const url=new URL(publicOrigin)
    if (!['http:','https:'].includes(url.protocol)||url.origin!==publicOrigin.replace(/\/$/,'')) throw new Error('PUBLIC_ORIGIN 只接受完整的 http(s) 网站源')
    allowed.add(url.origin)
  }
  function guard(req) {
    const {host,origin}=req.headers
    if (!host || !(allowed.has('https://'+host) || allowed.has('http://'+host))) throw new Fault('请使用服务器显示的访问地址',403)
    req.secure = allowed.has('https://'+host)
    if (origin!==undefined) {
      const expected=(req.secure?'https://':'http://')+host
      if (origin!==expected) throw new Fault('请在本网站内操作',403)
    }
  }
  return {guard,local}
}

// Token bucket used per connection and per network address. Idle entries expire.
export function limiter(burst,windowMs) {
  const buckets = new Map()
  return key=>{
    const now = Date.now()
    let b=buckets.get(key)
    if (!b) {
      if (buckets.size>=4096){
        for (const [id,s] of buckets) if(now-s.time>windowMs) buckets.delete(id)
        if (buckets.size>=4096) return false
      }
      b={time:now,n:burst};buckets.set(key,b)
    }
    b.n = Math.min(burst,b.n+Math.max(0,now-b.time)*burst/windowMs)
    b.time=now
    if (b.n<1) return false
    b.n--
    return true
  }
}
