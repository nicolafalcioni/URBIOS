import { mergeConfig } from 'vite';
import base from './vite.config.js';

// Solo sviluppo: University da sola su http://localhost:5302, senza archivio né password. La build resta quella di vite.config.js.
export default mergeConfig(base, {
  cacheDir: 'node_modules/.vite-university', // cache separata: gira insieme al programma
  server: { port: 5302, strictPort: true },
  plugins: [{ name: 'university-in-radice', apply: 'serve', configureServer: (s) => { s.middlewares.use((req, _res, next) => { if (/^\/(\?|$)/.test(req.url)) req.url = '/src/university/locale/index.html'; next(); }); } }],
});
