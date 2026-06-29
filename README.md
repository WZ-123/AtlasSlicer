# Atlas Sprite Slicer

跨平台桌面应用，用于从 Atlas 图集中裁切 Sprite 并批量导出。

## 功能

- **三种裁切模式**: 网格切割、自动检测、手动框选
- **背景剔除**: 自动识别或手动选择纯色背景并替换为透明
- **多格式导出**: PNG (含透明通道)、JPEG、WebP
- **自定义命名**: 前缀 + 序号，支持补零
- **RPG 角色预设**: 四向 4 帧行走/奔跑/通用动作预设，并可按动作、方向、帧号导出命名
- **画布交互**: 缩放、平移、实时预览
- **深色/浅色主题**: 一键切换

## 技术栈

- Electron + React 19 + TypeScript
- HeroUI v3 + Tailwind CSS v4
- Sharp (图像处理)
- Zustand (状态管理)
- Vite (构建工具)

## 开发

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
npm run dist
```

## RPG 4x4 角色切图预设

在网格切割中选择：

- `四向行走 4 帧`
- `四向奔跑 4 帧`
- `通用四向动作`
- `通用单行动作`

四向预设会使用 4 行 4 列、无偏移、无间距。行顺序是 `down`、`left`、`right`、`up`，列顺序是第 1 到第 4 帧。单行动作预设使用 1 行 4 列，用于倒地、受击等不需要方向的动作。

导出时将 `命名` 设为 `切片标签`，即可得到：

```text
walk_down_01.png
walk_down_02.png
walk_down_03.png
walk_down_04.png
run_up_01.png
harvest_down_01.png
knockdown_01.png
...
```

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| Ctrl/Cmd + O | 打开图片 |
| 1 / 2 / 3 | 切换裁切模式 |
| 0 | 重置视图 |
| 鼠标滚轮 | 缩放画布 |
| Alt + 拖拽 / 中键拖拽 | 平移画布 |
