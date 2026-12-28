// I file del 3D: si prendono dal sito dell'app (mai da GitHub), uno alla volta, e restano sul dispositivo per l'uso senza internet.
// Stanno in una cache loro, fuori dall'elenco di sw.js: chi installa l'app non li scarica.
import { INDICE } from './indice.js';
import { NOMI } from './nomi.js';
import { CARTELLA, fileDiUno, fotoDi } from './percorsi.js';

const apri = async (nome) => { try { return await self.caches?.open(nome) ?? null; } catch { return null; } };   // senza https le cache non ci sono: si va in rete
const scarica = async (url, signal) => {
    const r = await fetch(url, { signal });
    if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error('NON_C_E');
    return r.arrayBuffer();
};
const metti = (c, url, b) => c.put(url, new Response(b.slice(0), { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {});   // memoria piena: pazienza

// `dove`: la cartella dell'app che li ospita, vista da questa pagina
export const magazzino = (dove, nomeCache) => {
    const indirizzo = (f) => new URL(dove + CARTELLA + f, document.baseURI).href;
    return {
        prendi: async (f, signal) => {
            const url = indirizzo(f), c = await apri(nomeCache), m = c && await c.match(url, { ignoreVary: true }).catch(() => null);
            if (m) return m.arrayBuffer();
            const b = await scarica(url, signal);
            if (c) await metti(c, url, b);
            return b;
        },
        // tiene sul telefono i file di questi esercizi e toglie tutti gli altri. Se la rete cade riprova la volta dopo
        tieni: async (ids, donna) => {
            const c = await apri(nomeCache); if (!c) return;
            const servono = new Set([...fileDi(ids, donna), ...ids.filter((id) => NOMI[id]).flatMap((id) => fotoDi(id).map((f) => f.slice(CARTELLA.length)))].map(indirizzo));
            for (const r of await c.keys()) if (!servono.delete(r.url)) await c.delete(r);
            for (const url of servono) await metti(c, url, await scarica(url));
        },
    };
};
export const fileDi = (ids, donna) => [...new Set(ids.filter((id) => INDICE[id]).flatMap((id) => fileDiUno(id, INDICE[id].file, donna ? 'f' : 'm')))];
