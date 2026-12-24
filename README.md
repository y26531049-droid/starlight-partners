# 星光合伙铺 · Starlight Partners

> 双人实时合作经营游戏：一起种田、一起掌勺、一起把小食堂开成小镇的深夜星光。
> 单文件 HTML5 游戏（Canvas 2D + WebAudio + WebRTC），**手机触屏优先**，打开就能玩。

- **在线直接玩**：<https://4kufaw3t60rmr.doubao.link/app/app_17mmagnsnht>（已在 390×844 手机视口实测可进入营业，见 `tests/live-check.mjs`）
- **GitHub 仓库**：<https://github.com/y26531049-droid/starlight-partners>
- **主视觉（LibTV 画布）**：<https://www.libtv.com/canvas?projectId=a901ae790b0a4b4fac48bf0db34a6762&spaceId=22563508&directiveId=dce65fed-e212-4b91-bf30-d88279268665>

> 实机截图（`artifacts/01-mobile-menu.png` 手机主菜单、`02-mobile-gameplay.png` 手机营业、`03-mobile-summary.png` 打烊升级、`05-host-playing.png` 双人联机房主视角、`06-guest-playing.png` 搭档视角、`09-desktop-game.png` 桌面端、`10-live-mobile.png` 在线链接实测，共 10 张）与两份结果 JSON 都在本地交付包的 `artifacts/` 目录中，在线版本可直接体验。
>
> 仓库说明：代码经 GitHub 文本接口（`push_files`）推送，**二进制文件（`assets/cover.jpg` 与 `artifacts/*.png`）不在仓库内**。从仓库克隆后：`index.html` 在找不到 `assets/cover.jpg` 时会自动回退加载已发布版本的同名主视觉（`onerror`），其余图形全部由 Canvas 程序化绘制，不影响任何玩法；本地交付包与在线版本包含完整的 `assets/cover.jpg`。

---

## 一、怎么和对象一起玩（3 分钟上手）

| 场景 | 怎么做 |
|---|---|
| **先自己熟悉** | 打开链接 → 输入称呼 → 「先单人练习（完整经营循环）」。单人也能玩完整循环并本地存档续玩。 |
| **两个人、同一 Wi-Fi（最稳最快）** | 电脑上 `node server.mjs`（或 `npm start`），控制台会打印 `同一 Wi-Fi 手机：http://<局域网IP>:8787`，两台手机打开该地址 → 一人点「创建双人房间」把邀请码发给对象 → 对象点「加入搭档房间」→ 粘贴 → 生成回应码发回 → 房主粘贴回应码点「完成连接」→ 双方点「开始营业」。 |
| **两个人、不在一起** | ① 用在线链接，点「创建双人房间」→ 在「手动直连（免服务器）」面板复制邀请码，经微信/QQ 发给对象；对象点「加入搭档房间」→ 选「用邀请码手动直连」→ 粘贴邀请码 → 点「生成回应码」发回；房主粘贴回应码 → 「完成连接」。走的是国内 STUN（`stun.miwifi.com` / `stun.chat.bilibili.com`），**不依赖任何境外信令服务**。② 若双方网络 NAT 都较严导致直连失败，或想要更省事的「6 位房间码」体验：按[第四节](#四接入-supabase-与-火山引擎可选5-分钟)花约 5 分钟填上 Supabase 配置再重新发布，即自动切换为「6 位房间码 + Supabase Realtime Broadcast」。 |

> 说明：初版手动握手码是完整 SDP + ICE 候选，字符较多（~600–700 字符），通过聊天软件复制粘贴一次即可。房主是权威端（负责顾客、库存、金币结算并广播快照），搭档端输入即时上行，所以两人看到的是同一个世界。

### 手机操作

- **左下虚拟摇杆**：移动；也支持直接点地面自动走过去。
- **右下情境按钮**：靠近目标才会亮起并显示当前能做的事——「播种 / 浇水 / 收获 / 烹饪 / 取菜 / 上架 / 接待：胡萝卜浓汤 / 清理污渍 / 赶走偷菜浣熊 / 交给搭档」，不用记任何快捷键。
- **右侧四个圆按钮**：🍳 食谱（选要做的菜）、🌱 种子（切换胡萝卜/莓果）、🧺 储藏（共享仓库）、💛 鼓励（给搭档加速）。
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
| **农田（6 块）** | 胡萝卜（13 秒成熟、收获 ×2，需浇水）、莓果（18 秒、×2）。播种 → 浇水 → 成熟 → 收获；喷灌升级后自动浇水。 |
| **采集点（4 个）** | 莓果丛（莓果 ×2 / 22 秒冷却）、蘑菇木桩（蘑菇 ×1 / 25 秒）、鸡舍（鸡蛋 ×1 / 24 秒）、小池塘（鲜鱼 ×1 / 20 秒）——对应星露谷式的「每天转一圈」节奏。 |
| **共享储藏 & 货架** | 两人共用一个储藏（开局带基础食材）；成品菜要先从灶台**上架**到货架，才能接待对应菜品的顾客。 |
| **厨房** | 4 道食谱：胡萝卜浓汤（🥕×2，5 秒，18🪙）、田园莓果沙拉（🥕+🫐，4.5 秒，23🪙）、星光莓果派（🫐×2+🥚，7 秒，39🪙）、鲜鱼山野炖菜（🐟+🥕+🍄，8 秒，48🪙）。后两道需要打烊后买「甜点食谱 / 山野食谱」解锁。**两人同时站在灶台旁会更快出锅**，且可同时处理不同份数。 |
| **柜台接待** | 顾客排队（最多 4 位，前端最多显示 3 单），每单有 48 秒耐心条；端出对的菜即结算。顾客等不及走了会扣 1 点好评并计入「流失」。污渍会让等待中的顾客耐心掉得更快（×1.25 消耗）。 |
| **双人连单小费** | 两位合伙人**交替**接待（10 秒窗口内）会累积连单：1 连 +3🪙、2 连 +6🪙……最高 5 连 +15🪙；「默契搭档」升级把窗口延长 4 秒。这是鼓励两人分工—一个备菜一个接待—的核心合作奖励。 |
| **搭档互动** | 靠近搭档可按「交给搭档」直接把手里做好的菜递过去；「💛 鼓励」给搭档 6 秒加速。 |
| **天气（每天随机）** | 晴朗（无修正）；绵绵细雨（农田自动浇水，顾客略少）；闷热午后（耐心 −15%）；星光晚风（连单小费每级 +2🪙）。 |
| **随机事件（营业过半触发）** | 晚餐高峰（出餐间隔 ×0.55，持续 38 秒）；浣熊来袭（去右侧农场在 26 秒内赶走，成功 +8🪙 和莓果 ×2，失败偷走一块成熟作物）；美食评论家到店（下单后耐心 +35%，接待后**双倍收入**、好评 +0.7）；忙碌的小插曲（出现 3 处污渍，清理每处 +2🪙）。 |
| **信誉 & 目标** | 好评 5 分制（接待 +0.12，评论家 +0.7，流失 −1，截图与游戏内可见）。每日目标接待数 = 6 + 天数（上限 16）。打烊结算：达标 +15🪙、未达标 +5🪙；星级 = 接待达标 + 流失 ≤1 + 收入 ≥ 目标×22。 |
| **打烊升级（花金币永久生效）** | 喷灌系统 70（自动浇水 + 生长快 15%）、猛火灶台 70（烹饪快 25%）、舒适等位区 55（新顾客耐心 +25%）、精致摆盘 90（售价 +15%）、默契搭档 65（连单窗口 +4 秒且靠近搭档移动更快）、甜点食谱 80（解锁莓果派）、山野食谱 110（解锁鲜鱼山野炖菜）、丰收补给箱 40（可重复购买：胡萝卜×4、莓果×4、鸡蛋×2、鲜鱼×2）。每次打烊面板按天数轮换给出 **3 个候选**（排除已拥有的永久升级，补给箱可重复出现），买不起的置灰并显示差额。 |
| **开局与存档** | 初始金币 35、储藏胡萝卜×4、莓果×2、蘑菇×1、货架已有 1 份浓汤。单人模式每天打烊自动存 `localStorage`，主菜单「继续上次」可续玩。 |
| **声音** | WebAudio 实时合成点击、收获、出锅、上架、金币、打烊等音效，可一键静音；无任何外部音频文件。 |

### 经济与节奏（三天机器人回归实测）

`tests/solo-sim.mjs` 用「理想分工」机器人跑完 3 天（下为示例一次运行，事件与随机顾客每次略有浮动）：第 1 天接待 14 位、收入 282🪙；第 2 天 12–14 位、收入约 270🪙；第 3 天 15 位、收入约 400🪙。说明正常配合下每天可稳定超出目标并买下 1–2 个升级，不会卡关也不会无聊。

---

## 三、四种工具实际使用情况（如实说明）

| 工具 | 实际用到了什么 | 状态 |
|---|---|---|
| **GitHub** | GitHub MCP 创建公开仓库 `y26531049-droid/starlight-partners`，用 MCP `push_files` 推送全部源码、文档、Supabase/火山引擎脚本与测试（纯文本文件；本机 git 无 GitHub 凭据，二进制主视觉与截图不在仓库内，见文首说明）。 | ✅ 仓库可访问 |
| **LibTV** | 新建画布项目「星光合伙铺」，用 **Seedream 5.5**（`doubao-seedream-5-5`，2K、16:9）生成主视觉（暖色黄昏木屋餐厅 + 两位合伙人端汤抱菜篮 + 农田/鸡舍/池塘，无文字），原图 2816×1584 下载后压缩为 `assets/cover.jpg`（1440×810，274KB）接入首页；画布链接见文首。 | ✅ 已生成并接入 |
| **Supabase** | 编写并提交了 `supabase/schema.sql`（`rooms` / `game_saves` 表、RLS 策略、索引、pg_cron 清理注释）、`scripts/build.mjs`（注入 `SUPABASE_URL` + anon/publishable key，并拒绝 `service_role/secret`）以及前端 Supabase 适配层：建/查 6 位房间码 + Realtime Broadcast 状态同步 + 成绩存档 + 调用 `daily-ai`。 | ⚠️ **未实际部署**：当前运行环境没有可调用的 Supabase MCP 工具，也没有 `SUPABASE_*` 凭据，因此没有创建真实 Supabase 项目；已实测的联机路径是免服务器的 WebRTC 直连（降级方案）。按下方步骤填入钥匙即可启用云端房间码。 |
| **火山引擎（方舟 / 豆包模型）** | 编写并提交了 Supabase Edge Function `supabase/functions/daily-ai/index.ts`：每天开店时调用火山方舟 `/chat/completions` 生成一句「小镇电台」经营点评（4.5 秒超时，失败自动回退 4 条本地文案，不阻塞游戏）。 | ⚠️ **未实际部署/调用**：环境无 `ARK_API_KEY` 且未部署 Edge Function；游戏内所有事件/天气文案都有本地版本，电台播报是可选增强。 |

---

## 四、接入 Supabase 与火山引擎（可选，约 5 分钟）

### 1. 部署后端

1. 新建 Supabase 项目 → **SQL Editor** → 粘贴执行 `supabase/schema.sql`。
2. 安装 Supabase CLI 并登录：`supabase login` → `supabase link --project-ref <你的 project-ref>`。
3. 设置密钥并部署 Edge Function：
   ```powershell
   supabase secrets set ARK_API_KEY=你的火山方舟APIKey ARK_MODEL=你的推理接入点ID或模型ID ARK_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
   supabase functions deploy daily-ai
   ```
   （`ARK_API_KEY` 在火山引擎控制台 → 火山方舟 → API Key 管理申请；模型可填 `ep-xxxx` 推理接入点 ID 或支持的模型 ID，默认 `doubao-seed-1-6-flash-250615`。不填 `ARK_API_KEY` 时函数返回本地回退文案 `fallback: true`，前端照常 toast，不报错。）
4. 如需防刷库：Dashboard → Authentication 开启 Anonymous Sign-Ins，并把 `schema.sql` 中 insert 策略改为 `auth.uid() is not null`。定时清理：开启 `pg_cron` 后取消 `schema.sql` 末尾注释执行。

### 2. 云端构建并发布

```powershell
cd starlight-partners
$env:SUPABASE_URL='https://<project-ref>.supabase.co'
$env:SUPABASE_ANON_KEY='<anon 或 sb_publishable_... key>'   # 严禁填 service_role / sb_secret_*
node scripts/build.mjs        # 生成 dist/index.html（注入云端配置，自动复制 assets）
node server.mjs               # 本地/局域网预览：默认读取 dist/index.html
# 发布到在线链接（豆包 HTML 托管）：
lark-cli apps +deploy --file-path ./dist/index.html
```

> 不设置这两个变量时 `node server.mjs` 服务的是根目录 `index.html`，即 **WebRTC 免服务器模式**，功能完整。
> 注意：`node scripts/build.mjs` 会重建 `dist/`，该目录在 `.gitignore` 中不入库；仓库根 `index.html` 始终是带 `%%SUPABASE_*%%` 占位符的源文件。
> 本次在线链接发布的是根目录 `index.html`（未注入云端配置），验证的是 WebRTC/单人完整的离线能力；填入 Supabase 后按上面命令重新 `+deploy` 即得带 6 位房间码的版本。

### 3. 环境变量清单（见 `.env.example`）

| 变量 | 使用位置 | 是否必需 | 说明 |
|---|---|---|---|
| `SUPABASE_URL` | 前端构建 `scripts/build.mjs` | 可选 | 填入后 `HAS_CLOUD=true`，出现「6 位房间码」联机 |
| `SUPABASE_ANON_KEY` / `SUPABASE_PUBLISHABLE_KEY` | 前端构建 | 可选 | 只能放公开 anon/publishable key；构建脚本检测到 secret 会拒绝构建 |
| `ARK_API_KEY` | Supabase Edge Function Secrets | 可选 | 火山方舟 API Key；不填时 `daily-ai` 走本地文案 |
| `ARK_MODEL` | Edge Function Secrets | 可选 | 默认 `doubao-seed-1-6-flash-250615` |
| `ARK_BASE_URL` | Edge Function Secrets | 可选 | 默认 `https://ark.cn-beijing.volces.com/api/v3` |
| `SUPABASE_PROJECT_REF` / `SUPABASE_ACCESS_TOKEN` | Supabase CLI | 可选 | 仅部署 Edge Function 时用 |
| `PORT` | `server.mjs` | 可选 | 默认 `8787` |

---

## 五、本地运行与测试

```powershell
# 1) 直接跑（服务根目录 index.html = 免服务器模式）
node server.mjs                 # http://127.0.0.1:8787 与 同一 Wi-Fi 手机 http://<局域网IP>:8787

# 2) 自动化验收（需要 Node ≥ 20、本机 Edge 浏览器；依赖在 tests/node_modules 中）
cd tests; npm install           # 仅首次安装 playwright-core
node e2e.mjs                    # 双人 WebRTC + 手机视口端到端 33 项（默认访问 8787，无服务会自动拉起）
node solo-sim.mjs               # 3 天机器人经营回归（经济/升级/重置；默认访问 8787，无服务会自动拉起）
node live-check.mjs <在线链接>   # 校验已发布链接在手机视口下可开菜单、加载主视觉、进入营业、无游戏报错
```

**本次实测结果**

- `tests/e2e.mjs`：**SUMMARY 33/33 passed**（手机主菜单/摇杆/键盘/播种浇水成熟收获/采莓/烹饪取菜上架/接待结算/连单小费 21/清理污渍 +2/赶浣熊 +8 + 莓果×2/打烊选升级/次日重置/刷新续档/WebRTC 邀请码 68x 与回应码 57x 字符/P2P 直连/两人同步营业/搭档移动同步/房主种植同步/客人接待由房主权威结算/鼓励加速同步/同步打烊/同步进入第 2 天；无 console error）。结果见 `artifacts/e2e-results.json`，截图 `artifacts/01~09-*.png`。
- `tests/solo-sim.mjs`：3 天理想分工回归全部通过（示例：金币 35 → 334 → 547 → 867，含每日买 1 个升级的支出；不同随机种子下每天接待 12–15 位，均远超当日目标 7/8/9）。
- `tests/live-check.mjs`：在线链接手机视口 5/5 通过（HTTP 200、主菜单可见、`assets/cover.jpg` 1440px 加载、进入营业且摇杆可见、游戏内零控制台错误）。截图 `artifacts/10-live-mobile.png`。宿主平台注入的评论/统计脚本会有 401 与 `unload` 权限策略提示，属平台噪声，已在脚本中单独记录、不计入游戏错误。

> e2e 默认访问 `http://127.0.0.1:8787/`；若该端口没有服务，脚本会自动拉起 `tests/serve.mjs` 只读静态服务器并在结束时关闭，也可手动先 `node tests/serve.mjs . 8787`。
> Edge 可执行文件路径默认 `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`，不同机器请在 `tests/e2e.mjs` / `tests/solo-sim.mjs` / `tests/live-check.mjs` 顶部改成自己的 Chrome/Edge 路径。

---

## 六、目录结构

```
starlight-partners/
├── index.html                    # 整个游戏（单文件：内联 CSS/JS，Canvas 2D 绘制 + WebAudio + WebRTC + Supabase 适配）
├── assets/cover.jpg              # LibTV Seedream 5.5 主视觉（1440×810）
├── server.mjs                    # 局域网/本机预览服务器（0.0.0.0，/healthz，自动优先 dist/index.html）
├── scripts/build.mjs             # 注入 SUPABASE_URL / ANON_KEY → dist/，拒绝 secret key
├── supabase/
│   ├── schema.sql                # rooms / game_saves 表 + RLS + 索引 + 清理任务注释
│   └── functions/daily-ai/index.ts  # 火山方舟「小镇电台」Edge Function（Deno，带超时与回退）
├── tests/
│   ├── e2e.mjs                   # 33 项端到端（双人 WebRTC / 手机触摸）
│   ├── solo-sim.mjs              # 3 天机器人回归
│   ├── live-check.mjs            # 已发布链接手机视口校验
│   ├── serve.mjs / package.json / package-lock.json
├── artifacts/                    # 验收截图与结果 JSON
├── .env.example  .gitignore  package.json
└── README.md  DESIGN.md
```

---

## 七、3 小时内实际完成与取舍

**已完成（均为可运行、有实测证据）**

- 完整可玩循环：6 块农田种植、4 个采集点、共享储藏、4 道食谱（2 道需解锁）、双人同站烹饪加速、货架、排队接待（耐心条/评论家/流失）、污渍清理、浣熊偷菜、4 种天气、4 种随机事件、交替接待连单小费、递菜与鼓励互动、打烊星级结算 + 8 种金币升级、本地存档续玩、WebAudio 音效、单人练习。
- 双人实时联机：免服务器 WebRTC 直连（国内 STUN + 手动邀请码/回应码），房主权威模拟 + 快照广播，手机触摸摇杆与情境交互按钮；可选 Supabase 6 位房间码通道已写进同一份代码。
- 手机竖屏优先的 UI：安全区适配、主视觉菜单、触控按钮与中文标签、桌面键鼠兼容。
- 实测：e2e 33/33、3 天机器人回归、在线链接手机视口 5/5；LibTV 主视觉已接入；在线链接已发布；GitHub 仓库已推送。

**取舍与限制（诚实说明）**

1. **Supabase 与火山引擎未真实部署**：当前环境没有暴露 Supabase MCP 工具、也没有相关凭据，所以没有伪造调用；交付了可直接执行的 SQL、Edge Function、构建脚本、环境变量清单与手工步骤。当前在线版本跑的是已实测的 WebRTC 免服务器联机 + 本地文案。
2. **异地直连的网络前提**：手动 WebRTC 握手走国内 STUN，无 TURN 中继；同一 Wi-Fi 局域网下最可靠。若双方都在严格的运营商 NAT 后连不上，需要临时切热点同网，或按第四节填 Supabase 用房间码联机（那一档走 Realtime 广播，不受 NAT 限制）。
3. **手动握手码较长**（数百字符）：未做二维码/短码压缩，靠聊天软件复制粘贴一次；6 位房间码需启用 Supabase 后自动出现。
4. **美术**：主视觉为 LibTV Seedream 5.5 生成；游戏内角色/场景为程序化 Canvas 2D 矢量绘制 + emoji 图标（零外部图片依赖、首屏秒开），不是逐帧手绘像素美术；音效为 WebAudio 实时合成而非采样音频。
5. **未做/顺延**：二维码握手、AI 电台在未部署前的本地模拟、房间码观战/语音、多存档槽、排行榜、成就系统、Android 打包。
6. **测试覆盖**：WebRTC 联机与单人全流程为自动化实测；Supabase 通道与 `daily-ai` 因无凭据仅做了代码级/构建级校验（`build.mjs` 拒绝 secret key 的构建级校验 + `e2e.mjs` 在真实浏览器加载页面零 console error），未经真实云端调用验证。
