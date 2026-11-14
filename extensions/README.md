# sc助手视觉内核与插件

`lol-game-assistant-visuals` 是本地视觉插件源码，提供英雄评级、选人开黑 / KDA / 胜率、链接和本地壁纸、导航隐藏。sc助手直接写入设置并控制加载入口，不需要 Pengu 管理前端。

运行 `./scripts/prepare-game-assistant.ps1 -BuildCore` 构建客户端 preload 和 core.dll，部署插件。构建需要 Node/pnpm、Visual Studio C++ 及本地依赖；不构建 Rust/Tauri 管理程序，不下载 GitHub 发行包。

在 sc助手的“设置 → 客户端工具 → 资料与外观”点击“激活客户端加载”，完整重启 LOL 客户端。之后通过 sc助手修改开关或选择本地图片，点击“应用设置”，约 1 秒内生效。只更新脚本文件时可运行 `./scripts/prepare-game-assistant.ps1`。

插件通过固定路径 native 桥读取 settings.json、回传 runtime.json。详细使用、数据口径和限制见插件 README.md。原始项目许可和来源保留在仓库中。
