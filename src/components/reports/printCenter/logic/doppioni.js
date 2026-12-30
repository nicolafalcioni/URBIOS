// Un contenuto, un proprietario: quando più documenti stanno nella stessa stampa, ognuno toglie quello che mostra già un altro.
// Visita = numeri, esami, valutazione; Grafici = disegni di quella visita; Andamento = confronto nel tempo.
// Si toglie solo se il proprietario è davvero acceso, sulla stessa visita e con quel blocco pieno: nel dubbio resta.
// Un documento da solo resta completo. Il testo non si cancella: il blocco si nasconde (data-doppio), così le modifiche a mano restano.
import { bivaDi, findVisit, ageAt, keyFigures, sexOf, visitsOf } from './visits.js';
import { graficiCorpo, storiaCorpo } from '../../../../logic/corpoGrafici.js';
import { getComposition } from '../../../../views/analisi/logic/composition.js';
import { refertoVecchio } from '../../../../views/analisi/logic/somatotypeInterpretation.js';

// chi tiene il contenuto, dal primo all'ultimo
const PROPRIETARI = {
    indici: ['visita', 'grafici'],
    'tab-metodi': ['visita', 'grafici'], // formule, kg e densità dei due metodi
    'tab-bia': ['visita', 'grafici'], // massa magra e grassa stimate dalla bioimpedenza
    'tab-rzxc': ['visita', 'grafici'],
    'disegni-bia': ['grafici', 'visita', 'andamento'],
    'disegni-forma': ['grafici', 'visita', 'andamento'],
    'gauge-bmi': ['grafici', 'visita'],
    'gauge-fm': ['grafici', 'visita'],
    'gauge-whtr': ['grafici', 'visita'],
    'gauge-pha': ['grafici', 'visita'],
    referto: ['visita', 'andamento'],
    trend: ['andamento', 'grafici'],
};
const DISEGNI = /^(disegni|gauge)-/; // due copie dello stesso tipo (due viste) si dividono solo i disegni

const metodi = (d) => ['A', 'B'].every((m) => parseFloat(d[`risultati_metodo_${m}`]?.fm_percent) > 0);
const forma = (p, v, sesso) => graficiCorpo(storiaCorpo(p, v.data, null, v.date), p, sesso).length > 0;
const referto = (v) => !!v.data.somatotipo_interpretazione && !refertoVecchio(v.data.somatotipo_interpretazione);

// cosa mostra un documento preso da solo: [{ k: blocco, visita: id (o '*' se non dipende da una visita) }]
export const contenuti = (item, { patient: p, draft = null }) => {
    const o = item.opts || {};
    const out = [];
    if (item.type === 'visita' || item.type === 'grafici') {
        const v = findVisit(p, draft, o.visitId);
        if (!v) return out;
        const d = v.data;
        const k = keyFigures(d, p);
        const biva = bivaDi(d, p);
        const add = (key, ok = true) => ok && out.push({ k: key, visita: v.id });
        const comp = getComposition(d, d, p.sesso, ageAt(p, v.date));
        const numeri = !!(k.peso || k.bmi || k.fm || k.ffm || k.pha);
        if (item.type === 'visita') {
            const view = ['tabella', 'cruscotto', 'sintesi'].includes(o.view) ? o.view : 'completo';
            const pieno = view === 'completo' || view === 'tabella';
            add('indici', numeri);
            add('tab-metodi', pieno && metodi(d));
            add('tab-bia', pieno && !!biva?.stime);
            add('tab-rzxc', pieno && k.pha > 0);
            add('disegni-bia', view === 'sintesi' ? !!biva?.stime : view !== 'tabella' && !!(biva?.stime || biva?.vettore));
            if (view === 'completo' || view === 'cruscotto') {
                add('disegni-forma', forma(p, v));
                add('referto', referto(v) && forma(p, v));
            }
            if (view === 'cruscotto') {
                add('gauge-bmi', k.bmi > 0);
                add('gauge-fm', k.fm > 0);
                add('gauge-whtr', k.whtr > 0);
                add('gauge-pha', k.pha > 0);
            }
        } else {
            if (o.page1 !== false) {
                add('indici', numeri);
                add('tab-metodi', !!(comp.A && comp.B) && metodi(d));
                add('gauge-bmi', k.bmi > 0);
                add('gauge-fm', comp.fm > 0);
                add('gauge-whtr', k.whtr > 0);
            }
            add('disegni-forma', o.page2 !== false && forma(p, v, sexOf(p)));
            if (o.page3 !== false) {
                add('gauge-pha', k.pha > 0);
                add('disegni-bia', k.pha > 0 && !!biva?.stime);
                add('tab-bia', k.pha > 0 && !!biva?.stime);
                add('tab-rzxc', k.pha > 0);
                const date = new Set([...(p.visite || []).map((x) => String(x.data)), String(v.date)]);
                if (date.size > 1) out.push({ k: 'trend', visita: '*' });
            }
        }
    }
    if (item.type === 'andamento') {
        const visite = [...visitsOf(p, draft)].sort((a, b) => new Date(a.date) - new Date(b.date));
        if (!visite.length) return out;
        const view = ['tabella', 'confronto'].includes(o.view) ? o.view : 'completo';
        const last = visite[visite.length - 1];
        // «prima e ora» ha solo il primo e l'ultimo valore: vale come andamento solo con due visite
        const tutto = view === 'tabella' || (view === 'confronto' ? visite.length === 2 : o.charts !== false || o.table !== false);
        if (tutto && visite.length > 1) out.push({ k: 'trend', visita: '*' });
        if (view === 'completo' && o.charts !== false) {
            const bia = visite.map((v) => ({ v, b: bivaDi(v.data, p) })).filter((x) => x.b);
            const ultima = [...bia].reverse().find((x) => x.b.stime) || bia[bia.length - 1];
            if (ultima) out.push({ k: 'disegni-bia', visita: ultima.v.id });
            if (forma(p, last)) {
                out.push({ k: 'disegni-forma', visita: last.id });
                if (referto(last)) out.push({ k: 'referto', visita: last.id });
            }
        }
    }
    return out;
};

// per ogni documento i blocchi da nascondere: { [item.id]: ['disegni-bia', …] }
export const doppioni = (items, ctx) => {
    const accesi = items.filter((it) => it.on).map((it, i) => ({ it, i, c: contenuti(it, ctx) }));
    const out = {};
    accesi.forEach(({ it, i, c }) => {
        const via = c.filter(({ k, visita }) => accesi.some((altro) => {
            if (altro.it === it || !altro.c.some((x) => x.k === k && x.visita === visita)) return false;
            const [suo, mio] = [altro.it.type, it.type].map((t) => PROPRIETARI[k].indexOf(t));
            return suo < mio || (suo === mio && altro.i < i && DISEGNI.test(k));
        })).map((x) => x.k);
        // senza più nessuna scala va via anche il loro titolo
        const scale = c.filter((x) => x.k.startsWith('gauge-'));
        if (it.type === 'visita' && scale.length && scale.every((x) => via.includes(x.k))) via.push('gauges');
        if (via.length) out[it.id] = via;
    });
    return out;
};

// nasconde nell'HTML i blocchi tolti (e mostra i sostituti `data-senza`); richiamata più volte dà lo stesso risultato
export const segna = (html, via = []) =>
    String(html || '').replace(/<[a-z][a-z0-9]*\b[^>]*\sdata-(blocco|senza)="([^"]+)"[^>]*>/gi, (tag, tipo, key) => {
        const pulito = tag.replace(/\sdata-doppio(="[^"]*")?/g, '');
        return (tipo === 'blocco') === via.includes(key) ? pulito.replace(/>$/, ' data-doppio="">') : pulito;
    });

// lo stesso documento con la stessa fonte e la stessa vista c'è già? (le pagine libere possono ripetersi)
export const gemello = (items, nuovo, vista = (x) => x.opts?.view) => {
    if (['nota', 'lab', 'quaderno'].includes(nuovo.type)) return null;
    const chiave = (x) => [x.type, vista(x) || '', ...['visitId', 'schedaId', 'invoiceId', 'menuId'].map((k) => String(x.opts?.[k] ?? ''))].join('|');
    return items.find((x) => x !== nuovo && chiave(x) === chiave(nuovo)) || null;
};
