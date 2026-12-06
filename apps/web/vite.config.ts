import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// 生产构建部署在 https://www.sineva.net.cn/tools/teachdat/ 子路径下
export default defineConfig(({ command }) => ({
  plugins: [vue()],
  base: command === 'build' ? '/tools/teachdat/' : '/',
}));