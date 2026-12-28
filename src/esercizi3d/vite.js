// I dati del 3D non passano da Vite né da public/ (che è condivisa col programma, un file unico): in sviluppo si servono da qui,
// nella build dell'app paziente si copiano accanto. Il programma del professionista li legge dall'app paziente, già sullo stesso sito.
import { cpSync, createReadStream, statSync } from 'node:fs';
import { join } from 'node:path';
import { CARTELLA as DOVE } from './percorsi.js';

const DATI = join(import.meta.dirname, 'dati'), CARTELLA = DOVE.slice(0, -1);
// anche per altre cartelle di file già pronti (le icone degli alimenti, vite.patient.config.js)
export const servi = (DATI, CARTELLA) => ({
    name: 'servi-' + CARTELLA, apply: 'serve',
    configureServer(server) {
        server.middlewares.use((req, res, next) => {
            const via = decodeURIComponent(req.url.split('?')[0]), k = via.indexOf('/' + CARTELLA + '/');
            if (k < 0) return next();
            const file = join(DATI, via.slice(k + CARTELLA.length + 2));
            if (via.includes('..') || !statSync(file, { throwIfNoEntry: false })?.isFile()) { res.writeHead(404); return res.end(); }
            res.writeHead(200, { 'Content-Type': file.endsWith('.webp') ? 'image/webp' : 'application/octet-stream' });
            createReadStream(file).pipe(res);
        });
    },
});
export const servi3D = () => servi(DATI, CARTELLA);
export const copia3D = (uscita) => cpSync(DATI, join(uscita, CARTELLA), { recursive: true });
