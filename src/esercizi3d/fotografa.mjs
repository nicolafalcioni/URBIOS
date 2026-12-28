// Fa le due figure (inizio e punto più lontano) di ogni movimento, disegnandole col lettore dell'app:
// quelle di `nomi.js` vanno in dati/foto/<id>-inizio.webp e -fine.webp; quelle del catalogo principale (`elenco.js`) dentro exerciseImages.js, così ci sono anche senza internet.
// Si lancia a mano dopo `prendi.mjs`, su un computer con Chrome:  node src/esercizi3d/fotografa.mjs [id …]   (senza id: tutte)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { EXERCISE_IMAGES } from '../components/patient/training/data/exerciseImages.js';
import { ELENCO } from './elenco.js';
import { INDICE } from './indice.js';
import { NOMI } from './nomi.js';
import { FIGURE } from './percorsi.js';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', INSIEME = 2;
const DOVE = join(import.meta.dirname, 'dati', 'foto'), chiesti = process.argv.slice(2), principali = [...new Set(Object.values(ELENCO))], ids = chiesti.length ? chiesti : [...principali, ...Object.keys(NOMI)];
const DENTRO = join(import.meta.dirname, '../components/patient/training/data/exerciseImages.js'), dentro = { ...EXERCISE_IMAGES };
mkdirSync(DOVE, { recursive: true });
if (!chiesti.length) for (const f of readdirSync(DOVE)) if (!NOMI[f.replace(/-(inizio|fine)\.webp$/, '')]) rmSync(join(DOVE, f));

const sito = await createServer({ configFile: 'vite.patient.config.js', server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' });
await sito.listen();
const base = `http://127.0.0.1:${sito.httpServer.address().port}/`, profilo = mkdtempSync(join(tmpdir(), 'fotografa-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profilo, '--no-first-run', '--window-size=500,500', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const porta = await new Promise((si, no) => { let t = ''; chrome.stderr.on('data', (d) => { t += d; const m = t.match(/127\.0\.0\.1:(\d+)/); if (m) si(m[1]); }); chrome.on('exit', no); });

// gira nella pagina: una tela sola, un movimento alla volta
const PRONTI = async (cartella) => {
    const { Lettore } = await import('/src/esercizi3d/lettore/lettore.js');
    const tela = document.createElement('canvas'); tela.style.cssText = 'position:fixed;inset:0;width:200px;height:187px'; document.body.append(tela);
    const l = new Lettore(tela, { calmo: true, colori: { muscolo: 0x9ed800, errore: 0, giusto: 0 }, prendi: async (f, signal) => { const r = await fetch(cartella + f, { signal }); if (!r.ok) throw new Error(f); return r.arrayBuffer(); } });
    l.renderer.setPixelRatio(2); l.resize();
    window.scatta = async (id, pesi) => {
        await l.load(id, 'male', pesi);
        l.move = null; cancelAnimationFrame(l.raf); l.raf = 0;
        const { bounds, camera } = l.loaded.skin.clip.header;
        l.look(bounds ? l.whole(camera.from) : l.home);
        const punti = (f) => { l.clock = f; l.draw(); return Float32Array.from(l.loaded.skin.points); }, prima = punti(0);
        let lontano = 0, max = -1;
        for (let f = 0; f < l.frames; f += 3) { const p = punti(f); let d = 0; for (let i = 0; i < p.length; i += 9) d += Math.abs(p[i] - prima[i]) + Math.abs(p[i + 1] - prima[i + 1]) + Math.abs(p[i + 2] - prima[i + 2]); if (d > max) { max = d; lontano = f; } }
        return [0, lontano].map((f) => {
            punti(f); l.renderer.render(l.scene, l.camera);
            const c = document.createElement('canvas'); c.width = tela.width; c.height = tela.height;
            const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(tela, 0, 0);
            return c.toDataURL('image/webp', .82).split(',')[1];
        });
    };
    return true;
};
const pagina = async () => {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${porta}/json/new?${encodeURIComponent(base + 'app.webmanifest')}`, { method: 'PUT' })).json();
    const ws = new WebSocket(webSocketDebuggerUrl), attesa = new Map(); let n = 0;
    await new Promise((si) => { ws.onopen = si; });
    ws.onmessage = (e) => { const m = JSON.parse(e.data); attesa.get(m.id)?.(m); attesa.delete(m.id); };
    return async (testo) => {
        const m = await new Promise((si) => { attesa.set(++n, si); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: testo, awaitPromise: true, returnByValue: true } })); });
        if (m.error || m.result.exceptionDetails) throw new Error(JSON.stringify(m.error || m.result.exceptionDetails.exception?.description || m.result.exceptionDetails));
        return m.result.result.value;
    };
};
const { CARTELLA } = await import('./percorsi.js'), coda = [...ids], falliti = [];
let fatti = 0;
try {
    await Promise.all(Array.from({ length: Math.min(INSIEME, coda.length) }, async () => {
        const js = await pagina();
        while (!(await js("location.protocol === 'http:' && document.readyState === 'complete'"))) await new Promise((si) => setTimeout(si, 200));
        await js(`(${PRONTI})('/${CARTELLA}')`);
        for (let id; (id = coda.shift());) {
            try {
                const due = await js(`scatta(${JSON.stringify(id)}, ${JSON.stringify(INDICE[id].muscoli.map(([, q]) => q))})`);
                if (!NOMI[id]) dentro[id] = due.map((b) => 'data:image/webp;base64,' + b);
                else due.forEach((b, i) => writeFileSync(join(DOVE, `${id}-${FIGURE[i]}.webp`), Buffer.from(b, 'base64')));
                if (++fatti % 100 === 0) console.log(fatti);
            } catch (e) { falliti.push(id + ': ' + e.message.slice(0, 200)); }
        }
    }));
} finally { chrome.kill(); await sito.close(); setTimeout(() => rmSync(profilo, { recursive: true, force: true }), 300); }
writeFileSync(DENTRO, `// GENERATO da src/esercizi3d/fotografa.mjs: le figure in 3D degli esercizi del catalogo principale. Non modificare a mano.
// Chiave = id del movimento (src/esercizi3d/elenco.js); valore = [posizione iniziale, posizione finale].
export const EXERCISE_IMAGES = {
${principali.filter((id) => dentro[id]).map((id) => `    '${id}': [\n${dentro[id].map((s) => `        '${s}',\n`).join('')}    ],\n`).join('')}};
`);
console.log(`${fatti} movimenti fotografati`, falliti);
