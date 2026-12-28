import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Il programma per il sito (vedi vetrina.jsx): esce in dist-vetrina/, da cui schermate.mjs ricava le schermate.
export default defineConfig({
    root: import.meta.dirname, base: './', cacheDir: resolve('node_modules/.vite-vetrina'),
    plugins: [
        // solo woff2 per le icone, e niente caratteri di Google: il sito non chiama nessuno
        { name: 'leggeri', enforce: 'pre', transform: (css, id) => (!/\.css/.test(id) ? null : css.replace(/@import\s+url\([^)]*fonts\.googleapis[^)]*\);?/g, '').replace(/(format\("woff2"\))[^;]*;/, (m, a) => (/phosphor/.test(id) ? a + ';' : m))) },
        { name: 'archivio-finto', enforce: 'pre', resolveId: (id) => (/storage\/ArchiveProvider$/.test(id) ? resolve(import.meta.dirname, 'vetrina-archivio.js') : null) },
        react(),
    ],
    resolve: { alias: { 'plotly.js/dist/plotly': 'plotly.js-dist-min' } },
    build: { outDir: resolve(import.meta.dirname, '../../dist-vetrina'), emptyOutDir: true, target: 'esnext', chunkSizeWarningLimit: 9999, rollupOptions: { input: resolve(import.meta.dirname, 'vetrina.html') } },
});
