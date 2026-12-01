import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // 使用相對路徑，確保部署至 GitHub Pages 子路徑或本機預覽皆可正常載入資源
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true
  },
  preview: {
    port: 4173,
    host: true,
    allowedHosts: true
  }
});
