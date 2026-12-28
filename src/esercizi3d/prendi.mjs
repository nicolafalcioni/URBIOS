// Prende dalla raccolta i file di tutti i movimenti che hanno un nome (`elenco.js` e `nomi.js`), sempre dallo stesso commit, e scrive `indice.js`.
// Si lancia a mano, da computer e con la rete:  node src/esercizi3d/prendi.mjs [cartella con la raccolta già scaricata]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { ELENCO } from './elenco.js';
import { NOMI } from './nomi.js';
import { COMMIT } from './commit.js';
import { fileDiUno } from './percorsi.js';

const ARCHIVIO = 'https://codeload.github.com/cihataykas/talktofit-3d-exercises/tar.gz/' + COMMIT;
const QUI = import.meta.dirname, DATI = join(QUI, 'dati'), FOTO = 'foto';   // `foto/` la scrive `fotografa.mjs`
let copia = process.argv[2];
if (!copia) {
    copia = mkdtempSync(join(tmpdir(), 'esercizi3d-'));
    execFileSync('curl', ['-fsSL', ARCHIVIO, '-o', join(copia, 'tutto.tgz')], { stdio: 'inherit' });
    execFileSync('tar', ['-xzf', join(copia, 'tutto.tgz'), '-C', copia, '--strip-components=1']);
}
const leggi = (f) => readFileSync(join(copia, f));

const presi = new Map();   // percorso → byte
const prendi = (f) => {
    if (!presi.has(f)) {
        const b = leggi('data/' + f), dove = join(DATI, f);
        mkdirSync(dirname(dove), { recursive: true });
        if (!existsSync(dove) || !readFileSync(dove).equals(b)) writeFileSync(dove, b);
        presi.set(f, b.length);
        return b;
    }
    return leggi('data/' + f);
};
const testa = (b) => JSON.parse(b.subarray(8, b.readUInt32LE(4)).toString('utf8'));

const catalogo = new Map(JSON.parse(leggi('data/catalog.json')).map((e) => [e.id, e])), indice = {};
for (const id of [...new Set([...Object.values(ELENCO), ...Object.keys(NOMI)])]) {
    const e = catalogo.get(id);
    if (!e) throw new Error('Nella raccolta non c’è ' + id);
    const file = {};
    for (const [s, corpo] of [['m', 'male'], ['f', 'female']]) {
        const clip = `clips/${id}-${corpo}.bin`, h = testa(prendi(clip));
        const pezzi = [...new Set([h.prop, h.stationary, ...(h.pieces || []).map(([n]) => n), ...(h.rigid || [])].filter(Boolean))].map((n) => 'equipment/' + n);
        file[s] = [h.rig, ...pezzi.map((n) => n.slice(10))];
        fileDiUno(id, file, s).forEach(prendi);
    }
    indice[id] = { muscoli: e.muscles.map((m) => [m.name, m.share]), errori: e.mistakes.map((m) => [m.id, m.region, m.label]), file };
}
// via quello che non serve più
for (const d of existsSync(DATI) ? readdirSync(DATI).filter((x) => x !== FOTO && !x.startsWith('.')) : []) for (const f of readdirSync(join(DATI, d))) if (!presi.has(d + '/' + f)) rmSync(join(DATI, d, f));
writeFileSync(join(QUI, 'indice.js'), `// Scritto da prendi.mjs: non modificare a mano.\nexport const INDICE = {\n${Object.entries(indice).map(([id, x]) => `${JSON.stringify(id)}:${JSON.stringify(x)}`).join(',\n')}\n};\n`);
writeFileSync(join(QUI, 'licenze', 'esercizi3d-MIT.txt'), leggi('LICENSE'));
writeFileSync(join(QUI, 'licenze', 'gym3d-MIT.txt'), leggi('data/equipment/gym3d-LICENSE.txt'));
if (!process.argv[2]) rmSync(copia, { recursive: true, force: true });
const mb = (l) => (l.reduce((t, f) => t + presi.get(f), 0) / 1048576).toFixed(1);
console.log(`${Object.keys(indice).length} esercizi, ${presi.size} file, ${mb([...presi.keys()])} MB (uomo ${mb([...new Set(Object.entries(indice).flatMap(([id, x]) => fileDiUno(id, x.file, 'm')))])}, donna ${mb([...new Set(Object.entries(indice).flatMap(([id, x]) => fileDiUno(id, x.file, 'f')))])})`);
