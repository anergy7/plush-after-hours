# 工程交接｜模块、接口和验收

## 源码
- `dist/index.html`、`style.css`、`app.js`：页面、输入、界面状态、音效、收藏卡、分享。
- `dist/machine.js`：Three.js 机台、摄影机、Cannon-es 碰撞/堆叠、抓爪动作与状态机。抓取采用几何评分及有界物理约束，不是纯摩擦或软体模拟。
- `dist/volume.js`、`shapes.js`、`art/`：透明玩偶图及膨胀网格；`software.js` 是无 WebGL 的透视 Canvas 兼容渲染，仍由同一 3D 物理状态驱动。
- `dist/catalog.js`、`rules.js`、`storage.js`：主题/角色定义、抓取和奖励规则、版本化本地存档。
- `dist/vendor/`：已锁定的 Three.js 0.179.1、Cannon-es 0.20.0 与许可证。
- `source-art/plush-sprite-master.png`、`tools/prepare_art.py`：可重建 30 张 WebP 和轮廓数据；Python 运行资源生成需要 Pillow。
- `tools/rules.test.mjs`：现有 5 项基线测试。站点静态部署目录为 `dist/`。

## P0 实现建议
1. 新建独立 `challenge.js` 做链接编解码、校验、种子初始化和回合预算，可供微信端复用。挑战参数没有安全凭证意义。
2. 让机台初始化接受有边界的布局种子；固定 PRNG、资产顺序、回合初始位置和姿态。把一致性承诺限定为初始配置：帧时间和物理求解可能造成轨迹差异。
3. 在界面适配层加挑战进入页和结果卡。挑战结束恰好计一次；暂停或双击不重复扣次数；三爪耗尽停止抓取。普通余额和存档不被试局改写。
4. 记录最少事件：challenge_open、challenge_start、catch、challenge_finish、share_intent。首版可以只核对本地测试事件，不加隐形追踪；分享按钮点击不等同于真实转发成功。
5. 可选后端留到品牌试点：服务端 opaque 券码、活动库存原子扣减、重复请求幂等、核销回调、过期、最少化保存和只读核销报表。不能用浏览器存档或截图作为兑奖依据。

## 上线前检查
- Node 测试基线，增测挑战参数边界、同种子同布局、3 爪额度、挑战与日常状态隔离、旧存档回归。
- 桌面双标签起挑战；390px 竖屏下按键、抓取、切换主题和语言；验证手机回退、重新进入及销毁相机后无输入卡住。
- iPhone Safari 与 Android Chrome 真机分别核对 WebGL/Canvas、音频首触激活、帧率及电量发热；如果未测试请明确写未测。
- 后续再内测，不在无授权的情况下改生产权限、接收真实支付、联系商家或发布真实品牌素材。

## 微信迁移
保留纯逻辑和原始资源。替换 DOM、Pointer Events、RAF/生命周期、Web Audio、本地存储、分享和图像导出；在微信渲染适配层验证 Three.js、Canvas、纹理能力及资源包拆分。找活动/支付时按届时官方平台要求检查。游戏网页版不是已上线的微信小游戏。

