# Arara Passport (`v4.0.0`) — 自动化与浏览器验收测试报告

**测试日期**：2026-12-25  
**被测版本**：`v4.0.0`（明亮天空蓝手账 App 框架：`首页 / 探索 / 身份 / 比较 / 我的`，手机端 `390×844` + 桌面端 `1280×900` 全量验收）  
**状态标识说明**：`PASS`（实测通过）｜ `FAIL`（实测失败）｜ `BLOCKED`（环境阻塞）｜ `NOT IMPLEMENTED`（预留占位未接入）

---

## 1. 静态数据、Schema、导入与合规校验

- **执行命令**：`powershell -ExecutionPolicy Bypass -File scripts\validate-data.ps1`
- **结果**：**`PASS`**（Exit Code `0`）
- **校验摘要**：
  - 13 个 `/data/*` JSON 分片全部解析通过、无语法错误
  - `data/countries/index.json` 精确包含 **199** 个去重区域（**50 `VERIFIED`** + **149 `UNVERIFIED`**，`UNVERIFIED` 均严格保持 `mobilityTotal: null`）
  - `data/countries/profiles.json` 50 国五维 `compare5D` 字段完整，中国基准精确校准为 **`14 + 17 + 13 + 13 + 18 = 75 / 100`**
  - `data/visas/matrix_core50.json` 50×50 双边矩阵合法值校验通过（无越界类型、对角线严格 `SELF`、非对角线零误标 `SELF`）
  - `data/cities/cities_18.json` 精确 18 城、`data/business/industries.json` 精确 10 行业 × 12 枢纽
  - 静态 ES Module 导入路径 0 断链、HTML 资源版本戳无缺失、安全密钥扫描 0 风险、违禁税务话术扫描 0 命中

---

## 2. 浏览器端边界单元测试（`tests/unit-tests.html`）

### 发现与修复记录
- **首轮运行 (`FAIL`)**：访问 `/tests/unit-tests.html` 时，`src/services/dataLoader.js` 原先使用相对路径 `./data/...`，导致在 `/tests/` 目录下解析为 `/tests/data/...` 并触发 6 个 HTTP 404。
- **修复措施**：将 `loadShard()` 改为基于模块位置解析 `new URL('../../data/' + relPath + '?v=' + APP_VERSION, import.meta.url).href`，确保根路径、子路径 `/arara-passport/` 及 `/tests/` 均精确命中 `/data/*`。
- **复测结果 (`PASS`)**：**`TESTS ALL PASSED: 23 / 23`**（32 个请求中 0 个 4xx/5xx，0 JS 控制台报错）。

### 23 项边界断言清单

| # | 测试用例 | 状态 |
| --- | --- | --- |
| 1 | 199 区域总索引计数完整（`199`） | `PASS` |
| 2 | 50 `VERIFIED` + 149 `UNVERIFIED` 诚实拆分校验 | `PASS` |
| 3 | 未核实国家（如 `CN -> NO`）签证查询返回 `UNVERIFIED`（绝不编造） | `PASS` |
| 4 | 中国五维基准精确校准（`14+17+13+13+18 = 75`） | `PASS` |
| 5 | 缺失国家 `computeCompare5D(null)` 返回 `total: null` + `UNVERIFIED`（不填假 0/满分） | `PASS` |
| 6 | 缺失国家置信度返回 `UNVERIFIED` | `PASS` |
| 7 | 护照组合优化器空数组 `[]` 边界安全处理 | `PASS` |
| 8 | 护照组合去重（`['cn','CN','sg','NO']` → `CN,SG`）并安全跳过未核实代码 `NO` | `PASS` |
| 9 | 护照组合自动提示中国不承认双重国籍法规风险 | `PASS` |
| 10 | 护照组合严格封顶 5 本护照并输出 5 步边际增量 | `PASS` |
| 11 | 护照组合自动提示美国公民全球税务居民申报义务 | `PASS` |
| 12 | 美国 3 年加权 SPT：`120 + 150/3 + 120/6 = 190` 触发税务居民 | `PASS` |
| 13 | 美国 3 年加权 SPT：`100 + 120/3 + 120/6 = 160` 未触发 | `PASS` |
| 14 | 美国公民/绿卡 0 天停留仍触发公民税制居民判定 | `PASS` |
| 15 | 塞浦路斯 60 天规则满足全部 4 项条件触发税务居民 | `PASS` |
| 16 | 塞浦路斯 60 天规则在存在他国 183 天居留时不触发 | `PASS` |
| 17 | 英国 SRT `95 天 + 3 项固定联系` 触发税务居民 | `PASS` |
| 18 | 英国 SRT `95 天 + 1 项固定联系` 未触发 | `PASS` |
| 19 | 中国 `200 天 + 连续 6 年` 触发 6 年宽限后全球所得规则 | `PASS` |
| 20 | Lifestyle 分片精确包含 18 座城市 | `PASS` |
| 21 | 城市生活成本计算器家庭口径严格高于单身口径 | `PASS` |
| 22 | Business 分片精确包含 10 大行业 | `PASS` |
| 23 | 商业评估缺失枢纽代码返回 `total: null` + `UNVERIFIED` | `PASS` |

---

## 3. 真实浏览器全链路 UI / 交互验收（`1280×900` 桌面端）

| 验收项目 | 实测观测结果 | 状态 |
| --- | --- | --- |
| **深色情报台主题与高清 Arara 素材** | 深海军蓝 `#060D1A` 渲染清晰，无闪白遮罩；`arara_logo_hd.png?v=3.0.0` 与 `arara_compare_hd.png?v=3.0.0` HTTP 200 加载正常 | `PASS` |
| **置顶换汇报价条** | 固定置顶，默认 `CNY`、`10000`、显示正反向汇率、缓存时间与「参考报价 / 非实盘」标签；点击列头「设为换算目标 (JPY)」无缝切至 `242,102 JPY` | `PASS` |
| **五维对比台默认状态与交互** | 槽位 1 锁定 `中国大陆 (CN)`，槽位 2/3 默认空闲（无 `BR`/`PT` 残留）；锁定 5 行（汇率/物价/幸福/气候/游玩体验），中国精确 `14+17+13+13+18 = 75/100`；增选 `JP (77)` + `SG (72)` 无整页刷新 | `PASS` |
| **1280px 桌面端槽位与五维表格防裁切** | 首轮截图发现 1280px 下槽位 1 徽章与第 3 列略紧；优化 CSS 后复测：槽位 1 徽章完整无裁切，`.cmp-4row-table` 宽度 `733px <= 735px` 完整适配 | `PASS` |
| **无边界世界地图 + 纯点击免签条 + 抽屉** | 50 个 `.map-country-block` 全部 `stroke="none"`；`#slot-visa-bar` 内 0 个 `<input type="range">`，点击 `150+ 地` 从 `50/50` 过滤至 `37/50` 零闪屏；点击「马尔代夫」零刷新滑出抽屉并可切换 `游玩/五维` | `PASS` |
| **Global Score 多视角总榜** | 默认 WOS `28/20/24/14/14`（#1 AE 95 / #2 SG 89 / #3 HK 89）与 `数据置信度 %` 正常展示，切换「跨境搞钱优先」预设实时重排 | `PASS` |
| **Passport 中心（2–5 组合 & 199 索引）** | `CN+SG+JP+PT` 4 护照组合输出 50 核心精确 `49/49 (+32)`、198 推算 `180 (+89)` (`ESTIMATED`)、边际步骤与双重国籍警示；199 索引明确区隔 `50 VERIFIED` 与 `149 UNVERIFIED`，搜 `NOR` 显式标 `UNVERIFIED` | `PASS` |
| **Residency 居留库与路径推演器** | 按需加载 `/data/residency/programs.json` HTTP 200；调整家庭人数局部刷新 `#residency-plan-output`（费用与时间线实时重算、输入框不失焦），显示强制「非获批承诺声明」 | `PASS` |
| **Tax 税务对比与多规则居民计算器** | 按需加载 `/data/tax/rules.json` HTTP 200；验证 US SPT `120/150/120 → 190 天` 触发、塞浦路斯 60 天规则触发、5 国对比表正常；连续输入天数局部刷新 `#tax-result-panel` 不失焦；全页 0 处违禁词 | `PASS` |
| **Lifestyle 18 城生活成本计算器** | 按需加载 `/data/cities/cities_18.json` HTTP 200（18 城全量）；4 城对比切换三口家庭 + 高端地段，USD 与 CNY 月度总额实时重算 | `PASS` |
| **Business 10 行业 & Risk 风险监控** | 分别按需加载 `/data/business/industries.json`（10 行业 × 12 枢纽）与 `/data/risk/assessments.json`（5 预警 + 5 时间线 + 14 国韧性表），0 报错 0 404 | `PASS` |
| **Pass 中心（海报 + 权限占位 + LGPD 清除）** | 900×1350 深色雷达海报 Canvas 正常渲染；4 档会员清晰标注「未接入真实支付」；点击「一键清除全部本机数据」可彻底重置 `arara_passport_*` 键 | `PASS` |
| **全链路运行时稳定性** | 复测全程 **0 JS 控制台报错**、**0 HTTP 4xx/5xx 响应**、**0 非预期整页重载** | `PASS` |

---

## 4. 未实现 / 环境限制项记录

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| `PRO / PREMIUM / BUSINESS` 真实支付下单与回调 | `NOT IMPLEMENTED` | 仅 UI 与结构占位，待接入真实支付网关后测试 |
| 后台审计 API 与 199×199 官方实时同步流 | `NOT IMPLEMENTED` | 静态前端无后端写库，已预留 `dataLoader.js` 接口位 |
| Capacitor Android / iOS 原生打包实机测试 | `BLOCKED` | 当前本地主机未安装 Node.js / Android Studio / Xcode，需在移动端构建机按 `README.md` 执行 |
