// sRGB values, older material slot, roughness, metallic, lamp intensity.
// Reusing the campus material also keeps rain, shade, clock and cutaways
// consistent when looking through the new architecture toward the old.
export function paintSchool(c){
 for(const data of [
  ['plaster','暖白 · 压梁','f7f4e8',31,.81],
  ['plinth','浅灰 · 细石','b4b4ac',10,.83],
  ['paper','白 · 哑面','fbf7ed',0,.79],
  ['milk','奶白 · 烤漆','efeadd',20,.41,.22],
  ['rim','银灰 · 滴水边','b1b5b2',20,.41,.65],
  ['steel','不锈钢 · 槽口','838d90',20,.27,.72],
  ['zinc','旧白锌 · 细杆','cad0cd',20,.33,.61],
  ['iron','墨灰 · 烤漆','1e2a31',0,.41,.24],
  ['rubber','沥青 · 止水','282e30',0,.8],
  ['ash','砂岩 · 雨迹','817f78',31,.82],
  ['wood','橡木 · 清漆','b57845',104,.45,.04],
  ['timber','深棕 · 清漆','804a2d',63,.49],
  ['cedar','暖棕 · 户外防腐木','9f5b36',63,.49],
  ['blue','蓝灰 · 喷涂','1e506e',0,.55],
  ['jade','松绿 · 喷涂','2c6759',0,.52],
  ['orange','朱橘 · 烤漆','e56025',0,.42,.09],
  ['clay','绛红 · 砖','b3523d',13,.85],
  ['red','绯红 · 陶漆','c93228',0,.51],
  ['bone','米色 · 方砖','e7dcc9',14,.41,.02],
  ['gold','黄铜 · 磨边','dda64c',20,.31,.58],
  ['lum','乳白 · 灯罩','fffde9',38,.41,.18,1.4],
  ['warm','暖黄 · 罩灯','ffe7ab',6,.36,.01,2.1],
  ['ochre','黄 · 标线','f3c544',52,.72],
  ['paint','白 · 标线','efe9dc',52,.85]
 ])c.paint(...data)
}
