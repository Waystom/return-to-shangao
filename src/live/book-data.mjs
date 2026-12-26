// Only album numbers and the visitor's own text travel in a notebook.
// No account, credentials, poses, links, html, local files, or photo URLs.
const format='shangao-campus-notes'
export const bookKey='sg123.notebook.v1'
export const maxBook=720*1024
export const samePage=(a,b)=>a?.title===b?.title&&a?.text===b?.text
export const sameBook=(a,b)=>!!b&&a.size===b.size&&Array.from(a).every(([n,d],i)=>Array.from(b.keys())[i]===n&&samePage(d,b.get(n)))
export function encodeBook(pages){
 return JSON.stringify({format,version:1,pages:Array.from(pages,([n,{title,text}])=>({n,title,text}))},null,2)
}
export function decodeBook(raw,places){
 if(typeof raw!=='string'||raw.length>maxBook)throw Error('文件太大')
 const doc=JSON.parse(raw.replace(/^\uFEFF/,''))
 const shape=(x,names)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===names.length&&names.every(k=>Object.hasOwn(x,k))
 const words=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\x00-\x08\x0b-\x1f\x7f]/.test(s)
 if(!shape(doc,['format','version','pages'])||doc.format!==format||doc.version!==1||
    !Array.isArray(doc.pages)||!doc.pages.length||doc.pages.length>places.size)throw Error('无法识别手记')
 const book=new Map()
 for(const row of doc.pages){
  if(!shape(row,['n','title','text'])||!places.has(row.n)||book.has(row.n)||
    !words(row.title,40)||row.title.includes('\n')||!words(row.text,1500)||!(row.title||row.text))throw Error('内容或地点错误')
  book.set(row.n,{title:row.title,text:row.text})
 }
 return book
}
export function comparePages(base,incoming){
 const fresh=[],conflicts=[],same=[]
 for(const [n,d] of incoming){
  if(!base.has(n))fresh.push(n)
  else if(samePage(d,base.get(n)))same.push(n)
  else conflicts.push(n)
 }
 return {fresh,conflicts,same}
}
