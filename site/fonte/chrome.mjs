// Un Chrome senza finestra guidato da schermate.mjs e stampe.mjs, aperto sulla vetrina del programma.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const S = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const cartella = mkdtempSync(join(tmpdir(), 'vetrina-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + cartella, '--no-first-run', '--hide-scrollbars', '--use-angle=metal', '--enable-gpu', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = await new Promise((ok) => { let b = ''; chrome.stderr.on('data', (d) => { b += d; const m = /ws:\/\/\S+/.exec(b); if (m) ok(m[0]); }); });
const pagina = (await (await fetch(`http://127.0.0.1:${new URL(ws).port}/json`)).json()).find((x) => x.type === 'page');
const c = new WebSocket(pagina.webSocketDebuggerUrl); await new Promise((ok) => { c.onopen = ok; });
let id = 0; const attese = new Map(), errori = []; c.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') errori.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300)); attese.get(m.id)?.(m.result || m); attese.delete(m.id); };
export const cmd = (method, params = {}) => new Promise((ok) => { attese.set(++id, ok); c.send(JSON.stringify({ id, method, params })); });
export const js = async (x) => { const r = await cmd('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };

export const guai = errori;
// il tasto con quella scritta (o quel nome)
export const TOCCA = (t) => `const v=[...document.querySelectorAll('button,a,[role=button],.patient-row')].filter(x=>x.getClientRects().length),n=x=>(x.innerText.trim()+' '+(x.getAttribute('aria-label')||'')).replace(/\\s+/g,' ');const e=v.find(x=>x.innerText.trim()===${JSON.stringify(t)})||v.find(x=>n(x).includes(${JSON.stringify(t)}));e?.click();return !!e`;
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
export const vetrina = async (coda = '') => {
    await cmd('Page.navigate', { url: 'http://localhost:5300/vetrina/vetrina.html' + coda });
    for (let k = 0; k < 250 && !await js(`return document.body.innerText.includes('Pino Citosi')`); k++) await S(100);
    await S(500);
};
export const chiudi = async () => { c.close(); chrome.kill(); await S(400); rmSync(cartella, { recursive: true, force: true }); process.exit(0); };
