import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { app, initSocketIO } from './meet/server';

export default defineConfig(() => {
  const rootDir = __dirname;

  return {
    root: rootDir,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'express-meet-api',
        configureServer(server) {
          server.middlewares.use(app);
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
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        input: path.resolve(rootDir, 'meet/index.html'),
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
