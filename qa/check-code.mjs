import {PNG} from 'pngjs'
import jsqr from 'jsqr'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Decode the actual pixels with a library independent of the code generator.
export function checkCode(source,url){
 const bytes=typeof source==='string'?readFileSync(source):source
 const {data,width,height}=PNG.sync.read(bytes)
 const result=jsqr(new Uint8ClampedArray(data),width,height,{inversionAttempts:'dontInvert'})
 assert.ok(result?.data===url,'未能恢复完整邀请链接')
 console.log('✓ Decoded invitation',width,height,Object.fromEntries([...new URL(url).hash.slice(1).split('&')].map(part=>[part.split('=')[0],true])))
}
