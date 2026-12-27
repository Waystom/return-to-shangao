import {cornerMagic,cornerStream} from './corner-stream.mjs'
// Pass compressed Uint8Array bytes, as returned by new Uint8Array(await res.arrayBuffer()).
// Also accepts the original gzip world.bin. For loadContacts pass the returned signature.
export async function unpackWorld(raw) {
  const buf=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const packed=new Uint8Array(buf), header=new DataView(buf)
  if(header.getUint32(0,true)===cornerMagic){
    const feed=cornerStream(packed,null,true)
    const bytes=new ArrayBuffer(feed.size),triangles=new Int32Array(bytes,feed.header)
    new Uint8Array(bytes,0,feed.header).set(feed.source)
    let at=0
    for(const [count] of feed.meta.blocks){triangles.set(feed.block(count),at);at+=count*10}
    feed.finish()
    return {bytes,signature:feed.signature}
  }
  // 'SGD1', original gzip CRC32 and ISIZE, then original metadata and 10 varint columns.
  if(header.getUint32(0,true)!==0x31444753)return {bytes:buf,signature:raw.subarray(-8)}
  const size=header.getUint32(8,true),off=(header.getUint32(12,true)+7)&~3
  if(off<4||off+12>packed.length||size<off||size>512*1024*1024||(size-off)%40)throw Error('校园模型数据头无效')
  const bytes=new ArrayBuffer(size), data=new Int32Array(bytes,off)
  new Uint8Array(bytes,0,off).set(packed.subarray(12,12+off))
  let j=12+off
  for(let c=0;c<10;c++){
    let v=0
    for(let i=c;i<data.length;i+=10){
      let u=packed[j++]
      if(u&128){
        let b=packed[j++]
        u=(u&127)|((b&127)<<7)
        if(b&128){
          b=packed[j++]; u|=(b&127)<<14
          if(b&128){
            b=packed[j++]; u|=(b&127)<<21
            if(b&128){
              b=packed[j++]; if(b>15)throw Error('校园模型坐标无效')
              u|=b<<28
            }
          }
        }
      }
      v=(v+((u>>>1)^-(u&1)))|0
      data[i]=v
    }
  }
  if(j!==packed.length)throw Error('校园模型数据不完整')
  return {bytes,signature:packed.slice(4,12)}
}
