# 🦜 Arara Passport (`v4.3.0`) · 全球身份、护照地图与多国对比台

- **在线地址**：https://amandayan3163-oss.github.io/arara-passport/
- **边界单元测试**：https://amandayan3163-oss.github.io/arara-passport/tests/unit-tests.html
- **代码仓库**：https://github.com/amandayan3163-oss/arara-passport
- **项目状态与真实性台账**：[PROJECT_STATUS.md](./PROJECT_STATUS.md)
- **自动化与浏览器测试报告**：[TEST_REPORT.md](./TEST_REPORT.md)

> **强隔离与产品边界声明**
> - 与外语学习站 `amandayan3163-oss/portuguese-250` 在仓库、GitHub Pages 路径、Service Worker 缓存前缀（`arara-passport-*`）及 `localStorage` 命名空间（`arara_passport_*`）100% 独立；跨站仅走普通外链。
> - **无 AI 聊天 / 顾问**：以公开核验数据、计算器、多国对比矩阵、无边界色块地图与可视化为核心。

---

## 五大主页面与六大智能子模块（`v4.3.0` 高保真手绘水彩四页定制版）

1. **首页 (`ExplorePage`) —— 探索全球总览**
   - 探险 Arara 埃菲尔天空地标 Banner + 胶囊搜索框、4 列全球核心指标（199 区域 / 182 免签 / 核心均值 / 2026）、纯白主推「护照地图」动效卡片（水彩护照地球插画 + `航线动效 · 主推` 胶囊）、以及 2×3 柔和马卡龙水彩微缩插画 Bento 网格（居留规划 / 全球税务 / 生活城市 / 商业机会 / 全球风险 / 多籍叠加）。

2. **规划 (`PlanPage`) —— 全球身份与路线规划**
   - 专属鼠尾草奶白探险家 Arara 地图罗盘 Banner + 四格分段导航（`身份概览 / 多籍叠加 / 居留方案 / 税籍自测`）+ 三列蓝/紫/杏高保真身份对比卡（横向国旗表头、S/A/B 奖章等级、星级免签卡、彩色税务进度条、圆点刻度居留条、SVG 圆环综合分）与航线免签地图。

3. **国情 (`NationalPage`) —— 全球购买力与生活质量**
   - `全球概览 / 对比分析 / 幸福排名 / 生活成本` + 蓝/紫/杏三列汇率物价幸福购买力卡片、城市风景焦点卡、柱状对比图与发光地球 **全球洞察**。

4. **比较 (`ComparePage`) —— 护照对比台与自选权重**
   - 专属薄荷水蓝眨眼 Arara Banner + 拟物 3D 皮革烫金国徽护照卡槽（2–4 国，按封面配色柔和光晕）+ 白色简洁「自选权重」卡片（4 色马卡龙预设按钮、五色比例条、单列同色系实时拖动滑块）、大字五维雷达图与免签覆盖对比。

5. **我的 (`MyPage`) —— 我的身份与偏好档案**
   - 专属暖杏贝雷帽 Arara 手账 Banner + 定制水彩矢量四格分段导航（我的收藏 / 偏好测验 / 分享海报 / 数据隐私）、大间距单列国旗边框收藏卡、已保存对比/叠加组合一键载入与 LGPD 本机缓存一键清除。

---

## 本地运行与自测（Windows PowerShell，零构建依赖）

```powershell
# 静态数据分片、导入链路、安全与合规校验
powershell -ExecutionPolicy Bypass -File scripts\validate-data.ps1

# 启动本地预览服务（http://127.0.0.1:8090/）
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1 -Port 8090
```
