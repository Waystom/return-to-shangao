import {answerMS,fountainBank,doneAfter} from '../shared/fountain.mjs'
import {requireThat} from './validate.mjs'

// A single short-lived public scene effect shared like weather. It is never
// written to storage, added to chat or attached to a player's profile.
export class Fountain{
 constructor(school,now=Date.now){this.school=school;this.now=now;this.clear()}
 clear(){this.trigger='';this.side=0;this.start=0;this.answer=-1}
 state(){
  if(!this.side)return
  const age=this.now()-this.start
  if(age<0||age>=doneAfter(this.answer)){this.clear();return}
  return {age,side:this.side,answer:this.answer}
 }
 greeting(){
  const f=this.state()
  return f?{fountain:f}:{}
 }
 wave(p){
  const side=fountainBank(p.pose)
  requireThat(side&&p.pose.action==='wave'&&!p.seat,'站在泮池两边的石板路上，向水面挥手。')
  const active=this.state()
  if(!active){
   this.side=side;this.start=this.now();this.trigger=p.id
  }else{
   requireThat(active.answer<0&&active.age<answerMS,'看完这轮水花，再挥手试试。')
   requireThat(this.trigger!==p.id&&side!==active.side,'等对岸的另一位同学回应。')
   const partner=this.school.people.get(this.trigger)
   requireThat(partner&&!partner.blocked.has(p.id)&&!p.blocked.has(partner.id),'看完这轮水花，再挥手试试。')
   this.answer=active.age
   this.trigger=''
  }
  this.school.broadcast({t:'fountain',...this.state()})
 }
}
