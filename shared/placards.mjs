// Only a small style number goes over the wire. The physical sign and its
// invitation tile are generated from this palette locally, with no uploads.
export const cards=[
 ['高考加油','a71921','ffffe8','ffce69','过了这条线，就要进考场了。'],
 ['金榜题名','ffe3a4','9c1f20','c87719','愿每一份认真，都有回音。'],
 ['一路生花','0f6761','fff6d6','ffb3b0','那条常走的路，又开花了。'],
 ['毕业快乐','27538a','fff9dd','91ebdb','那年夏天，我们毕业了。'],
 ['好久不见','7b3545','fff7ed','ffc994','好久不见，见了还是一样。'],
 ['回到善高','154539','fff0c7','dfae64','今天，又做了一回善高人。']
]
export const isCard=i=>Number.isInteger(i)&&i>=0&&i<cards.length
export const nearGate=p=>p&&p.zone==='campus'&&p.u===0&&p.y< -88.55&&p.y> -100.1&&Math.abs(p.x-1.47)<5.863
export const examPoint={zone:'campus',x:1.919,y:-99.466,yaw:-.026,pitch:-.053,u:0,z:.11}
