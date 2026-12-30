import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {localPlayers} from './lan-test.mjs'
import {order,trayAt} from '../shared/lunch.mjs'
import {byTable,dinnerSeat,dinnerPlace} from '../shared/restaurant.mjs'
await localPlayers(async({connect,restart})=>{
 const password=randomUUID(),who={t:'register',name:'春笋',password,storyIndex:true}
 const a=await connect(who),b=await connect(),t=byTable.get('2-049')
 const chair=t.seats[2],dish=order(2,1,3),spec={time:0,sky:'live'}
 const write=(moment,visibility='private')=>({t:'story',title:'还排在那个窗口',text:'毕业以后，还是喜欢点一样的菜。',moment,visibility})
 await a.denied(write({...spec,dish}))
 const move=(p,c)=>p.move({...p.me.pose,...c})
 move(a,{...t.point,...trayAt(2,1)})
 a.send({t:'lunch',op:'take',dish})
 await a.where('lunch','take')
 move(a,t.point)
 a.send({t:'lunch',op:'seat',id:chair.id})
 await a.where('lunch','seat')
 move(a,{...chair,place:'任意的字'})
 await a.denied(write({...spec,dish:dish+1}))
 const other=t.seats[3]
 a.send(write({...spec,tableSeat:other.id,names:['不可保存'],votes:['不可保存']}))
 const privateStory=(await a.take('story')).story
 assert.equal(privateStory.pose.place,dinnerPlace(t))
 assert.deepEqual(privateStory.pose.moment,{...spec,seated:true,tableSeat:chair.id})
 assert.equal(dinnerSeat(privateStory.pose),chair)
 assert.equal(dinnerSeat({...privateStory.pose,u:0}),null)
 assert.equal(dinnerSeat({...privateStory.pose,y:other.y,x:other.x}),null)
 a.send(write({...spec,dish,tableSeat:other.id},'public'))
 const shown=(await b.take('story')).story
 assert.equal(shown.visibility,'public')
 assert.deepEqual(shown.pose.moment,{...spec,seated:true,tableSeat:chair.id,dish})
 await a.close();await b.close()
 await restart()
 const guest=await connect()
 assert.equal(guest.welcome.stories.length,1)
 assert.equal(dinnerSeat(guest.welcome.stories[0].pose),chair)
 assert.equal(guest.welcome.stories[0].pose.moment.dish,dish)
 assert.equal(guest.welcome.meals,undefined)
 const c=await connect({...who,t:'login'})
 assert.equal(c.welcome.stories.length,2)
 assert.equal(c.welcome.stories.find(q=>q.id===shown.id).pose.moment.dish,dish)
 c.send({t:'delete',id:shown.id})
 await guest.take('delete',m=>m.id===shown.id)
 console.log('✓ Physical chair identity, own recipe only on request, index and body on restart, audience, delete')
})
