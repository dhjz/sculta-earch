# AGENT.md — 《流浪地球》领航员国际空间站（Sculta + Three.js CDN）

## 1. 核心需求与已确认决策

- **项目主题**：《流浪地球》领航员国际空间站（The Navigation Platform International Space Station）与巨型冰封地球深空场景
- **参考图**：`地球.png`（参考空间站轮廓、桁架比例、六翼尾舵与推进尾焰；显著放大背景地球）
- **建模与渲染分工**：
  - **Sculta (`E:\Programs\sculta\sculta.exe` v0.6.0)**：全部空间站核心几何结构拆分为 **10 个独立 `.sculta` 源码**，保留在 `sculta/` 并导出预览图到 `sculta/previews/`，最终导出 10 个独立 `.glb` 到 `models/`。
  - **Three.js CDN（jsdelivr `importmap`，无构建步骤）**：负责巨型地球（高分辨率程序化地表/冰层/云层/夜侧城市与行星发动机微光/菲涅尔大气）、太阳眩光、星空与星云、聚变推进尾焰、航行闪烁灯、程序化 PBR 材质增强、后处理（`UnrealBloomPass` + `BokehPass` 可切换景深 + `ACESFilmicToneMapping`）与动画。
- **视觉与交互红线**：
  - 启动默认 **100% 零 UI、零文字、零控件**。
  - `OrbitControls` 阻尼自由观景（左键旋转、右键平移、滚轮缩放）。
  - 键盘快捷键：**`1–5`** 切换 5 个电影感预设视角，**`R`** 复位，**`Space`** 暂停/恢复动态，**`D`** 开关景深（`BokehPass`）。
  - 首轮**不包含** `START.md` 第 6 节的 `F` 键调试面板。
- **工程架构**：直接建于 `d:\WEB\dhjz\3d\` 根目录，严格单资产单 `.js` 文件，统一通过 `src/core/assetRegistry.js` 注册 `assetId / assetName / category / sourceFile`。

---

## 2. 四阶段开发清单与实时进度

### Phase 1：规划先行
- [x] 阅读 `START.md` 与 `地球.png` 参考图，完成 `/grill-me` 全分支需求对齐
- [x] 检查 `sculta 0.6.0` 语法规范与本地运行环境（Python 3.10 / Node 可用）
- [x] 输出 `AGENT.md`
- [x] 输出 `LAYOUT.md`（坐标系、区域规划、10 个空间站资产 ID、尺寸与坐标）

### Phase 2：基础框架
- [x] `index.html`（极简全屏画布 + jsdelivr `importmap`）
- [x] `src/core/assetRegistry.js`（全局资产注册表）
- [x] `src/core/renderer.js`（WebGLRenderer、`ACESFilmic`、`EffectComposer`、`UnrealBloomPass`、`BokehPass`）
- [x] `src/core/camera.js`（`OrbitControls` + 5 个电影感平滑过渡预设视角）
- [x] `src/core/lighting.js`（太阳主光、地球冷蓝反光、深空微弱环境光、推进器点光）
- [x] `src/core/textures.js`（2048×1024 平滑程序化地球贴图集、装甲板/磨损/舷窗自发光 PBR 贴图、星光与眩光精灵纹理）
- [x] `src/materials/materialFactory.js`（统一增强 Sculta GLB 导入后的钛合金/拉丝钢/深色散热石墨/镀金箔/舷窗发光等 PBR 材质）
- [x] `src/effects/deepSpace.js`（多层视差星空 + 淡淡深空星云 + 太阳及电影感眩光）
- [x] `src/effects/earth.js`（巨型冰封地球 + 旋转云层 + 自定义 GLSL 菲涅尔大气散射）
- [x] `src/effects/enginePlume.js`（聚变引擎蓝白等离子尾焰 + 马赫环 + 动态脉冲）
- [x] `src/effects/navLights.js`（空间站航行闪烁灯组）
- [x] `src/main.js`（入口装配、主循环、快捷键控制）
- [x] `start.ps1` & `start.bat`（极简本地 HTTP 预览脚本）

### Phase 3：Sculta 逐件独立建模与导出（10 个独立 GLB + 预览自检）
- [x] `station_outer_truss_ring` — 外层双层空间桁架巨环
- [x] `station_habitat_ring` — 中外层加压居住/科研舱环
- [x] `station_mid_ring` — 中层储运/燃料结构环
- [x] `station_radial_spokes` — 8 根主桁架电梯辐条 + 24 根副张力/管线辐条网
- [x] `station_inner_hub_ring` — 内环旋转轴承与中央轮毂
- [x] `station_rim_command_pods` — 外环非对称大型对接/观测指挥舱群
- [x] `station_axial_spine` — 非旋转中央主轴脊梁与舰首指挥舱
- [x] `station_tail_fins` — 尾部 6 翼主稳定器/散热阵列 + 辅助 6 翼
- [x] `station_fusion_thruster` — 尾部磁约束聚变推进主喷口
- [x] `station_comms_and_docking` — 舰首通信天线阵、对接塔与逃生舱群
- [x] 对应编写 10 个独立 `src/assets/station/*.js` 加载与装配模块并注册到 `assetRegistry`

### Phase 4：集成、动态精调与验收
- [x] 全资产装配、GLB 坐标系校验（XZ 平面巨环、Y 轴主轴与尾喷口 `Y=-36.1` 精确咬合）
- [x] 首轮视觉自检与二轮精调（2048×1024 平滑地球海岸线、针尖行星发动机微光、巨型地球弧面构图、辉光阈值与景深收敛、预设镜头优化）
- [x] 本地 HTTP 服务运行（`http://localhost:8080/`），浏览器验收 49/49 HTTP 200、零控制台报错、零 404
- [x] 完成 `AGENT.md` 全量勾选与交付说明
