# 重返善高 123 · 回班

[打开课间活动单](https://shangao-121-production.up.railway.app/#play)　[走进校园](https://shangao-121-production.up.railway.app/)　[看图找校园](https://shangao-121-production.up.railway.app/#quiz=today)

嘉善高级中学北校区的校友复原游戏。下课以后，和当年的同桌再见一面。可以先用访客昵称，页面上的学生都是实时在线的玩家。

## 在你记得的地方写一页

[三号楼临河窗台](https://shangao-121-production.up.railway.app/#note=83)　[三号楼最后一排](https://shangao-121-production.up.railway.app/#note=69)　[蒙子桥](https://shangao-121-production.up.railway.app/#note=74)　[看台](https://shangao-121-production.up.railway.app/#note=36)

不用登录或启动三维场景。打开「初夏相册」任一取景点，点「在这里写」。点「留一页」可翻页下载图片或整篇文本。相册草稿仅在当前页面，刷新会清空。地点链接和邀请卡都不含你的文字。愿意把这篇故事留在校园里，可以点「进校继续写」，登录后明确保存，默认仅自己可见。

## 可以直接转发给同学

先打开活动单，点左下角「换教室」。从教师办公室往河边数，选好房间再复制链接。同桌、黑板和合影以这间教室为集合点。也可以试试[二号楼三层第四间](https://shangao-121-production.up.railway.app/#play=2-3-4)。位置对所有同学开放。

| 想做的事 | 进来以后 |
| --- | --- |
| [回三号楼做同桌](https://shangao-121-production.up.railway.app/#room=3-1-2) | 找一张空桌，邀请同桌。两人都坐下后可以拍照。按 Tab 也可以换到其他教室。 |
| [一起画板报](https://shangao-121-production.up.railway.app/#room=3-1-2&board=1) | 画笔和文字会出现在教室黑板上。2 到 8 人还能轮流玩你画我猜。 |
| [毕业合影](https://shangao-121-production.up.railway.app/#room=3-1-2&photo=1) | 自己选择入镜，最多 48 人。发起人选好场景，按下快门。照片和题字保存在自己设备上。 |
| [在雨中的泮池写段回忆](https://shangao-121-production.up.railway.app/#spot=2&time=1&sky=rain&write=1) | 访客能试写和预览，刷新前请登录并保存。按 Y 打开地图、看故事或接写，按 T 预览时间和天气。 |
| [食堂前的球场](https://shangao-121-production.up.railway.app/#court=c1) | 按住空格或投篮键，指针进入绿区时松开。选「约一位同学」生成 8 分钟专属邀请。完赛后可看回放和保存纪念票。 |

电脑可以用 WASD 走路、鼠标拖动环顾、V 切换视角、Q 互动、X 打开附近设施、Tab 打开校园通。触屏左下移动，右边拖动环顾。设备吃力时在首页切换到流畅画质。「看图找校园」在首页就能玩，无需载入三维场景，点击「约同学比一局」可一起挑战 5 张图。

## 公开范围

这是公开试玩空间，任何拿到链接的人都能加入。请使用昵称和独立密码，避免在聊天与故事中透露个人信息。站位、形象、昵称和公开故事会被其他玩家看到。公开故事的链接可以在进校前阅读。服务器管理员可访问数据库。分享照片、纪念票或同学的回忆前请征得同意。教室链接指向公共地点，不能预约或独占座位。临时活动在重启后清空。

## 参与制作

本分支附上了可编辑的网页、独立服务和测试。第一次构建会从已发布的无损校园数据还原本地测试用的 world.bin，无需旧版本目录或 Blender。请在仓库根目录运行以下命令，使用 Node.js 22.16 或更新的 22.x。

```sh
npm ci
npm run build
npm run check
npm start
```

用浏览器打开 [本机校园](http://127.0.0.1:3123/)。同一台电脑可以用普通和隐私窗口两人一起玩。自己电脑的试玩数据与公网独立。使用完按 Ctrl+C 关服。

| 想修改的内容 | 从哪里开始 |
| --- | --- |
| 课间活动单、回班和邀请 | [交互入口](src/live/phone.mjs)、[活动单](src/live/recess.mjs)、[教室](src/live/room-life.mjs) |
| 校园手记、地点链接和本地存图 | [相册手记](src/live/photo-note.mjs)、[手记画面](src/live/note.mjs)、[保存](src/live/keep.mjs) |
| 故事、接写与地图 | [阅读](src/live/reading-view.mjs)、[地图](src/live/story-atlas.mjs)、[接写](server/echoes.mjs) |
| 看图找校园、合影、投篮 | [出题和计分](shared/find.mjs)、[合影排位](src/live/yearbook-stage.mjs)、[投篮](shared/shot.mjs) |
| 建筑和还原依据 | [校园场景](src/main.js)、[北校区核对记录](REFERENCES-119.md)、[周边估建](REFERENCES-117.md) |
| 多人联机 | [服务入口](server/start.mjs)、[同步](server/campus.mjs)、[协议](PROTOCOL.md) |

每次修改后重新运行 npm run build。可用 npm run dev 在本机临时开启测试入口，分发前请构建正式版。浏览器验证需要本机 Chrome，支持设置 CHROME 环境变量。可分别运行 npm run test:find、test:class、test:stories、test:basket。试验过的搭配是桌面和触屏模拟各一个窗口。qa/upgrade.mjs 与 qa/classroom-web.mjs 是跨版本工具，另需原始版本目录。

欢迎用校友自己的记忆和可公开的照片帮助校正。建议写明年份、大致楼层、从哪儿朝哪儿看。请不要提交真实玩家的账号、存档和邀请密钥，也请先取得照片中人物的同意或去掉可识别内容。

## 进校资源

细节模式首次进校主要四项合计 20.64 MB，流畅模式约 14.79 MB。首页和自主打开的照片另计。构建会验证三角形、阴影、光照和纹理源数据。流畅模式读取 2048 像素的标牌图集，细节模式读取 4096 像素无损版本。切换画质后刷新以更换图集。

## 运行环境

Railway 的 Docker 镜像只装入已构建的网页、服务端、运行依赖与版权声明。Node.js 22 通过同一个端口提供校园场景、/health 和 /live。单进程承载一个校园，默认 64 人。部署时配置 PUBLIC_ORIGIN 为完整 HTTPS 网站源，挂载独立持久卷到 /var/lib/shangao。容器启动脚本将写入目录限制在专用子目录，服务以非特权用户运行。请勿把旧存档、密码或令牌提交到仓库。

沿用 121 域名，已打开旧版的同学请刷新。公网服务为试用实例，可用性取决于托管额度。校园场景按 2025 届印象复原，建筑、材质、场地尺寸和教室编号仍有估算。欢迎通过 [GitHub Issues](https://github.com/Waystom/return-to-shangao/issues) 提供位置、视角、年份和纠正意见，请先移除私人信息。

校外路网 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。天气来自 [Open-Meteo](https://open-meteo.com/)。Three.js、QR Code Generator 和 ws 的授权条款见 THREE-LICENSE.txt、QR-LICENSE.txt 和 vendor/ws/LICENSE。
