# 眠爪俱乐部｜Codex 开发交接

这个目录包含**当前已部署的网页游戏源码**和待开发的 v0.2 策划。策划不等于现有功能。

- [在线验证版](https://plush-after-hours.dongyiwei681098.chatgpt.site)：目前仅站点拥有者可访问。
- 已部署基线提交：`cd4be3d1cd0ff5d0e533980fe12120848385fda1`。交接包只增加交接文档，不改变已上线玩法。
- 当前实现：5 台主题机、30 款原创玩偶、抓爪移动和旋转、3D 物理、收藏柜和图鉴、金币、中英文、本地存档、PNG 收藏卡。没有好友挑战、真实兑奖、用户付费或广告投放。
- 云浏览器通过了兼容渲染的桌面与 390px 竖屏试玩；WebGL 的 iPhone 真机表现仍待测试。不把物理约束说成软体仿真。

## 打开和运行

解压后，用 Codex 打开包含 `START-HERE.md` 的目录，然后执行：

```sh
node --test tools/*.test.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

浏览器打开 http://127.0.0.1:8080/。不要双击 HTML；浏览器模块需要通过 HTTP 加载。Node 只跑测试，依赖已经随源码附带。首次在自己的 Codex 项目里开发可自行 `git init`；交接包不附任何 Git 凭据或账户数据。

## 文档地图

| 先看 | 用途 |
| --- | --- |
| [需求 PRD](docs/01-PRD.md) | 产品目标、需求范围、玩法优先级 |
| [玩法与商业化](docs/02-DESIGN.md) | 同局挑战、原创角色、收藏、赞助机和付费边界 |
| [工程与验收](docs/03-ENGINEERING.md) | 代码地图、测试、数据边界、微信迁移 |
| [Codex 首条指令](CODEX-PROMPT.md) | 可直接复制到 Codex，开始第一阶段 |
| [原项目 README](README.md) | 原版运行方式、资产生成、技术细节 |

