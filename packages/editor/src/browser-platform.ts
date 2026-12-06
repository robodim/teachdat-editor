import type { EditorPlatform, OpenedFile, SaveOptions, SaveResult } from './platform';

/** 浏览器端实现：选择文件用隐藏 input，保存用 Blob 下载 */
export function createBrowserPlatform(): EditorPlatform {
  return {
    name: '纯浏览器端',
    supportsOverwrite: false,

    openFile(): Promise<OpenedFile | null> {
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.dat';
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) {
            resolve(null);
            return;
          }
          resolve({ name: file.name, path: null, data: await file.arrayBuffer() });
        };
        input.oncancel = () => resolve(null);
        input.click();
      });
    },

    async saveFile(data: ArrayBuffer, options: SaveOptions): Promise<SaveResult | null> {
      const blob = new Blob([data], { type: options.mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = options.suggestedName;
      a.click();
      URL.revokeObjectURL(url);
      return { name: options.suggestedName, path: null };
    },
  };
}