import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Hosts the preview proxy may send in the Host header. The sandbox id rotates,
// so only the wildcard suffix is added, and only in the Base44 preview sandbox.
const previewHosts = [];
if (process.env.BASE44_PREVIEW_MODE === '1' && process.env.BASE44_SANDBOX_HOST_DOMAIN) {
  previewHosts.push(`.${process.env.BASE44_SANDBOX_HOST_DOMAIN}`);
}
// Vite appends this itself on newer versions; listing it explicitly keeps older
// 6.x releases working too.
const envHosts = (process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS || '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  root: 'web',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: [...previewHosts, ...envHosts],
    watch: { usePolling: true, interval: 300 },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: false,
      },
    },
  },
});
