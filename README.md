# 🦜 Arara Passport (`v4.0.0`) · 全球购买力、生活质量与护照对比台

- **在线地址**：https://amandayan3163-oss.github.io/arara-passport/
- **边界单元测试**：https://amandayan3163-oss.github.io/arara-passport/tests/unit-tests.html
- **代码仓库**：https://github.com/amandayan3163-oss/arara-passport
- **项目状态与真实性台账**：[PROJECT_STATUS.md](./PROJECT_STATUS.md)
- **自动化与浏览器测试报告**：[TEST_REPORT.md](./TEST_REPORT.md)

> **强隔离与产品边界声明**
> - 与外语学习站 `amandayan3163-oss/portuguese-250` 在仓库、GitHub Pages 路径、Service Worker 缓存前缀（`arara-passport-*`）及 `localStorage` 命名空间（`arara_passport_*`）100% 独立；跨站仅走普通外链。
> - **无 AI 聊天 / 顾问**：以公开核验数据、计算器、多国对比矩阵、无边界色块地图与可视化为核心。

---

## 五大主页面与六大智能子模块（`v4.1.0` 1:1 探险鸟天空地标 Banner 框架）

1. **首页 (`HomePage`) —— 全球身份与护照规划（身份主页）**
   - 顶部 1:1 复刻探险鸟天空地标 Banner + 底部白色胶囊搜索框（`全球身份 与护照规划`）+ 四格分段导航（`身份概览 / 多籍叠加 / 居留方案 / 税籍自测`）+ 蓝/紫/杏三列身份对比卡、浅海蓝无边界免签地图、2–5 本护照去重叠加与发光地球弧光 **身份洞察**。

2. **探索 (`ExplorePage`) —— 六大全球生活规划中心**
   - 同款 1:1 探险鸟天空地标 Banner + 搜索框、4 项全球核心指标栏 + **2×3 柔和立体图标 Bento 入口**（`护照智能 / 居留规划 / 全球税务 / 生活城市 / 商业机会 / 全球风险`）；所有子页面统一采用同款探险鸟天空地标 Banner。

3. **国情 (`NationalPage`) —— 全球购买力与生活质量（导航栏第 3 位）**
   - 1:1 复刻探险鸟天空地标 Banner + 搜索框（`全球购买力 与生活质量`）+ `全球概览 / 对比分析 / 幸福排名 / 生活成本` + 蓝/紫/杏三列汇率物价幸福购买力卡片、城市风景焦点卡、柱状对比图与发光地球 **全球洞察**。

4. **比较 (`ComparePage`) —— 护照对比台（导航栏第 4 位）**
   - 同款 1:1 探险鸟天空地标 Banner + 快速搜国家添加框、拟物 3D 彩色护照本槽位（2–4 国）、正五边形五维雷达图（支持切换综合五维与生活游玩五维）、免签目的地覆盖率进度卡及展开详情矩阵。

5. **我的 (`MyPage`) —— 收藏、30 秒偏好测验、分享海报与隐私管理（导航栏第 5 位）**
   - 同款 1:1 探险鸟天空地标 Banner + 搜索收藏框、900×1350 天空蓝探险鸟分享海报导出、真实性台账与 LGPD 本机缓存一键清除。

---

## 本地运行与自测（Windows PowerShell，零构建依赖）

```powershell
# 静态数据分片、导入链路、安全与合规校验
powershell -ExecutionPolicy Bypass -File scripts\validate-data.ps1

# 启动本地预览服务（http://127.0.0.1:8090/）
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1 -Port 8090
```
