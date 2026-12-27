import {grounds,groundByID} from '../../shared/playgrounds.mjs'
import {teamCapacity,huntCapacity} from '../../shared/yard.mjs'
import {icon,esc} from './icons.mjs'
export const btn=(k,label,cls='',props='')=>'<button type="button" data-hunt="'+k+'" class="'+cls+'" '+props+'>'+label+'</button>'
const shot=id=>'assets/photos/'+({shelf:'47',wing:'30d1',meal:'27'})[id]+'.jpg'
const tag=(n)=>String(n).padStart(2,'0')
export const duration=ms=>tag(Math.floor(ms/60000))+':'+tag(Math.floor(ms/1000)%60)
export const planeMark='<svg aria-hidden="true" class="paperMark" viewBox="0 0 180 104" fill="none"><path d="M1 93C79 103 92 64 61 63 32 62 35 107 113 51" stroke="#ffd497" stroke-width="2" stroke-dasharray="5 6"/><path fill="#ea6d34" d="m108 43 3 28 60-65z"/><path fill="#fea951" d="m111 71 8-22 52-43z"/><path fill="#ffda80" d="M72 32l36 11 63-37z"/><path fill="#fff1c1" d="M152 74l19-68-52 43z"/></svg>'
export const color=n=>['#a64723','#315b77','#736097','#267266','#856432','#995d68','#2d6044','#94531c'][n%8]
const cover=(id,title,kicker,close='close')=>'<header class="huntHero" style="--shot:url('+shot(id)+')">'+
 '<div><small>'+kicker+'</small><h2>'+title+'</h2></div>'+planeMark+btn(close,icon('x'),'huntClose','aria-label="关闭"')+'</header>'
export const alertBox='<div class="huntAlert" role="status"></div>'
const entry=(id,solo)=>grounds.map((place,i)=>'<button data-area="'+place.id+'" aria-pressed="'+(place.id===id)+'" style="--shot:url('+shot(place.id)+')"><span>0'+(i+1)+'</span><strong>'+place.name+'</strong><small>'+place.zone+'</small></button>').join('')
const feet=(actions,detail='')=>'<footer>'+alertBox+'<div class="huntBtns">'+actions+'</div>'+(detail?'<p>'+detail+'</p>':'')+'</footer>'

export function startPanel({id,solo,team,nick,invite,inCampus}){
 const g=groundByID.get(id)
 const collective=team?'同学喊你一起找':'同学喊你来捉迷藏'
 return cover(id,invite?collective:team?'一起找纸飞机':solo?'找纸飞机':'校园捉迷藏',invite?'善高北校区　/　同学邀请':'善高北校区　/　课间游戏')+
 '<div class="huntSheet">'+(invite?'<h3>'+g.name+'　/　'+g.zone+'</h3>':
 '<div class="huntTabs">'+btn('group',icon('people')+' 捉迷藏 <em>2–16 人</em>',!solo&&!team?'chosen':'','aria-pressed="'+(!solo&&!team)+'"')+
 btn('single',icon('share')+' 找飞机 <em>1 人</em>',solo?'chosen':'','aria-pressed="'+solo+'"')+
 btn('coop',icon('pin')+' 一起找 <em>2–6 人</em>',team?'chosen':'','aria-pressed="'+team+'"')+'</div><div class="huntAreas">'+entry(id,solo)+'</div>'+
 '<div class="huntCaption"><b>'+g.zone+'</b>　'+g.caption+'</div>')+
 '<div class="huntSteps">'+(team?
 '<p><i>1</i>分头找，120 秒内一起收齐 8 架纸飞机。每个人都能捡，每架只算一次。</p><p><i>2</i>点「我在这」给队友标记位置。每 20 秒可用一次提示，不加时。</p>':solo?
 '<p><i>1</i>每天换位置，120 秒内找齐 5 架金色纸飞机。</p><p><i>2</i>走近，面向纸飞机，按「捡起」。每次提示在成绩上加 5 秒。</p>':
 '<p><i>1</i>'+(invite?'随机选一人寻找。躲好，等铃响。':'选好场地，邀请在线同学或发链接。随机选一人寻找。')+'</p><p><i>2</i>'+
 (invite?'靠近同学，面对面点「找到」。':g.hide+' 秒躲藏，'+g.seek+' 秒寻找。')+' 被找到的同学也来帮忙找人。</p>')+'</div>'+
 (nick?'<label class="huntNick">访客昵称<input id="huntNick" maxlength="8" placeholder="可选，别用真实姓名" autocomplete="off" spellcheck="false"></label>':'')+
 '</div>'+feet(invite?btn('elsewhere','其他场地','subtle')+btn('join','加入这一局','main'):
 solo?btn('card',icon('qr')+' 邀请卡','subtle')+btn('planes','去找纸飞机 '+icon('forward'),'main'):
 btn('card',icon('qr'),'subtle iconOnly','aria-label="玩法邀请卡"')+btn('browse','看看公开局','subtle')+btn(team?'team':'create',team?'发起合作局':'发起一局 '+icon('forward'),'main'),
 (inCampus?'离场后回到原处。':invite?'加入后显示游戏昵称，开局后暂时不能加入。':'可以用访客身份玩，首次需载入三维校园。'))
}
export function directoryPanel(entries){
 return cover('wing','还差一个你','课间游戏　/　公开等人','back')+'<div class="huntSheet"><p class="huntIntro">这里是愿意和全校同学一起玩的局。加入后由发起人开局。</p>'+
 (entries.length?'<div class="huntDirectory">'+entries.map(({code,arena,size,team})=>btn('pick','<b>'+groundByID.get(arena).name+(team?' · 一起找':' · 捉迷藏')+'</b><span>'+size+' / '+(team?teamCapacity:huntCapacity)+'</span>加入 '+icon('forward'),'','data-code="'+code+'"')).join('')+'</div>':
 '<div class="huntBlank">'+icon('people')+'<b>还没有同学公开等人</b><span>可以先找纸飞机，或自己发起一局。</span></div>')+
 '</div>'+feet(btn('reload','刷新列表','subtle')+btn('back','自己开一局','main'))
}
export const signup=(url,v)=>'<div class="huntPass"><input id="huntURL" value="'+esc(url)+'" readonly aria-label="本局邀请链接">'+btn('copy',icon('share')+' 复制邀请','subtle')+btn('card',icon('qr'),'subtle','aria-label="本局邀请卡"')+'</div>'
function people(v,done){
 return '<div class="huntRoster" data-size="'+v.group.length+'">'+v.group.map(m=>{
  const flag=m.away?'重连中':done?m.ready?'已同意再玩':v.team?'找到 '+m.score+' 架':m.seeker?(m.n===v.first?'首找':'接力')+' · 找到 '+m.score+' 人':'躲到最后':m.n===v.host?'发起人':'已加入'
  return '<div><i style="--mark:'+color(m.n)+'">'+tag(m.n+1)+'</i><span><b>'+esc(m.name)+(m.n===v.me?'（我）':'')+'</b><small>'+flag+'</small></span></div>'
 }).join('')+'</div>'
}
export function waiting(v,url){
 const mine=v.me===v.host,g=groundByID.get(v.arena)
 return cover(v.arena,v.team?'一起找 · 等队友':'等同学到齐',g.name+'　/　'+g.zone,'leave')+
 '<div class="huntSheet">'+signup(url,v)+(v.group.length<(v.team?teamCapacity:huntCapacity)?'<div class="directCall" data-call-list="play" hidden></div>':'')+'<div class="huntLine"><b>已到 '+v.group.length+' / '+(v.team?teamCapacity:huntCapacity)+' 人</b><time data-wait></time></div>'+
 people(v,false)+'<div class="huntLine"><span>'+(v.open?'公开局 · 进校前可见玩法和人数':'仅凭本局邀请加入')+'</span>'+
 (mine?btn('public',v.open?'关闭公开':'公开等人','small','aria-pressed="'+v.open+'"'):'')+'</div>'+
 '<p class="huntIntro">'+(v.team?'大家分头找，120 秒内合力收齐 8 架纸飞机。可在地图上标记自己的位置。':'开局后随机选一人寻找，其他人有 '+g.hide+' 秒藏好。再来一局时换人寻找。')+'</p></div>'+
 feet(btn('leave','离开','subtle')+(mine?btn('begin',v.group.length===1?'再约一位同学':'人齐了，开局','main',v.group.length===1||v.group.some(q=>q.away)?'disabled':''):'<b>等待发起人开始</b>'))
}
export function results(v,best){
 const g=groundByID.get(v.arena),me=v.group.find(q=>q.n===v.me),n=me.score
 const result=verdict(v),time=duration(v.elapsed+(v.bonus||0))
 const summary=v.solo?'<div class="huntRecord"><b>'+n+' <small>/ 5 架</small></b><b>'+time+' <small>计时</small></b><b>+'+Math.round(v.bonus/1000)+' <small>秒提示</small></b></div>'+
 (best?'<p class="huntIntro">本机 · 这片场地今日最佳 '+duration(best)+'</p>':'')+
 '<p class="huntIntro">每天换五个藏点。邀请同学挑战同一片场地，看看谁更快。</p>':
 '<div class="huntLine"><strong>'+(v.team?'全队 '+v.found.length+' / '+v.total+' 架':'第 '+v.round+' 局')+'　/　'+time+'</strong><time data-wait></time></div>'+people(v,true)+
 '<p class="huntIntro">'+(v.group.length===1?'回到等候室，重新邀请同学。':v.team?'全员同意后再挑战一次，比比这次能快多少。':'所有人都同意后会自动换人再来一局。')+'</p>'
 const again=v.solo?'再找一次':v.group.length===1?'重新约人':me.ready?'取消再玩':'再来一局'
 return cover(v.arena,result,g.name+'　/　'+(v.team?'一起找纸飞机':v.solo?'找纸飞机':'校园捉迷藏'),'leave')+
 '<div class="huntSheet">'+summary+'<div class="huntBtns">'+btn('result',icon('ticket')+' 成绩卡','subtle')+
 (v.solo?btn('card',icon('share')+' 约同学挑战','subtle'):btn('stats',v.team?'查看分工':'查看接力记录','subtle','aria-expanded="false"'))+'</div>'+
 (v.solo?'':'<ol class="huntLog" hidden>'+(v.found.length?v.found.map((row,i)=>'<li>'+duration(row.ms)+'　'+tag(row.by+1)+' 号找到 '+(v.team?'第 '+(i+1)+' 架':tag(row.who+1)+' 号')+'</li>').join(''):'<li>'+(v.team?'本局还没捡到纸飞机。':'本局还没有人被找到。')+'</li>')+'</ol>')+'</div>'+
 feet(btn('leave','回校园','subtle')+btn(me.ready?'ready':'again',again,'main'))
}
export function verdict(v){
 return v.team?v.reason==='planes'?'合作成功！':'时间到了':v.solo?v.reason==='planes'?'五架都找到了':'时间到了':
 v.reason==='left'?'同学离场了':v.reason==='caught'?'全都找到了！':'有人躲到了最后'
}
