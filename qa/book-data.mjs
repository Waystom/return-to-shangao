import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {maxBook,encodeBook,decodeBook,comparePages,sameBook} from '../src/live/book-data.mjs'
const spots=new Set(JSON.parse(readFileSync('src/album.json')).map(row=>row[2]))
const load=value=>decodeBook(value,spots)
const whole=new Map(Array.from(spots,(n,i)=>[n,{title:'题'.repeat(40),text:'放学。\n🍃'.repeat(250)}]))
assert.equal(whole.size,61)
const text=encodeBook(whole)
assert.ok(Buffer.byteLength(text)<maxBook)
assert.deepEqual(load(text),whole)
assert.ok(sameBook(load(text),whole))
const one=new Map([[83,{title:'窗台',text:'回学校去'}]])
const copy=JSON.parse(encodeBook(one))
const broken=[{},[],null,{...copy,version:2},{...copy,pages:[]},{...copy,pages:[...copy.pages,...copy.pages]},{...copy,token:'other'}]
for(const d of [{n:'83'},{n:3},{n:-2},{n:999},{n:2.1},{title:4},{text:[]},{title:'\n'},{text:'a'.repeat(1501)},{title:'a'.repeat(41)},{title:'',text:''},{src:'/example'}, {text:'\u0000'}]){
 broken.push({...copy,pages:[{...copy.pages[0],...d}]})
}
for(const d of broken)assert.throws(()=>load(JSON.stringify(d)))
assert.throws(()=>load('='.repeat(maxBook+1)))
assert.throws(()=>load('null'))
const other=new Map([[83,{title:'窗台',text:'看窗外'}],[2,{title:'泮池',text:'听雨'}]])
assert.deepEqual(comparePages(one,other),{fresh:[2],conflicts:[83],same:[]})
assert.ok(!sameBook(one,other))
console.log('✓ 61×1500 UTF-16 units, ordered backup round-trip, schema checks, skipped duplicates / conflicting entries')
