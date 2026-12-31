// Le correzioni dei dati già salvati: valore precedente, valore nuovo, data e motivo restano nell'audit trail (voci con su: 'dati').
// Conta solo ciò che si perderebbe: riempire un campo vuoto o aggiungere un alimento al diario non è una correzione.
import { toNum } from '../../dataExchange/util.js';
import { annota } from './caso.js';
import { disegnoDi, GIORNI } from './catalogo.js';
import { campi, conCluster } from './studio.js';

const pieno = (x) => String(x ?? '').trim() !== '';
const uguali = (a, b) => String(a ?? '').trim() === String(b ?? '').trim() || (Number.isFinite(toNum(a)) && toNum(a) === toNum(b));
const giorno = (d) => (/^\d{4}-\d\d-\d\d$/.test(d) ? d.split('-').reverse().join('/') : d);
const cibo = (c) => (c ? `${c.name}, ${c.weight} g` : '');
export const haDati = (sogg) => Object.values(sogg.valori || {}).some((t) => Object.values(t).some(pieno)) || Object.values(sogg.diari || {}).some((t) => Object.values(t).some((l) => l.length));

// tutto quello che si può correggere di una persona: [chiave, variabile, visita, valore]
const celle = (studio, s) => {
    const caso = disegnoDi(studio).caso && studio.gruppi.length > 1; // con la randomizzazione il braccio ha le sue regole (caso.js) e in cieco non si dice
    return [
        ...(haDati(s) || s.rnd ? [['codice', 'Codice', '', s.codice]] : []), ['sesso', 'Sesso', '', s.sesso], ['eta', 'Età (anni)', '', s.eta], ['consenso', 'Data del consenso informato', '', s.consenso],
        ...(conCluster(studio) ? [['cluster', 'Cluster', '', s.cluster]] : []), ...(caso ? [] : [['gruppo', 'Gruppo', '', studio.gruppi.find((g) => g.id === s.gruppo)?.nome]]),
        ...studio.tempi.flatMap((t) => [
            [`${t.id}|data`, 'Data della visita', t.nome, s.date?.[t.id]],
            ...campi(studio).map((c) => [`${t.id}|v|${c.key}`, `${c.label}${c.unit ? ` (${c.unit})` : ''}`, t.nome, s.valori?.[t.id]?.[c.key]]),
            ...GIORNI.flatMap(([g, nome]) => (s.diari?.[t.id]?.[g] || []).map((c) => [`${t.id}|d|${g}|${c.id}`, `Diario alimentare, ${nome.toLowerCase()}`, t.nome, cibo(c)])),
        ]),
    ];
};
// `salvato` = com'era quando si è aperta la scheda: ciò che lì era vuoto è un primo inserimento e si ritocca liberamente. `ora` → `dopo` = la modifica
export const correzioni = (studio, salvato, ora, dopo) => {
    const c = new Set(celle(studio, salvato).filter(([, , , x]) => pieno(x)).map(([k]) => k)), nuove = new Map(celle(studio, dopo).map(([k, , , x]) => [k, x]));
    if (!nuove.has('codice')) nuove.set('codice', dopo.codice);
    return celle(studio, ora).filter(([k, , , x]) => c.has(k) && pieno(x) && !uguali(x, nuove.get(k))).map(([k, variabile, visita, x]) => ({ variabile, visita, prima: giorno(String(x)), dopo: giorno(String(nuove.get(k) ?? '')) }));
};
const v = (x) => (/^-?\d+\.\d+$/.test(x) ? x.replace('.', ',') : x) || 'nessun valore';
export const inParole = (x) => `${x.variabile}${x.visita ? `, ${x.visita}` : ''}: da ${v(x.prima)} a ${v(x.dopo)}`;
// `torna` = la voce sparisce se si torna indietro con «Annulla l'ultima azione», perché torna tutto com'era (importazioni, eliminazioni)
export const annotaCorrezioni = (studio, codice, lista, motivo, torna) => lista.reduce((s, x) => annota(s, `${codice}, ${inParole(x)}. Motivo: ${motivo}`, 'dati', { dato: { codice, ...x, motivo }, ...(torna ? { torna } : {}) }), studio);
export const annotaSe = (se, cosa) => (studio) => (se ? annota(studio, cosa, 'dati', { torna: true }) : studio);
