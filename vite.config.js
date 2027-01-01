import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { offlineBuild } from './build/offline.js';

// base './' lets the built game run from any folder, on Vercel and on itch.io.
export default defineConfig({ base: './', plugins: [react(), offlineBuild()], build: { target: 'es2022', chunkSizeWarningLimit: 1500 } });
