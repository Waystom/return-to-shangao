// Recipes are an in-game selection, not a claim about the school's current
// menu or prices. The order of service bays matches the signs in the model.
export const windows=['面点','中餐','自选','套餐','盖浇饭','面食','汤品','回收']
export const courses=[
 ['鲜肉小笼','红烧肉','番茄炒蛋','香酥鸡排','土豆牛肉饭','雪菜肉丝面','饭团','紫菜包饭'],
 ['玉米炒毛豆','双色花菜','清炒时蔬','卤蛋'],
 ['紫菜蛋花汤','原味牛奶','豆奶','橘子水']
]
export const keys=['bun','pork','tomato','cutlet','stew','noodle','onigiri','roll','corn','broccoli','greens','egg','soup','milkBox','soy','juice']
export const mainKeys=keys.slice(0,8),sideKeys=keys.slice(8,12),drinkKeys=keys.slice(12)
export const menuNames=Object.fromEntries(keys.map((id,i)=>[id,courses.flat()[i]]))
export const choices=[[0,2,2],[1,3,0],[2,0,1],[3,1,3],[4,2,0],[5,3,1],[7,0,0]]
export const lunchSize=8*4*4
// Bits 0..6 select the three recipes, bit 7 records the tray material.
export const isLunch=n=>Number.isInteger(n)&&n>=0&&n<2*lunchSize
export const steelTray=n=>isLunch(n)&&n>=lunchSize
export const setTray=(n,steel)=>isLunch(n)?n%lunchSize+(steel?lunchSize:0):-1
export function order(main,side,drink){
 if(!Number.isInteger(main)||!Number.isInteger(side)||!Number.isInteger(drink)||main<0||main>=courses[0].length||side<0||side>3||drink<0||drink>3)return -1
 return main+8*side+32*drink
}
export const recipe=code=>[code&7,(code>>3)&3,(code>>5)&3]
export const recipeNames=code=>recipe(code).map((v,i)=>courses[i][v])
export function canteenContains(p){
 return !!p&&(p.u===0||p.u===1)&&p.x>=-100.1&&p.x<=-49&&p.y>=168.42&&p.y<=202.41
}
export const serveAt=i=>+(171.28+3.92*i).toFixed(2)
export const trayAt=(id,u)=>({x:-97.66,y:serveAt(id)+.385,u})
export function counterAt(p){
 if(!canteenContains(p)||p.x> -96.18||p.x< -99.27)return -1
 const i=Math.round((p.y-171.28)/3.92)
 return i>=0&&i<8&&Math.abs(p.y-serveAt(i))<=1.961?i:-1
}
