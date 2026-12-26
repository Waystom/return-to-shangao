// Extract actual chair centres from the shipped model, including the small variation
// in chair styles, offsets, angle, and placement jitter in each Blender classroom.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {classrooms,nominalSeat,byId} from '../shared/fixtures.mjs'
const file = new URL('../shared/fixtures.mjs',import.meta.url)
const world = gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)))
const len = world.readUInt32LE(0)
const meta = JSON.parse(world.subarray(4,len+4))
const v = new Int32Array(world.buffer,world.byteOffset+4+Math.ceil(len/4)*4)
const seats = []
let off = 0
for (const [count,name] of meta.blocks) {
  if (name && name.startsWith('@单人课桌')) {
    const points = []
    for (let j=off; j<off+count*10; j+=10) for (let p=j; p<j+9; p+=3) {
      const x=v[p], y=v[p+1], z=v[p+2]
      if (x < -100 && (z===417 || z===446) && Math.abs(y)<=203) points.push(x)
    }
    const lo = Math.min(...points), hi = Math.max(...points)
    assert([348,358].includes(hi-lo))
    const dx = .0005*(lo+hi)
    for (const m of meta.kits[name.slice(1)].rows) seats.push({
      x: m[3]+dx*m[0], y:m[7]+dx*m[4], z:m[11], yaw:-Math.atan2(m[4],m[0])
    })
  }
  off += 10*count
}
const used = new Set()
const data = classrooms.map(room => {
  const code = []
  for(let i=0; i<48; i++) {
    const base = nominalSeat(room,i)
    const hits = seats.filter(p => Math.abs(p.z-room.z)<.012 && Math.hypot(p.x-base.x,p.y-base.y)<.12)
    const key = room.id+':s'+(i+1)
    assert.equal(hits.length,1,key)
    const seat = hits[0]
    assert(!used.has(seat))
    used.add(seat)
    for (const n of [seat.x-base.x,seat.y-base.y,seat.yaw]) {
      const b = Math.round(n*1000)+128
      assert(b >= 0 && b < 256)
      code.push(b)
    }
    if (!process.argv.includes('--write')) {
      const f = byId.get(key)
      assert(Math.hypot(f.x-seat.x,f.y-seat.y,f.yaw-Math.PI/2-seat.yaw) < .0009)
    }
  }
  return '  '+JSON.stringify(Buffer.from(code).toString('base64'))+', // '+room.id
})
if (process.argv.includes('--write')) {
  const current = readFileSync(file,'utf8')
  const i = current.indexOf('  // BEGIN SEAT MAP'), j = current.indexOf('  // END SEAT MAP')
  assert(i >= 0 && j > i)
  writeFileSync(file,current.slice(0,i)+'  // BEGIN SEAT MAP\n'+data.join('\n')+'\n'+current.slice(j))
}
console.log('Classrooms', classrooms.length, 'individual seats', used.size)
