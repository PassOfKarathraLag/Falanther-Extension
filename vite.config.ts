import { defineConfig } from 'vite';
export default defineConfig({ build: { target: "es2022", modulePreload: false, rollupOptions: {
  input: { sw: 'src/sw.ts', popup: 'popup.html', options: 'options.html', friction: 'friction.html', guide: 'guide.html', verify: 'verify.html', offscreen: 'offscreen.html' },
  output: { entryFileNames: '[name].js' } } } });
