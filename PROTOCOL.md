# 125 · 校园同步协议
All coordinates old campus x east, y north, z FOOT height (=eye-1.64 when walking), yaw radians 0 north, positive east, pitch positive up. u=up is current floor index, ground=0 (sometimes fractional, 0..10), zone string 'campus' or 'street'. JSON. IDs of players and stories always strings. All time numeric unix ms.
Node server/start.mjs serve docs/ only + WS /live same origin (validate Origin if present, default HOST=127.0.0.1 PORT=3125; env DATA_DIR). Persistent client bearer tokens via first WS message/local storage, no account credentials in URL. Names unique case insensitive, 1–16 visible chars after trim, password 8–96 chars, scrypt async. Single live session per account. No NPC. Authenticated all players are students. API also supports guests with unique server-assigned name or suffix (temporary), can walk, interact and chat, no writing public stories or using friend system until registered.
C->S messages:
{t:'register',name,password,look} OR {t:'login',name,password} OR {t:'resume',token} OR {t:'guest',look,nick?}.
look is flat object with <=16 fields, key lowercase ASCII letters <=16, each integer 0..23.
{t:'logout'} invalidate token. {t:'look',look} save.
{t:'move',pose} 10Hz max from client plus immediate transitions. pose={x,y,z,u,yaw,pitch,zone,action,place} place <=48 chars (display only). action idle/walk/run/jump/crouch/wave/sit; pose.z includes jump height, feet remains floor for crouch/sit. Allow jump to guide points and district. Persist last safe position for login. New players spawn (.3,-97,.07, yaw0, pitch.12, u0,campus). Friends can go to friend's position on client.
{t:'chat',text} 180 chars local range 32m, mute in UI. {t:'friend',op:'add'|'accept'|'remove',id} remove also declines/cancels.
{t:'story',title,text,visibility:'public'|'private',pose} title 1..40 text 1..1500. Use real live pose. {t:'delete',id} own story.
{t:'favorite',id} remember the current occupied seat, or clear the preference with an empty string. Registered users only.
{t:'use',id,on} id fixture id; on boolean = closed for door (default false), OFF for light (default false), running for fan (default false), seated for seat (default false). Authoritative proximity 3.2 m XY and 1.6 Z, only one person per seat, seat released on disconnect or moving away, on=false release. Any new arrival should see current state.
{t:'buy',item} shop anywhere via campus card. {t:'hold',item} '' for put away. {t:'consume',item} remove food/drink, {t:'give',item,id} pass to nearby player (<=5m). {t:'drop',item} place in world, {t:'pickup',id}. drops public to registered or guest subject to server limits. No money transfer. items: water 2, tea 4, bread 5, book 6. Start 50 & daily allowance +50 by Beijing day at login/rollover. Guest currency abuse prevent e.g. disallow gifting or dropping by guests. Prices server authoritative.
Server messages (all t keys):
{t:'error',message,request} request original t string. {t:'bye',message} stop reconnect on replaced session.
{t:'welcome',id,token,guest:boolean,players:[player,...],stories:[story,...],hoops:[game,...],weather,account,fixtures,drops:[drop,...]} token string empty guest. Include self in players. {t:'player',player} upsert on online or profile/held change. player={id,name,look,pose,held,guest:boolean}. {t:'leave',id}. {t:'poses',poses:[{id,...pose},...]} changed players only, excluding self. Adaptive cadence as described below.
{t:'chat',id,name,text,at}. {t:'account',account} replace, on change. account={balance,bag:{water:0,...},held,favorite,blocked:[{id,name}],friends:[{id,name,status:'in'|'out'|'friend'}]}.
{t:'story',story} story={id,owner,name,title,text,visibility,pose,at}. {t:'delete',id}
{t:'fixture',id,value} fixtures is object keyed by id; value for seat playerId string, other flags boolean. false=restored to default.
{t:'drop',drop} drop={id,item,pose,owner}, {t:'pickup',id} remove.
{t:'weather',weather} weather={now,at,temp,code,wind,sunrise,sunset,source} (now current server ms, at observation ms, temp degrees C, code WMO number, wind km/h, sunrise & sunset ms, source 'open-meteo' or 'fallback', handle fallback no fabricated values).
Fixtures shared module shared/fixtures.mjs exports const fixtures (array of {id:string,kind:'door'|'seat'|'light'|'fan',label:string,x,y,z,u,yaw}); x,y usable point on fixture; seat x,y exact sit feet location under body, yaw actual seated look, z FLOOR height for all fixtures. export const byId=new Map(fixtures.map(f=>[f.id,f])). No node or browser imports.
Classroom module src/live/classroom.mjs export function createClassroom({T,scene,meta,THINGS}) returning {set(id,value),blocks(x,y,u),update(dt,pose,day,hidden)}; dt sec, pose above, day preset 0/1/2, hidden boolean (air etc).

## 121 additions

### Campus capacity and position updates

- HTTP GET `/health` returns `{ok, online, capacity, now}`. A transient auth error can include `retryable:true` and a server-suggested `retryAfter` in seconds. Keep the resume credential and jitter reconnects. Replacing an already connected identity does not occupy another place.
- `poses` is a set of changed peers, never a full roster. Keep earlier poses for absent peers. Use `leave` to remove players. Near peers get up to 10 Hz, secondary nearby players 5 Hz or 2 Hz, far players 1 Hz. The server can coalesce intermediate poses when buffers fill. Other events have independent delivery.
- Add `storyIndex:true` to register, login, guest or resume to omit the body from initial and unblocked stories. A record without `text` is an index entry. Request `{t:'read',id}` for an individual story. Handle `{t:'reading',story}` only for a still visible ID, or a normal read error. Remove cached stories on deletion and clear the index on fresh welcome. The visibility check runs for every read. New publications still use `story`.

### Court play

- Court IDs are stable keys from `shared/courts.mjs`. The game simulates the same launch on both ends with `shared/shot.mjs`. A visitor may play. A player can be in only one game. Watching is local to the client and consumes no slot.
- `welcome.hoops` is a snapshot. Later `{t:'hoop',id,game,now}` broadcasts replace one court state or remove it when game is null. All server times are Unix milliseconds. Keep the offset to server time local. Do not interpolate the player's release with stale walk updates.
- Game fields are `id, serial, kind, ids, scores, results, turn, i, seq, charge, shot, until, votes, reason`. Kinds are solo, open, duel and done. The participant at index turn shoots from spot i. The game state is reset on a new serial. The turn changes on a new seq. A shot result of −1 denotes a timeout.
- Client controls use `{t:'hoop',id,op,serial,seq}`. Start solo or open at an available hoop. Join an open court using join with its current serial. Players must stand on the court's level within 12 m of the rim, and stand within 0.48 m of the active spot for charge, cancel and shoot. Shoot adds the client's elapsed `ms`, clamped by the server to its own observed hold duration ±115 ms. Send no score, angle, path, or client clock. The server sends `shot:{at,k,points,made,label}`, with release time at, strength k and the net crossing time made in seconds from release, or zero for a miss. Render the hit locally at the crossing. The next state carries the cumulative score.
- Switch a lone participant between practice and challenge. A duel has three pairs of shots with a 25 s clock per player, up to two additional three-point pairs on a tie. Each player sends again to rematch, reversing the first shooter. Leave and connection loss release the player. If the opponent departs, practice is available. Idle solo and open courts expire after 120 s, and the postgame expires after 40 s or 28 s for one remaining player. Courts are in memory only.


## 122 additions

- A guest may set an optional nick of 1–8 visible characters. Display names have the 访客· prefix and an optional numeric suffix to distinguish simultaneous guests. Empty or omitted nick requests an automatically generated suffix. No guest credential is persisted.
- Send hoop op invite on an unused court, or with the current serial to convert your solo game. The public game becomes kind open with private true. Only the host receives {t:'courtkey',id,serial,key}. The key is held outside the shared game and has 24 random bytes in base64url. Pass it in the URL fragment #court=ID&game=SERIAL&pass=KEY. Consume and remove that fragment on arrival. Keep keys out of telemetry.
- The first eligible join with matching serial and key wins the place. This reserves entry by possession of a link, not by identity. Observers can still watch. Invitation TTL is 480 seconds, including warmup throws. Join clears the key and practice scores, creates a fresh serial and starts the duel. Practice, leave, expiry, disconnect and blocking invalidate outstanding invitations. Public open without private retains its two minute timer.
- Replay is local to each client. Cache a single shot and the final result until the player leaves the result screen. PNG export does not cause network writes.

## 123 additions

All commands below are JSON objects with t and op unless stated otherwise. Identifiers are opaque. Rooms use building-floor-room, for example 3-1-2. The room list is in shared/rooms.mjs. A link points at a place. Holding a room URL confers no privileges.

### Login and movement

- GET /health adds edition and quiz. The second counts visitors in the live photo, sound and itinerary services. The first is currently 123.
- Add poseFormat:1 alongside storyIndex:true on the authentication request. The server replies with welcome.poseStream.slots. Map slot numbers to player IDs for this connection only. Apply player and leave events in WebSocket order. Other operations remain JSON. Clients sending no poseFormat receive JSON positions.
- Each binary batch starts with bytes 83, 71, version 1 and a one-byte count. Each record starts with slot and flags. Bits 0–2 encode idle, walk, run, jump, crouch, wave or sit. Bit 3 marks the street. Bit 4 announces a new UTF-8 place. Bits 5–7 hold floor 0–6 or sentinel 7. The next 18 bytes hold signed little-endian x, y, z, yaw as int32 and pitch as int16, all scaled by 1000. Floor 7 is followed by the exact floor as float64. A new place is prefixed with its one-byte length. Use shared/pose-stream.mjs for full validation and slot resets.

### Classroom, drawings and pictures

- chalk watch {room}, unwatch {room}, list. Only people standing or sitting in the room can watch. A sync replaces the board revision v, lines and current round. Only apply changes to the subscribed room and revision. A state updates the game. The campus activity list contains no answers or strokes.
- chalk line {room,v,n,c,size,xy,more?} uses alternating local x,y coordinates. Up to 48 points per message. See shared/rooms.mjs for the dimensions and palette. Use label on the free board with a single point. undo and erase affect the sender's own marks. The free board holds up to 170 strokes and 9600 points. It expires after 5 minutes without occupants.
- Game commands are new, join, quit, play, pick, pass, guess and close. Between 2 and 8 participants. Only the artist sees choices and the selected answer during play. Each player takes one turn. A round uses a separate board. Returning to the free board restores prior work.
- photo watch, join {pose}, pose {pose}, scene {where}, snap, cancel, out and close within a room. Opening the lobby does not opt in. The first willing participant hosts. A shot contains the venue, time and a list of appearances and poses only for participants. Every shutter release clears participation. State lives in memory only.

### Stories and invitations

- The server accepts an optional story pose.moment with time (-1 to 2) and sky (live, clear, mist, rain, pour or snow). The server determines seated state. Reading in place is a local camera change. Old stories can omit moment.
- Before login, send {t:'preview',id,token?} on a new socket. This one-shot request can only return a public article with at,title,text,name,place or an unavailable response. It never allocates a player.
- thread open {id} subscribes to one public story. reply {id,text} and remove {id,response} require a registered account. close {id} unsubscribes. The service returns items for this viewer only, writable and an optional acknowledgement. Limit 240 characters, 5 replies per author, 48 per story. Deleting a story also deletes its replies.
- call offer {to,kind} lets the server derive the current destination. A call is valid for up to 120 seconds. Use clear {id} to decline or withdraw, accept {id} as its recipient and mode {quiet} to stop incoming requests. The sender's private court key is never included. A short-lived permission is bound to the invited player's connection.

### Photo and sound challenges

- Open a separate /live socket. Send {t:'find',op:'join',code,key?} with a 16-character lowercase hexadecimal table code. Prepend snd on the wire for a sound table. Links use #quiz= or #radio= followed by the 16 digits alone. The session key stays in that tab. The welcome includes your own reconnect key. Never append this key to the invitation link. Other players see a colour slot, online state, progress and total.
- Use find hint {round}, pin {round,x,y} for photos, pick {round,pick} for sounds, or ping. A sound choice is a zero-based integer from 0 through 2. See shared/listen.mjs. Text descriptions and replay are free. A hint caps the score at 80. Rounds start at zero. Score and order are server-validated. Clients see only their own markers. The daily challenge uses the local date in Beijing and requires no connection to a table. Both paths use the same mapping and scoring from shared/find.mjs.
- A finisher may send {t:'find',op:'gather',round:5,room}. The first valid choice from the 52 classrooms stays with the ephemeral table. Finished players get gather {room,i} with the chosen classroom and the proposer's colour index. Other clients receive no classroom choice until they finish. Entering the shared campus requires a separate explicit click. No account, player name, story text or draft travels over this channel.

### Photo routes and keepsakes

- A static route uses a fragment like `#route=15.83.74`. Two through eight distinct station numbers from shared/find-spots.mjs are accepted. The link opens an album on the same origin. The model, 3D identity and real-time connection are optional. The map shows the order of camera positions, not an accessible walking path.
- Adding `&trip=` and 16 lowercase hexadecimal characters invites visitors to join a live group. The group socket is created only after explicit participation. Use a separate /live socket and send `{t:'find',op:'join',code:'trip'+suffix,stops,at,key?}`. The ordered list must match the one used to create the room. Capacity is eight colours per table. Tables share the admission pool with photo and audio challenges.
- Navigation sends `{t:'find',op:'page',at}`. Stamp sends op stamp. Both carry a zero-based station index. A remember frame adds a missed offline stamp without moving anyone. Stamps are souvenirs reported by the visitor and cannot prove physical presence. Server events include `people:[{i,at,marks}]` for connected people. Marks is a bitset. The server adds bit j in your own paired field only if two connected participants currently select j and both have that stamp. A ticket can display these marks. Its QR contains only the static route.
- Welcome includes your own me and key. The tab may keep one reconnect key in session storage. Neither URL nor other participants ever receive this secret. Closing the itinerary sends depart to release the colour. A dropped connection can resume within about two minutes. Empty tables expire and no records are written to SQLite.
- The 3D client uses the colour slot only as a local placement preference. It checks the room, ground height, room obstacles and other visitors. Simultaneous ungrouped arrivals can briefly choose the same mark. During the first 1.75 seconds, the higher ID looks for a free adjacent spot only if neither the view nor the pose has changed and the avatar is still idle. The regular campus socket handles the resulting pose, without the trip code.
- The notebook (`#book`) has no network protocol. Explicit local snapshots are stored as `sg123.notebook.v1` and must be read manually. File import verifies the format, byte limit, field names, lengths and unique allowlisted album IDs before merging. The snapshot, printable pages and note exports contain private text. An invitation generated from a selection uses only the station numbers. The in-world story form uses the existing authenticated story operation for an explicit save.

### Single-use station snapshots

- The in-world camera is separate from the route socket. A landscape and a self-portrait are local renders. A group photo requires an explicit `{t:'snap',op:'join',n,gesture}` on the regular campus socket. The optional gesture is an integer from 0 through 3 for facing the lens, waving, holding a book or holding water. The server checks a standing player, a valid station, the correct floor and room, a radius of 3 metres, separation and mutual blocks. A group is public to eligible visitors at the same station. The limit is eight.
- Only joined players receive `{t:'snap',op:'line',n,ids,rev,ms}`. IDs refer to avatars already present in the campus. The revision changes on every roster change. Participants can send `{t:'snap',op:'out'}` at any time. Disconnecting, changing to an ineligible pose, entering a conflicting block or reaching the 90-second timeout also ends participation.
- A member sends `{t:'snap',op:'shoot',n,rev}` to release the shutter. The server checks the revision, station and eligibility of everyone again. It sends a single `take` event with a list of `{id,x,y,z,yaw,gesture}` to those members. The group is immediately cleared. Photos require fresh opt-in for every shot.
- Each browser independently frames the approved avatars. Lighting, graphics quality, appearance updates and weather can differ. The snapshot operation transmits no image or private writing. No photo or roster is written to SQLite. A temporary object URL is revoked when its photo is replaced, removed or the route is discarded. An exported ticket can show local photos. Its QR always links to the ordinary route.

## 124 additions

The 123 messages still work. The default desktop port is 3124. The hosted service keeps its existing origin and internal port. Keep credentials and invitation fragments out of logs, links to third parties and telemetry.

### Connections and discovery

- Set `continuity:1` in an ordinary entry request. The server advertises `probe:1` in welcome. An authenticated socket may send `{t:'probe',n}` with an unsigned 16-bit sequence number. The only response is the same pair on that connection. Only foreground clients probe. Two missed replies trigger ordinary reconnection, independently of the server's existing WS ping.
- An opted-in guest also receives a random `pass`, held only by the current page. Include it in the next guest request on reconnect. This rotates the key and can supersede a half-open connection even when full. Disconnected snapshots are limited to 128 for 25 seconds. No socket, activity key, seat or pending interaction is stored in a snapshot. Invalid or expired passes can at most open a fresh guest identity, subject to regular admission rules. Logout revokes the pass. Registered users still use the existing resume token.
- A known active or unexpired guest pass uses a separate per-address re-entry allowance (twice campus capacity, at least 64, replenished over 30 s). This does not reserve a place at capacity. If the pass disappears during validation, ask the original tab to retry. Requests with no valid pass use the ordinary new-guest allowance.
- GET `/play` shows occupancy and public game counts without admission. `{t:'play'}` after entry provides a viewer-specific list. Neither includes invitation codes. For `bird` or `hunt` send `{op:'match',game,host}`. Joining is atomic. Only `host:true` may create a public offer when no match exists. Hosts can toggle a waiting lobby using `{op:'public',open}`. Activity IDs are defined in [pickup-games](shared/pickup-games.mjs).
- A direct `call` offer of kind `play` has an activity ID. Consume it with `{t:'bird'|'hunt'|'ride',op:'visit',id}`. The server rechecks the invitation, target, expiration, block status and original slot before joining.

### Play and meeting

- `hunt` in arena `wing`, `shelf` or `meal` uses `create` for hide-and-seek, `planes` for solo collection or `team` for cooperative collection. Other requests include `join`, `begin`, `walk`, `hint`, `ping` for a team signal, `catch`, `again`, `ready` and `leave`. The server checks movement against the walk grid and line of sight against the matching obstacle grid. Hidden player positions are omitted from the seeker view. The simultaneous size limits are 16 in hide-and-seek, 6 in cooperative collection.
- `bird` uses `create` with style `solo`, `rally` or `duel`. Flight, strike timing, scoring and rematches are server-controlled. The browser draws the same path and chooses the aim. `hunt` and `bird` reconnections use a separate per-player key, which must never appear in a shared QR code.
- `ride` uses `start`, `join`, `pace`, `pass`, `turn`, `ring`, `reset`, `resume` and `leave`. The server tracks one odometer and two lanes. Either rider may stop, only the lead may move a stopped ride or reverse it. A rider leaving suspends progress and survivor control can change. The reconnect grace for ride, bird and hunt is 20 seconds.
- `pitch` is a single field with up to 16 participants. Send `join` on the grass, `prepare` and `shoot` for a charged shot, `pass` to trap or pass, `serve` to reset a solo kick, or `leave`. Goal events, interception, ball, clock and score are authoritative. Eligible nearby spectators may see the ball. Only active players receive roster deltas for the field map, filtered for mutual blocks. An absent roster field preserves the previous one until leaving. No second movement channel is needed. The last departure resets the field.
- `stroll` uses `invite` for a single-use 10-minute invitation and `join` with the code to accept. `signal`, `look`, `follow`, `stop`, `cancel` and `leave` are explicit requests. A shared view expires after 90 seconds. A follower makes ordinary collision-tested steps locally and can immediately interrupt them. Starting another activity, disconnecting or blocking ends the pair.
- `gesture` uses `solo`, `offer`, `yes`, `cancel` or `quiet`. A high five needs both nearby players. Invitations expire in 12 seconds and no photograph is transmitted.

### Letters, views and story walks

- A signed-in user may opt into envelope summaries with `mailbox:true`. `mail` accepts `index`, `pause` with `on`, `send` with a friend ID, `open`, `discard` and `recall` with a story ID. A letter is a new private story and a per-recipient grant. The normal private story cap still applies. Only its owner sees the original in their story list. Recipient summaries do not contain title or text. The server authorizes reading again at the location. Unfriending, blocking, banning, deleting the original or recalling the grant ends access. No read receipt goes to the author.
- The optional `moment.lens` has yaw, pitch, frame and zoom. A `#shot=` link serializes a camera pose, lighting and framing only. Local images and imported reference photos are never sent through this protocol. Local album capacity is 36 images per browser profile and identity.
- `#pages=` holds 2–8 distinct public story IDs separated by dots. The existing preview exchange accepts `pages` instead of `id`. It returns public summaries in order with blanks for unavailable entries. It does not admit a student, expose the original pose or save a copy of a story. The route is resolved against current permissions each time.
- The local story atlas separates campus and street coordinates. Street landmarks use arc length along the bike route within 65 metres laterally. Other street stories are listed separately. All grouping happens after applying visibility checks.

The SQLite schema remains readable by the 123 branch. The new `envelopes` and `mail_pauses` tables and cleanup triggers are additive. Existing migration tests use a disposable database only. Test upgrades with `node qa/upgrade.mjs /path/to/version-123`.

## 125 additions

### Arrival and version compatibility

- The initial asset set is world125.bin, first125.bin and ink125.webp. These use the existing versioned, independently cached chunk transport. Desktop can continue with leaves125.bin, paper.webp, shade125.bin and daylightp.bin. Compact profiles select smaller variants. Switching the graphics profile or resuming details does not authenticate another connection.
- The page and service are deployed together. Keep world121.bin and world124.bin for old open pages. A browser using old controls needs a reload to see the new activities. No changes to the 124 SQLite tables or login credentials were required.

### Shared places

- `lunch` handles the trays, seat changes, questions and guesses. `shared/restaurant.mjs` locates six mapped chairs per table. A table reference such as `1-075` identifies a public place. Seat ownership and physical proximity are checked by the service. New questions reference the approved prompts, with answers concealed until reveal. Restaurant stories can retain a recipe and a view, not the votes or identities of tablemates.
- `hall` uses the chair registry in shared/auditorium.mjs. `start`, `join`, `catch`, `watch`, `out` and `rise` operate on the auditorium seat and current cue. Server time, cue and lane determine whether a light counts. The round and contribution messages are separate from general pose updates. Stage content and stars are rendered on the client.
- `stone` uses the public table, two competitors and optional viewers. The server records the sequence of intersections. A player may request one undo and the opponent explicitly accepts or declines it. A disconnect reserves the position briefly. Local puzzles do not use a shared match.
- `fountain` is a transient wave near the pond. A valid response needs two distinct people on the correct banks. The renderer controls droplets and reflection separately.
- Meeting links and direct requests are different. `shared/meet-places.mjs` resolves fixed references and `server/meet-places.mjs` checks the inviter's current location. Opening a table or auditorium link grants neither an occupied seat nor a private conversation. Direct invitations expire in two minutes. Only the intended recipient may accept.

### Timed games

- `race` supports a 100 m sprint with up to eight runners and one 400 m lap with up to four runners. A single runner may practise either course. A pending match can be listed only by choice. The service owns lane allocation, the gun time, hold events, exchange intervals, splits and results. Every player sees the same recorded inputs during replay.
- `fly` at the west stand accepts practice or two players, a fold, aim and power. The game and turn accompany flight commands. The service calculates flight and the catch window, bounds movement and sends one result to both clients. Swapping roles or continuing does not require making a new invitation. Printable keepsakes exclude the private invitation.
- The reusable addresses `#race=100`, `#race=400` and `#fly=1` select an activity. Dedicated match links include private identifiers and should be sent to intended participants only. The anonymous /play list contains no private codes.
- A new game is not persisted to SQLite. Temporary web connection recovery has a short grace period and is not a substitute for an account. Service restarts clear current games. The reproducible packet tests are listed in package.json under check:125.
