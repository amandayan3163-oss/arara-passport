# 🦜 Arara Passport v2.0 · 全球护照指数与四维对比台（独立仓库）

在线地址：https://amandayan3163-oss.github.io/arara-passport/  
代码仓库：https://github.com/amandayan3163-oss/arara-passport

> **强隔离声明**：本仓库与外语站 `amandayan3163-oss/portuguese-250` 在代码仓、GitHub Pages 路径、Service Worker 缓存前缀（`arara-passport-*`）及 `localStorage` 命名空间（`arara_passport_*`）层面 100% 独立，跨站导流仅使用普通外链（支持 `ref` / `startapp` 参数）。

---

## 核心能力（v2.0 终极规范落地）
1. **无边界色块世界地图 + 小岛国兜底直达**：50 个核心国家/地区（含马尔代夫、新加坡、香港、台湾、塞舌尔、毛里求斯、马耳他、塞浦路斯、圣基茨、冰岛等）采用无国界描边（`stroke: none`）纯色块填充；点击即刻触发质心脉冲环 + 纸飞机角标并平滑滑出侧边国家档案抽屉，零刷新不闪屏。
2. **纯点击免签分段条**：彻底禁用 `input[type="range"]` 与拖动/滑扫，仅响应离散档位胶囊点击，带 `scale(0.96 -> 1.04 -> 1)` 微弹、数字平滑滚动与局部交叉淡入。
3. **四维对比台与置顶换汇报价条**：
   - 置顶换汇条默认基准 `CNY`（可切 `USD / EUR`），支持正反向汇率、默认 `10,000` 双向换算、显式缓存时间戳及「参考报价 / 非实盘」标签。
   - 对比台槽位 1 锁定默认 **中国 (`CN`)**，槽位 2/3 默认为空（最多 3 国同屏），无巴西/葡萄牙默认残留；每列支持一键「设为换算目标」。
   - 首屏锁定四行核心对比（汇率 + 迷你走势、物价 + 普通/远程双口径、幸福指数、气候 + 12 个月气温降水柱图）并直接输出等权 100 分打分（中国参考口径：`汇率 18 + 物价 21 + 幸福 16 + 气候 16 = 71 / 100`）。
4. **高清手账卡通素材与 GPU 动效**：全站重做 512×512 透明高清卡通旅行手账插画（`?v=2.0.0`），动效严格限定 `transform` / `opacity` 并完整支持 `prefers-reduced-motion: reduce`。
5. **扩展钩子**：内置 4 题身份/合法税务场景小测验、黄金（XAU）与本币购买力宏观对照位、高清 900×1350 Canvas 海报工坊，以及 Telegram Mini App `startapp` / `ref` 导流参数解析。

## 数据来源与免责声明
- **签证流动度**：综合参考 Arton Capital Passport Index / Henley 2026 公开快照（198 核心目的地口径）与 50×50 双边矩阵（数据包版本 `v2.0.0`，快照日期 `2026-12-25`）。
- **汇率与宏观**：客户端增量拉取公开汇率接口并缓存 12 小时，离线自动回退至 `src/data/fx_fallback.json`，明确标注「参考报价 / 非实盘」。
- **物价、幸福与气候**：参考公开生活成本基准（纽约=100）、World Happiness Report 2025/2026 公开分值及长期月均气象数据；缺省项均标注「估算/待补充」。
- **合规免责**：本应用仅作出行研究与宏观对比科普参考，不构成任何投资、移民、法律、合法税务筹划或实盘外汇建议。

## 本地校验与预览
```powershell
powershell -ExecutionPolicy Bypass -File scripts\validate-data.ps1
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1 -Port 8090
```
