// Modifiche a un passo del protocollo già impostato: restano in prova finché non si confermano. Qui che cosa è cambiato e come si uniscono allo studio.
import { CAMPI, EFFETTI, MODELLI, calcolo } from './campione.js';
import { conCaso, regole } from './caso.js';
import { passi } from './percorso.js';

const uguali = (a, b) => a === b || JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const chiavi = (prima, dopo) => [...new Set([...Object.keys(prima), ...Object.keys(dopo)])].filter((k) => !uguali(prima[k], dopo[k]));
export const cambiata = (prima, dopo) => chiavi(prima, dopo).length > 0;
// solo le parti toccate vanno sullo studio di adesso, che nel frattempo può essere cambiato da un altro dispositivo; il registro non perde mai righe
export const unisci = (ora, prima, dopo) => {
    const n = { ...ora };
    chiavi(prima, dopo).forEach((k) => { n[k] = k === 'registro' ? [...(ora.registro || []), ...(dopo.registro || []).slice((prima.registro || []).length)] : dopo[k]; });
    return n;
};
// → [[nome, prima, dopo]] a parole, per chiedere se salvare
export const cosaCambia = (prima, dopo, passo) => {
    const righe = [], piu = (nome, a, b) => { if (a !== b) righe.push([nome, a || '-', b || '-']); }, c = (s) => s.campione || {};
    if (!uguali(c(prima), c(dopo))) {
        const nomeModello = (s) => MODELLI.find((m) => m.id === calcolo(s).modello)?.label, effetto = (s) => EFFETTI.find(([id]) => id === (c(s).effetto || ''))?.[1];
        piu('Test', nomeModello(prima), nomeModello(dopo)); piu('Effetto atteso', effetto(prima), effetto(dopo));
        Object.entries(CAMPI).forEach(([k, [nome, , unita = '', solito = '']]) => { const v = (s) => { const x = String(c(s)[k] ?? '').trim() || solito; return x && unita ? `${x}${unita === '%' ? '' : ' '}${unita}` : x; }; piu(nome, v(prima), v(dopo)); });
    }
    if (passo === 'assegnazione' && conCaso(prima) && conCaso(dopo)) piu('Assegnazione', regole(prima), regole(dopo));
    else {
        const p = new Map(passi(prima).map((x) => [x.id, x])), d = new Map(passi(dopo).map((x) => [x.id, x]));
        [...new Set([...p.keys(), ...d.keys()])].forEach((id) => piu((d.get(id) || p.get(id)).nome, p.get(id)?.breve, d.get(id)?.breve));
    }
    return righe.length || !cambiata(prima, dopo) ? righe : [[passi(dopo).find((x) => x.id === passo)?.nome || 'Protocollo', 'Valori salvati', 'Valori modificati']];
};
