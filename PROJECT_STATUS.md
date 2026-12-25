# Arara Passport (`v4.0.0`) — PROJECT STATUS & AUDIT RECORD

**仓库**：`amandayan3163-oss/arara-passport`  
**在线地址**：https://amandayan3163-oss.github.io/arara-passport/  
**审计与构建日期**：2026-12-25  
**架构版本**：`v4.0.0`（明亮天空蓝手账 App 框架 · 零构建原生 ES Modules · 13 分片 `/data/*` · PWA + GitHub Pages）

---

## 1. 现有仓库审计记录（v2.0 → ARARA GLOBAL 2.0）

在执行升级前，对原仓库 `amandayan3163-oss/arara-passport`（基线提交 `0e3da2cf6d2c46ccfd0f04facc3dcebe4ff2aad8`）做了全量静态与架构审计：

| 审计维度 | 原状（v2.0） | 裁决与升级动作（v3.0.0） |
| --- | --- | --- |
| **隔离性与安全** | 已独立于 `portuguese-250`，使用 `arara_passport_` 与 `arara-passport-*` 前缀，无硬编码密钥 | **保留并加固**：SW 升级至 `arara-passport-v3.0.0`（严格仅清 `arara-passport-*` 旧缓存），新增 Pass 中心 LGPD/GDPR 一键清除本机数据按钮 |
| **视觉定位冲突** | 浅色手账背景（`#F4F7FC`）+ 4 枚 512×512 高清透明卡通 Arara 徽章 | **按裁决落地**：切换主终端为深海军蓝/黑曜石情报台（`#060D1A` + 青/翠绿高亮），保留 4 枚 512×512 高清透明卡通 Arara 徽章作高对比度领航员与微件 |
| **数据耦合与体量** | 50 国档案与矩阵集中在 `src/data/` 单目录，一次性加载，缺少 199 区域索引与居留/税务/城市/商业/风险库 | **彻底分片重构**：拆分为 `/data/` 下 **13 个独立 JSON 分片** + `src/services/` 下 **11 个职责清晰的服务模块**；删除废弃的 `src/data/*.json`、`src/engine/scoring.js` 及旧单页 |
| **产品边界** | 无聊天机器人；内置 4 题静态小测验与四维对比台 | **严格收口**：零 AI 聊天/顾问/自动规划；升级为**五维对比台**（新增**游玩体验**，每维 20 分合计 100 分，中国基准 `14+17+13+13+18 = 75/100`）并落地六大情报中心 |
| **真实性与占位纪律** | 50 国核心档案有明确参考口径，无 199 国全索引 | **严禁编造**：199 区域拆为 **50 个 `VERIFIED` 核心国** + **149 个 `UNVERIFIED` 诚实索引骨架**（流动度与未核实双边签证均显式返回 `null` / `UNVERIFIED`，绝不填 `0` 或假满分） |

---

## 2. 分片数据架构与服务层清单

### 2.1 `/data/*` 静态分片（共 13 份）
- **首屏核心分片（6 份，随首屏异步并发加载）**：
  1. `data/countries/index.json` — 199 个全球国家/地区索引（50 `VERIFIED` + 149 `UNVERIFIED`）
  2. `data/countries/profiles.json` — 50 个核心国家/地区完整多维档案（含五维 `compare5D`、游玩体验、税制、双城、人口结构口径）
  3. `data/visas/matrix_core50.json` — 50×50 核心双边签证矩阵（严格区分 `VF` / `VOA` / `ETA` / `EVISA` / `VR` / `SELF`）
  4. `data/scores/meta.json` — WOS 权重默认配置（`28/20/24/14/14`）、多视角预设、数据来源状态图例与会员档位占位元数据
  5. `data/fx_fallback.json` — 构建期静态汇率兜底快照 + 黄金（XAU）宏观对照基准
  6. `data/citizenship/rules.json` — 多重国籍允许度与法定入境证件义务规则库
- **按需懒加载分片（7 份，切换至对应中心时加载）**：
  7. `data/visas/summary_199.json` — 199 区域签证统计元数据与全球开放度趋势
  8. `data/passports/catalog.json` — 护照封面颜色与联盟分类目录
  9. `data/residency/programs.json` — 14 个全球合规居留项目（含非获批承诺声明）
  10. `data/tax/rules.json` — 13 个司法管辖区独立法定税务居民规则摘要
  11. `data/cities/cities_18.json` — 首批 18 座全球标杆城市分项生活成本库
  12. `data/business/industries.json` — 10 大全球行业 × 12 大商业枢纽透明度评分库
  13. `data/risk/assessments.json` — 14 国五维宏观/政策风险评估、预警卡片与时间线

### 2.2 `src/services/*` 服务层（共 11 个模块）
`dataLoader.js`、`scoreService.js`、`visaService.js`、`passportService.js`、`taxService.js`、`residencyService.js`、`lifestyleService.js`、`businessService.js`、`riskService.js`、`fx.js`、`storage.js`。

---

## 3. 数据真实性与核验状态台账（诚实披露，零造假）

> **核心原则**：前端所有卡片、表格、计算器均展示明确状态徽章（`VERIFIED` / `SECONDARY` / `ESTIMATED` / `UNVERIFIED` / `EXPIRED`）；未核实数据一律留空并显式标注，不伪造“实时更新时间”。

| 模块 / 数据集 | 当前状态标签 | 覆盖范围 | 来源口径与诚实缺口说明 |
| --- | --- | --- | --- |
| **50 核心国基础档案 & 50×50 双边签证矩阵** | `VERIFIED` | 50 个核心国家/地区（2,450 条有效双边关系） | 参考 2026 公开政府签证政策与主流通行指数口径；覆盖免签/落地签/ETA/电子签/需签严格区分 |
| **其余 149 国家/地区索引骨架** | `UNVERIFIED` | 149 个区域（含挪威 `NO`、捷克 `CZ`、智利 `CL` 等非核心 50 国） | **当前仅为 ISO/区域/名称/封面骨架**；`mobilityTotal` 为 `null`，双边签证查询返回 `UNVERIFIED`，**未编造任何免签数或矩阵单元格**，待后续分批录入 |
| **五维对比台指标（汇率/物价/幸福/气候/游玩体验）** | `SECONDARY` | 50 核心国（中国基准 `14+17+13+13+18 = 75/100`） | 综合公开 CPI 基准（纽约=100）、WHR 公开分值、长期气候月均与 UNESCO/旅游基建口径整理，标明统计年份与估算属性 |
| **实时/缓存参考汇率** | `VERIFIED`（实时拉取成功时）/ `SECONDARY`（12h 缓存）/ `ESTIMATED`（离线静态兜底） | 50 国主要货币 + XAU 黄金 | 优先调用公开汇率 API 并写入 `arara_passport_fx_cache_v3`（TTL 12h）；失败或离线立即回退 `data/fx_fallback.json` 并展示真实时间戳，恒定标注「参考报价 / 非实盘」 |
| **2–5 护照组合优化器 — 核心 50 国去重覆盖** | `VERIFIED` | 50×50 核心目的地精确联合去重 | 按单本护照依次叠加计算严格去重增量与边际价值 |
| **2–5 护照组合优化器 — 全球 198 目的地联合推算** | `ESTIMATED` | 198 目的地口径边际推演 | 因其余 149 国双边矩阵尚未全量核验，198 口径联合总覆盖显式标为 `ESTIMATED` |
| **13 国法定税务居民计算器** | `VERIFIED`（规则逻辑） | `US` / `GB` / `CY` / `CN` / `PT` / `ES` / `AE` / `SG` / `HK` / `JP` / `TH` / `BR` / `PY` | 严格编码美国 3 年加权 SPT、塞浦路斯 60 天规则、英国 SRT 联系数、中国 183 天+6 年宽限等法定规则；不含法律裁定效力 |
| **14 项全球合规居留项目** | `VERIFIED` / `SECONDARY` | 14 个旗舰项目 | 基于各国移民局公开框架整理；周期与行政杂费为估算值，已附强制「非获批承诺声明」 |
| **18 城生活成本与计算器** | `SECONDARY` | 18 座全球标杆城市 | 基于公开租金/餐饮/交通/医疗/共享办公样本区间汇总；随地段与家庭规模按公开系数透明重算 |
| **10 大行业 × 12 商业枢纽评估** | `SECONDARY` | 10 行业 × 12 枢纽（120 组加权规则分） | 纯透明规则引擎打分，无黑盒；非 12 枢纽国家查询显式返回 `null` + `UNVERIFIED` |
| **14 国宏观/政策风险监控** | `SECONDARY` | 14 国 5 维韧性分 + 5 条预警 + 5 条时间线 | 静态核验快照，非实时自动抓取预警流 |

---

## 4. 明确标示为 `NOT IMPLEMENTED` 的扩展占位项

以下能力已预留清晰接口契约或 UI 占位，但**尚未上线真实服务**，界面与代码均严禁虚假宣称可用：

1. **会员计费与真实支付（`FREE / PRO / PREMIUM / BUSINESS`）**：`NOT IMPLEMENTED`
   - 仅在 `Pass` 中心与 `data/scores/meta.json` 保留 4 档权益结构与 `API_ENDPOINTS_PLACEHOLDER.entitlementCheckout = null` 占位，UI 明确标注「尚未接入真实支付，当前全站免费预览」。
2. **后端数据库与实时审计 Webhook API**：`NOT IMPLEMENTED`
   - 当前为 100% 静态前端 + 客户端分片加载；`dataLoader.js` 已预留 `auditFeed` / `liveVisaDiff` 占位且前端零 API Key。
3. **其余 149 国官方双边签证全矩阵（199×199 = 39,402 条）**：`NOT IMPLEMENTED`（已建 199 索引骨架，待分片数据源接入）
4. **Capacitor iOS / Android 原生包构建与签名**：`NOT IMPLEMENTED`（当前运行环境未安装 Node.js / Xcode / Android SDK；已备齐 PWA `manifest.webmanifest` 与独立作用域 `sw.js`）
5. **非托管推广 / 红包签名跳转后端**：`NOT IMPLEMENTED`（静态页仅解析并透传 `ref` / `startapp` 参数，绝不把账本写入静态前端）

---

## 5. 合规、隔离与安全自查结论

- **零 AI 聊天 / 顾问**：全站无任何 AI 对话入口、自动移民顾问或幻觉式规划文案。
- **零违禁税务话术**：静态扫描确认全库 0 处违规表述，全部统一为「合法税务筹划」「属地税制友好度」「法定税务居民判定」。
- **与 `portuguese-250` 强隔离**：
  - 独立仓库 `amandayan3163-oss/arara-passport` 与路径 `/arara-passport/`
  - 独立 Service Worker 缓存 `arara-passport-v3.0.0`（激活清理仅匹配 `k.startsWith('arara-passport-')`）
  - 独立 `localStorage` 前缀 `arara_passport_*`（一键清空功能仅删除 `arara_passport_` 前缀键）
- **零前端密钥泄露**：静态正则扫描确认源码与数据分片内无任何 `sk-`、`AIza`、`ghp_`、硬编码 Bearer Token 或私密凭据。
