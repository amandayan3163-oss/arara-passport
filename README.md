# 🦜 ARARA GLOBAL 2.0 (`v3.0.0`) · 全球身份、护照矩阵与五维生活情报终端

- **在线地址**：https://amandayan3163-oss.github.io/arara-passport/
- **代码仓库**：https://github.com/amandayan3163-oss/arara-passport
- **项目状态与真实性台账**：[PROJECT_STATUS.md](./PROJECT_STATUS.md)
- **自动化与浏览器测试报告**：[TEST_REPORT.md](./TEST_REPORT.md)

> **强隔离与产品边界声明**
> - 与外语站 `amandayan3163-oss/portuguese-250` 在仓库、GitHub Pages 路径、Service Worker 缓存前缀（`arara-passport-*`）及 `localStorage` 命名空间（`arara_passport_*`）100% 物理隔离；跨站仅通过普通外链跳转。
> - **无 AI 聊天 / 顾问 / 自动规划**：专注透明数据、多规则计算器、比较系统、无边界地图与可视化。

---

## 核心功能模块

### 1. Discover · 五维对比台、无边界地图与多视角 Global Score
- **置顶换汇报价条**：固定置顶，默认基准 `CNY`（可切 `USD / EUR`），支持正反向汇率、`10,000` 双向换算、12h 缓存时间戳、`参考报价 / 非实盘` 标签与列头一键「设为换算目标」。
- **五维对比台（20 × 5 = 100 分）**：槽位 1 锁定默认 **中国大陆 (`CN`)**（基准分 `汇率 14 + 物价 17 + 幸福 13 + 气候 13 + 游玩体验 18 = 75 / 100`），槽位 2/3 默认空闲（最多 3 国同屏，无无关默认国家残留）；锁定 **汇率、物价、幸福指数、气候、游玩体验** 五行横评并附迷你走势/12 个月气温降水柱图。
- **无边界色块世界地图 + 纯点击免签分段条**：50 核心国纯色块无国界描边（`stroke="none"`）+ 13 个小岛/微型经济体（含马尔代夫、新加坡、马耳他等）兜底直达芯片；免签筛选条零 `<input type="range">`、禁拖拽、纯离散点击微弹零闪屏。
- **Global Score 多视角总榜**：保留 WOS 默认权重（`28 / 20 / 24 / 14 / 14`），支持滑块自定义权重、预设视角切换与每国数据置信度（`%` + 来源徽章）展示。

### 2. 六大独立情报中心 + Pass 隐私工坊
1. **Passport 中心**：199 全球国家/地区索引（诚实区隔 `50 VERIFIED` 核心国与 `149 UNVERIFIED` 索引骨架）、6 类严格签证区分（`VF / VOA / ETA / EVISA / VR / UNVERIFIED`）、**2–5 本护照组合优化器**（联合去重覆盖、逐本边际增量、双重国籍与入境证件义务提醒）及迎客榜。
2. **Residency 中心**：14 个全球合规居留项目库 + 交互式路径时间线推演器（附强制「非获批承诺声明」）。
3. **Tax 中心**：覆盖 13 个司法管辖区的**多规则税务居民计算器**（美国 3 年加权 SPT、塞浦路斯 60 天规则、英国 SRT 联系数、中国 183 天+6 年宽限、葡萄牙惯常住所等）+ 2–5 国合法税务筹划横向对比。
4. **Lifestyle 中心**：首批 **18 座全球标杆城市**（2–5 城并排对比）+ 分项生活成本计算器（单身/双人/三口家庭 × 经济/舒适/高端地段，实时换算 USD 与本币）。
5. **Business 中心**：**10 大全球行业** × 12 大商业枢纽透明规则引擎打分 + 2–5 国对比。
6. **Risk 中心**：14 国五维宏观/政策风险韧性评估、政策时间线、预警卡片与官方来源索引。
7. **Pass 中心**：900×1350 深色终端雷达战报 Canvas 导出（含 `ref` / `startapp` 渠道参数）、`FREE / PRO / PREMIUM / BUSINESS` 权益占位（明确标注「尚未接入真实支付」）以及 LGPD/GDPR 一键清除全部 `arara_passport_*` 本机存储。

---

## 目录架构（分片 `/data/*` + 零构建原生 ESM）

```text
arara-passport/
├── index.html                  # 深色情报台主入口
├── manifest.webmanifest        # PWA 配置（独立 scope）
├── sw.js                       # 独立作用域 Service Worker (arara-passport-v3.0.0)
├── data/                       # 13 份分片静态数据包（6 首屏 + 7 按需懒加载）
│   ├── countries/              # index.json (199区域), profiles.json (50核心全档案)
│   ├── visas/                  # matrix_core50.json (50×50), summary_199.json
│   ├── passports/              # catalog.json
│   ├── citizenship/            # rules.json
│   ├── residency/              # programs.json (14项目)
│   ├── tax/                    # rules.json (13司法管辖区规则)
│   ├── cities/                 # cities_18.json (18城生活成本)
│   ├── business/               # industries.json (10行业×12枢纽)
│   ├── risk/                   # assessments.json (14国风险与时间线)
│   ├── scores/                 # meta.json (WOS权重、状态图例、档位占位)
│   └── fx_fallback.json        # 静态兜底汇率与 XAU 黄金基准
├── src/
│   ├── app.js                  # Memo 隔离主控器（零重载、懒加载分片）
│   ├── services/               # 11 个纯函数/数据服务模块
│   ├── components/             # WorldMap, VisaStepBar, FxTopBar, RadarChart, PosterCanvas...
│   ├── pages/                  # Discover, Passport, Residency, Tax, Lifestyle, Business, Risk, Pass, Drawer
│   ├── styles/                 # arara-passport.css (Dark Terminal + GPU-only 动效)
│   └── assets/arara/           # 512×512 高清透明卡通 Arara 徽章 + PWA 图标
├── tests/
│   └── unit-tests.html         # 浏览器端 23 项边界自动化单元测试页
└── scripts/
    ├── validate-data.ps1       # 静态数据 Schema、导入、安全与合规自动校验
    └── serve.ps1               # 零依赖本地静态预览服务
```

---

## 本地运行、自测与部署说明

### 1. 静态校验与本地预览（Windows PowerShell，零 Node 依赖）
```powershell
# 校验 13 份 /data/* 分片、199 索引、50×50 矩阵、导入链路、安全与合规词
powershell -ExecutionPolicy Bypass -File scripts\validate-data.ps1

# 启动本地静态预览服务（默认 http://127.0.0.1:8090/）
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1 -Port 8090
```
打开浏览器访问：
- 主应用：`http://127.0.0.1:8090/`
- 23 项边界单元测试：`http://127.0.0.1:8090/tests/unit-tests.html`

### 2. GitHub Pages 部署
- 仓库分支：`main` 根目录直接发布至 GitHub Pages（全相对路径 + `import.meta.url` 定位分片，无需构建步骤，支持子路径 `/arara-passport/` 与根路径无缝运行）。
- 发布新版数据或静态资源时，同步递增 `src/services/dataLoader.js` 的 `APP_VERSION` 与 `sw.js` 的 `CACHE_NAME`（如 `arara-passport-v3.0.1`），触发浏览器自动更新离线缓存且不干扰同源其他站点。

### 3. Capacitor 移动端打包说明（可选）
本仓为纯静态前端产物，可在已安装 Node.js / Xcode / Android Studio 的构建机中将本目录作为 `webDir: "."` 接入 Capacitor（`npx cap init` → `npx cap add android/ios` → `npx cap sync`）。

---

## 合规与免责声明
- 本平台所有签证、居留、税制、物价、汇率与风险数据仅作公开资料整理与个人研究参考，不构成移民建议、法律意见、合法税务筹划裁定或外汇实盘投资建议。
- 汇率数据明确标注「参考报价 / 非实盘」；未核实区域与项目均以 `UNVERIFIED` / `ESTIMATED` 显式标记。
