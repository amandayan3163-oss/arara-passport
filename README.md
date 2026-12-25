# 🦜 Arara Passport · 全球护照指数与身份指南（独立项目）

全量复刻 `passportindex.org/?country=br` 核心能力（交互筛选、2–4 国矩阵对比、双/多籍叠加模拟、反向迎客榜与全球开放度），并升级为 **Arara 卡通风格 PWA / Capacitor-ready 应用**，新增国情城市、官方人口结构统计、实时/缓存汇率与购买力标尺、合法税务筹划五维雷达以及「赚钱速度」三因子打分模型。

## 核心架构
- **零构建原生 ES Modules + PWA**：无需 `node_modules` 或打包即可在 Windows / GitHub Pages / Cloudflare Pages 直接运行；同时预置 `capacitor.config.json`（`webDir: "."`），后续可在有 Node.js 的环境直接 `npx cap add android/ios` 出双端 App 包。
- **离线静态数据包 + 增量汇率刷新**：
  - `src/data/countries.json`：48 个核心热门国家/地区（覆盖红/蓝/绿/黑全四色封面与六大洲），遵循 `src/data/countries.schema.json`，可平滑扩充至 199 国。
  - `src/data/visa_matrix.json`：48 × 48 = 2,304 组精确双边签证矩阵。
  - `src/data/scores_meta.json`：可调权重预设、段位徽章与 2018–2026 全球开放指数（WOS）趋势。
  - `src/services/fx.js`：客户端拉取最新汇率并写入 `localStorage`（TTL 12h），离线自动回退至 `fx_fallback.json` 并展示 `Cached` 状态标签。

## 五大核心模块
1. **护照墙（Explore / Wall）**：按红/蓝/绿/黑封面、大洲、国际联盟（欧盟/申根/南共市/东盟/GCC/金砖/英联邦）、免签门槛与 6 种排序实时筛选；卡片首屏分层呈现综合分 + 流动度 + 搞钱速 + 3 个核心标签。
2. **单国深度档案（支持 `?country=br` 直达）**：交互式世界签证着色地图 + 5 栏抽屉（签证与地图 / 城市与人口 / 汇率与物价 / 税制与筹划 / 生活与搞钱）+ 「赚钱速度」三因子弹窗拆解。
3. **矩阵与对比台（Compare Matrix）**：2–4 国同屏横评 + 五维叠加雷达图 + 目的地签证色块矩阵 +「仅看差异目的地」开关。
4. **双/多籍叠加模拟器（Combo Lab）**：精确计算叠加第 2/3 本护照后的边际免签增量、新解锁目的地列表、税籍切换影响与策略协同提示。
5. **迎客榜与海报工坊（Welcoming & Passport Pass）**：反向查看各国对全球的入境开放度与 WOS 趋势；本地 Canvas 一键导出 900×1350 高清 Arara 卡通雷达海报，自动注入 `ref` 渠道码与 `preset` 回显链接。

## 快速本地预览与校验
```powershell
# 1. 运行数据完整性与合规校验（须 0 错误）
powershell -ExecutionPolicy Bypass -File scripts\validate-data.ps1

# 2. 启动零依赖本地预览服务（默认 http://127.0.0.1:8090/）
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1
```

## 支持的直达 URL 参数
- `http://127.0.0.1:8090/?country=br` — 直达巴西深度档案页
- `http://127.0.0.1:8090/?preset=br-vs-ae&ref=xhs01` — 直达「巴西 vs 阿联酋」对比矩阵并写入渠道码
- `http://127.0.0.1:8090/?preset=cn-plus-br-plus-pt&ref=vip` — 直达「中国 + 巴西 + 葡萄牙」多籍叠加模拟器
