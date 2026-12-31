// Questionari di chi fa lo studio: domande a scelta con punteggio, più il modulo Google.
// questionario = { id, nome, intro, risposte:[{t,p}], domande:[{ id, testo, tipo:'comune'|'num'|'altre', risposte, inversa, unit }], calcolo:'somma'|'media'|'no' }
import { toNum } from '../../dataExchange/util.js';

export const SCALE = [
    ['Sì, No', [['No', 0], ['Sì', 1]]],
    ['Frequenza, 0-4', [['Mai', 0], ['Raramente', 1], ['A volte', 2], ['Spesso', 3], ['Sempre', 4]]],
    ['Accordo, 1-5', [['Per niente d’accordo', 1], ['Poco d’accordo', 2], ['Né d’accordo né in disaccordo', 3], ['D’accordo', 4], ['Del tutto d’accordo', 5]]],
    ['Intensità, 0-3', [['Per niente', 0], ['Poco', 1], ['Abbastanza', 2], ['Molto', 3]]],
].map(([nome, r]) => [nome, r.map(([t, p]) => ({ t, p }))]);

// «Mai = 0, A volte = 1» oppure una per riga; senza numeri i punti partono da 0
export const leggiRisposte = (testo) => {
    const pezzi = String(testo || '').split(/\n|;|,(?!\d)/).map((x) => x.trim()).filter(Boolean);
    const out = pezzi.map((x, i) => { const m = x.match(/^(.*?)\s*=\s*(-?\d+(?:[.,]\d+)?)$/); return m ? { t: m[1].trim(), p: toNum(m[2]) } : { t: x, p: i }; }).filter((r) => r.t);
    return out.filter((r, i) => out.findIndex((x) => x.t === r.t) === i);
};
export const scriviRisposte = (r = []) => r.map((x) => `${x.t} = ${String(x.p).replace('.', ',')}`).join('\n');
// una domanda per riga: il numero davanti si toglie, lo mette URBIOS
export const leggiDomande = (testo) => String(testo || '').split('\n').map((x) => x.trim().replace(/^(\d{1,3}[.)-]|[-•*])\s*/, '')).filter(Boolean);

export const chiave = (q, d) => `${q.id}_${d.id}`;
const risposteDi = (q, d) => (d.tipo === 'altre' ? d.risposte || [] : q.risposte || []);
export const domandeCampi = (q) => q.domande.map((d, i) => (d.tipo === 'num'
    ? { key: chiave(q, d), label: `${i + 1}. ${d.testo}`, domanda: d.testo, type: 'num', unit: d.unit || '', dec: 1 }
    : { key: chiave(q, d), label: `${i + 1}. ${d.testo}`, domanda: d.testo, type: 'cat', options: risposteDi(q, d).map((r) => r.t) }));
export const totaleKey = (q) => `${q.id}_tot`;
export const haTotale = (q) => q.calcolo !== 'no' && q.domande.some((d) => d.tipo !== 'num');
// Senza tutte le risposte non c'è totale
export const totale = (q, valori = {}) => {
    const punti = q.domande.filter((d) => d.tipo !== 'num').map((d) => {
        const l = risposteDi(q, d), r = l.find((x) => x.t === valori[chiave(q, d)]);
        if (!r) return NaN;
        const p = l.map((x) => x.p);
        return d.inversa ? Math.min(...p) + Math.max(...p) - r.p : r.p;
    });
    if (!punti.length || punti.some((x) => !Number.isFinite(x))) return NaN;
    const s = punti.reduce((a, b) => a + b, 0);
    return q.calcolo === 'media' ? s / punti.length : s;
};
export const estremi = (q) => {
    const l = q.domande.filter((d) => d.tipo !== 'num').map((d) => risposteDi(q, d).map((r) => r.p)).filter((p) => p.length);
    const [a, b] = [Math.min, Math.max].map((f) => l.reduce((s, p) => s + f(...p), 0));
    return q.calcolo === 'media' ? [a / l.length, b / l.length] : [a, b];
};
export const nuovaDomanda = (q, testo, extra) => ({ id: Math.max(0, ...q.domande.map((d) => Number(d.id) || 0)) + 1, testo, tipo: 'comune', ...extra });
export const haRisposte = (studio, q) => studio.soggetti.some((s) => Object.values(s.valori || {}).some((v) => q.domande.some((d) => String(v[chiave(q, d)] ?? '').trim())));

// IPAQ, forma breve. Regole: «Guidelines for Data Processing and Analysis of the IPAQ», novembre 2005, sezioni 5 e 7.
export const IPAQ = [['vig', 'Attività intense', 8], ['mod', 'Attività moderate', 4], ['cam', 'Cammino', 3.3]];
export const ipaq = (n) => {
    const v = IPAQ.map(([k, , met]) => ({ met, g: n[`ipaq_${k}_g`], m: n[`ipaq_${k}_g`] === 0 ? 0 : n[`ipaq_${k}_m`] }));
    if (v.some((x) => !(x.g >= 0 && x.g <= 7) || !(x.m >= 0)) || v.reduce((a, x) => a + x.m, 0) > 960) return { met: NaN, livello: '' };
    const [vig, mod, cam] = v.map((x) => (x.m < 10 ? { met: x.met, g: 0, m: 0 } : { ...x, m: Math.min(180, x.m) }));
    const met = [vig, mod, cam].reduce((a, x) => a + x.met * x.m * x.g, 0), giorni = vig.g + mod.g + cam.g;
    const alto = (vig.g >= 3 && met >= 1500) || (giorni >= 7 && met >= 3000);
    const medio = (vig.g >= 3 && vig.m >= 20) || (mod.m >= 30 ? mod.g : 0) + (cam.m >= 30 ? cam.g : 0) >= 5 || (giorni >= 5 && met >= 600);
    return { met, livello: alto ? 'Alto' : medio ? 'Moderato' : 'Basso' };
};

// Script per script.google.com: crea il modulo con il codice al posto del nome e senza raccolta delle email.
export const scriptModulo = (titolo, campi) => {
    const s = (x) => JSON.stringify(String(x ?? ''));
    const voce = (c) => (c.type === 'cat' && c.options?.length ? `  f.addMultipleChoiceItem().setTitle(${s(c.domanda || c.label)}).setChoiceValues(${JSON.stringify(c.options)}).setRequired(true);` : `  f.addTextItem().setTitle(${s(c.domanda || (c.unit ? `${c.label} (${c.unit})` : c.label))}).setRequired(true);`);
    return [
        'function creaModulo() {', `  var f = FormApp.create(${s(titolo || 'Questionario')});`, '  f.setCollectEmail(false);',
        '  f.setDescription("Scrivi solo il codice che ti è stato dato. Non inserire nome, email o telefono.");',
        '  f.addTextItem().setTitle("Codice").setRequired(true);', ...campi.map(voce),
        '  Logger.log("Da mandare ai partecipanti: " + f.getPublishedUrl());', '  Logger.log("Per modificarlo: " + f.getEditUrl());', '}',
    ].join('\n');
};
