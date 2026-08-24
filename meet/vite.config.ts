import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { app, initSocketIO } from './server';

export default defineConfig(() => {
  const meetDir = __dirname;
  const rootDir = path.resolve(meetDir, '..');

  return {
    root: meetDir,
    cacheDir: path.join(rootDir, 'node_modules/.vite-meet'),
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'express-meet-api',
        configureServer(server) {
          server.middlewares.use(app);
          // Initialize Socket.IO after Vite's HTTP server is ready
          // to avoid HTTP/2 engine.io conflicts
          server.httpServer?.on('listening', () => {
            if (server.httpServer) {
              initSocketIO(server.httpServer as any);
            }
          });
        },
      },
    ],
    optimizeDeps: {
      force: true,
    },
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    build: {
      outDir: path.join(rootDir, 'dist'),
      emptyOutDir: false,
      rollupOptions: {
        input: path.resolve(meetDir, 'index.html'),
      },
    },
    server: {
      port: 3000,
      strictPort: true,
      host: '0.0.0.0',
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
