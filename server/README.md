# 重返善高 125 · 放学别走 · 独立多人服务器

一个进程承载一个校园。账号、座位、互动和坐标同步都连接到同一个地址。网页、状态检查和实时连接共用一个端口。所有命令在含有 `package.json` 的工程根目录运行。

## 最快试两个人

建议使用 Node.js 22.16 或更新的 22.x。本版已用 22.23.4 测试，Node 22 的 SQLite 实验性提示可以保留。

```sh
node --version
npm ci
npm run build
node qa/server.mjs
npm start
```

用浏览器普通窗口和隐私窗口分别打开 [本机校园](http://127.0.0.1:3125/)，以两个不同昵称注册，或者分别以访客身份进入。靠近后发消息，去三号楼试开门、关灯、入座。访问 [状态检查](http://127.0.0.1:3125/health) 可以看到在线人数和服务器时钟。按 Ctrl+C 结束进程。

- 发布包若已包含构建好的 `docs/index.html`、`docs/assets`，只运行服务可用 `npm ci --omit=dev --ignore-scripts` 和 `npm start`。
- 改动 `src` 或共用的 `shared/fixtures.mjs` 后，需要重新构建网页并重启服务器。旧页面需要刷新。
- `node qa/server.mjs` 使用系统临时目录和随机的本地端口。它连接真实 WebSocket，检测会话、双向同步、故事可见性、好友与屏蔽、举报、独占座位、常用座位保存和清除、物品交易、重启和备份。该脚本不访问真实玩家存档。
- 浏览器通过同源 `/live` 连接。直接双击 HTML 或只部署静态文件无法联机。连接消息格式见 [协议](../PROTOCOL.md)。

## 启动参数

| 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| HOST | 127.0.0.1 | 直接用 Node 启动时仅本机能访问 |
| MAX_PLAYERS | 64 | 单个校园同时在线人数上限，含访客，范围 1 至 128 |
| PORT | 3125 | HTTP、WebSocket 使用的端口 |
| DATA_DIR | 工程根目录下的 data | SQLite 存档目录，不能放入 docs |
| PUBLIC_ORIGIN | 空 | 启用反向代理时填写玩家看到的实际网站源，包含协议、域名及非默认端口，不带路径 |
| WEATHER | on | 设置为 off 完全停用外部天气请求，北京时间依然同步 |
| SG_PORT | 3125 | 仅 Compose 使用，同时调整容器内外端口 |

同一局域网内测试时，可临时把 HOST 设为这台机器的内网 IPv4 地址，或者用 `HOST=0.0.0.0 npm start` 监听全部 IPv4 网络接口。防火墙只允许可信设备连接。在其他设备上访问终端显示的内网地址，从该网址复制会合链接。本机的 127.0.0.1 地址只在自己的设备上有效。局域网 HTTP 为明文，请用临时测试凭据。公网要部署 HTTPS 与 WSS。

## 多人同步与上线限制

- 全校共用一份在线名单与公共设施。每 100 毫秒处理一次位置批次。25 米内最近的 12 人最高每秒 10 次，65 米内最近 25 人中的其余玩家最高每秒 5 次，同范围内其他人每秒 2 次，远处每秒 1 次。越过可见边界、切换区域、近处挥手、站定或坐下会优先推送。静止位置去重，延后的最后一个位置会继续尝试送达。聊天、座位和球局事件独立传送。
- 发送缓冲区超过 96 KiB 时暂缓位置更新，只保留最新状态。缓冲区超过 2 MiB 或持续拥塞超过 8 秒，在下一次发送检查时断开慢连接。断线后注册用户可用未过期的令牌重新登录。临时球局不持久化。
- 状态接口返回在线人数 `online` 与上限 `capacity`。另有 quiz 表示看图、听声两类同学局的连接数总和，edition 是网页版本。满员时新访客、注册及尚未在线的账号需要等待。已在线账号可恢复连接并替换旧窗口。暂时无法入场时，登录错误可带 `retryable: true` 与 `retryAfter` 秒数。客户端应保留原令牌，在提示时间后错开重试。
- 默认 64 人配置下，同一来源的密码登录与注册共用每分钟 40 次的令牌桶，访客每分钟 64 次，续登每 30 秒 128 次，WebSocket 握手每 15 秒 144 次。单连接每秒 68 条入站消息，认证等待 22 秒。握手超限或等待队列已满时，服务器会在升级前拒绝新连接。
- 125 网页通过 poseFormat 协商二进制位置包，旧网页沿用 JSON。使用 `node qa/load.mjs 125 12` 可在随机本机端口复测 30 人与 60 人的位置同步。脚本单独建库，不启动现有存档。详见[方法、数据与限制](../多人测试.md)。

## Docker 单机运行

使用随发行包提供的网页构建产物。镜像基于 Node 22，运行进程使用非 root 用户。Compose 仅把服务端口发布到主机的 127.0.0.1，容器内部监听 0.0.0.0。SQLite 写入名为 campus-data 的卷，挂载在 `/var/lib/shangao`，实际存档在 `world/campus.sqlite`。数据卷与直接用 Node 运行时的 data 目录各自独立。[Docker 端口发布说明](https://docs.docker.com/engine/network/port-publishing/) 和 [持久卷说明](https://docs.docker.com/engine/storage/volumes/)。

在安装了 Docker 与 Compose V2 的环境执行。首次构建需要访问 Node 镜像和 npm 依赖源。

```sh
docker compose config
docker compose up -d --build
docker compose ps
curl --fail http://127.0.0.1:3125/health
docker compose logs --tail 30 school
```

端口被占用时可运行 `SG_PORT=3210 docker compose up -d --build`，其后访问 3210 端口。停止用 `docker compose down`，保留卷和存档。不要把会删除数据卷的选项用于正常停服。

只装了 Docker 引擎时，也可以执行以下命令。这里将单独创建一个名为 shangao125-world 的卷。

```sh
docker build -f Dockerfile.local -t shangao125:local .
docker run --rm --name shangao125-local --read-only --cap-drop ALL \
  --security-opt=no-new-privileges --publish 127.0.0.1:3125:3125 \
  --mount type=volume,src=shangao125-world,dst=/var/lib/shangao \
  shangao125:local
```

## 反向代理

将 `PUBLIC_ORIGIN` 设为实际 HTTPS 网站源，如 `https://school.example.org`。用 Compose 时可运行 `PUBLIC_ORIGIN=https://school.example.org docker compose up -d --build`。只部署一个副本。需要持久存储和长期运行的 WebSocket 进程。平台的健康检查路径为 `/health`，该接口只提供 ok、online、capacity 和 now。

以下片段用于主机上的 Nginx。先为自己的域名配好 TLS 证书，将片段放进对应的 HTTPS server 块。上游地址应匹配实际本机端口。客户端连接需要保留 Host、Origin 和 WebSocket 升级头。[Nginx 转发 WebSocket](https://nginx.org/en/docs/http/websocket.html)

```nginx
location = /live {
    proxy_pass http://127.0.0.1:3125;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 90s;
}

location / {
    proxy_pass http://127.0.0.1:3125;
    proxy_set_header Host $http_host;
}
```

- 入口给 403 时，检查外部网址、Host 头、端口和 PUBLIC_ORIGIN 是否一致。反向代理不得重写客户端脚本或自动向 HTML 注入代码，页面会校验打包脚本的内容。
- 服务器以连接来源地址限制登录频率，默认不信任转发过来的客户端 IP。代理后的所有连接可能共享限额。公开开放大量注册前，应在网关增加逐客户端保护并实测容量。
- 服务端校验消息大小、频率、坐标范围和互动距离。客户端保留导览跳转，移动路径没有全部在服务器重新做碰撞模拟。玩家校园位置会随其他在线玩家同步，不会请求设备定位。此版用于小规模共同体验。

## 网页资源与故事

- 部署前运行 npm run build。首次进校请求 world125.bin、first125.bin、ink125.webp。近景树木、细节标牌、阴影和光照后载。必须保留分段请求的查询参数与 X-Asset-Part 响应头，旧页面还会请求 world124.bin。生产入口不包含测试接口。
- 网页认证包带 storyIndex 标志，进校时仅同步可见故事的标题、作者、时间、权限和位置。每页显示 32 篇，阅读时服务器单独核对权限再返回正文。每个玩家的阅读请求限制为 5 秒 20 次。新发布的故事实时发送。未启用索引的旧客户端会收到全部可见正文。
- 篮球比赛仅占用当前进程的内存，断线即离场。每个篮架同时容纳一名练习者或一场双人赛，23 个篮架最多 46 人同时对战，其他玩家可以在旁边观看。得分由服务器模拟，服务端检查回合、限时、站位和蓄力时长。投篮时机可以被脚本模拟，暂不适合有奖排名。

- 看图同学局使用另一条 /live 连接，独立上限与 3D 校园上限相同。最多 256 桌，每桌 8 席。全员离开 2 小时后清理。浏览器只把自己的临时重连标识放在 sessionStorage。
- 一间教室一块黑板，笔迹与提示只在活动教室下发。空置约 5 分钟后清板。合影参与者单次确认，照片由客户端渲染，不会上传。邀请须由对方主动接受。
- 公开故事可通过分享链接在报到前预览。预览会带标题、正文、作者昵称、时间及地点描述。接写是公开内容，登录后才可以提交，原作者和接写者可删除。删除故事将同步清除相关接写。管理命令只能从服务器执行。

## 玩家与数据

- 账号使用独立随机盐及异步 scrypt，口令长度 8 至 96 个字符。浏览器保存最多 14 天的登录令牌，服务器只保存令牌摘要。一个账号只允许一个在线连接，重新用密码登录会废止旧令牌。访客可在短暂掉线时尝试恢复。同一页面以外没有持久的访客登录凭证。[密码存储参考](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) 和 [WebSocket 服务防护参考](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)。
- 附近文字消息只发给 32 米内未互相屏蔽的在线玩家，不保存聊天日志。访问者能见到他人在游戏里的昵称、形象、手持物与位置。屏蔽会取消好友关系，限制通信、赠送和好友申请。对方仍可进入同一校园。
- 每人默认 50 元虚拟余额。注册账号在北京时间跨日在线或新一天首次登录时加 50，不累计补发未登录的天数。每种物品最多携带 99 件。赠送范围 5 米，访客不能赠送或放置物品。每个正式账号最多同时放置 20 件，全图 512 件。教室开关和物品同步保存。断线时释放座位，重新登录回到离座前最后的安全站位。
- 注册同学可以收藏一个常用座位。坐下后发送 `{t:'favorite',id:座位编号}`，服务器会核实占用者是本人。发送 `{t:'favorite',id:''}` 可随时清除。服务端只在本人的 `account.favorite` 中返回座位编号，未设置时为空字符串。收藏记录跟随账号，换设备和服务重启后仍保留。收藏不会占用座位，离开后其他同学仍能坐。旧版数据在下次启动时自动添加独立的 favorites 表。
- 只有注册账号能存故事和加好友。每人最多 100 篇故事，当前校园最多同时保留 2,000 篇公开故事。私人故事只下发给作者，公开故事会同步给其他未屏蔽作者的玩家。服务器持有数据库可读权限，私人内容没有进行端到端加密。
- 天气由服务器以北校区固定坐标请求。通常每 15 分钟更新一次，超过 90 分钟的天气不再当作当前天气显示。日出日落取对应的北京时间日期。天气为 [Open-Meteo 模型数据](https://open-meteo.com/en/docs)，免费接口限非商业使用，详见 [服务条款](https://open-meteo.com/en/terms)。
- 请勿把 data、数据库、备份或令牌发到公共仓库。对外开放前应明确谁负责举报、如何联系管理员及多久清理数据。共用设备使用后请退出账号，并清理本地故事草稿。

## 管理与备份

管理命令只在服务器上执行，不提供网页管理员入口。以下命令与游戏进程使用同一 DATA_DIR。Compose 用户将每行的 `node` 换为 `docker compose exec school node`。先看报告再替换示意编号。删除故事是永久操作。

```sh
node server/admin.mjs reports
node server/admin.mjs posts 学生编号
node server/admin.mjs delete 公开故事编号
node server/admin.mjs replies 学生编号
node server/admin.mjs unreply 接写编号
node server/admin.mjs ban 学生编号
node server/admin.mjs unban 学生编号
node server/admin.mjs resolve 报告序号
```

服务器大约每 5 秒检查管理操作。对访客只能终止本次会话。举报中包含举报人、目标编号、目标昵称、时间及举报说明。查看报告会展示玩家提交的内容，请妥善保管。

可在线创建独立备份，文件名必须不存在。直接用 Node 运行时可执行 `node server/admin.mjs backup campus-snapshot.sqlite`，再移到受保护的备份目录。Compose 的根文件系统为只读，可先写入卷再复制出来。

```sh
docker compose exec school node server/admin.mjs backup /var/lib/shangao/campus-snapshot.sqlite
docker compose cp school:/var/lib/shangao/campus-snapshot.sqlite ./campus-snapshot.sqlite
```

恢复时先停服，保留整个旧存档目录，另在一个全新的空存档目录中放入备份并命名为 `campus.sqlite`。指向该目录，确认服务账号可读写后再启动。避免把旧存档中的 WAL、SHM 文件混入恢复目录。

## 125 的上线注意事项

客户端与服务端请一起更新。服务重启前先确认在线人数。支持原有 120、121、122、123、124 数据库。启动时按需增加接写、好友信封及收信设置，并保留原有账号和故事。迁移主机前请备份 SQLite。临时球局、黑板、合影、看图同学局与邀约不会跨重启保留。站点若使用跳转页，需保留 URL 的片段以支持直接赴约，切勿记录邀请原文。邀约只控制应战名额，附近同学仍然可见球局。此前已打开旧版页面的同学请刷新。


- 公开匹配只在明确选择后开放。/play 返回在线数量与各类等候人数。/health 只提供服务、人数和版本状态。
- 125 的访客短暂重连凭据只在页面内存里持有。服务器暂存最多 128 条快照，约 25 秒失效，取用后更换凭据。正式账号走原有 resume 流程。
- 故事散步只引用公开故事编号。信封是私人故事的单人阅读许可。收信限制、撤回和删除在服务器执行，服务器需要读取明文才能提供该功能。请告知玩家不要存放敏感信息。
- 建议先在副本运行 node qa/upgrade.mjs 旧版工程路径。测试只使用临时合成数据，不会写入真实存档。用本版升级前导出原版存档。回退后旧版不显示新玩法，回退前也应备份最新数据。
