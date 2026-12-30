// Public keys are saved in player profiles. Keep options append-only.
export const options = [
 ['shape','身形','修长|轻盈|运动|匀称'],
 ['stature','身高','170 cm|158 cm|162 cm|166 cm|174 cm|178 cm|182 cm'],
 ['face','脸型','自然|柔和|圆润|清瘦|方正'],
 ['skin','肤色','自然|瓷白|暖杏|蜜糖|小麦|古铜'],
 ['eyes','眼型','杏眼|圆眼|细长|上扬|微垂'],
 ['brow','眉形','平眉|弯眉|浓眉|剑眉'],
 ['hair','发型','轻碎短发|高马尾|齐耳短发|侧分|利落短寸|低双辫|中分微卷|丸子头|蓬松短发'],
 ['tint','发色','自然黑|深栗|冷棕|暖棕|蓝黑'],
 ['glasses','眼镜','不戴|黑色方框|银色圆框|玳瑁半框|金色圆框'],
 ['uniform','校服','运动外套|短袖校服|连帽卫衣|长袖校服|善高斜拼|善高竖拼'],
 ['trim','配色','蓝白|海军蓝|松绿|酒红|石墨|雾紫'],
 ['bag','书包','不背|深海蓝|砂砾灰|杏粉|苔绿|炭黑'],
 ['shoes','球鞋','白色|黑白|蓝白|红白|米色'],
 ['mark','小饰物','不戴|红绳|运动表|发夹|笑脸徽章']
].map(([key,label,c])=>({key,label,choices:c.split('|')}))

export const stature=look=>[1.7,1.58,1.62,1.66,1.74,1.78,1.82][look?.stature]??1.7

export function parseLook(look){
 const out={}
 for(const {key,choices} of options){
  const i=look?.[key]
  out[key]=Number.isInteger(i)&&i>=0&&i<choices.length?i:0
 }
 return out
}
