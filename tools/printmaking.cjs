/*
 * Original paper goods for the campus. The type and brush shapes are drawn
 * locally. None of the names, grades or schedules of pupils are transcribed.
 * From the project root, use node app/tools/printmaking.cjs with Playwright
 * and CHROME set, after running fonts/extract.py. The packed texture in the
 * release can also be used directly with Blender and the static website.
 */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core')
const root=path.resolve(__dirname,'../..')
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage()
  await p.route('http://printing.local/**',route=>{
    const name=route.request().url().split('/').pop()
    if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><body><canvas width="4096" height="4096"></canvas>'})
    if(name==='campus.otf'||name==='kai.ttf')return route.fulfill({path:path.join(root,'probes',name)})
    return route.abort()
  })
  await p.goto('http://printing.local/')
  const atlas=await p.evaluate(async ()=>{
   const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false})
   for(let name of ['campus.otf','kai.ttf']){
    const f=await new FontFace(name.split('.')[0],'url(/'+name+')').load()
    document.fonts.add(f)
   }
   let seed=250606
   function rand(){seed=48271*seed%2147483647;return seed/2147483647}
   function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
   function stroke(points,c,w=1,closed=false){
    g.beginPath()
    for(const [x,y] of points)g.lineTo(x,y)
    if(closed)g.closePath()
    g.strokeStyle=c;g.lineWidth=w;g.stroke()
   }
   function fill(points,c){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y)
    g.closePath();g.fillStyle=c;g.fill()
   }
   function oval(x,y,w,h,c,r=0){
    g.beginPath();g.ellipse(x,y,w,h,r,0,Math.PI*2);g.fillStyle=c;g.fill()
   }
   function print(s,x,y,h,col='#333836',f='campus',a='left',width=4096){
    g.font=h+'px '+f;g.fillStyle=col;g.textAlign=a;g.textBaseline='middle'
    g.fillText(String(s),x,y,width)
   }
   function middle(s,x,y,h,col,f,w){print(s,x,y,h,col,f,'center',w)}
   function tile(i,w,h,paper,draw){
    seed=18257+71*i;g.save()
    g.translate(i%8*512,Math.floor(i/8)*512)
    g.beginPath();g.rect(0,0,512,512);g.clip()
    rect(0,0,512,512,paper);g.translate(12,12);g.scale(488/w,488/h)
    g.lineCap='round';g.lineJoin='round';draw(w,h)
    g.restore()
   }
   function rule(x,y,w,c='#adb6b3',d=1){rect(x,y,w,d,c)}
   function table(x,y,cols,rows,w,h,col,d=1){
    for(let i=0;i<=cols;i++)rect(x+w*i,y,d,h*rows,col)
    for(let j=0;j<=rows;j++)rule(x,y+h*j,w*cols,col,d)
   }
   function signet(x,y,w){
    rect(x,y,w,w*1.22,'#b43926')
    for(let j=0;j<4;j++)rect(x+w*(.12+.208*j),y+.11*w,w*.076,w*(.8+.13*rand()),'#fff2d3')
   }
   function bamboo(x,y,h,tilt,alpha){
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(h/400,h/400)
    g.globalAlpha=alpha
    for(let j=0;j<5;j++){
     const y=-81*j
     stroke([[4,y],[3,y-78]],'#25352a',7-j)
     stroke([[-1,y-76],[7,y-79],[9,y-78]],'#1a261e',3)
     if(j<1)continue
     for(const d of [-1,1]){
      const x2=d*(50+rand()*38),y2=y-58*rand()-21
      stroke([[4,y],[x2*.41,y-18],[x2,y2]],'#334b35',1.1)
      for(let k=0;k<6;k++){
       const x1=x2*(.42+.58*rand()),y1=y2+(y-y2)*(1-x1/x2),angle=rand()*1.7-1.03
       const dx=42*d*Math.cos(angle),dy=52*Math.sin(angle)
       fill([[x1,y1],[x1+dx*.54-3,y1+dy*.54-5],[x1+dx,y1+dy],[x1+dx*.43+3,y1+dy*.53+4]],k%2?'#23432c':'#567852')
      }
     }
    }
    g.restore()
   }
   rect(0,0,4096,4096,'#f2efe6')
   const ink='#23272b',sea='#205974',red='#b43728',ivory='#fffcef'
   const courses=['语文','数学','英语','物理','化学','生物','地理','历史','技术','体育','自习','班会']
   for(const i of [0,1])tile(i,420,595,i?'#f4f0e4':'#faf9f1',()=>{
    middle(i?'数学 · 错题整理':'高三数学周练',210,42,23,ink)
    middle('班级 _______　 学号 _______　 姓名 __________',210,75,12,'#4a4e47')
    rule(38,99,344,ink,1.5)
    const rows=['已知函数 f (x) = x² − 2x + 3， 求函数的最小值。','求直线 y = x + 3 与 x 轴、y 轴的交点坐标。','分别写出这条曲线的对称轴与顶点坐标。','作出函数图象，在图上标出相应的关键点。']
    for(let j=0;j<4;j++){
     const y=126+j*105
     print(j+1+'.  '+rows[j],39,y,13,ink,'campus','left',341)
     for(let k=1;k<=3;k++)rule(44,y+k*23,310,'#cbd1cf',.75)
     if(i){
      const ans=[['f (x) = (x − 1)² + 2','当 x = 1 时，最小值为 2。'],['令 x = 0，则 y = 3','得 (−3, 0) 和 (0, 3)'],['x = 1','顶点坐标为 (1, 2)'],['列表、描点、连线','']][j]
      ans.forEach((s,l)=>print(s,68+rand()*7,y+17+l*23,15,'#283964','kai'))
      stroke([[259,y+26],[275,y+41],[310,y+11]],'#c2311d',2)
     }
    }
    rule(36,545,346,ink)
    middle('练习用纸　　 ·　　 一',210,563,10,ink)
   })
   tile(2,420,595,'#edf0e1',()=>{
    middle('集体备课记录',210,35,22,sea)
    print('学科组 ___________    记录日期 ______ 月 ______ 日',35,72,12,ink)
    table(27,98,1,1,366,448,'#376476',1.6)
    for(const [i,txt] of ['主题','讨论要点','课堂反馈','课后反思'].entries()){
     const y=[98,153,327,442][i];rect(28,y,61,[55,174,115,104][i],'#d7e4d6')
     middle(txt,58,y+27,12,sea)
     rule(28,y,365,sea)
    }
    for(let j=0;j<11;j++)rule(103,180+29*j,276,'#73917d',.75)
    print('函数图象与性质',109,126,18,'#243544','kai')
    print('按小组进行归纳和讨论。',107,172,16,'#233747','kai')
    print('复习错题，梳理常用方法。',107,202,16,'#233747','kai')
    print('讲评典型题目。',107,229,16,'#233747','kai')
    print('下周继续。',112,468,18,red,'kai')
   })
   for(const i of [3,4])tile(i,420,595,i===3?'#bededa':'#853a31',()=>{
    const col=i===3?sea:'#e0be7e'
    for(const t of [18,23])table(t,t,1,1,420-2*t,595-2*t,col,1.4)
    middle('嘉 善 高 级 中 学',210,100,22,col,'kai')
    middle(i===3?'课堂练习本':'教师工作手册',210,207,40,col,'campus',322)
    rule(88,251,244,col,2)
    middle('二〇二四学年　第二学期',210,281,16,col)
    if(i===3)for(let j=0;j<3;j++){
     print(['班级','学号','姓名'][j],94,389+j*35,15,col)
     rule(141,397+j*35,184,col)
    }
    if(i===4)middle('教　务　处',210,460,15,col)
   })
   function schedule(w,h,title){
    const sw=w/6.7,sh=h/14.1,x=(w-sw*6)*.5,y=(h-sh*10)*.76
    middle(title,w*.5,h*.123,h*.076,sea,'campus',w*.87)
    rect(x,y,sw*6,sh,'#2c6277')
    for(let j=1;j<10;j+=2)rect(x,y+sh*j,sw*6,sh,'#dfedeb')
    table(x,y,6,10,sw,sh,'#5e8792',1.25)
    for(let i=0;i<6;i++){
     middle(i?'星期'+'一二三四五'[i-1]:'节次',x+sw*(i+.5),y+sh*.48,.492*sh,ivory)
     for(let j=0;j<9;j++)middle(i?(j===8?(i===1?'班会':'自习'):courses[(j*3+i*5)%10]):j+1,x+sw*(i+.5),y+sh*(1.48+j),.481*sh,ink)
    }
    print('第二学期   ·   课程安排示意',x,y+sh*10.7,h*.029,sea)
   }
   tile(5,680,504,'#f8f7ed',(w,h)=>schedule(w,h,'学 期 课 程 表'))
   tile(6,1030,275,'#f3e8cd',()=>{
    for(let j=0;j<4;j++){
     g.save();g.translate(205+j*214,141);g.rotate(.036*rand()-.014)
     const ch='远致静宁'[j]
     for(const [x,y] of [[0,0],[2,1],[1,-1]])middle(ch,x,y,187,ink,'kai')
     g.restore()
    }
    signet(69,168,30)
    for(let i=0;i<4;i++)middle('乙巳初夏'[i],83,64+i*23,22,ink,'kai')
   })
   tile(7,880,496,'#f3f5f1',(w,h)=>{
    rect(0,0,w,29,'#205d53');print('集体备课　 •　 教学工作安排',29,15,12,ivory)
    rect(0,29,w,40,'#e2e7e1')
    print('文件　　开始　　插入　　视图　　格式　　审阅',15,46,14,ink)
    table(23,88,10,17,84,22,'#aec5c3',1)
    ;['周次','时间','学科','主题','课时','形式','资料','重点','作业','备注'].forEach((s,i)=>middle(s,65+84*i,100,13,sea))
    for(let i=0;i<12;i++){
     for(let [j,t] of [i+5,'周三',courses[(i+1)%7],'阶段复习','2','集体备课','讲义','讨论','练习册'].entries())middle(t,65+84*j,122+i*22,11,'#404042')
    }
    table(359,110,1,1,84,22,'#19815f',3)
    rect(0,466,w,30,'#122735')
    for(let i=0;i<6;i++)rect(13+i*34,472,19,18,['#448eca','#759fd0','#e9c55c','#839f72','#c8d8e7','#4c7cab'][i])
   })
   for(const i of [8,9])tile(i,300,432,'#f7f0e4',()=>{
    bamboo(147,458,342,i===8?-.23:.26,.73)
    bamboo(132,479,267,i===8?.28:-.17,.51)
    const t=i===8?'竹报平安':'清风徐来'
    for(let j=0;j<t.length;j++)middle(t[j],i===8?230:53,52+j*32,33,ink,'kai')
    signet(i===8?217:45,171,18)
   })

   const redmark='#b94232'
   function notice(title,points,color=sea){
    rect(28,29,364,66,color)
    middle(title,210,60,29,ivory,'campus',326)
    for(const [j,[a,b]] of points.entries()){
     const y=142+j*96
     oval(63,y,19,19,color)
     middle(j+1,63,y,21,ivory)
     print(a,101,y,22,color,'campus','left',252)
     print(b,48,y+42,15,ink,'campus','left',328)
     rule(44,y+65,332,'#c6c5b4')
    }
    middle('嘉 善 高 级 中 学',210,545,18,color,'kai')
   }
   tile(10,420,595,'#fbf8eb',()=>notice('课间提醒',[
    ['上下楼梯靠右走','按顺序通行，转弯时留意对面的同学。'],
    ['保持走廊通畅','书包和杂物请收回教室。'],
    ['轻声慢行','楼梯口和走廊里不要追逐打闹。'],
    ['爱护公共设施','不攀爬栏杆，不坐在窗台上。']
   ],'#28716a'))
   tile(11,800,450,'#f9f8f1',()=>{
    rect(0,0,820,55,'#235f82')
    print('数学　 ∕　 专题复习',35,28,20,ivory)
    print('二次函数的图象与性质',49,113,37,sea)
    print('试一试',50,191,23,'#008278')
    print('将抛物线向右平移一个单位，',50,241,22,ink)
    print('再向上平移两个单位。',50,278,22,ink)
    print('新函数的解析式是什么？',50,334,24,sea)
    stroke([[429,348],[757,348],[745,343]],ink,2)
    stroke([[571,400],[571,96],[566,108]],ink,2)
    for(const i of [0,1]){
     const pts=[]
     for(let j=-66;j<=66;j++){
      let x=j*.019*105
      pts.push([571+i*41+x,348-56*i-x*x*.0103])
     }
     stroke(pts,i?redmark:sea,3.3)
    }
    rect(0,425,812,44,'#478a9f')
   })
   tile(12,800,450,'#ddede7',()=>{
    rect(0,0,800,18,'#428879')
    print('语 文  ·  复 习 课',55,60,20,sea)
    middle('江南的夏天',396,146,63,ink,'kai')
    middle('用三个细节，写下你熟悉的校园一角。',400,244,25,sea)
    middle('光线　　 色彩　　 声音',400,320,27,ink,'kai')
    bamboo(84,471,274,-.27,.4)
    bamboo(773,508,385,.14,.42)
    rect(0,424,800,27,'#428879')
   })
   for(let tileID of [13,14])tile(tileID,638,439,'#20443e',()=>{
    for(let j=0;j<630;j++)oval(rand()*635,rand()*430,rand()*42,rand()*5,'rgba(230,238,224,.011)')
    if(tileID===13){
     print('二、图象平移',39,51,32,'#fffcd1','kai')
     print('y = (x − 1)² + 2',62,119,36,'#eff6ea','kai')
     print('顶点 (1, 2)',74,185,30,ivory,'kai')
     print('对称轴  x = 1',72,248,28,ivory,'kai')
     stroke([[361,350],[604,350],[593,344]],ivory,2)
     stroke([[420,383],[420,61],[414,72]],ivory,2)
     const curve=[]
     for(let j=-70;j<=70;j++)curve.push([486+j*1.57+rand(),276-j*j*.041])
     stroke(curve,'#ffeaa9',3.3)
     g.setLineDash([7,9]);stroke([[486,348],[486,276],[422,276]],'#b6dfdb',2.3);g.setLineDash([])
     print('作业　习题 2、4、6',49,375,28,'#ffb59a','kai')
    }else{
     middle('六月的校园',317,60,43,'#ffe8a7','kai')
     print('一、观察顺序',69,146,31,ivory,'kai')
     print('从长廊走到窗边，视线如何变化？',101,206,28,ivory,'kai')
     print('二、选取细节',69,268,31,ivory,'kai')
     print('午后，河面，风吹过香樟……',101,321,28,ivory,'kai')
     stroke([[99,348],[251,350],[432,347]],'#ffc4ad',2.5)
    }
    for(let i=0;i<620;i++)rect(rand()*638,rand()*439,1+rand()*2,rand()*2,'rgba(220,224,196,.27)')
   })
   tile(15,420,595,'#e3eae3',()=>{
    middle('值 日 安 排',210,64,36,sea)
    const task=['扫地','擦黑板','整理课桌','倒垃圾']
    table(30,126,5,6,72,55,sea,1.7)
    for(let i=0;i<4;i++)middle(task[i],138+i*72,153,14,sea)
    for(let j=0;j<5;j++){
     middle('周'+'一二三四五'[j],66,207+j*55,18,sea)
     for(let i=0;i<4;i++)middle('第'+'一二三四五'[(i+j)%5]+'组',138+i*72,208+j*55,14,ink,'kai')
    }
    middle('离开教室记得关灯、关窗。',210,513,20,sea,'kai')
   })
   // Three original wide boards, joined in pairs across the atlas. A
   // continuous skyline, notes and chalk ornaments span the join.
   function wave(x,y,l,amp,q,c,w,t=0){
    const path=[]
    for(let i=0;i<=l;i+=3)path.push([x+i,y+Math.sin(i/q+t)*amp])
    stroke(path,c,w)
   }
   function linearSchool(cx,y,s,front,shadow){
    g.save();g.translate(cx,y);g.scale(s,s)
    for(const d of [-1,1]){
     g.save();g.scale(d,1)
     rect(32,-88,188,84,shadow)
     rect(32,-93,188,7,front)
     for(let j=0;j<7;j++){
      rect(44+j*25,-86,5,81,front)
      for(let i=0;i<3;i++){
       rect(51+j*25,-84+i*28,15,15,front)
       rect(51+j*25,-67+i*28,15,3,front)
      }
     }
     rect(212,-111,23,108,front)
     rect(215,-101,17,95,shadow)
     g.restore()
    }
    rect(-46,-132,92,126,shadow)
    for(let i=-4;i<=4;i++)rect(i*9-2,-119,4,111,front)
    rect(-52,-137,104,10,front)
    rect(-21,-185,42,176,front)
    rect(-15,-151,30,146,shadow)
    oval(0,-167,13,13,shadow)
    stroke([[0,-179],[0,-167],[7,-167]],front,2.4)
    rect(-23,-191,46,6,front)
    rect(-247,-6,494,6,front)
    g.restore()
   }
   function aircraft(x,y,a=0){
    g.save();g.translate(x,y);g.rotate(a)
    fill([[0,0],[-114,-12],[-82,9]],'#e7ece1')
    fill([[0,0],[-82,9],[-78,32]],'#f2c977')
    fill([[0,0],[-78,32],[-61,22]],'#68afcc')
    fill([[0,0],[-67,16],[-36,41]],'#bae1e2')
    g.restore()
   }
   const chalk='#e3e8d7',honey='#f3cb70',sky='#92cfc9',pink='#f8a79a'
   function star(x,y,r,c,solid=false){
    const pts=[]
    for(let i=0;i<10;i++){
     const t=(i-2.5)*Math.PI/5,k=i%2?.417*r:r
     pts.push([x+Math.cos(t)*k,y+Math.sin(t)*k])
    }
    if(solid)fill(pts,c);else stroke(pts,c,3,true)
   }
   for(let i=0;i<6;i++)tile(16+i,768,430,'#213635',()=>{
    const page=i>>1
    seed=919+page
    g.save();g.translate(-(i%2)*768,0)
    for(let n=0;n<1705;n++)oval(1536*rand(),430*rand(),27*rand()+4,6*rand(),'rgba(238,233,210,.018)',rand()*.29-.145)
    const title=['写在六月','风翻书页','我们的操场'][page]
    for(let side of [-1,1]){
     wave(40,side===1?391:33,1450,7,28,side===1?sky:chalk,3)
     for(let j=0;j<5;j++)star(768+side*(342+j*69),62+j*4,rand()*12+13,[sky,pink,honey][j%3],j%2)
    }
    for(let j=0;j<title.length;j++){
     const a=(j-.5*(title.length-1))
     g.save()
     g.translate(768+a*109,94+4*a*a)
     g.rotate(a*.052)
     for(const dx of [0,2])middle(title[j],dx,0,106,[honey,pink,sky,chalk,honey][j],'kai')
     g.restore()
    }
    const paragraphs=[
     [
      ['再走一遍','从长廊的转角出发，','数过一扇扇教室的门，','一直走到窗前。','河面上有风。'],
      ['想记住的事','午自修时轻轻翻过的书页，','沾在袖口的白粉笔灰，','还有你从教室后门探头，','问我放学要不要一起走。']
     ],[
      ['阅读角','读一本喜欢的书，','在摘抄本上写下一段话。','下周的班会课，','我们交换各自的书签。'],
      ['看见夏天','午后的树荫移到窗边，','一本书刚好翻到最后一页。','我合上书的时候，','风替我记住了这一行。']
     ],[
      ['傍晚六点','跑过第一个弯道，','钟楼在树梢上露出尖顶。','等你跑完最后一圈，','我们一起去吃饭。'],
      ['球场边','球从篮筐里落下来，','砸在晒了一整天的场地上。','隔着老远就能认出，','你那双白色球鞋。']
     ]
    ][page]
    for(const [j,lines] of paragraphs.entries()){
     const x=j?1088:83
     print(lines[0],x,120,39,j?honey:pink,'kai')
     for(let n=1;n<5;n++)print(lines[n],x,130+48*n,28,ivory,'kai','left',386)
     stroke([[x-14,94],[x-36,115],[x-18,128]],sky,5)
    }
    if(page===0){
     linearSchool(767,365,.878,sky,'#284c4e')
     aircraft(1006,152,-.274)
     const r=[]
     for(let j=0;j<55;j++){let t=j/55;r.push([566+369*t,178+39*Math.sin(t*6.1)-26*t])}
     g.setLineDash([9,11]);stroke(r,chalk,3.2);g.setLineDash([])
    }else if(page===1){
     for(let d of [-1,1]){
      g.save();g.translate(768,346);g.scale(d,1)
      stroke([[0,0],[58,-26],[209,-9],[209,-134],[50,-149],[0,-108],[0,0]],honey,7)
      for(let i=0;i<4;i++)stroke([[27,-102+i*21],[67,-115+i*21],[176,-102+i*21]],sky,4)
      stroke([[0,12],[66,-8],[236,13],[236,-115]],chalk,6)
      g.restore()
     }
     aircraft(730,166,-.2)
    }else{
     oval(765,267,91,91,'#d78652')
     stroke([[676,265],[855,265]],'#4c3c2e',5)
     stroke([[765,178],[765,357]],'#4c3c2e',5)
     for(let s of [-1,1]){
      const pts=[]
      for(let j=-10;j<=10;j++)pts.push([765+s*(41+j*j*.36),265+j*4.9])
      stroke(pts,'#4c3c2e',5)
      wave(768+s*200-68,259,121,13,26,honey,4)
     }
    }
    for(let j=0;j<4200;j++)rect(rand()*1536,rand()*430,1+rand()*2,1+rand()*2,'rgba(32,39,41,.51)')
    g.restore()
   })
   tile(22,840,472,'#e7f1ee',()=>{
    const bg=g.createLinearGradient(0,0,0,442)
    bg.addColorStop(0,'#559abe');bg.addColorStop(.65,'#c5e3e1');bg.addColorStop(1,'#6090a0')
    rect(-30,-30,915,551,bg)
    oval(202,172,83,83,'#f5dbc4')
    for(let d of [-1,1]){
     g.save();g.translate(420,475);g.scale(d,1)
     fill([[0,0],[0,-38],[224,-69],[387,-112],[428,-107],[459,-6]],'#467c83')
     for(let i=0;i<=15;i++)oval(212+rand()*204,-rand()*86-66,25+rand()*26,22+rand()*25,i%3?'#50827c':'#407570')
     g.restore()
    }
    linearSchool(417,446,1.014,'#f9e9d9','#427083')
    middle('二〇二五 届',410,68,24,ivory)
    middle('毕业快乐',417,162,84,'#14455c','kai')
    middle('同 学　　·　　初 夏　　·　　再 见',417,236,19,sea)
    aircraft(750,107,-.481)
   })
   tile(23,820,460,'#faf9f2',()=>{
    rect(0,0,820,24,sea)
    print('地理　/　专题学习',55,65,21,sea)
    print('人、城市与环境',53,136,51,sea)
    print('观察两张不同时期的城市地图',57,227,25,ink)
    print('找出河道、道路与住宅的变化',57,276,25,ink)
    print('试着解释它们之间的联系。',57,325,25,ink)
    oval(617,257,136,136,'#568fc0')
    fill([[498,229],[528,181],[576,136],[622,140],[646,189],[671,208],[624,243],[647,272],[612,354],[567,322],[558,249]],'#68b7a5')
    fill([[701,173],[729,221],[732,281],[689,302],[707,261],[661,212]],'#a7cbd4')
    rect(0,427,820,35,sea)
   })
   for(let j=0;j<2;j++)tile(24+j,473,550,'#224740',()=>{
    for(let n=0;n<257;n++)oval(rand()*462,rand()*549,38*rand(),24*rand(),'rgba(238,233,210,.016)')
    const text=j?['观察','树叶　　河面','形状 · 颜色','描写','远景 → 近景']:['一、读图','找图例与比例尺','二、观察','河道与道路','三、思考','人与自然']
    for(let n=0;n<text.length;n++)print(text[n],n%2?84:48,69+n*74,42,n%2?honey:chalk,'kai','left',341)
    wave(40,485,372,4.3,14,sky,2.4)
   })
   tile(26,420,595,'#fffcef',()=>notice('图 书 角',[
    ['本月主题','读一本和夏天有关的书。'],['交换书签','选一句喜欢的话，写在书签上。'],
    ['班会分享','说说你读到的那个人，或一座城。'],['归还图书','爱护书页，按编号放回原处。']
   ],redmark))
   tile(27,420,595,'#faf9ed',()=>notice('课 代 表 提 醒',[
    ['课前准备','提前准备好教材、练习本和文具。'],['课后练习','先独立完成，再核对解答。'],
    ['整理错题','标明错误原因，尝试再做一次。'],['集中答疑','有疑问可以带上笔记找老师讨论。']
   ],sea))
   tile(28,420,595,'#fffdf4',()=>{
    print('Word bank',44,47,32,sea);rule(39,81,342,sea,2)
    for(let [i,[en,cn]] of [['corridor','走廊'],['riverbank','河岸'],['memory','记忆'],['glimpse','一瞥'],['sunlight','日光'],['notebook','笔记本'],['blackboard','黑板'],['window','窗户'],['journey','旅程']].entries()){
     print(en,47,116+49*i,21,ink);print(cn,244,116+49*i,21,sea,'kai')
     rule(44,138+i*49,326,'#9dafa6')
    }
   })
   tile(29,420,595,'#fcf7e3',()=>{
    middle('随笔　初夏',210,37,25,ink,'kai')
    table(29,74,13,17,28,28,'#bba491')
    for(let [j,s] of ['　午后的长廊很安静。','太阳照到最后一排，','在书脊上留下斜斜的光。','','　靠窗的同学走过去，','把窗帘拉上了一半。','风从另一半窗子吹过来，','纸张发出轻轻的声响。','','　下课铃响之前，我把','这几句话记了下来。'].entries()){
     for(let i=0;i<s.length;i++)middle(s[i],43+28*i,88+28*j+rand()*2,21,'#27364d','kai')
    }
    stroke([[242,419],[263,443],[326,374]],'#bf4140',2)
   })
   for(let i of [30,31])tile(i,420,595,i===30?'#387389':'#c38758',()=>{
    const other=i===30?'#9cd2d2':'#e4bd82'
    rect(28,-26,8,668,ivory)
    middle('复 习 资 料',218,81,23,ivory)
    rect(67,142,321,128,ivory)
    middle(i===30?'语　文':'英　语',230,207,51,sea)
    linearSchool(226,502,.631,ivory,other)
    middle('高 中　·　第 二 学 期',227,544,16,ivory)
   })


   // The return visit shows a metal-framed LED calendar. A day in early
   // June and the three display times are selected to match our light presets.
   function led(x,y,time,h,wide=1){
    const strokes=[[[1,0],[9,0]],[[10,1],[10,9]],[[10,11],[10,19]],[[1,20],[9,20]],[[0,11],[0,19]],[[0,1],[0,9]],[[1,10],[9,10]]]
    g.save()
    g.translate(x,y);g.transform(h/20*wide,0,-.005*h,h/20,0,0)
    for(let ch of time){
     if(ch===' '){g.translate(9,0);continue}
     if(ch===':'){
      for(let a of [5,14])oval(1,a,1.14,1.14,'#f73c36')
      g.translate(8,0)
      continue
     }
     let on=['012345','12','01643','01263','5612','05623','056234','012','0123456','012356'][+ch]
     for(let [i,line] of strokes.entries()){
      let lit=on.includes(String(i));stroke(line,lit?'#de493c':'#402c30',lit?1.88:1.57)
      if(lit)stroke(line,'#ff9a73',.46)
     }
     g.translate(15,0)
    }
    g.restore()
   }
   for(let n=0;n<3;n++)tile(32+n,520,300,'#e5e6e2',()=>{
    const ink='#272e32',red='#8a3426'
    rect(1,4,517,34,'#bfc2be')
    middle('温 度',64,21,15,ink);middle('万 年 历',268,21,20,ink);middle('星期四',449,21,18,ink)
    rule(0,114,520,'#9ea5a5',4);rule(0,213,520,'#9ea5a5',3)
    for(const [x,w,p,n] of [[12,119,'2025','年'],[184,79,'06','月'],[317,83,'05','日']]){
     rect(x,52,w,52,ink);led(x+11,61,p,34);print(n,x+w+6,81,24,ink)
    }
    rect(443,58,64,33,'#303534');led(450,63,['25','24','23'][n],22)
    print('℃',485,78,14,ivory)
    print('时间',21,170,33,ink)
    rect(109,126,388,74,'#201c1e')
    led(134,137,['10:15:24','17:25:02','20:05:12'][n],53,1.22)
    rect(15,231,96,43,'#eaa656')
    print('距',119,253,23,ink);middle('高 考',199,252,28,red)
    print('还 有',251,252,23,ink)
    rect(327,224,115,57,'#241c1f');led(352,232,'02',41);print('天',456,252,29,ink)
    rule(0,285,520,'#b2b7b5',3)
   })
   // Coloured chalk panorama split exactly at the centre of the board.
   for(let i=0;i<2;i++)tile(35+i,768,430,'#273248',()=>{
    seed=9034
    g.save();g.translate(-768*i,0)
    const dusk=g.createLinearGradient(0,0,0,421)
    dusk.addColorStop(0,'#28344b');dusk.addColorStop(.6,'#28405e');dusk.addColorStop(1,'#568895')
    rect(-37,-10,1610,482,dusk)
    for(let t=0;t<2700;t++)oval(1536*rand(),430*rand(),36*rand()+3,5*rand()+2,'rgba(214,211,241,.035)',rand()*.67-.335)
    for(let t=0;t<202;t++){
     const x=rand()*1536,y=rand()*365
     oval(x,y,rand()*2.7+1,rand()*2.7+1,t%3?honey:ivory)
     if(t%8===0)star(x,y,rand()*8+3,t%3?chalk:honey,true)
    }
    for(let s of [-1,1]){
     g.save();g.translate(768,0);g.scale(s,1)
     let pts=[[0,500]]
     for(let j=-1;j<60;j++)pts.push([j*15,372+11*Math.sin(j*.462)-.019*j*j+rand()*10])
     pts.push([910,500]);fill(pts,'#234156')
     for(let i=0;i<12;i++){
      let x=495+37*i,y=373+36*Math.sin(i*.8)
      fill([[x-47,437],[x,y-88],[x+30,437]],i%2?'#305956':'#17394a')
      stroke([[x-17,y-29],[x,y-83],[x+13,y-51]],'#9dc6be',2.5)
     }
     g.restore()
    }
    const note=[['有风的时候','长廊响起球鞋的声音','穿过两排香樟','走到河边看一眼'],['晚自习之后','校门口的路灯亮了','隔着半个操场','还能听见你喊我']]
    for(let [k,lines] of note.entries()){
     for(let [j,s] of lines.entries()){
      let x=242+1049*k,y=107+54*j
      middle(s,x,y,j?32:48,j?ivory:pink,'kai',358)
     }
    }
    let a=0
    for(let t of '六月星河'){
     let x=513+174*a,y=151+12*Math.sin(a*1.53)
     g.save();g.translate(x,y);g.rotate(a%2?.07:-.089)
     for(let [dx,dy,col] of [[4,5,'#ad5d45'],[1,2,honey],[-1,-1,honey]])middle(t,dx,dy,151,col,'kai')
     g.restore();a++
    }
    const path=[]
    for(let i=0;i<209;i++)path.push([411+i*3.4,244-27*Math.sin(i/39)+6*Math.cos(i/6)])
    stroke(path,'#f0d79c',6)
    aircraft(1047,66,-.366)
    linearSchool(767,398,.579,'#b6ded2','#203c52')
    for(let i=0;i<4000;i++)rect(rand()*1536,rand()*430,1+rand()*2,1+rand()*2,'rgba(32,39,41,.49)')
    g.restore()
   })
   tile(37,468,600,'#1e453e',()=>{
    for(let n=0;n<363;n++)oval(rand()*468,rand()*600,44*rand(),11*rand(),'rgba(238,233,210,.021)')
    // Original analytic geometry exercise and line drawing.
    print('空间向量',36,45,37,chalk,'kai')
    wave(32,82,211,2.6,14,sky,2.2)
    for(const [j,t] of ['A (0, 0, 0)','B (2, 0, 0)','C (2, 2, 0)','P (1, 1, 2)'].entries())
      print(t,47+rand()*5,127+48*j,29,j===3?honey:ivory,'kai')
    const A=[218,239],B=[348,269],C=[429,213],D=[300,188],P=[325,93]
    for(let q of [A,B,C])stroke([P,q],ivory,2.6)
    stroke([A,B,C],ivory,2.6)
    g.setLineDash([7,7]);stroke([A,D,C],ivory,2.3);stroke([D,P,[325,227]],ivory,2.3);g.setLineDash([])
    for(let [i,[x,y]] of [[203,235],[352,289],[441,208],[277,185],[324,77]].entries())print('ABCDP'[i],x,y,24,sky,'kai')
    print('AP = (1, 1, 2)',59,337,34,chalk,'kai')
    print('BC = (0, 2, 0)',52,393,36,chalk,'kai')
    for(let y of [313,368]){
     stroke([[53,y],[87,y],[82,y-5]],chalk,2)
    }
    print('向量的数量积',39,460,39,honey,'kai')
    print('AP · BC = 2',62,526,46,chalk,'kai')
    stroke([[61,495],[104,495],[99,490]],chalk,2);stroke([[148,495],[189,495],[184,490]],chalk,2)
    stroke([[42,566],[332,557]],pink,3.2)
   })
   tile(38,450,626,'#f5efe5',()=>{
    middle('饮水值日表',225,64,44,sea)
    rule(35,103,380,sea,3)
    table(38,142,3,6,124,53,sea,2)
    for(let [j,txt] of ['日期','检查','换水'].entries())middle(txt,100+124*j,166,25,sea)
    for(let n=0;n<5;n++){
     middle('周'+'一二三四五'[n],100,219+53*n,25,ink)
     for(let j=0;j<2;j++)middle('一二三四五六七八'[(n*2+j)%8]+'组',224+j*124,219+53*n,24,ink,'kai')
    }
    middle('及时换水，保持地面干燥',225,514,26,red)
    middle('饮水后请带走自己的杯子',225,563,22,ink)
   })

   // The text and dishes are illustrative and can be replaced without editing any meshes.
   tile(39,360,565,'#fcf8ed',()=>{
    rect(0,0,360,87,'#2c5e50')
    middle('今日供应',180,43,43,ivory)
    for(let [i,t] of ['时令蔬菜','香菇青菜','番茄炒蛋','红烧小排','土豆烧肉','紫菜蛋汤','白米饭'].entries()){
     middle(t,152,131+i*57,29,ink)
     oval(51,131+i*57,6,6,i<3?'#6a9b6a':'#c58659')
     rule(35,161+i*57,287,'#839e90')
     print(i<2?'素':'荤汤饭'[i>4?i-4:0],275,128+i*57,21,'#61826a')
    }
    middle('少盛 · 勤添',180,537,21,'#5d725c','kai')
   })
   tile(40,516,286,'#073a40',()=>{
    print('校园卡',24,50,35,'#edf7ef')
    rule(20,88,470,'#4d8078',4)
    middle('请刷卡',258,163,72,'#c6f9c8')
    middle('用餐愉快',258,247,31,'#93b9ac')
    for(let i=0;i<4;i++)rect(422+i*19,53-8*i,12,19+i*8,'#83d3a7')
   })
   tile(41,720,392,'#fbf8ef',()=>{
    rect(0,0,720,79,'#286153')
    middle('本 周 参 考 菜 单',360,38,34,ivory)
    table(20,100,5,5,136,49,'#95aaa0',1.8)
    for(let j=0;j<5;j++){
     middle('星期'+'一二三四五'[j],89+j*136,125,24,'#24514d')
     for(let i=0;i<4;i++)middle([
      '糖醋排骨 宫保鸡丁 青椒肉丝 卤鸡腿 梅干菜烧肉',
      '地三鲜 三色虾仁 番茄炒蛋 蚕豆炒蛋 肉末豆腐',
      '炒青菜 香菇白菜 清炒时蔬 油焖茄子 蒜泥生菜',
      '榨菜蛋汤 萝卜汤 紫菜蛋汤 笋干汤 冬瓜汤'
     ][i].split(' ')[j],89+j*136,174+i*49,21,ink)
    }
    middle('菜品以窗口当日供应为准',360,367,16,'#7c8075')
   })
   tile(42,720,392,'#fffaf2',()=>{
    rect(0,0,720,79,'#286153')
    middle('文 明 用 餐',360,38,34,ivory)
    for(let [i,t] of ['取餐时请依次排队，提前准备好校园卡','吃多少取多少，珍惜每一粒粮食','用餐时轻声交谈，保持桌面整洁','用餐后请将餐具送到回收处'].entries()){
     oval(79,130+i*64,19,19,'#527867')
     middle(i+1,79,129+i*64,23,ivory)
     print(t,127,129+i*64,24,ink)
     rule(126,160+i*64,527,'#b2bfaf',1.6)
    }
   })
   for(let unit=0;unit<2;unit++)tile(43+unit,388,526,unit?'#255c4c':'#9e382b',()=>{
    middle(unit?'节约粮食':'光盘行动',194,85,68,ivory,'kai',338)
    oval(194,265,121,121,'#d4b068')
    oval(194,265,113,113,'#faf4e4')
    oval(194,265,89,89,'#efe3c8')
    for(let n of [-1,1]){
     stroke([[314+n*7,176],[282+n*5,373]],'#985733',7)
     stroke([[314+n*7,176],[305+n*7,234]],'#513326',8)
    }
    for(let i=0;i<4;i++)oval(167+i*10,285+21*Math.cos(i*1.2),6,12,'#d4a959',i*.83)
    middle(unit?'一粥一饭，来之不易':'吃多少，盛多少',194,448,30,ivory)
    rule(63,481,262,'#e6c795',3)
   })
   // Small unbranded cartons for the shop. Contents of the shelves are illustrative.
   for(let i=0;i<3;i++)tile(45+i,343,495,['#f6eee0','#c5483e','#327450'][i],()=>{
    let dark=['#235581',ivory,ivory][i],mid=['#d3e7ef','#e7a760','#f2dc80'][i]
    middle(['鲜牛奶','橙 汁','绿 茶'][i],170,127,87,dark,'kai',302)
    middle(['MILK','ORANGE','GREEN   TEA'][i],172,211,30,dark)
    if(!i){
     fill([[0,330],[110,292],[230,348],[343,267],[343,500],[0,500]],'#5893b6')
     fill([[0,373],[97,341],[179,385],[343,355],[343,500],[0,500]],'#325b88')
    }else if(i==1){
     oval(170,363,99,99,'#f9dba2');oval(170,363,89,89,'#ee9035')
     for(let i=0;i<8;i++)stroke([[170,363],[170+90*Math.cos(.785*i),363+90*Math.sin(.785*i)]],'#fde5b3',4)
    }else{
     for(let i=-2;i<=2;i++)oval(169+i*49,340+40*Math.abs(i),22,66,mid,i*.36)
    }
    rule(54,44,235,dark,4)
   })
   for(let i=0;i<2;i++)tile(48+i,444,436,'#d7ece7',()=>{
    rect(0,0,444,109,'#348a92')
    middle(i?'器材借用':'运动提示',222,59,40,ivory)
    for(let [j,t] of (i?['按班级借用','爱护运动器材','使用后及时归还']:['准备活动要充分','运动间隙及时补水','适量运动，循序渐进']).entries()){
     print('0'+(j+1),36,161+j*73,28,sea)
     print(t,101,164+j*73,26,ink)
     rule(24,195+j*73,391,'#8aabaa',1.5)
    }
    rule(0,399,444,'#63a297',6)
   })
   // Alumni gallery, 2025 reconstruction. All the old-town illustrations are
   // original pen drawings. They are not reproductions of archived photographs.
   const fibre=(x,y,W,H,n=2200)=>{
    for(let i=0;i<n;i++){
     rect(x+rand()*W,y+rand()*H,rand()*1.93+.2,.29+rand()*1.71,
      i%2?'rgba(80,43,27,.087)':'rgba(250,251,227,.19)')
    }
   }
   function treeInk(x,y,S,k='#37332b',leaf='#645841',thin=false){
    g.save();g.translate(x,y);g.scale(S,S)
    stroke([[0,0],[1,-24],[-2,-57],[-1,-77]],k,3.7)
    for(let i=0;i<9;i++){
     let side=i%2?1:-1,a=(11+rand()*18)*side*(1-i*.056),b=-40-i*4.65-rand()*11
     stroke([[-1,-26-i*4],[a*.62,b+12],[a,b]],k,i<3?1.66:.94)
     for(let j=0;j<(thin?7:19);j++){
      let xx=a+rand()*21-11,yy=b+rand()*18-13
      oval(xx,yy,.7+rand()*4.42,1+rand()*2.3,j%4?leaf:k,rand()*1.566)
     }
    }
    g.restore()
   }
   function imageCard(x,y,W,H,which,tag='',tone=0){
    g.save();g.translate(x,y)
    rect(-2,-2,W+4,H+4,'#dbd5c8')
    g.save();g.beginPath();g.rect(0,0,W,H);g.clip();g.scale(W/240,H/147)
    const light=tone?'#e9e5da':'#ebd8b7',faint=tone?'#a8a9a3':'#bc9f78',mid=tone?'#757573':'#937250',ink=tone?'#363833':'#493b2e',dark=tone?'#212421':'#302929'
    let f=g.createLinearGradient(0,0,0,147);f.addColorStop(0,faint);f.addColorStop(.539,light);f.addColorStop(1,mid);rect(0,0,240,147,f)
    for(let i=0;i<12;i++)oval(rand()*240,rand()*71,34*rand()+8,1+rand()*4,'rgba(248,242,223,.18)',rand()*.1)
    function wing(x,b,w,h,side=0,n=7,N=2){
     g.save();g.translate(x,b);g.transform(1,side*.12,.016,1,0,0)
     rect(0,-h,w,h,faint);rule(-4,-h,w+8,ink,5)
     rect(w*.95,-h,w*.05,h,mid)
     for(let r=0;r<N;r++){
      for(let j=0;j<n;j++){
       let ww=w/n,hh=h/N,xx=(j+.193)*ww,yy=-h+hh*(r+.132)
       rect(xx,yy,ww*.611,hh*.615,ink)
       rule(xx,yy+hh*.184,ww*.666,faint,1.3);rect(xx+ww*.27,yy,1,hh*.615,mid)
      }
      rule(0,-h+h*(r+1)/N-1,w,light,2.2)
     }
     g.restore()
    }
    function people(x,y,h){
     let m=.084*h
     oval(x,y-h+m,m*.881,m,dark)
     fill([[x-m,y-h+2.66*m],[x+.86*m,y-h+2.06*m],[x+m*1.32,y-h*.421],[x-m*1.07,y-h*.35]],rand()<.5?light:dark)
     stroke([[x-.86*m,y],[x,y-.451*h],[x+.91*m,y]],dark,m*.753)
    }
    if(which===0){
     treeInk(128,106,1.08,ink,mid)
     wing(8,107,223,56,0,13,2)
     rect(0,107,242,41,faint)
     fill([[76,107],[76,56],[123,27],[169,55],[169,109]],ink)
     fill([[80,107],[80,58],[123,34],[165,57],[165,109]],light)
     rect(89,64,67,45,mid);rect(107,75,33,33,dark)
     oval(123.5,76,16.5,16.5,dark)
     rect(93,50,61,13,ink);middle('嘉善县立初级中学',123.5,56.3,7.5,light,'kai')
     for(let s of [-1,1]){
      rect(120+s*39,52,6,58,light);rect(117+s*39,54,12,3,mid)
      treeInk(120+s*97,120,1.22,ink,mid)
      for(let j=0;j<4;j++)people(120+s*(19+j*14),117+rand()*23,28+rand()*12)
     }
    }else if(which===1){
     wing(-11,100,171,71,.32,9,2)
     wing(155,111,102,62,-1,5,2)
     for(let i=0;i<6;i++)treeInk(15+i*39,111,.81+rand()*.41,dark,mid,true)
     for(let i=0;i<19;i++)people(rand()*223,117+rand()*23,19+rand()*19)
    }else if(which===2){
     for(let i=0;i<3;i++)treeInk(45+rand()*162,103,1.058,ink,mid)
     rect(0,106,240,41,mid)
     for(let i=0;i<4;i++){
      let x=64*i-12,h=34+rand()*21
      rect(x,95-h,57,h+13,light)
      fill([[x-8,96-h],[x+25,67-h],[x+71,96-h]],dark)
      rect(x+9,99-h,13,h-7,ink);rect(x+29,99-h,19,h-7,mid)
     }
     for(let i=0;i<126;i++)rule(rand()*240,108+rand()*39,rand()*29,i%4?faint:ink,.42+rand())
     stroke([[31,109],[79,114],[106,107]],dark,5)
    }else if(which===3){
     rect(0,0,240,147,mid);rect(29,19,181,65,dark)
     for(let i=0;i<5;i++)rule(44,32+8*i,65+rand()*68,light,.58)
     rect(77,73,84,38,ink);rule(72,74,98,faint,3)
     people(159,96,52)
     for(let r=0;r<3;r++){
      for(let j=0;j<6;j++){
       let px=12+j*41+rand()*12,py=81+r*24
       oval(px,py,6,7,dark)
       rect(px-10,py+6.5,20,18,rand()<.66?light:ink)
       rect(px-17,py+16,36,8,mid);rule(px-18,py+15,35,dark,2)
      }
     }
    }else if(which===4){
     for(let i=0;i<8;i++)treeInk(31*i,99,.62+rand()*.46,ink,mid)
     wing(22,96,193,43,0,13,1)
     rect(5,99,230,42,mid)
     for(let n=0;n<4;n++)for(let j=0;j<16;j++){
      let px=6+j*15+(n%2)*7,py=73+n*15+rand()*4
      oval(px,py,3.8,4.5,dark);oval(px+1,py+.7,2.7,3.4,faint)
      fill([[px-4.3,py+4],[px+4.9,py+4],[px+7.1,py+15],[px-7.5,py+16]],rand()<.62?dark:light)
     }
    }else if(which===5){
     linearSchool(120,116,.49,ink,light)
     fill([[1,148],[71,119],[167,119],[228,148]],faint)
     for(let i=0;i<3;i++){
      treeInk(12+i*24,126-i*5,.961-.17*i,dark,mid)
      treeInk(228-i*24,126-i*5,.991-.19*i,dark,mid)
     }
    }else if(which===6){
     rect(0,0,240,147,ink)
     for(let i=0;i<3;i++){
      g.save();g.translate(i*66+29,14);g.rotate(-.067+i*.063)
      rect(0,0,71,112,light);for(let j=0;j<10;j++)rule(9,30+j*6.52,54-9*rand(),mid,.862)
      middle(['嘉善县立初级中学','学业证书','同学录'][i],35,16,8.44,ink,'kai')
      g.strokeStyle='#905341';g.lineWidth=1.41;g.strokeRect(47,79,14,17)
      g.restore()
     }
    }else{
     for(let i=0;i<4;i++)treeInk(42+i*48,91,.811+rand()*.36,ink,mid)
     rect(-10,100,265,60,faint)
     g.strokeStyle=light;g.lineWidth=1.64
     for(let i=0;i<5;i++){g.beginPath();g.ellipse(134,147,93+i*14,35+i*3,0,0,Math.PI*2);g.stroke()}
     rect(125,27,2,92,dark);fill([[127,27],[164,31],[179,49],[127,46]],ink)
     for(let i=0;i<24;i++)people(12+rand()*215,110+rand()*26,21+rand()*22)
    }
    fibre(0,0,240,147,2326)
    g.restore()
    if(tag)middle(tag,W/2,H+14,11.5,'#69625b','campus',W+6)
    g.restore()
   }
   function pagoda(x,y,h){
    g.save();g.translate(x,y);g.scale(h/398,h/398)
    for(let j=0;j<58;j++)oval(-54+rand()*115,-60+rand()*60,4+rand()*21,4+rand()*12,'rgba(57,51,53,.27)',rand()*.33)
    for(let j=0;j<7;j++){
     const w=49-j*4.1,Y=-21-j*47
     fill([[-w,Y],[w,Y],[w*.869,Y-51],[-w*.869,Y-51]],'#403f41')
     fill([[-w*.851,Y],[0,Y],[0,Y-46],[-w*.778,Y-46]],'#615e5c')
     for(let k=-2;k<=2;k++)rect(k*w/3.1-3,Y-33,5,13,'#242325')
     for(let k=0;k<2;k++){
      fill([[-w*1.51,Y-48-k*8],[-w*1.22,Y-42-k*7],[-w*.67,Y-54-k*6],[0,Y-64-k*6],[w*.64,Y-54-k*6],[w*1.29,Y-42-k*7],[w*1.51,Y-48-k*8],[w*1.269,Y-37-k*7],[-w*1.247,Y-37-k*7]],k?'#3a3737':'#1f1e21')
     }
     rule(-w*1.11,Y-2,w*2.22,'#17171b',4);rule(-w*1.07,Y-7,w*2.14,'#cac5b8',.873)
     for(let k=-4;k<=4;k++)rect(k*w/4,Y-10,1.34,8,'#161715')
    }
    fill([[-26,-351],[0,-381],[29,-351]],'#322d2c');rect(-2,-397,4,39,'#272423')
    for(let j=0;j<4;j++)oval(0,-385+j*6,3+j,2.6,'#302d30')
    for(let i=0;i<3;i++)treeInk(-44+rand()*92,-7,1.11,'#403f42','#5b5858')
    fibre(-52,-335,104,316,1376)
    g.restore()
   }
   tile(50,476,502,'#b01e28',()=>{
    let wash=g.createLinearGradient(8,0,426,422)
    wash.addColorStop(0,'#c62032');wash.addColorStop(.724,'#b71921');wash.addColorStop(1,'#941c25');rect(0,0,476,502,wash)
    for(let j=0;j<10;j++)for(let k=-1;k<14;k++){
     let x=k*42,y=431+j*9
     stroke([[x-21,y+16],[x,y],[x+21,y+16]],'#ca4e4b55',1.12)
    }
    stroke([[79,75],[61,75],[61,371],[92,399],[156,399]],'#ffeded',2.727)
    stroke([[102,75],[203,75],[203,119]],'#ffeded',2.727)
    for(let [txt,x,y] of [['一九二六',101,131],['向善立心',166,163]]){
     for(let i=0;i<4;i++){
      middle(txt[i],x-3,y+59*i+4,52,'#801f2c')
      middle(txt[i],x,y+59*i,52,'#fffdf3')
     }
    }
    const lines=['1926年，嘉善县立初级中学','创办。它是嘉善县最早设立的','中学，首任校长为胡蒙子。','从县立初中到嘉善二中，再到','今天的嘉善高级中学，校名几','经变更。','一代又一代师生从这里出发，','也在这里留下共同的记忆。']
    lines.forEach((s,i)=>print(s,234,157+i*26,15.2,'#fff2e5','campus','left',213))
    fibre(0,0,476,502)
   })
   const artTitle=(s,x,y)=>print(s,x,y,23,'#886133','kai')
   const label=(s,x,y)=>print(s,x,y,13,'#685e53')
   const chalkWhite='#f7f4ec'
   tile(51,500,500,chalkWhite,()=>{
    artTitle('办学肇始',21,41)
    imageCard(20,78,128,91,6,'校史文献 · 图绘')
    imageCard(160,78,151,91,0,'县立初中 · 图绘',1)
    imageCard(325,78,152,91,4,'师生合影 · 图绘',1)
    imageCard(20,218,206,113,1,'早期校舍 · 图绘')
    imageCard(239,218,238,113,3,'课堂 · 图绘',1)
    imageCard(20,379,139,78,2,'旧城河港 · 图绘')
    imageCard(175,379,139,78,4,'同窗 · 图绘')
    imageCard(330,379,147,78,7,'操场 · 图绘',1)
   })
   tile(52,436,500,chalkWhite,()=>{
    artTitle('校名沿革',18,41)
    imageCard(12,78,211,117,0,'校门意象',1)
    let yy=246
    for(let [a,b] of [['1926','嘉善县立初级中学'],['1945','嘉善县第一初级中学'],['1959','嘉兴第十三中学'],['1972','嘉善县第二中学'],['2001','浙江省嘉善高级中学']]){
     print(a,13,yy,17,'#a46f34');print(b,69,yy,14,'#3d3936')
     rule(13,yy+19,201,'#c9beb1',.9);yy+=42
    }
    pagoda(328,488,461)
   })
   tile(53,497,500,chalkWhite,()=>{
    artTitle('旧影拾遗',22,43)
    imageCard(19,77,206,126,2,'江南市镇 · 图绘',1)
    imageCard(242,77,230,126,1,'旧校舍 · 图绘',1)
    imageCard(21,241,210,107,4,'同学合影 · 图绘')
    imageCard(246,241,226,107,6,'书页 · 图绘',1)
    rule(23,405,449,'#98826d',2)
    label('从县立初中，到人民大道。',23,428)
    label('旧校舍的窗，操场上的树，留在不同年代的回忆里。',23,457)
   })
   tile(54,492,500,'#e5d4af',()=>{
    rect(10,10,472,480,'#f7edda')
    print('新校舍',38,54,30,'#7a5338','kai')
    print('2001',447,53,40,'#b7905a','campus','right')
    imageCard(38,104,413,237,5,'钟楼与教学区 · 图绘')
    label('2001 年 8 月，全校迁入新校园。',39,401)
    label('此后，学校定名为浙江省嘉善高级中学。',39,436)
    fibre(0,0,492,500)
   })
   tile(55,492,500,'#fbf8f1',()=>{
    for(let i=0;i<3;i++){
     let y=48+i*148
     imageCard(15,y,169,99,[1,3,7][i],'',i===1)
     print([1998,2015,2022][i],214,y+16,28,'#af7d4b')
     print(['浙江省一级重点中学','省一级普通高中特色示范学校','浙江省现代化学校'][i],214,y+58,15,'#5e5651','campus','left',262)
     rule(207,y+95,259,'#d0bfab')
    }
   })
   tile(56,510,510,'#fffdfa',()=>{
    print('迁校建设',29,50,34,'#923641','kai')
    rule(30,80,445,'#813b44',2)
    label('二〇〇一年八月，迁入新校区。',31,112)
    imageCard(32,155,244,143,5,'校园正面 · 图绘',1)
    imageCard(291,155,183,143,1,'教学区 · 图绘')
    imageCard(32,347,211,113,7,'运动场 · 图绘')
    imageCard(263,347,211,113,3,'教室 · 图绘',1)
   })
   for(let i=0;i<3;i++)tile(57+i,383,507,'#fdfbf4',()=>{
    print(['旧时校门','教学楼前','今日善高'][i],27,52,24,'#163e74','kai')
    rule(26,76,330,'#31618b',2)
    imageCard(28,108,325,189,[0,1,5][i],'',1)
    for(let j=0;j<2;j++)imageCard(28+171*j,329,153,101,[2,4,3,7,7,6][i*2+j])
    middle(['嘉善县立初级中学','嘉善县第二中学','嘉善高级中学'][i],191,475,16,'#315676')
   })
   // Open albums for the lecterns. Modelled pages indicate a reconstruction.
   for(let i=0;i<4;i++)tile(60+i,421,303,'#fffbee',()=>{
    rect(210,0,3,303,'#cec1ae')
    print(['校  园','旧  影','师  友','操  场'][i],12,31,16,'#82392a','kai')
    imageCard(15,60,172,113,[0,2,4,7][i])
    imageCard(229,33,169,106,[5,0,3,1][i],'',1)
    let s=[['从县立初中到今日善高','1926 — 2025'],['翻过相册，又见旧校门。','嘉善县立初级中学'],['教室里，书页翻动。','三尺讲台，四季晨昏。'],['跑道上，起点与终点相遇。','嘉善高级中学']][i]
    for(let j=0;j<2;j++){print(s[j],16,207+26*j,11,'#775747');rule(230,177+j*21,157,'#c6baaa',1)}
    middle('图  绘',316,248,17,'#88705a','kai')
   })

   // additional plates
   return canvas.toDataURL('image/png').split(',')[1]
  })
  fs.writeFileSync(path.join(root,'app/docs/assets/paper.png'),Buffer.from(atlas,'base64'))
  console.log('Saved paper.png',Math.round(atlas.length*.75/1024)+' KiB')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
