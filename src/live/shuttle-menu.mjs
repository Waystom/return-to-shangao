import {esc,icon} from './icons.mjs'
import {styles} from '../../shared/shuttle.mjs'

export const gameNames={solo:'落点练习',rally:'双人接力',duel:'同学对打'}
const hook=(op,name,cl='',extra='')=>'<button type="button" data-bird="'+op+'" class="'+cl+'" '+extra+'>'+name+'</button>'
const head=(title,minor,action='close')=>'<header class="huntHero" style="--shot:url(assets/photos/15.jpg)"><div><small>'+minor+'</small><h2>'+title+'</h2></div>'+
 '<svg class="paperMark" aria-hidden="true" viewBox="0 0 136 105"><path d="M0 73q42 37 113-71" stroke="#f5e590" stroke-width="2" fill="none" stroke-dasharray="3 7"/>'+
 '<g transform="rotate(39 71 63)"><path d="M58 63 38 9q4-12 12-3 4-10 11-4 8-7 15-1 7-5 12 3 11-7 12 5L86 64" fill="#f6ffe6"/>'+
 '<path d="M50 6 64 60 M61 2 69 60 M76 1 74 60 M88 4 81 60 M48 35H92M50 41H89" stroke-width="2" stroke="#abc8aa"/>'+
 '<path d="M59 59H86V68a13.5 13.5 0 1 1-27 0Z" fill="#f7b438"/><path d="M58 60H87" stroke="#183b37" stroke-width="6"/></g></svg>'+
 hook(action,icon('x'),'huntClose','aria-label="'+(action==='close'?'关闭':'离开')+'"')+'</header>'
const foot=(buttons,tip='')=>'<footer><div role="status" class="huntAlert"></div><div class="huntBtns">'+buttons+'</div>'+
 (tip?'<p>'+tip+'</p>':'')+'</footer>'
const rules={
 solo:'发球器送来九个球，每个星标都打一次。接回得 10 分，正中绿区再加 10 分，击中星标加 30 分。',
 rally:'一起接住 100 秒，落地三次结束。每拍 1 分，正中绿区加 1 分，击中星标加 3 分。',
 duel:'轮流发球。漏接或打出界，对方得 1 分。先到 5 分且领先 2 分获胜，7 分封顶。'
}
const tagline={solo:'九球挑战',rally:'两个人能连几拍？',duel:'来场七分对决'}
const tips={solo:'轻松开练，按自己的节奏试几个落点。',rally:'两个人在同一局里一起得分。',duel:'绿区平抽能打出快球，太早或过晚会出界。'}
const nick='<label class="huntNick">访客昵称<input id="birdNick" maxlength="8" autocomplete="off" spellcheck="false" placeholder="选填，别用真实姓名"></label>'

export function welcome(style,code,guest){
 const label=gameNames[style]
 return head(code?'同学喊你来打球':'课间羽毛球','食堂前　/　'+(code?label:'中间球场'))+
  '<div class="huntSheet">'+(code?'':'<div class="huntTabs">'+styles.map(k=>hook('style',gameNames[k],style===k?'chosen':'',
   'data-style="'+k+'" aria-pressed="'+(style===k)+'"')).join('')+'</div>')+
  '<div class="birdIntro"><small>'+(style==='solo'?'1 人':'2 人')+'</small><b>'+tagline[style]+'</b><p>'+rules[style]+'</p></div>'+
  '<div class="huntSteps"><p><i>1</i>自动跑位。点九宫格选落点，或用方向键移动。'+(style==='duel'?'蓝圈是瞄准点。':'金星是目标，蓝圈是瞄准点。')+'</p>'+
  '<p><i>2</i>来球时白线开始走，进绿区按「挥拍」或空格。每球只按一次。</p></div>'+
  '<div class="birdGuide"><span>早</span><b class="birdScale" aria-hidden="true"><i></i></b><span>晚</span></div>'+
  (guest?nick:'')+'</div>'+foot((code?hook('browse','其他玩法','subtle'):hook('list','找球友','subtle'))+
   hook('start',code?'加入'+label:style==='solo'?'开始练习':'开局约同学','main'),tips[style])
}
export function rooms(entries){
 return head('找球友','课间羽毛球　/　公开球局')+'<div class="huntSheet">'+
 (entries.length?'<div class="huntDirectory">'+entries.map(e=>hook('join','<b>'+gameNames[e.style]+'</b><span>还差一人</span>上场 ›','',
  'data-style="'+e.style+'" data-code="'+e.code+'"')).join('')+'</div>':
 '<div class="huntBlank"><b>暂时没有公开约球</b><span>发起双人局后，可以自己开放球场。</span></div>')+
 '</div>'+foot(hook('list','刷新','subtle')+hook('browse','去开一局','main'))
}
function players(g,end){
 return '<div class="huntRoster">'+[...g.group].sort((a,b)=>a.n-b.n).map(m=>
  '<div><i style="--mark:'+(g.me===m.n?'#256a55':'#b05a29')+'">'+(m.n+1)+'</i><span><b>'+esc(m.name)+(m.n===g.me?'（我）':'')+'</b><small>'+
  (m.away?'等待重连':end?m.ready?'想再来一局':g.returns[m.n]+' 次回球，'+g.clean[m.n]+' 次精准':m.n===g.host?'发起人':'已到场')+'</small></span></div>').join('')+'</div>'
}
export function hall(g,url){
 const host=g.host===g.me,waiting=g.group.length<2||g.group.some(m=>m.away)
 return head(gameNames[g.style],'食堂前　/　等待开球','leave')+'<div class="huntSheet"><div class="huntLine"><b>'+
  (waiting?'等球友到场':'两人已到齐')+'</b><span data-wait></span></div>'+players(g,false)+
  (host&&g.group.length===1?'<div class="huntLine"><span>'+(g.open?'公开局 · 进校前可见余位':'仅凭本局邀请加入')+'</span>'+
  hook('public',g.open?'取消公开':'公开找球友','small')+'</div><div class="huntPass"><input id="birdURL" readonly aria-label="本局邀请" value="'+esc(url)+'">'+
  hook('copy','复制邀请','main')+hook('card',icon('qr'),'subtle iconOnly','aria-label="二维码邀请卡"')+'</div><div class="directCall" data-call-list="play" hidden></div>':'')+
  '<p class="huntIntro">'+rules[g.style]+'</p></div>'+
  foot(hook('leave','离开','subtle')+hook('begin',!host?'等发起人开球':waiting?'等同学到场':'开始打球','main',waiting||!host?'disabled':''))
}
export function headline(g){
 if(g.reason==='left')return '同学离场了'
 if(g.style==='solo')return g.spots===9?'九个目标，全中！':g.spots>=6?'落点很准！':'练习结束'
 if(g.style==='rally')return '一起接了 '+(g.returns[0]+g.returns[1])+' 拍'
 return g.score[0]===g.score[1]?'时间到，平分':g.score[g.me]>g.score[1-g.me]?'赢下这一局！':'这次差一点'
}
export function metrics(g){
 const me=g.me
 if(g.style==='duel')return [[g.score[me]+' ∶ '+g.score[1-me],'我方在左'],[g.returns[me],'我的回球'],[g.best,'最长来回']]
 if(g.style==='solo')return [[g.total,'总分 / 450'],[g.spots+' / 9','命中目标'],[g.clean[me],'精准挥拍']]
 return [[g.total,'共同得分'],[g.spots,'命中目标'],[g.best,'最多连拍']]
}
export function results(g,record){
 const solo=g.style==='solo',canPlay=solo||g.group.length===2,me=g.group.find(m=>m.n===g.me)
 const note=g.reason==='left'?'已保留这局的成绩，不计胜负。':g.reason==='time'?'时间到，本局结束。':g.reason==='lives'?'球落地三次，这局结束。':tips[g.style]
 return head(headline(g),'课间羽毛球　/　'+gameNames[g.style],'leave')+
 '<div class="huntSheet"><div class="huntRecord">'+metrics(g).map(([value,label])=>'<div><b>'+value+'</b><small>'+label+'</small></div>').join('')+'</div>'+
 '<div class="huntLine">'+(solo?'<span>本机最高 '+record+' 分</span>':'<span>'+note+'</span>')+'<span data-wait></span></div>'+
 (solo?'':players(g,true))+'<div class="huntBtns">'+hook('ticket',icon('camera')+' 存成绩卡','subtle')+hook('other','换个玩法','subtle')+'</div></div>'+
 foot(hook('leave','回校园','subtle')+(canPlay?hook(me.ready?'ready':'again',me.ready?'取消再来一局':'再来一局','main',g.group.some(m=>m.away)?'disabled':''):''),
  solo?'九次回球全中星标和绿区，满分 450 分。':canPlay?'双方都点「再来一局」后重新开球。':'可以开一局新的邀请。')
}
