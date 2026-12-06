/** 平台能力抽象：浏览器端走 File/Blob，桌面端走系统对话框与本地文件系统 */

export interface OpenedFile {
  /** 显示用文件名 */
  name: string;
  /** 绝对路径；浏览器端为 null（无法覆盖原文件） */
  path: string | null;
  data: ArrayBuffer;
}

export interface SaveOptions {
  suggestedName: string;
  mime: string;
  filterName: string;
  extensions: string[];
  /** 提供该路径且平台支持覆盖时，直接写入原文件 */
  currentPath?: string | null;
}

export interface SaveResult {
  name: string;
  path: string | null;
}

export interface DragDropHandlers {
  onEnter?(): void;
  onLeave?(): void;
  onDrop(paths: string[]): void;
}

export interface EditorPlatform {
  /** 展示用的平台名称 */
  readonly name: string;
  /** 是否支持直接覆盖已打开的文件 */
  readonly supportsOverwrite: boolean;
  /** 通过系统方式选择文件并读取；用户取消返回 null */
  openFile(): Promise<OpenedFile | null>;
  /** 按绝对路径读取（桌面端拖拽文件用） */
  readPath?(path: string): Promise<OpenedFile>;
  /** 保存文件；用户取消返回 null */
  saveFile(data: ArrayBuffer, options: SaveOptions): Promise<SaveResult | null>;
  /** 订阅系统级拖入事件（桌面端），返回取消订阅函数 */
  onDragDrop?(handlers: DragDropHandlers): () => void;
}