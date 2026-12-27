import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' lets the built game run from any folder, on Vercel and on itch.io.
export default defineConfig({ base: './', plugins: [react()], build: { target: 'es2022', chunkSizeWarningLimit: 1500 } });
