import { defineConfig } from 'vite';
export default defineConfig({ publicDir: false, build: { emptyOutDir: false, target: 'es2022',
  lib: { entry: 'src/content.ts', formats: ['iife'], name: 'falanther', fileName: () => 'content.js' } } });
