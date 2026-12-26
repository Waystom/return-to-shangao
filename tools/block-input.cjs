// Run the browser's material and collision generation in Node with the
// original full geometry as the reference. No WebGL or network involved.
module.exports=function blocks(src){
 const from=src.indexOf(' const meta=feed.meta,geos={}')
 const stop=src.indexOf('  let geo=new T.BufferGeometry',from)
 if(from<0||stop<=from)throw Error('Missing campus walk grid')
 return `
 const len=new Uint32Array(bytes,0,1)[0],data=new Int32Array(bytes,4+Math.ceil(len/4)*4)
 let offset=0
 const feed={meta:JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,len))),block:count=>{const i=offset;offset+=count*10;return data.subarray(i,offset)}}
 `+src.slice(from,stop)
}
