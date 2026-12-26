// Sound-designed cues for the game. Each answer is an association, not a recording location.
// Avoid pairing near-identical sounds as distractors (e.g. glassware and lunch trays).
export const cues=[
 {spot:15,name:'篮球场',sound:1,caption:'空心的咚咚声，停半拍，又响了两下。',hint:'练完三分球，走几步就到食堂了。',memory:'下课后，你第一个喊谁去打球？',avoid:[6]},
 {spot:33,name:'二楼机房',sound:2,caption:'很快的一串咔哒声，停了一下，又响起一串。',hint:'这里每个人面前都有一块屏幕。',memory:'还记得你常坐哪台电脑前吗？'},
 {spot:47,name:'图书馆',sound:3,caption:'桌面上轻轻一声闷响，接着是纸张翻动的沙沙声。',hint:'找一排书架，认准背脊上的索书号。',memory:'你借过哪本舍不得还的书？',avoid:[5]},
 {spot:27,name:'食堂一楼',sound:4,caption:'金属擦过桌面，跟着两声清脆的碰撞。',hint:'排好队，轮到你就把盘子递过去。',memory:'窗口快打烊时，你最想买到哪道菜？',avoid:[8]},
 {spot:69,name:'三号楼教室',sound:5,caption:'短促的一点，接着是硬物在粗糙平面上来回划动的声音。',hint:'值日生要把讲台后面那块板擦干净。',memory:'你们班黑板的角落里，常年写着什么？',avoid:[3]},
 {spot:14,name:'田径场',sound:6,caption:'两声高而短的哨响，第二声比第一声长。',hint:'弯道上，靠内侧的同学站在后面一点。',memory:'冲过终点时，你最先看见了谁？',avoid:[1]},
 {spot:74,name:'蒙子桥边',sound:7,caption:'水波轻响，中间有两下扑通声。',hint:'从三号楼走向体艺馆，要经过这里。',memory:'那次过桥，你和谁放慢过脚步？',avoid:[8]},
 {spot:61,name:'实验楼',sound:8,caption:'细小的玻璃碰撞声，轻轻搅动几下，又叮了两声。',hint:'玻璃棒和量筒用完要洗干净。',memory:'哪一次实验让全组都笑了起来？',avoid:[4,7]}
]
const shuffle=(a,roll)=>{
 for(let i=a.length-1;i>0;i--){const j=roll(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export function listenDeck(roll,count){
 return shuffle(cues.slice(),roll).slice(0,count).map(c=>{
  const others=shuffle(cues.filter(o=>o!==c&&!c.avoid?.includes(o.sound)),roll)
  const options=shuffle([c,...others.slice(0,2)],roll)
  return {...c,options,answer:options.indexOf(c)}
 })
}
export const validPick=p=>Number.isInteger(p)&&p>=0&&p<3
export function evaluatePick(card,pick,hint=false){
 const correct=pick===card.answer
 return {pick,hint,correct,points:correct?(hint?80:100):0}
}
