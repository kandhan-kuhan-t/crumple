import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      name: 'Crumple — desktop notes',
      short_name: 'Crumple',
      display: 'standalone',
      start_url: '/',
      background_color: '#f5f2ea',
      theme_color: '#f5f2ea',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    },
  }), cloudflare()],
  build: {
    manifest: true,
    minify: 'terser',
    target: 'es2022',
    terserOptions: { module: true, compress: { passes: 3 } },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
    css: true,
  },
});
