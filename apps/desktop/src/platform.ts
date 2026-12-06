import { invoke } from '@tauri-apps/api/core';
import { getCurrentWebview } from '@tauri-apps/api/webview';
import { open, save } from '@tauri-apps/plugin-dialog';
import type {
  EditorPlatform,
  OpenedFile,
  SaveOptions,
  SaveResult,
} from '@teachdat/editor';

function fileNameOf(path: string): string {
  return path.split(/[\\/]/).pop() || path;
}

/** 读取本地文件（Rust 命令返回裸字节，JS 侧拿到 ArrayBuffer） */
async function readPath(path: string): Promise<OpenedFile> {
  const data = await invoke<ArrayBuffer>('read_file', { path });
  return { name: fileNameOf(path), path, data };
}

async function writePath(path: string, data: ArrayBuffer): Promise<void> {
  await invoke('write_file', { path, data: Array.from(new Uint8Array(data)) });
}

/** 桌面端实现：系统文件对话框 + 本地文件读写 + 系统级拖入 */
export function createTauriPlatform(): EditorPlatform {
  return {
    name: '桌面端',
    supportsOverwrite: true,

    async openFile(): Promise<OpenedFile | null> {
      const selected = await open({
        multiple: false,
        directory: false,
        filters: [{ name: '示教数据', extensions: ['dat', 'DAT'] }],
      });
      if (typeof selected !== 'string') return null;
      return readPath(selected);
    },

    readPath,

    async saveFile(data: ArrayBuffer, options: SaveOptions): Promise<SaveResult | null> {
      let path = options.currentPath ?? null;
      if (!path) {
        path = await save({
          defaultPath: options.suggestedName,
          filters: [{ name: options.filterName, extensions: options.extensions }],
        });
        if (!path) return null;
      }
      await writePath(path, data);
      return { name: fileNameOf(path), path };
    },

    onDragDrop(handlers) {
      const unlisten = getCurrentWebview().onDragDropEvent((event) => {
        const payload = event.payload;
        if (payload.type === 'enter' || payload.type === 'over') {
          handlers.onEnter?.();
        } else if (payload.type === 'leave') {
          handlers.onLeave?.();
        } else if (payload.type === 'drop') {
          handlers.onLeave?.();
          if (payload.paths.length) handlers.onDrop(payload.paths);
        }
      });
      return () => {
        void unlisten.then((fn) => fn());
      };
    },
  };
}