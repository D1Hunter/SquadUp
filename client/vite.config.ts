import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function resolveServerTarget(): string {
  if (process.env.VITE_API_TARGET) {
    return process.env.VITE_API_TARGET;
  }
  const serverEnvPath = resolve(__dirname, '../server/.env.dev');
  if (existsSync(serverEnvPath)) {
    const content = readFileSync(serverEnvPath, 'utf-8');
    const match = content.match(/^\s*PORT\s*=\s*(\d+)/m);
    if (match?.[1]) {
      return `http://localhost:${match[1]}`;
    }
  }
  return 'http://localhost:3000';
}

const serverTarget = resolveServerTarget();

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          maplibre: ['maplibre-gl'],
          icons: ['lucide-react'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: serverTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/uploads': {
        target: serverTarget,
        changeOrigin: true,
      },
    },
  },
});
