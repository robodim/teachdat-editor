import { createApp } from 'vue';
import { Editor, createBrowserPlatform } from '@teachdat/editor';
import '@teachdat/editor/style.css';

createApp(Editor, { platform: createBrowserPlatform() }).mount('#app');