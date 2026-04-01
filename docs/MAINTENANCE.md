# Atlas Sprite Slicer — 系统维护文档

## 1. 项目概览

| 属性 | 值 |
|------|-----|
| 项目名称 | atlas-sprite-slicer |
| 版本 | 1.0.0 |
| 运行时 | Electron (Chromium + Node.js) |
| 前端框架 | React 19 + HeroUI v3 + Tailwind CSS v4 |
| 图像处理 | Sharp (Node.js 原生模块) |
| 状态管理 | Zustand |
| 构建工具 | Vite 8 + vite-plugin-electron |
| 打包工具 | electron-builder |
| 语言 | TypeScript (全栈) |

---

## 2. 目录结构

```
Slicer/
├── electron/                         # Electron 主进程代码
│   ├── main.ts                       # 主进程入口
│   ├── preload.ts                    # 预加载脚本 (IPC 桥接)
│   └── services/
│       ├── fileManager.ts            # 文件对话框与图片 I/O
│       ├── autoDetector.ts           # Sprite 自动检测算法
│       └── imageProcessor.ts         # 图像裁切与导出处理
├── src/                              # 渲染进程代码 (React)
│   ├── main.tsx                      # React 入口
│   ├── App.tsx                       # 主布局组件
│   ├── index.css                     # 全局样式 (Tailwind + HeroUI)
│   ├── vite-env.d.ts                 # Vite 类型声明
│   ├── types/
│   │   └── index.ts                  # 全局 TypeScript 类型定义
│   ├── stores/
│   │   └── slicerStore.ts            # Zustand 全局状态管理
│   └── components/
│       ├── Toolbar.tsx               # 顶部工具栏
│       ├── ImageUploader.tsx         # 图片上传（拖拽 / 文件对话框）
│       ├── AtlasCanvas.tsx           # 主画布（图片渲染 + 交互）
│       ├── GridSettings.tsx          # 网格切割参数面板
│       ├── AutoDetectSettings.tsx    # 自动检测参数面板
│       ├── BackgroundPicker.tsx      # 背景剔除设置面板
│       ├── SpritePreview.tsx         # 切片缩略图预览列表
│       └── ExportPanel.tsx           # 导出设置与操作面板
├── build/                            # 打包资源（图标等）
├── package.json                      # 项目依赖与脚本
├── tsconfig.json / tsconfig.node.json # TypeScript 配置
├── vite.config.ts                    # Vite 构建配置
├── electron-builder.yml              # 打包分发配置
└── index.html                        # HTML 入口
```

---

## 3. 进程架构

本应用遵循 Electron 的双进程架构：

```
┌──────────────────────────────────────────────────────────────┐
│  主进程 (Main Process)  —  Node.js 环境                      │
│                                                              │
│  electron/main.ts        创建窗口、注册 IPC 处理器            │
│  services/fileManager    文件对话框、图片读取、临时文件管理     │
│  services/autoDetector   连通区域检测算法（Sharp 读像素）       │
│  services/imageProcessor 图像裁切、背景剔除、格式转换、文件保存  │
│                                                              │
│  依赖：sharp, electron, fs, path                              │
└──────────────────────┬───────────────────────────────────────┘
                       │  IPC (contextBridge)
                       │  preload.ts 暴露 electronAPI
┌──────────────────────┴───────────────────────────────────────┐
│  渲染进程 (Renderer Process)  —  浏览器环境                   │
│                                                              │
│  React 应用 (src/)                                           │
│  UI 组件：Toolbar, AtlasCanvas, GridSettings, ExportPanel 等  │
│  状态管理：Zustand (slicerStore)                              │
│  画布交互：HTML5 Canvas API                                   │
│                                                              │
│  依赖：react, @heroui/react, zustand, tailwindcss            │
└──────────────────────────────────────────────────────────────┘
```

**安全约束**：渲染进程启用 `contextIsolation: true` 和 `nodeIntegration: false`，所有 Node.js 操作必须通过 `preload.ts` 暴露的 IPC 接口。

---

## 4. 主进程组件详解

### 4.1 `electron/main.ts` — 主进程入口

**职责**：创建 BrowserWindow、加载渲染页面、注册所有服务模块。

- 窗口尺寸：默认 1400×900，最小 1000×700
- 开发模式加载 Vite Dev Server URL；生产模式加载 `dist/index.html`
- 调用 `setupFileManager()`、`setupImageProcessor()`、`setupAutoDetector()` 注册 IPC 处理器
- macOS 特殊处理：`window-all-closed` 不退出，`activate` 时重新创建窗口

### 4.2 `electron/preload.ts` — IPC 桥接层

**职责**：通过 `contextBridge.exposeInMainWorld` 向渲染进程暴露安全的 API。

| 方法 | IPC 频道 | 说明 |
|------|---------|------|
| `openFile()` | `dialog:openFile` | 弹出系统文件选择对话框，返回 ImageInfo |
| `saveDroppedFile(dataUrl, fileName)` | `file:saveDropped` | 保存拖拽文件到临时目录，返回 ImageInfo |
| `selectDirectory()` | `dialog:selectDirectory` | 弹出目录选择对话框 |
| `autoDetectSprites(path, bgColor, tolerance)` | `image:autoDetect` | 执行 Sprite 自动检测 |
| `exportSprites(params)` | `image:export` | 批量裁切导出 |
| `onExportProgress(callback)` | `export:progress` | 监听导出进度（事件监听） |

### 4.3 `electron/services/fileManager.ts` — 文件管理服务

**职责**：处理所有文件 I/O 操作。

- **`dialog:openFile`**：调用 `dialog.showOpenDialog` 选择图片文件，通过 `readImageInfo()` 读取文件并使用 Sharp 获取元数据（尺寸、格式），将文件转为 Base64 DataURL 返回
- **`file:saveDropped`**：接收渲染进程传来的 DataURL，解码为 Buffer，保存到系统临时目录 `%TEMP%/atlas-slicer/`，返回带有完整路径的 ImageInfo
- **`dialog:selectDirectory`**：调用 `dialog.showOpenDialog` 选择导出目录
- **`readImageInfo(filePath)`**：内部工具函数，读取文件 → Sharp 获取 metadata → 生成 DataURL → 返回 ImageInfo 对象

**支持的图片格式**：PNG、JPEG、WebP、BMP、TIFF、GIF

### 4.4 `electron/services/autoDetector.ts` — 自动检测服务

**职责**：从 Atlas 图集中自动识别所有 Sprite 的边界矩形。

**算法流程**：
1. 使用 Sharp 将图像转换为 RGB raw 像素数据（移除 Alpha）
2. **背景色推断**：若 bgColor 为 `'auto'`，取图像四角像素的平均 RGB 值作为背景色
3. **背景掩码生成**：遍历所有像素，计算每个像素与背景色的欧几里得距离，距离 ≤ tolerance 标记为背景
4. **连通区域扫描**（BFS）：逐像素扫描，对每个未访问的非背景像素执行 BFS 洪泛填充，记录连通区域的最小包围矩形
5. **过滤噪点**：宽或高 < 4px 的区域被过滤
6. **排序**：按从上到下、从左到右的顺序排列结果，Y 轴容差 10px 用于处理同行 Sprite 的微小位置偏差

**性能说明**：使用 `Uint8Array` 位图进行标记，避免 Set 等高开销结构。大图（如 4096×4096）处理时间约 1-3 秒。

### 4.5 `electron/services/imageProcessor.ts` — 图像处理服务

**职责**：执行批量裁切、背景剔除和格式转换。

**导出流程（`image:export`）**：
1. 遍历所有待导出区域
2. 使用 `sharp(imagePath).extract()` 裁切指定区域
3. 若启用背景剔除，调用 `removeBackground()` 处理
4. 根据目标格式调用 `.png()` / `.jpeg({ quality })` / `.webp({ quality })` 转换
5. 写入目标文件，文件名格式为 `{prefix}_{paddedIndex}.{ext}`
6. 每处理一个区域，通过 `webContents.send('export:progress', percent)` 推送进度

**背景剔除算法（`removeBackground()`）**：
1. 使用 Sharp 确保图像有 Alpha 通道
2. 推断或使用指定的背景色
3. 遍历所有像素，计算与背景色的 RGB 欧几里得距离
4. 距离 ≤ tolerance 的像素 Alpha 设为 0（透明）
5. 输出为 PNG Buffer（保留透明通道）

---

## 5. 渲染进程组件详解

### 5.1 `src/types/index.ts` — 类型定义

| 类型 | 说明 |
|------|------|
| `ImageInfo` | 图片信息：path、dataUrl、width、height、format、size |
| `BoundingBox` | 矩形区域：id、x、y、width、height |
| `SpriteRegion` | 扩展 BoundingBox，增加 selected 和 label 字段 |
| `SliceMode` | 裁切模式枚举：`'grid' \| 'auto' \| 'manual'` |
| `ExportFormat` | 导出格式枚举：`'png' \| 'jpeg' \| 'webp'` |
| `GridSettings` | 网格切割参数：模式、行列数、单元尺寸、间距、偏移 |
| `BackgroundSettings` | 背景剔除参数：启用、模式、颜色、容差 |
| `ExportSettings` | 导出设置：格式、质量、前缀、序号、补零位数、输出目录 |
| `ExportParams` | 导出请求参数（传递给主进程的完整参数包） |
| `ExportResult` | 导出结果：成功标志、导出数量、错误列表 |
| `ElectronAPI` | 主进程暴露的 IPC 接口类型声明 |

### 5.2 `src/stores/slicerStore.ts` — 全局状态管理

使用 Zustand 管理全局状态，包含以下状态切片：

| 状态 | 类型 | 说明 |
|------|------|------|
| `image` | `ImageInfo \| null` | 当前加载的图片 |
| `mode` | `SliceMode` | 当前裁切模式 |
| `gridSettings` | `GridSettings` | 网格切割参数 |
| `bgSettings` | `BackgroundSettings` | 背景剔除参数 |
| `exportSettings` | `ExportSettings` | 导出设置 |
| `sprites` | `SpriteRegion[]` | 当前检测到/绘制的切片列表 |
| `zoom` / `panX` / `panY` | `number` | 画布缩放和平移状态 |
| `isProcessing` | `boolean` | 是否正在处理 |
| `exportProgress` | `number` | 导出进度百分比 |

**关键行为**：
- `setImage()` 会同时重置 sprites、zoom、pan 状态
- `setMode()` 会清空 sprites（切换模式时重置选区）
- `setZoom()` 限制范围在 0.1 ~ 10 倍

### 5.3 `src/App.tsx` — 主布局

布局结构：
- 顶部：`Toolbar`（固定高度 48px）
- 主区域（flex 水平分割）：
  - 左侧（flex-1）：未加载图片显示 `ImageUploader`，已加载显示 `AtlasCanvas`
  - 右侧（固定 320px）：设置面板 + 切片预览 + 导出面板

### 5.4 `src/components/Toolbar.tsx` — 工具栏

**功能**：
- 打开 / 更换图片按钮
- 三种裁切模式切换按钮组（网格 / 自动 / 手动）
- 重置视图按钮
- 缩放比例显示
- 切片数量标记
- 图片信息显示（尺寸、格式、大小）
- 深色 / 浅色主题切换

**键盘快捷键**（在非输入框焦点时生效）：
- `Ctrl/Cmd + O`：打开文件
- `1` / `2` / `3`：切换裁切模式
- `0`：重置视图

### 5.5 `src/components/ImageUploader.tsx` — 图片上传

**功能**：
- 拖拽区域：支持将图片文件直接拖入窗口
- 文件选择按钮：通过系统对话框选择
- 拖拽时视觉反馈（边框变色）

**拖拽处理流程**：
1. 用户拖拽文件到窗口
2. FileReader 将文件读取为 DataURL
3. 通过 IPC `saveDroppedFile()` 发送到主进程
4. 主进程保存为临时文件并返回完整路径 + 元数据
5. 存入全局状态

### 5.6 `src/components/AtlasCanvas.tsx` — 主画布

**职责**：这是应用的核心交互组件，负责所有视觉渲染和用户操作。

**画布渲染**（requestAnimationFrame 驱动）：
1. 清除画布
2. 应用 translate(panX, panY) + scale(zoom) 变换
3. 绘制原始图像
4. 根据当前模式叠加绘制：
   - Grid 模式：绘制网格线和半透明填充
   - Auto / Manual 模式：绘制 sprite 边界矩形、标签、选中状态
   - Manual 模式额外绘制调整手柄
5. 绘制正在绘制中的矩形（虚线框）

**交互操作**：
- 鼠标滚轮：以光标为中心缩放（0.1x ~ 10x）
- Alt + 左键拖拽 / 中键拖拽：平移画布
- 左键拖拽（Manual 模式）：绘制新矩形选区
- 左键拖拽已有选区（Manual 模式）：移动选区
- 拖拽手柄（Manual 模式）：调整选区大小

**网格切片自动生成**：
- 当模式为 Grid 时，根据 `gridSettings` 自动计算所有切片区域并更新 `sprites`
- 支持两种模式：按行列数均分 / 按像素尺寸分割
- 考虑间距 (spacingX/Y) 和偏移 (offsetX/Y)

### 5.7 `src/components/GridSettings.tsx` — 网格切割设置

- 行列模式 / 像素模式切换（Switch）
- 行列模式：设置行数和列数
- 像素模式：设置单元格宽高（px）
- 通用设置：水平/垂直间距、X/Y 偏移量

### 5.8 `src/components/AutoDetectSettings.tsx` — 自动检测设置

- 色彩容差滑块（1 ~ 200）
- 开始检测按钮（触发 IPC 调用）
- 功能说明文字

### 5.9 `src/components/BackgroundPicker.tsx` — 背景剔除设置

- 启用/禁用开关
- 自动识别 / 手动选色模式切换
- 手动模式提供颜色选择器（`<input type="color">`）
- 容差滑块（0 ~ 200）

### 5.10 `src/components/SpritePreview.tsx` — 切片预览

- 缩略图列表（每个切片通过 Canvas 裁切原图渲染 56×56 预览）
- 勾选/取消勾选单个切片
- 全选/取消全选按钮
- 显示选中数/总数
- Manual 模式下提供删除按钮

### 5.11 `src/components/ExportPanel.tsx` — 导出面板

- 格式选择：PNG (透明) / JPEG / WebP
- 文件名前缀、起始序号、补零位数设置
- JPEG/WebP 质量滑块（1 ~ 100）
- 保存路径选择（系统目录对话框）
- 导出进度条
- 导出按钮（显示待导出数量）

---

## 6. IPC 通信接口汇总

| 频道 | 方向 | 参数 | 返回值 |
|------|------|------|--------|
| `dialog:openFile` | 渲染 → 主 | 无 | `ImageInfo \| null` |
| `file:saveDropped` | 渲染 → 主 | `(dataUrl, fileName)` | `ImageInfo \| null` |
| `dialog:selectDirectory` | 渲染 → 主 | 无 | `string \| null` |
| `image:autoDetect` | 渲染 → 主 | `(imagePath, bgColor, tolerance)` | `BoundingBox[]` |
| `image:export` | 渲染 → 主 | `ExportParams` | `ExportResult` |
| `export:progress` | 主 → 渲染 | `number` (0-100) | — (事件推送) |

---

## 7. 构建与打包配置

### 7.1 `vite.config.ts`

- `@vitejs/plugin-react`：React JSX 转换与 Fast Refresh
- `@tailwindcss/vite`：Tailwind CSS v4 编译
- `vite-plugin-electron/simple`：编译 Electron 主进程和预加载脚本
- Sharp 声明为 external（不由 Vite 打包，运行时由 Node.js 加载）

### 7.2 `electron-builder.yml`

- `asarUnpack`：Sharp 和 @img 原生模块解压到 asar 外部
- Windows：NSIS 安装包（x64），支持自定义安装目录
- macOS：DMG 镜像（x64 + arm64），分类为图形设计
- Linux：AppImage（x64）
- `npmRebuild: true`：构建时自动重编译原生模块

---

## 8. 开发与调试

```bash
# 安装依赖
npm install

# 开发模式（Vite HMR + Electron 热重启）
npm run dev

# 仅构建（不打包）
npm run build

# 构建并打包为安装程序
npm run dist
```

**调试技巧**：
- 渲染进程：在 Electron 窗口中按 `Ctrl+Shift+I` 打开 DevTools
- 主进程：终端输出会显示 IPC 错误和 Sharp 处理异常
- 画布性能：大图建议先缩小观察，AtlasCanvas 使用 requestAnimationFrame 驱动渲染

---

## 9. 依赖说明

| 依赖 | 版本 | 用途 |
|------|------|------|
| `electron` | ^41 | 桌面应用运行时 |
| `react` / `react-dom` | ^19 | UI 框架 |
| `@heroui/react` / `@heroui/styles` | ^3 | UI 组件库（前身 NextUI） |
| `tailwindcss` / `@tailwindcss/vite` | ^4 | 原子化 CSS 工具 |
| `sharp` | ^0.34 | 高性能 Node.js 图像处理（libvips 绑定） |
| `zustand` | ^5 | 轻量级 React 状态管理 |
| `framer-motion` | ^12 | 动画库（HeroUI 依赖） |
| `vite` | ^8 | 前端构建工具 |
| `vite-plugin-electron` | ^0.29 | Electron + Vite 集成 |
| `electron-builder` | ^26 | 跨平台打包分发 |
| `typescript` | ^6 | 类型系统 |
