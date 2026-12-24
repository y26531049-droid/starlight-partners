# 星光合伙铺 · Starlight Partners（3D 版）

> 双人实时合作经营游戏：一起种田、一起掌勺、一起把小食堂开成小镇的深夜星光。
> **three.js r160 · WebGL 真 3D**（第三人称跟随镜头、ACES 色调映射、PCFSoft 阴影、程序化贴图与材质、雨天/晚风粒子）+ WebAudio + WebRTC/Supabase，**手机触屏优先**，打开就能玩。

- **在线直接玩**：<https://4kufaw3t60rmr.doubao.link/app/app_17mmagnsnht>（已发布目录 `3d/`；在线 390×844 手机视口实测 6/6 通过，见 `tests/live-check.mjs`）
- **GitHub 仓库**：<https://github.com/y26531049-droid/starlight-partners>
- **主视觉（LibTV 画布）**：<https://www.libtv.com/canvas?projectId=a901ae790b0a4b4fac48bf0db34a6762&spaceId=22563508&directiveId=dce65fed-e212-4b91-bf30-d88279268665>

> **版本说明**：v1（Canvas 2D 手绘版）因「不是 3D、画质低」被否，现已整体重写为 three.js 3D 版并上线。仓库根 `index.html` 保留为 v1 2D 源码与 UI 模板（`3d/make-html.mjs` 从它生成 `3d/index.html`，复用同一套 DOM id / 样式 / 按钮），**当前线上与建议游玩的是 `3d/`**。
>
> 实机截图在本地 `artifacts3d/`（3D 版：`01-mobile-menu.png` 手机主菜单、`02-mobile-gameplay.png` 手机营业·农场、`05-host-playing.png` / `06-guest-playing.png` 双人联机两端、`07-host-day2.png` 第 2 天、`08/09-desktop-*.png` 桌面端、`10-live-mobile.png` 在线链接实测、`smoke-*.png` 冒烟）。仓库经 GitHub 文本接口推送，二进制（`assets/cover.jpg`、`vendor/three.p*.js`、`artifacts3d/*.png`）不入库，见第六节说明。

---

## 一、怎么和对象一起玩（3 分钟上手）

| 场景 | 怎么做 |
|---|---|
| **先自己熟悉** | 打开链接 → 输入称呼 → 「先单人练习（完整经营循环）」。单人也能玩完整循环并本地存档续玩。 |
| **两个人、同一 Wi-Fi（最稳最快）** | 电脑上在项目根执行 `node server.mjs`（默认直接服务 `3d/` 3D 版），控制台会打印 `同一 Wi-Fi 手机：http://<局域网IP>:8787`，两台手机打开该地址 → 一人点「创建双人房间」把邀请码发给对象 → 对象点「加入搭档房间」→ 粘贴 → 生成回应码发回 → 房主粘贴回应码点「完成连接」→ 双方点「开始营业」。 |
| **两个人、不在一起** | ① 用在线链接，点「创建双人房间」→ 在「手动直连（免服务器）」面板复制邀请码，经微信/QQ 发给对象；对象点「加入搭档房间」→ 选「用邀请码手动直连」→ 粘贴邀请码 → 点「生成回应码」发回；房主粘贴回应码 → 「完成连接」。走的是国内 STUN（`stun.miwifi.com:3478` / `stun.chat.bilibili.com:3478`），**不依赖任何境外信令服务**。② 若双方 NAT 都较严直连失败，或想要更省事的「6 位房间码」：按[第五节](#五接入-supabase-与-火山引擎可选约-5-分钟)填上 Supabase 配置，`node scripts/build3d.mjs` 后再 `lark-cli apps +deploy --dir ./dist3d --app-id app_17mmagnsnht`，即自动切换为「6 位房间码 + Supabase Realtime Broadcast」。 |

> 房主是权威端（负责顾客、库存、金币结算并广播快照），搭档端输入即时上行，所以两人看到的是同一个 3D 世界、同一批顾客。

### 手机操作

- **左下虚拟摇杆**：移动；**直接点 3D 地面**也会自动走过去（射线拾取到地面，带白色落点圈）。
- **右下情境按钮**：靠近目标才会亮起并显示当前能做的事——「播种 / 浇水 / 收获 / 烹饪 / 取菜 / 上架 / 接待：胡萝卜浓汤 / 清理污渍 / 赶走偷菜浣熊 / 交给搭档」，不用记任何快捷键；地面金圈标出当前最近可交互目标。
- **右侧四个圆按钮**：📖 食谱（选要做的菜）、🌱 种子（胡萝卜/莓果，3D 作物随生长阶段变化）、🧺 储藏（共享仓库）、💛 鼓励（给搭档加速，头顶冒 💛）。
- **顶部 HUD**：天数/倒计时/金币/好评/今日目标 + 订单卡；**右上 ? 帮助、🔊 静音**。
- 电脑键鼠：`WASD/方向键` 移动，`E` 交互，`Q` 食谱，`B` 储藏，`H` 鼓励，`Esc` 关弹窗，鼠标点地移动。

---

## 二、玩法说明

### 核心循环（一天 = 150 秒营业 + 打烊结算）

```
备货（农田/采集点） → 烹饪（灶台） → 成品上架 → 柜台接待（订单/耐心/连单） → 打烊结算拿金币 → 买永久升级 → 下一天
```

### 系统清单

| 系统 | 内容 |
|---|---|
| **农田（6 块）** | 胡萝卜（13 秒成熟、收获 ×2，需浇水）、莓果（18 秒、×2）。播种 → 浇水 → 成熟 → 收获；田里是 3D 作物模型（胡萝卜/莓果丛随生长放大、成熟摇晃），喷灌升级后自动浇水。 |
| **采集点（4 个）** | 莓果丛（莓果 ×2 / 22 秒冷却）、蘑菇木桩（蘑菇 ×1 / 25 秒）、鸡舍（鸡蛋 ×1 / 24 秒，木屋+小鸡）、小池塘（鲜鱼 ×1 / 20 秒，水面+睡莲+跃鱼）——星露谷式「每天转一圈」节奏。 |
| **共享储藏 & 货架** | 两人共用一个储藏（开局带基础食材）；成品菜要先从灶台**上架**到货架（3 层木架，菜品 3D 小模型按库存实时增减），才能接待对应菜品的顾客。 |
| **厨房** | 4 道食谱：胡萝卜浓汤（🥕×2，5 秒，18🪙）、田园莓果沙拉（🥕+🫐，4.5 秒，23🪙）、星光莓果派（🫐×2+🥚，7 秒，39🪙）、鲜鱼山野炖菜（🐟+🥕+🍄，8 秒，48🪙）。后两道需要打烊后买「甜点食谱 / 山野食谱」解锁。**两人同时站在灶台旁会更快出锅**（灶台有汤锅/锅盖/蒸汽/火光）。 |
| **柜台接待** | 顾客排队（最多 4 位，前端最多显示 3 单），每单 48 秒耐心条；端出对的菜即结算。顾客是有走路动画的 3D 小人，头顶气泡显示所点菜品+耐心条。等不及走了扣 1 点好评并计入「流失」。污渍会让等待中的顾客耐心掉得更快（×1.25 消耗）。 |
| **双人连单小费** | 两位合伙人**交替**接待（10 秒窗口内）累积连单：1 连 +3🪙、2 连 +6🪙……最高 5 连 +15🪙；「默契搭档」升级把窗口延长 4 秒。这是鼓励两人分工——一个备菜一个接待——的核心合作奖励。 |
| **搭档互动** | 靠近搭档可按「交给搭档」直接把手里做好的菜递过去；「💛 鼓励」给搭档 6 秒加速。 |
| **天气（每天随机）** | 晴朗；绵绵细雨（农田自动浇水、顾客略少；3D 场景下雨丝 + 地面变暗）；闷热午后（耐心 −15%，全局暖色滤光）；星光晚风（连单小费每级 +2🪙；黄昏色调 + 萤火粒子）。 |
| **随机事件（营业过半触发）** | 晚餐高峰（出餐间隔 ×0.55，持续 38 秒）；浣熊来袭（3D 浣熊出现在农场，26 秒内赶走，成功 +8🪙 和莓果 ×2，失败偷走一块成熟作物）；美食评论家到店（下单后耐心 +35%，接待后**双倍收入**、好评 +0.7）；忙碌的小插曲（出现 3 处污渍，清理每处 +2🪙，地面有扫帚提示）。 |
| **信誉 & 目标** | 好评 5 分制（接待 +0.12，评论家 +0.7，流失 −1）。每日目标接待数 = 6 + 天数（上限 16）。打烊结算：达标 +15🪙、未达标 +5🪙；星级 = 接待达标 + 流失 ≤1 + 收入 ≥ 目标×22。 |
| **打烊升级（花金币永久生效）** | 喷灌系统 70（自动浇水 + 生长快 15%）、猛火灶台 70（烹饪快 25%）、舒适等位区 55（新顾客耐心 +25%）、精致摆盘 90（售价 +15%）、默契搭档 65（连单窗口 +4 秒且靠近搭档移动更快）、甜点食谱 80（解锁莓果派）、山野食谱 110（解锁鲜鱼山野炖菜）、丰收补给箱 40（可重复：胡萝卜×4、莓果×4、鸡蛋×2、鲜鱼×2）。每次打烊按天数轮换给 **3 个候选**（排除已拥有的永久升级，补给箱可重复），买不起置灰并显示差额。 |
| **开局与存档** | 初始金币 35、储藏胡萝卜×4、莓果×2、蘑菇×1、货架已有 1 份浓汤。单人模式每天打烊自动存 `localStorage`，主菜单「继续上次」可续玩。 |
| **声音** | WebAudio 实时合成点击、收获、出锅、上架、金币、打烊等音效，可一键静音；无任何外部音频文件。 |

### 经济与节奏（三天机器人回归实测）

`tests/solo-sim.mjs` 用「理想分工」机器人跑完 3 天：第 1 天接待 14 位、收入 282🪙；第 2 天 12–14 位、约 270🪙；第 3 天 15 位、约 400🪙。正常配合下每天可稳定超出目标并买下 1–2 个升级，不会卡关也不会无聊。

---

## 三、3D 画面是怎么做的（回应「这不是 3D / 画质低」）

| 项 | 做法 |
|---|---|
| **引擎** | three.js r160（`3d/vendor/three.p1.js` + `three.p2.js`，fetch 拼接成 Blob 模块加载；失败时回退 npm 国内镜像 `registry.npmmirror.com`，**不依赖任何境外 CDN**）。 |
| **渲染管线** | `WebGLRenderer{antialias, ACESFilmicToneMapping, outputColorSpace: SRGB, shadowMap: PCFSoft}`；移动端自动降级（`IS_LOW`：pixelRatio ≤1.5、阴影贴图 1024、关抗锯齿）；`#vignette` 暗角 + 雾气 + 天空穹顶渐变。 |
| **光照** | HemisphereLight（天光/地反）+ 带阴影的 DirectionalLight 太阳（±17 正交阴影覆盖全场）+ 补光；灶台火焰点光、柜台/货架/灯柱暖光、串灯；随剩余时间推进黄昏色调，雨天/星光变体切换。 |
| **材质与贴图** | 全部 `CanvasTexture` 程序化生成：棋盘格瓷砖地、木地板、灰绿墙裙+奶油墙面+腰线、草地、土壤沟纹、木纹、红地毯菱形花纹、条纹雨棚、黑板今日菜单、招牌、发光 sprite、Z 渐变天空；`MeshStandardMaterial` 统一粗糙度/金属度。 |
| **场景** | 完整小店（地板/地毯/三面墙/窗+花箱/半开门/南侧矮墙/置物吧台 12 个罐子/黑板菜单/挂钟/招牌/雨棚/门垫/盆栽/木桶/串灯）+ 三工作台（星光厨房、成品货架、接待柜台）+ 户外（石板路、农田围栏+木牌、6 块田、莓果丛、蘑菇木桩、鸡舍+小鸡、池塘+睡莲+跃鱼、松树、花丛、灯柱）。 |
| **角色与动画** | 3D 小人（裤腿/鞋/躯干/围裙/手臂/头/头发/眼睛/腮红 + 厨师帽/草帽/鸭舌帽），程序化走路摆臂与起伏；p1 珊瑚色厨师帽、p2 青色草帽，头顶名字牌；顾客按 id 生成/离场、点单气泡 canvas sprite（emoji+耐心条+秒数+评论家🌟）；菜品 3D 小模型；浣熊低模（灰身/黑眼罩/环纹尾）。 |
| **镜头与操作** | 第三人称俯视跟随（`phi=0.9`，yaw 0.16），竖屏自动拉远保证横向可见范围；菜单时缓慢摆镜；点地射线拾取到 y=0 平面转为逻辑坐标并显示落点圈。 |
| **逻辑复用** | 3D 版不改玩法逻辑：`3d/src/logic_core.js` 从 v1 抽取全部状态/规则/联机/测试 API（同一套 DOM id 与按钮），`make-html.mjs` 由根 `index.html` 生成 `3d/index.html`；`build.mjs` 拼装 `logic_core + vis_world + vis_actors + main3d → 3d/game.js`。主循环用固定步长 1/30（`rawDt` ≤0.6），低帧设备上模拟时间不变慢。 |

---

## 四、四种工具实际使用情况（如实说明）

| 工具 | 实际用到了什么 | 状态 |
|---|---|---|
| **GitHub** | GitHub MCP 创建公开仓库 `y26531049-droid/starlight-partners`，用 MCP `push_files` 推送源码/文档/脚本/测试。3D 版推送 `3d/` 文本源码（`build.mjs`、`make-html.mjs`、`src/*.js`）与更新后的 README/DESIGN/`server.mjs`/`scripts/build3d.mjs`；二进制（主视觉、three 分片、截图）不入库，本地 `node 3d/make-html.mjs . && node 3d/build.mjs` 即可从仓库重建 `3d/index.html` 与 `3d/game.js`（three 分片见第六节重新获取方式）。 | ✅ 仓库可访问 |
| **LibTV** | 画布项目「星光合伙铺」，**Seedream 5.5**（`doubao-seedream-5-5`，2K、16:9）生成主视觉（黄昏木屋餐厅+两位合伙人+农田/鸡舍/池塘，无文字），原图 2816×1584 压缩为 `assets/cover.jpg`（1440×810，274KB）用于菜单页；画布链接见文首。 | ✅ 已生成并接入 |
| **Supabase** | `supabase/schema.sql`（`rooms` / `game_saves` 表、RLS、索引、清理注释）、`scripts/build3d.mjs`（向 `dist3d/game.js` 注入 `SUPABASE_URL` + anon/publishable key，拒绝 secret key）、前端适配层（6 位房间码登记 `rooms` + Realtime Broadcast 频道 `starlight:<code>` 同步快照 + 成绩存档 + 调用 `daily-ai`）。 | ⚠️ **未实际部署**：运行环境无 Supabase MCP 工具、无 `SUPABASE_*` 凭据 → 未创建真实项目；当前线上走已实测的 WebRTC 直连（降级方案）。按第五节填入钥匙即可启用 6 位房间码。 |
| **火山引擎（方舟 / 豆包模型）** | `supabase/functions/daily-ai/index.ts`：每天开店调用火山方舟 `/chat/completions` 生成一句「小镇电台」经营点评（4.5 秒超时，失败回退 4 条本地文案，不阻塞游戏）。 | ⚠️ **未实际部署/调用**：环境无 `ARK_API_KEY` 且未部署 Edge Function；游戏内文案均有本地版本，AI 电台是可选增强。 |

---

## 五、接入 Supabase 与火山引擎（可选，约 5 分钟）

1. 新建 Supabase 项目 → **SQL Editor** → 粘贴执行 `supabase/schema.sql`。
2. 安装 Supabase CLI 并登录：`supabase login` → `supabase link --project-ref <你的 project-ref>`。
3. 设置密钥并部署 Edge Function：
   ```powershell
   supabase secrets set ARK_API_KEY=你的火山方舟APIKey ARK_MODEL=你的推理接入点ID或模型ID ARK_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
   supabase functions deploy daily-ai
   ```
   （`ARK_API_KEY` 在火山引擎控制台 → 火山方舟 → API Key 管理申请；`ARK_MODEL` 可填 `ep-xxxx` 推理接入点 ID 或模型 ID，默认 `doubao-seed-1-6-flash-250615`；不填 `ARK_API_KEY` 时函数返回 `fallback: true` 本地文案。）
4. 如需防刷库：Dashboard → Authentication 开启 Anonymous Sign-Ins，并把 `schema.sql` 的 insert 策略改为 `auth.uid() is not null`；定时清理：开启 `pg_cron` 后取消 `schema.sql` 末尾注释执行。
5. 云端构建并发布 3D 版：
   ```powershell
   cd starlight-partners
   $env:SUPABASE_URL='https://<project-ref>.supabase.co'
   $env:SUPABASE_ANON_KEY='<anon 或 sb_publishable_... key>'   # 严禁填 service_role / sb_secret_*
   node scripts/build3d.mjs      # 生成 dist3d/（已注入云端配置）
   node tests/serve.mjs dist3d 8787   # 可选：本机预览 dist3d（http://127.0.0.1:8787）
   lark-cli apps +deploy --dir ./dist3d --app-id app_17mmagnsnht
   ```
   > 不设置这两个变量时，`node server.mjs` 直接服务 `3d/`，即 **WebRTC 免服务器模式**，功能完整。`dist3d/` 在 `.gitignore` 中不入库。

### 环境变量清单（见 `.env.example`）

| 变量 | 使用位置 | 是否必需 | 说明 |
|---|---|---|---|
| `SUPABASE_URL` | `scripts/build3d.mjs` / `scripts/build.mjs` | 可选 | 填入后 `HAS_CLOUD=true`，出现「6 位房间码」联机 |
| `SUPABASE_ANON_KEY` / `SUPABASE_PUBLISHABLE_KEY` | 同上 | 可选 | 只能放公开 anon/publishable key；检测到 secret 会拒绝构建 |
| `ARK_API_KEY` | Supabase Edge Function Secrets | 可选 | 火山方舟 API Key；不填时 `daily-ai` 走本地文案 |
| `ARK_MODEL` | Edge Function Secrets | 可选 | 默认 `doubao-seed-1-6-flash-250615` |
| `ARK_BASE_URL` | Edge Function Secrets | 可选 | 默认 `https://ark.cn-beijing.volces.com/api/v3` |
| `SUPABASE_PROJECT_REF` / `SUPABASE_ACCESS_TOKEN` | Supabase CLI | 可选 | 仅部署 Edge Function 时用 |
| `PORT` | `server.mjs` | 可选 | 默认 `8787` |

---

## 六、本地运行、构建与测试

```powershell
# 1) 直接跑 3D 版（默认服务 3d/；手机同一 Wi-Fi 打开控制台打印的局域网地址）
node server.mjs                 # http://127.0.0.1:8787 与 http://<局域网IP>:8787

# 2) 改 3D 源码后重新拼装
node 3d/make-html.mjs .         # 由根 index.html 生成 3d/index.html（仓库里已含生成好的 3d/index.html 时也可跳过）
node 3d/build.mjs               # src/{logic_core,vis_world,vis_actors,main3d}.js → 3d/game.js（并做 node --check）

# 3) three.js 分片（仓库不含，首次需准备一次）：从 npm 国内镜像取 three@0.160.0 的 build/three.module.min.js，
#    运行 node tests/split-three.mjs . 生成 3d/vendor/three.p1.js / three.p2.js（各约 335KB）

# 4) 自动化验收（Node ≥ 20 + 本机 Edge；依赖已装在 tests/node_modules）
cd tests
node e2e3d.mjs                  # 3D 端到端 33 项（自动起 tests/serve.mjs ./3d 8787）：单人全流程 + WebRTC 双人直连 + 打烊升级 + 刷新续档 + 第 2 天 + 桌面截图
node smoke3d.mjs                # 冒烟：菜单/营业/农田/柜台 4 张截图 + renderer.info + 控制台错误
node live-check.mjs <在线链接>   # 线上链接手机视口 6 项：HTTP 200 / 主菜单 / 封面 1440px / three.js 3D 已建立 / 进入营业摇杆可见 / 无游戏报错
node solo-sim.mjs               # 3 天机器人经营回归（经济/升级/重置，v1 逻辑，3D 版逻辑未改）
```

**本次实测结果（3D 版）**

- `tests/e2e3d.mjs`：**33/33 passed**。覆盖手机触摸上下文主菜单 → 单人全循环（摇杆/键盘/播种浇水成熟收获/采莓/烹饪取菜上架/接待结算/连单小费/清污/赶浣熊/打烊选升级/次日重置/刷新续档）→ 双开浏览器 WebRTC 手动握手（邀请码/回应码）→ 双人同步营业（移动、种植、接待结算归属、鼓励加速、同步打烊、同步第 2 天）→ 桌面 1440×900 截图；`window.__starlight` 报告 `is3d:true`、每帧 175+ draw calls / 约 2 万三角形，**无 console error**。结果 `artifacts3d/e2e-results.json`，截图 `artifacts3d/01~09-*.png`。
- `tests/smoke3d.mjs`：WebGL 渲染正常（`scene:"game"`，errors 0），截图 `artifacts3d/smoke-*.png`。
- `tests/live-check.mjs`：线上链接 `https://4kufaw3t60rmr.doubao.link/app/app_17mmagnsnht` **6/6 passed**（含「在线页面为 three.js 3D 渲染（WebGL 场景已建立）」`calls 175, tris 19860`），截图 `artifacts3d/10-live-mobile.png`。宿主平台注入的评论/统计脚本产生的 401 与 `unload` 权限提示属平台噪声，已在脚本中过滤不计入游戏错误。
- `tests/solo-sim.mjs`：3 天理想分工回归全过（金币 35 → 334 → 547 → 867 量级，每天接待 12–15 位，均超当日目标 7/8/9）。

> `e2e3d` 默认访问 `http://127.0.0.1:8787/`，无服务会自动拉起 `tests/serve.mjs ./3d 8787`；Edge 路径默认 `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`，headless 需 `--enable-unsafe-swiftshader --ignore-gpu-blocklist` 才能软件 WebGL（脚本已带）。不同机器请改 `tests/*.mjs` 顶部路径。

---

## 七、目录结构

```
starlight-partners/
├── 3d/                               # ★ 当前线上版本（three.js 3D）
│   ├── index.html                    # 由根 index.html 生成（同 UI/DOM id，换 <script type="module" src="./game.js"> + 暗角/载入提示）
│   ├── game.js                       # build.mjs 拼装产物：logic_core + vis_world + vis_actors + main3d（约 103KB，仓库不含，可重建）
│   ├── src/logic_core.js             # 玩法逻辑核心（状态/规则/联机/Supabase 适配/测试 API，自 v1 原样抽取）
│   ├── src/vis_world.js              # 场景：渲染器/光照/材质库/静态小店/工作台/户外农场与采集点
│   ├── src/vis_actors.js             # 角色/顾客/菜品模型/动画/粒子/天气/镜头跟随
│   ├── src/main3d.js                 # 主循环/输入（键盘+触屏+点地射线）/绑定/启动
│   ├── vendor/three.p1.js, p2.js     # three.js r160 模块分两片（各 ~335KB，CDN 对大文件 403 → 分片 fetch 后 Blob import；仓库不含，tests/split-three.mjs 重建）
│   ├── build.mjs / make-html.mjs     # 源码拼装 / 生成 3d/index.html
│   └── assets/cover.jpg              # LibTV Seedream 5.5 主视觉（1440×810）
├── index.html                        # v1 2D 版（保留为 legacy + UI 模板）
├── server.mjs                        # 局域网/本机预览服务器（0.0.0.0；默认服务 3d/，/healthz）
├── scripts/build3d.mjs               # 3D 版云端构建：3d/ → dist3d/ 注入 SUPABASE_URL / ANON_KEY（拒绝 secret）
├── scripts/build.mjs                 # v1 2D 版云端构建（保留）
├── supabase/
│   ├── schema.sql                    # rooms / game_saves 表 + RLS + 索引 + 清理任务注释
│   └── functions/daily-ai/index.ts   # 火山方舟「小镇电台」Edge Function（Deno，超时+回退）
├── tests/                            # e2e3d / smoke3d / live-check / solo-sim / serve / 生成器脚本
├── artifacts3d/                      # 3D 版验收截图与结果 JSON（本地交付包）
├── artifacts/                        # v1 2D 版截图（legacy）
├── vendor-cache/three.module.min.js  # three 原始整包（未拆分，构建分片用，本地）
├── .env.example  .gitignore  package.json
└── README.md  DESIGN.md
```

---

## 八、3 小时内实际完成与取舍

**已完成（均为可运行、有实测证据）**

- **真 3D 重写**：three.js WebGL 场景（渲染管线/光照阴影/程序化贴图材质/完整小店+户外农场/角色与顾客 3D 模型与程序化动画/粒子天气/第三人称跟随镜头），复用全部玩法逻辑与 UI，手机竖屏 + 桌面键鼠均可玩。
- 完整可玩循环：6 块农田、4 个采集点、共享储藏、4 道食谱（2 道解锁）、双人同站烹饪加速、3D 货架、排队接待（耐心/评论家/流失）、污渍、浣熊、4 种天气、4 种随机事件、交替接待连单小费、递菜与鼓励、打烊星级结算 + 8 种升级、本地存档续玩、WebAudio 音效、单人练习。
- 双人实时联机：免服务器 WebRTC 直连（国内 STUN + 手动邀请码/回应码），房主权威模拟 + 快照广播；可选 Supabase 6 位房间码通道已写进同一份代码，`scripts/build3d.mjs` 一键注入。
- 手机触屏优先 UI：安全区适配、主视觉菜单、虚拟摇杆+情境按钮+中文标签、点地移动、桌面兼容。
- 实测：e2e3d 33/33、smoke3d 0 错误、solo-sim 3 天、线上链接手机视口 6/6；在线链接已发布（发布目录 `3d/`，release `7722868517184474340`）；GitHub 仓库已推送 3D 源码。

**取舍与限制（诚实说明）**

1. **画质定位**：3D 画面为「明亮卡通写实风」的程序化建模与程序化贴图（对标《一起开超市》的亮色超市观感与清晰度），**没有外部 PBR 贴图 / glTF 模型 / 骨骼动画资源**——全部代码生成，换来的是包体小（发布 zip 约 0.53MB）、国内加载快、零版权依赖；与《一起开超市》的 Unity 级写实资产仍有差距。
2. **托管平台大文件 403**：发布后实测单文件 three.js（670KB）在托管 CDN 返回 403，已拆为两个 335KB 分片 + fetch 拼接 Blob import 解决（线上 0 报错），并保留 npm 国内镜像回退。
3. **Supabase 与火山引擎未真实部署**：环境无 Supabase MCP 工具与相关凭据，未伪造调用；交付了可直接执行的 SQL、Edge Function、`build3d.mjs`、环境变量清单与步骤。当前线上跑的是已实测的 WebRTC 免服务器联机 + 本地文案。
4. **异地直连网络前提**：WebRTC 走国内 STUN、无 TURN 中继，同一 Wi-Fi 最稳；双方均在严格运营商 NAT 后可能连不上 → 临时切热点同网，或启用 Supabase 房间码（走 Realtime 广播不受 NAT 限制）。
5. **手动握手码较长**（数百字符）：未做二维码/短码压缩，靠聊天软件复制粘贴一次。
6. **音乐**：只有 WebAudio 合成音效，没有背景音乐（避免噪声与版权问题）。
7. **未做/顺延**：自由视角旋转/缩放、店内可摆放的装饰升级可视化、更多店铺皮肤与季节内容、排行榜/成就、Android 打包、语音。
8. **测试覆盖**：3D 渲染 + WebRTC 联机 + 单人全流程 + 线上链接为自动化实测；Supabase 通道与 `daily-ai` 因无凭据仅做代码级/构建级校验，未经真实云端调用验证。
