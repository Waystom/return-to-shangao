import {icon} from './icons.mjs'

// Queries stay on this device. Index words the way alumni describe a place,
// and distinguish throwing a paper plane from finding one in the corridors.
const tags={
 dinner:'吃饭 午餐 晚饭 菜单 打饭 饭堂 食堂 同桌 拼桌 猜题 餐厅',
 fly:'扔纸飞机 飞纸飞机 折纸 田径场 看台 放飞 操场 接飞机',
 planes:'寻宝 纸飞机 教学楼 一楼 走廊 合作',
 stone:'下棋 执子 围观 蒙子桥 河边 石桌 五子棋 解题',
 hall:'体艺馆 体育馆 报告厅 礼堂 灯光 荧光棒 应援 毕业 星光',
 race:'短跑 100米 运动会 操场 田径场 比赛 冲刺 起跑',
 relay:'长跑 跑步 运动会 400米 操场 田径场 接力棒',
 hide:'躲猫猫 追人 藏人 教学楼',
 bird:'羽毛球 双打 球场 食堂前',
 kick:'足球 操场 田径场 射门 守门 点球',
 ball:'篮球 投篮 食堂前 操场 三分 投球',
 story:'在这里 写故事 写回忆 记录 试写 雨天 文字 手记 泮池 钟楼',
 history:'校史馆 校史长廊 长廊 写故事 写回忆 照片 闪光灯',
 sill:'教师办公室 临河 教学楼 厕所 窗台 写故事 写回忆 走廊',
 quiz:'找校园 猜图 照片 认地方',
 ride:'单车 自行车 放学路 骑行 校外 人民大道 1.8km',
 exam:'毕业 拍照 合影 校门 高考 红毯 举牌',
 fountain:'喷泉 钟楼 水池 挥手 行政楼 夕阳 晚霞 泮池',
 spring:'拍照 合影 樱花 树下 图书馆 晚霞 四月',
 walk:'教学楼 办公室 教室 过道 窗台 自动漫游',
 stroll:'散步 牵手 结伴 一起走路',
 room:'班级 教室 同桌 座位',chalk:'教室 黑板 你画我猜 画画',
 group:'拍照 合照 钟楼 毕业 大合影',route:'印章 纪念票 照片 蒙子桥 路线 导览',
 book:'写故事 记录 照片 本地 记忆 回忆 写手记 相册 装订',
 snow:'夜晚 下雪 天气 晚自习 雪景'
}
export function matches(entry,query){
 const [id,name,sub,,,count]=entry
 const text=(name+' '+sub+' '+(tags[id]||'')+' '+count).toLowerCase().replace(/\s+/g,'')
 return query.trim().toLowerCase().split(/\s+/).every(q=>text.includes(q))
}
export function controls(){
 return '<button id="activityFind" aria-label="搜索活动和地点" title="搜索活动和地点" aria-controls="activityQuery">'+icon('magnify')+'<span>找活动</span></button>'+
 '<section class="activityFilter" hidden>'+icon('magnify')+
 '<input type="search" maxlength="28" placeholder="试试「写故事」「操场」「吃饭」" id="activityQuery" aria-label="搜索活动和地点" autocomplete="off" enterkeyhint="search">'+
 '<output id="activityHits" aria-live="polite"></output><button id="activityReset">取消</button></section>'
}
export const empty='<section class="noActivity"><b>没找到这个活动</b><small>换个词试试，也可以找个地方逛逛。</small>'+
 '<div>'+['写故事','操场','食堂','拍照'].map(t=>'<button type="button" data-query="'+t+'">'+t+'</button>').join('')+'</div></section>'
