# TeachDat Editor

**English** | [简体中文](README.zh-CN.md)

**Live demo**: <https://www.sineva.net.cn/tools/teachdat/>

An open-source viewer and editor for `SR81XX.DAT` teach data files used by **Sankyo SR81xx transfer robots**. It parses the binary teach file (big-endian, 4 / 8 / 12 axes), lets you browse and edit teach points in a spreadsheet-like table, then write the changes back to a DAT file or export them as CSV.

Runs fully offline in the browser — no robot connection, no vendor software, no installation required. An optional Tauri desktop app provides native open/save dialogs and direct in-place saving.

![TeachDat Editor](docs/images/teachdat-editor.png)

## Why this project?

The traditional way to view teach files is the **Buzz5000** software. Using it is cumbersome and error-prone: it tries to connect to the robot controller and shows error dialogs when the connection fails.

| Buzz5000: "server busy" dialog | Buzz5000: communications error |
| --- | --- |
| ![Server busy error](docs/images/buzz5000-error-server-busy.png) | ![Communications error](docs/images/buzz5000-error-communications.png) |

Buzz5000's teach data view itself is a plain fixed-column grid:

![Buzz5000 Teach Data File Editor](docs/images/buzz5000-editor.png)

TeachDat Editor offers the **same functionality** — browse and edit every teach point and axis value — without any of the controller/communication dependencies, plus a friendlier UI (drag & drop, point-name filtering, unsaved-change indicator, CSV export).

## Features

- **Open `SR81XX.DAT`** by drag & drop or file picker; supports 4 / 8 / 12-axis files and multi-point array records (e.g. `STR1_01[1]`).
- **Spreadsheet-style table**: one row per coordinate group, float axis columns plus the two trailing integer columns, exactly matching the teach pendant layout.
- **Inline editing** of any axis value with an "unsaved changes" indicator.
- **Filter by point name** to quickly locate points in large files.
- **Save back to DAT**: only the edited values change; the rest of the file is preserved as-is.
  - Browser: downloads a new `*.edited.dat` file.
  - Desktop (Tauri): writes back to the current file directly, `Ctrl+S` supported.
- **Export CSV** in the teach pendant's original format (3 decimal places).
- **100% local**: files are parsed in your browser/app; nothing is uploaded anywhere.
- **Parser verification**: a round-trip test suite validates parsing and re-serialization against real files.

## Download

Windows installer (NSIS `.exe`) and a web build zip are available on [GitHub Releases](https://github.com/robodim/teachdat-editor/releases).

Release flow: bump versions (`tauri.conf.json`, `Cargo.toml`, root and package `package.json` files) → commit → `git tag v0.x.y && git push origin v0.x.y` → CI builds and publishes the Release automatically.

## Quick start

Requirements: [Node.js](https://nodejs.org/) (≥ 22) and [pnpm](https://pnpm.io/).

```bash
pnpm install

# Web app (browser)
pnpm dev          # start dev server
pnpm build        # production build (apps/web/dist)

# Parser round-trip verification
pnpm verify
```

### Desktop app (optional)

The desktop app is built with [Tauri 2](https://tauri.app/), which additionally requires the Rust toolchain and platform prerequisites — see the [Tauri prerequisites guide](https://tauri.app/start/prerequisites/).

```bash
pnpm desktop        # run the desktop app in dev mode
pnpm build:desktop  # package the desktop app
```

## Repository layout

pnpm monorepo:

```
teachdat-editor/
├── packages/
│   ├── parser/     # @teachdat/parser — SR81XX.DAT binary parser & writer (pure TS, no deps)
│   └── editor/     # @teachdat/editor — Vue 3 editor component + platform abstraction
├── apps/
│   ├── web/        # @teachdat/web — browser app (Vue 3 + Vite)
│   └── desktop/    # @teachdat/desktop — Tauri 2 desktop app (native dialogs, in-place save)
└── docs/images/    # screenshots
```
