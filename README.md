# 眠爪俱乐部 / Plush After Hours

Original portrait-first browser crane game, made for phones and desktop. No login or server is required by the game itself. Coins are fictional, replenishable and never bought with money. ChatGPT Sites hosting can separately enforce owner access.

## Play and build

All runtime files are under `dist`; deploy that directory as a static website. For local use, serve the directory over HTTP (do not open index.html via file://):

```sh
python3 -m http.server 8080 --directory dist
# Open http://localhost:8080/
node --test tools/*.test.mjs
```

Tap a toy or use the direction pad to line up. Drag the glass to orbit and pinch to zoom. The diamond cycles viewpoints; undo resets the view. Use both curved arrows to rotate the claw. Keyboard: arrows/WASD, Q/E, Space. Open the shelf for the 64-entry index and individual counts. First captures return two coins, repeat captures one; refill is always free after running out. The site stores your balance, locale, sound, machine, admin parameters, custom AI plushies and catches on this device.

## Design and implementation

- Five machines with their own theme palette, name, machine signs, rooftop ornaments, sound feedback and six original toys each. No artwork is copied from the Korean reference. The reference demonstrated a five-machine picker, lever control, zoom/angle changes, and a persistent plush display. This project uses a visible aim marker, tap targeting, a no-paywall coin loop and artwork-derived plush geometry.
- Image generation produced the complete original character master in `source-art/`. `tools/prepare_art.py` turns that sheet into 30 transparent WebP portraits and signed-distance volume inputs. The WebGL cabinet now uses rounded multipart character models from `dist/plush.js`, with shared geometry per character. The original portraits remain in the collection and Canvas renderer. The original relief builder remains in `dist/volume.js`.
- WebGL 2 uses Three.js with lighting, normals, shadows, bevels, glass accents and textured toys. There is a perspective Canvas compatibility renderer with artwork sprites and reduced effects. It plays on the same 3D physics. Cannon-es uses compound colliders, contact impulses, three kinematic fingertip colliders during lift/carry, and a bounded physical constraint after a geometry-based grip. Toy softness is visual; capture is not a pure friction/soft-body simulation.
- Three.js and Cannon-es are vendored with upstream licenses. No remote fonts, scripts, analytics, runtime keys, or paid dependencies.

## 增长与留存层（v0.3）

全部在本地运行，不需要服务器，也不收集个人数据。遵守 PRD 的边界：不要求分享才能继续，分享不给金币，不做假排行。

- **幸运值（公开的保底）**：普通局每连续未中一次，下一爪抓力 +0.055，最多 5 格，满格时对准就稳。它只加强已在范围内、大致对准的抓取，不会扩大抓爪的够到范围。抓到后清零。同局挑战不使用幸运值，结果保持可复现。规则见 `rules.js` 的 `luckBonus`。
- **每日礼物**：每天点一次领 5 金币，连续登录每天多 1 枚，最多 10 枚。需要点按钮领取，不会自动发放。
- **闪光款**：普通局每只娃娃有 1/14 的概率以金色光泽 + 环绕闪光出现，瞄准时目标卡会标出。图鉴单独记录闪光数量。
- **主题套装**：集齐同一机台的 6 位住客奖励 10 金币，收藏柜里可以生成「全员合照」图片。
- **连抓**：连续抓中显示「连抓 ×N」，存档记录最高连抓。
- **抓中分享卡**：结果卡有「分享这只」，生成 1080×1350 的拍立得图片。支持系统分享面板时直接带图分享，否则下载。
- **新手引导**：首次游玩提示「点一只娃娃 → 按放下抓爪」，第一爪后不再显示。旧存档玩家不会看到。
- **可安装与链接预览**：`manifest.webmanifest`、图标、`sw.js` 离线缓存（network-first，发版即时生效），以及 Open Graph / Twitter 预览图 `og-image.png`。用 `python3 tools/make_share_assets.py` 重新生成图标和预览图。重新跑 `prepare_art.py` 之后，再跑一次 `python3 tools/clean_art_edges.py`，清掉裁切时带进来的邻格碎片。部署到正式域名后，建议把 `og:image` 改成绝对 URL，部分平台不认相对路径。

- **IP 住客扩展（40 只全图鉴）**：在原有 30 只住客基础上，每台机台新增 2 位原创 IP 住客（共 10 位：月光旅店「蜜袋鼯」「起源·小日」；苔森邮局「边牧」「绵羊」；云朵烘焙「汉宝」「牟宝」；潮汐灯塔「沙蟹」「远宝」；轨道小站「羽宝」「羽宝·啾」），保留 `0..29` 旧存档与分享链接完全兼容。每个主题套装扩展为 8 位全员合照，IP 角色在抓中卡和图鉴中展示专属人物小传与 `IP` 金标。可通过 `tools/portraits.html` + `python3 tools/add_art.py` 为新 3D 角色导出立绘与体积掩码。
- **黑金杂志风（Luxe Night）视觉系统**：墨黑底色配香槟金细线、衬线标题排版、胶片微噪点氛围光，并保留手机端单屏手柄式操控（左方向键 + 右大圆抓爪键）。

## v0.4 · 名著国风系列、AI 造娃工坊与运营管理后台

- **三国群英 & 水浒聚义系列（7 台娃娃机 · 56 只官方图鉴）**：新增 06 号机台「三国群英」（刘备、关羽、张飞、诸葛亮、赵云、曹操、周瑜、吕布，`40..47`）与 07 号机台「水浒聚义」（宋江、鲁智深、武松、林冲、李逵、吴用、扈三娘、燕青，`48..55`），配备专属飞檐牌楼灯笼机柜背板、Q 版毛绒古装/盔甲/兵器部件建模与角色判词小传。
- **可调抓率与运营管理后台（`dist/admin.html` + `dist/config.js`）**：将默认街机抓中率收敛至更有挑战与成就感的 **~32%**（对准前提下），并提供独立管理后台 `/admin.html`。支持实时调节三爪握持功率（`clawPower`）、抓取甜区半径（`sweetSpot`）、天车回程晃动脱落率（`carryShake`）、点按瞄准微偏（`tapJitter`）、稀有度重量惩罚（`rarityWeight`）、保底周期（`pityCycle`）、闪光款概率与代币经济参数；支持一键导出 `arcade-config.json` 放到 `dist/` 根目录覆盖全站默认参数。同局挑战（`?challenge=1`）固定使用 `TOURNAMENT_CONFIG` 保证公平复现。
- **AI 造娃工坊（`dist/ugc.js` + 首页「✦ 造娃工坊」）**：玩家输入一句话角色设定，即可生成结构化 **Plush DNA JSON**（体型、配色、脸型、国风/潮玩帽饰、服饰与手持道具），实时在 WebGL 渲染 3D 毛绒预览与立绘，并一键投入当前娃娃机真实物理抓取。支持在 `/admin.html` 配置任意 OpenAI 兼容大模型 API（Endpoint / Model / Key），未配置时自动降级到本地中英文语义解析器，零门槛可用。
- **多端发布与增长策略**：详见 `docs/04-GROWTH-ROADMAP.md`（四层纵深护城河、残局博弈、创作者机台网络、虚实闭环与三波亚文化冷启动）。

## v0.5 · 火车系列机台与物理防穿模/取物口光学传感器升级

- **08 · 午夜铁道（`EXPRESS` · 8 台机台 / 64 只官方图鉴）**：新增 8 只 Q 版毛绒火车与铁道角色（蒸汽小黑头、绿皮慢车、复兴号红龙、和谐号小白、樱花电车、东方快车、雪国破冰号、列车长喵，`56..63`），配星夜高架桥与复古列车背板。
- **物理防穿模与取物口光学传感器修复**：将机柜四面玻璃碰撞墙升级为全高并内缩 `0.09m` 防探出安全边距，补齐取物口亚克力护栏与落洞四壁实体碰撞体，提升毛绒球体接触刚度（保持零弹性不跳跃）；同时在 `tick()` 中加入实时取物口红外掉入检测，任何落入取物口的娃娃（含边缘滑落与推撞掉入）都会立即触发灯光、3D 烟花、音效与收获结果卡，杜绝落洞不结算问题。

## WeChat mini-game port

Keep `catalog.js`, `rules.js`, WebP assets and Cannon-es logic. `app.js` is the web UI adapter. Replace DOM, events, scheduler and audio with mini-game APIs, inject the `wx` storage adapter for `load/persist`, use a mini-game-compatible canvas/Three adapter, and split optional asset packs by theme. Web fallback, sharing, billing and local files should not be treated as native WeChat features. This repository is not a WeChat release.

## Artwork regeneration

Python 3 + Pillow, then `python3 tools/prepare_art.py source-art/plush-sprite-master.png`. No external generation API is required to reproduce the packaged WebP assets.

## 本地 v0.2 · 免费同局挑战

从当前机台点「发起同局挑战」，或在普通抓取成功卡上点「挑战这一关」，以刚抓到的角色为目标。主动发起会生成新布局。成功卡入口则复现普通机台的初始布局。点「复制挑战链接」后，在另一标签打开即可从第 1 爪开始。结果卡显示目标和已用爪数，可以复制原链接、重开或回大厅。

v1 链接只包含 `challenge=1`、机台 `m`、32 位无符号种子 `s` 和该机台的目标角色 `t`。布局按固定顺序生成，每个槽位的位置、比例和姿态固定。跨设备只保证初始配置一致，之后的物理轨迹和成绩可能不同。挑战不写普通存档，刷新会重新获得本局三爪。没有排行榜或兑奖凭证。

在项目根目录运行规则测试和本地预览：

```sh
node --test tools/*.test.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

预览运行时，在有 Playwright 和 Chrome 的环境执行 `node tools/challenge.browser.cjs` 重跑双标签验收。可用 `PLAYWRIGHT_MODULE` 指定既有 Playwright 安装路径。脚本使用临时浏览器配置和 Canvas 回退渲染。localhost 链接仅供本机使用，站点访问权限不会因分享发生变化。
