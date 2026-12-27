// Canned companion signals never relay a chat body, a screen or a URL.
export const signals=['我在这里','等等我','去那边看看','来拍一张吧','还记得吗？','下次再来！']
export const closeWalk=(p,q,limit=5)=>!!(p&&q&&p.zone===q.zone&&Math.abs(p.u-q.u)<.27&&
 Math.abs(p.z-q.z)<1.32&&Math.hypot(p.x-q.x,p.y-q.y)<limit)
export const codeForWalk=hash=>/^#stroll=[0-9a-f]{20}$/.test(hash)?hash.slice(8):''
export const walkKey=k=>typeof k==='string'&&/^[0-9a-f]{20}$/.test(k)
export const walkValidMs=10*60*1000
