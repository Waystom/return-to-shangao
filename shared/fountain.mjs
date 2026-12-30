// Two banks of the basin by the clock tower. A visible wave raises five
// jets on your bank. A second visitor can answer from across the water.
// Durations cross the wire, never the identity or pose of either visitor.
export const soloMS=14500,answerMS=12300,duoMS=15200
export function fountainBank(p){
 if(!p||p.zone!=='campus'||p.u!==0||p.z<-.16||p.z>.57||
   p.action==='sit'||p.action==='jump'||p.bike||p.y< -50.22||p.y> -16.254||
   Math.abs(p.x)<6.21||Math.abs(p.x)>9.446)return 0
 return Math.sign(p.x)
}
export function fountainNear(p){
 return p&&p.zone==='campus'&&Math.abs(p.x)<22.5&&p.y> -64.22&&p.y< -9.8&&p.z<8.22
}
export const doneAfter=answer=>answer<0?soloMS:answer+duoMS
export const sideName=s=>s<0?'西岸':'东岸'
