# TeachDat Editor · 示教数据编辑器

[English](README.md) | **简体中文**

**在线演示**：<https://www.sineva.net.cn/tools/teachdat/>

一个开源的 **三协 SR81xx 搬运机器人** `SR81XX.DAT` 示教数据文件浏览与编辑工具。解析二进制示教文件（大端字节序，支持 4 / 8 / 12 轴），以表格形式浏览、编辑示教点，并可将修改写回 DAT 文件或导出为 CSV。

完全在浏览器本地离线运行——无需连接机器人、无需厂商软件、无需安装。另提供可选的 Tauri 桌面版，支持原生打开/保存对话框和直接原地写回文件。

![TeachDat Editor 界面](docs/images/teachdat-editor.png)

## 为什么做这个项目？

传统查看示教文件的方式是使用 **Buzz5000** 软件。使用它非常麻烦且容易报错：它会尝试连接机器人控制器，连接失败就会弹出错误对话框。

| Buzz5000：“服务器正在运行中”报错 | Buzz5000：通讯错误 |
| --- | --- |
| ![服务器正在运行中报错](docs/images/buzz5000-error-server-busy.png) | ![通讯错误](docs/images/buzz5000-error-communications.png) |

Buzz5000 的示教数据界面本身也只是一个固定列的表格：

![Buzz5000 示教文件编辑器](docs/images/buzz5000-editor.png)

TeachDat Editor 提供**完全相同的功能**——浏览和编辑每个示教点的各轴数值——但完全不依赖控制器和通讯环境，并且界面更好用（拖拽打开、按点名筛选、未保存修改提示、CSV 导出）。

## 功能特性

- **打开 `SR81XX.DAT`**：拖拽或点击选择文件；支持 4 / 8 / 12 轴文件及多点数组记录（如 `STR1_01[1]`）。
- **表格式浏览**：每组坐标一行，浮点轴列 + 末尾两个整数列，与示教器布局一致。
- **行内编辑**任意轴数值，带“有未保存的修改”提示。
- **按点名筛选**，在大文件中快速定位示教点。
- **写回 DAT**：只修改被编辑的数值，其余内容原样保留。
  - 浏览器版：下载为新的 `*.edited.dat` 文件。
  - 桌面版（Tauri）：直接写回当前文件，支持 `Ctrl+S`。
- **导出 CSV**：沿用示教器原始格式（3 位小数）。
- **100% 本地运行**：文件在浏览器/应用内解析，不会上传到任何地方。
- **解析器校验**：内置往返（round-trip）测试，用真实文件验证解析与重新序列化的一致性。

## 下载

Windows 安装包（NSIS `.exe`）与网页版构建 zip 见 [GitHub Releases](https://github.com/robodim/teachdat-editor/releases)。

发版流程：同步版本号（`tauri.conf.json`、`Cargo.toml`、根与各包 `package.json`）→ 提交 → `git tag v0.x.y && git push origin v0.x.y` → CI 自动构建并发布 Release。

## 快速开始

环境要求：[Node.js](https://nodejs.org/)（≥ 22）和 [pnpm](https://pnpm.io/)。

```bash
pnpm install

# Web 版（浏览器）
pnpm dev          # 启动开发服务器
pnpm build        # 生产构建（输出到 apps/web/dist）

# 解析器往返校验
pnpm verify
```

### 桌面版（可选）

桌面版基于 [Tauri 2](https://tauri.app/) 构建，额外需要 Rust 工具链及系统依赖，参见 [Tauri 环境准备指南](https://tauri.app/start/prerequisites/)。

```bash
pnpm desktop        # 开发模式运行桌面应用
pnpm build:desktop  # 打包桌面应用
```

## 仓库结构

pnpm monorepo：

```
teachdat-editor/
├── packages/
│   ├── parser/     # @teachdat/parser — SR81XX.DAT 二进制解析与写入（纯 TS，零依赖）
│   └── editor/     # @teachdat/editor — Vue 3 编辑器组件 + 平台抽象层
├── apps/
│   ├── web/        # @teachdat/web — 浏览器应用（Vue 3 + Vite）
│   └── desktop/    # @teachdat/desktop — Tauri 2 桌面应用（原生对话框、原地保存）
└── docs/images/    # 截图
```
