# LAYOUT.md — 空间坐标系、区域划分与资产清单

## 1. 坐标系约定

- **Sculta 建模坐标系**：Z-up（右手系，`+Z` 朝舰首，`−Z` 朝推进器尾喷口，旋转巨环位于 `XY` 平面，单位 `m` 按比例 `1 单位 ≈ 100 m` 缩放设计）。
- **Three.js 渲染坐标系**：Y-up（右手系）。Sculta 导出 glTF/GLB 时自动将 Z-up 转换为 Y-up：
  - Sculta `(x, y, z)` → Three.js `(x, z, -y)`
  - 因此在 `stationRoot` 局部坐标系中：
    - 巨环位于局部 **`XZ` 平面**，绕局部 **`Y` 轴**旋转
    - 主轴脊梁沿局部 **`Y` 轴**延伸（`+Y` 为舰首，`−Y` 为尾喷口）
  - 装配时将 `stationRoot` 整体旋转到电影视角姿态（舰首朝右前，尾喷口朝左后方），精确还原 `地球.png` 中的雄伟构图。

---

## 2. 场景总布局（Three.js 世界坐标）

| 区域 | 对象 | 世界坐标 `(X, Y, Z)` | 尺寸 / 半径 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| 前景核心 | `stationRoot`（领航员空间站） | `(6, 1, 0)` | 巨环直径 `53.6`，轴长 `~48` | 姿态倾斜 `rot ≈ (-0.36, 0.22, -1.08)`，微幅飘浮呼吸 |
| 巨型背景 | `earthGroup`（真实 NASA 冰感冷调地球） | `(-178, -124, -405)` | 地表 `R=148`，云层 `R=149.1`，大气 `R=153.3` | 360° 无缝真实卫星贴图集，占左下锚点突出前景空间站 |
| 光源锚点 | `sunGroup`（太阳与眩光） | `(-235, 32, -310)` | 眩光精灵覆盖 | 从地球左上方边缘逆光掠射空间站桁架 |
| 深空背景 | `deepSpaceGroup`（星空+星云） | `(0, 0, 0)` | 包围半径 `900–1500` | 多层冷暖星点 + 极淡星云带 |

---

## 3. 空间站 10 个独立资产清单（Sculta 局部坐标，单位：u）

### A. 旋转巨环总成 (`wheelAssembly`，绕局部轴缓慢自转)

| `assetId` | 中文名 | `sourceFile` | GLB 路径 | Sculta 径向 / Z 范围 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `station_outer_truss_ring` | 外层双层空间桁架巨环 | `src/assets/station/outerTrussRing.js` | `models/outer_truss_ring.glb` | `R: 21.8–26.0`, `Z: -1.7..+1.7` | 48 段双层开放式空间桁架、斜撑、加固节点 |
| `station_habitat_ring` | 加压居住/科研舱环 | `src/assets/station/habitatRing.js` | `models/habitat_ring.glb` | `R: 19.3–21.8`, `Z: -1.1..+1.1` | 24 节模块化加压舱、对接波纹环、发光舷窗带 |
| `station_mid_ring` | 中层储运/燃料结构环 | `src/assets/station/midRing.js` | `models/mid_ring.glb` | `R: 10.6–12.8`, `Z: -1.25..+1.25` | 双环桁架、12 组低温球形/柱形储罐、装甲护板 |
| `station_radial_spokes` | 径向桁架与张力辐条网 | `src/assets/station/radialSpokes.js` | `models/radial_spokes.glb` | `R: 4.5–23.8`, `Z: -1.0..+1.0` | 8 根主重型电梯桁架 + 24 根副双轨张力辐条 |
| `station_inner_hub_ring` | 内环旋转轴承与轮毂 | `src/assets/station/innerHubRing.js` | `models/inner_hub_ring.glb` | `R: 2.3–5.4`, `Z: -2.4..+2.4` | 巨型轴承齿圈、径向加强肋、状态光环 |
| `station_rim_command_pods` | 外环大型对接与观测舱 | `src/assets/station/rimCommandPods.js` | `models/rim_command_pods.glb` | `R: 22.4–27.2`, `Z: -2.6..+2.6` | 4 处非对称外凸大型对接坞、观景穹顶与悬臂雷达 |

### B. 固定主轴与推进总成 (`spineAssembly`，微幅姿态漂移)

| `assetId` | 中文名 | `sourceFile` | GLB 路径 | Sculta 径向 / Z 范围 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `station_axial_spine` | 中央主轴脊梁与舰首 | `src/assets/station/axialSpine.js` | `models/axial_spine.glb` | `R: 0–3.2`, `Z: -31.5..+10.5` | 分段桁架主脊、球形燃料舱簇、舰首装甲鼻锥 |
| `station_tail_fins` | 尾部六翼稳定器与散热阵列 | `src/assets/station/tailFins.js` | `models/tail_fins.glb` | `R: 1.9–10.2`, `Z: -29.0..-13.5` | 6 片主后掠桁架散热翼 + 6 片前组辅助小翼 |
| `station_fusion_thruster` | 磁约束聚变推进主喷口 | `src/assets/station/fusionThruster.js` | `models/fusion_thruster.glb` | `R: 0–3.8`, `Z: -36.5..-30.0` | 分级散热喷管、外置磁约束线圈、等离子内腔 |
| `station_comms_and_docking` | 通信天线阵、对接塔与逃生舱 | `src/assets/station/commsAndDocking.js` | `models/comms_and_docking.glb` | `R: 0–7.5`, `Z: -11.5..+13.5` | 抛物面高增益天线、相控阵雷达、逃生舱集群 |

---

## 4. 防穿模与接缝校验约束

1. `station_inner_hub_ring` 内孔半径 `R_in = 2.3` > `station_axial_spine` 在 `Z = -2.4..+2.4` 段外径 `R = 2.05`，留有 `0.25` 旋转轴承间隙，旋转绝不穿模。
2. `station_radial_spokes` 从 `R = 4.6` 伸至 `R = 23.8`，端点准确锚入 `inner_hub_ring`、`mid_ring`、`habitat_ring`、`outer_truss_ring` 的结构加强环内，无悬空。
3. `station_rim_command_pods` 底座严格贴合 `outer_truss_ring` 的 `R = 22.8–26.0` 主梁节点。
4. `station_tail_fins` 根部紧锁在 `station_axial_spine` 尾段基座环（`R = 2.1`），向后外掠展开。
5. `station_fusion_thruster` 法兰在 `Z = -30.5` 与 `station_axial_spine` 尾端 `Z = -31.5` 紧密咬合。
6. 引擎等离子尾焰起点位于 `Z = -36.0`（Three.js 局部 `Y = -36.0`），向 `−Y` 方向延展 `26` 单位。

---

## 5. 相机预设视角（快捷键 `1–5`、`R` 复位）

| 键位 | 名称 | 构图重点 |
| :--- | :--- | :--- |
| `1` | 电影全景（默认） | 参考 `地球.png`：巨型冰封地球盘踞左下背景，空间站斜向横跨画面右侧 |
| `2` | 巨环桁架特写 | 近距掠过外层双层桁架、居住舱发光舷窗带与大型对接舱 |
| `3` | 推进器与六翼尾舵 | 低角度仰视尾喷口、发光等离子马赫环与六片后掠散热翼，远景带巨型地球 |
| `4` | 中央枢纽与辐条网 | 近距观赏旋转轴承内环、径向张力辐条阵与通信天线阵 |
| `5` | 地球弧面远眺 | 从空间站背侧越过桁架眺望冰封地球晨昏线与太阳眩光 |
