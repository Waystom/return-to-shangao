# 重返善高 121 · 课间

嘉善高级中学北校区校友复原作品。所有角色都由玩家操作。进校后点「课间投篮」，按住空格或屏幕投篮键，指针进入绿色区域时松开。两人各投三球，平分有加赛。

这是独立的多人试玩发布分支。网页已构建。Node.js 22 以同一端口提供校园场景、/health 和 /live。单进程维护共享校园，存档保存在独立的持久卷。部署时配置 PUBLIC_ORIGIN 为完整 HTTPS 网站源，将空白持久卷挂载到 /var/lib/shangao。服务器启动后使用非特权用户运行。不要把旧存档、密码或令牌提交到仓库。

这是公开的试玩空间。请使用昵称和独立密码，避免在聊天与故事中透露个人信息。访客也能加入球局。校内位置、人物形象、昵称和公开故事会被其他玩家看到。服务器管理员可访问数据库。

校外路网 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。天气来自 [Open-Meteo](https://open-meteo.com/)。Three.js 与 ws 的授权条款分别见 THREE-LICENSE.txt 和 vendor/ws/LICENSE。
