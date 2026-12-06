import { createApp } from 'vue';
import { Editor } from '@teachdat/editor';
import '@teachdat/editor/style.css';
import { createTauriPlatform } from './platform';

createApp(Editor, { platform: createTauriPlatform() }).mount('#app');