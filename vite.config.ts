import { defineConfig } from 'vite';

export default defineConfig({ base: './', server: { port: 1440, strictPort: true }, build: { target: 'es2022', rollupOptions: { input: ['index.html', 'descargas.html'] } } });
