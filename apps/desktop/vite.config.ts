import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Tauri 要求固定端口，且不要清屏（Rust 侧日志还要看）
export default defineConfig({
  plugins: [vue()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  build: {
    target: 'chrome105',
    minify: 'esbuild',
    sourcemap: false,
  },
});