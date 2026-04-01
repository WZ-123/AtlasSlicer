# Atlas Sprite Slicer

跨平台桌面应用，用于从 Atlas 图集中裁切 Sprite 并批量导出。

## 功能

- **三种裁切模式**: 网格切割、自动检测、手动框选
- **背景剔除**: 自动识别或手动选择纯色背景并替换为透明
- **多格式导出**: PNG (含透明通道)、JPEG、WebP
- **自定义命名**: 前缀 + 序号，支持补零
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

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| Ctrl/Cmd + O | 打开图片 |
| 1 / 2 / 3 | 切换裁切模式 |
| 0 | 重置视图 |
| 鼠标滚轮 | 缩放画布 |
| Alt + 拖拽 / 中键拖拽 | 平移画布 |
