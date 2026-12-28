// Carica i moduli del programma nei test: passano da Vite perché importano file senza estensione e JSON.
import { fileURLToPath } from 'node:url';
import { after } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), configFile: false, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
export const carica = (percorso) => vite.ssrLoadModule(`/src/${percorso}`);
