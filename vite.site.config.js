import { createReadStream, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { defineConfig } from 'vite';

// Sito in locale. "professionista/" rimanda al server di sviluppo; "paziente/" è servita da qui, com'è online, prendendola
// da dist-patient (npm run build:patient); "vetrina/" serve solo a site/fonte/schermate.mjs. Da un altro indirizzo Safari dimezza le animazioni dei riquadri finché non ci si clicca.
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg', '.gif': 'image/gif' };

export default defineConfig({
  root: 'site',
  cacheDir: '../node_modules/.vite-site',
  plugins: [{
    name: 'porte-locali',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const via = decodeURIComponent(new URL(req.url, 'http://x').pathname);   // già senza «..»
        if (via.startsWith('/professionista')) { res.writeHead(302, { Location: 'http://localhost:5199/' }); return res.end(); }
        const [, parte, resto] = via.match(/^\/(paziente|vetrina|schermate)\/(.*)$/) || [];
        if (!parte) return next();
        const file = join(import.meta.dirname, { paziente: 'dist-patient', vetrina: 'dist-vetrina', schermate: 'site/schermate' }[parte], resto || 'patient.html');
        if (via.includes('..') || resto === 'sw.js' || !statSync(file, { throwIfNoEntry: false })?.isFile()) { res.writeHead(404); return res.end(); }   // niente cache in locale
        res.writeHead(200, { 'Content-Type': TIPI[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        createReadStream(file).pipe(res);
      });
    },
  }],
});
