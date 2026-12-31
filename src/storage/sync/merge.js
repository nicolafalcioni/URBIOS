// Unione a tre vie dell'archivio (PURA), tutta da sola: nessuna domanda. `base` = versione da cui sono partiti
// entrambi, `mine` = quella aperta, `theirs` = l'altra.
// Regole: si tiene ciò che è cambiato da una parte sola; ciò che è aggiunto si aggiunge; ciò che è cancellato da una
// parte e rimasto intatto dall'altra si cancella (lo Storico ne ha copia); cancellato e modificato: resta.
// Stesso dato cambiato da entrambi: testi lunghi ed elenchi semplici si tengono tutti e due, altrimenti vale `mine`
// (l'altro resta nello Storico). Senza `base` non si cancella mai nulla.

import { unisciDallApp } from './dallApp.js';
import { measureLabel } from '../../components/patient/measureLabels.js';
import { DEFAULT_RANGE_EMATO } from '../../logic/db_defaults.js';

const DEVICE_KEYS = new Set(['connect']); // impostazioni di QUESTO dispositivo: non viaggiano
const STAMPS = new Set(['updatedAt', 'savedAt', 'lastSavedAt']); // vale la più recente
const NAMES = { pazienti: 'Paziente', visite: 'Visita', schede: 'Scheda', fatture: 'Fattura', agenda: 'Appuntamento', spese: 'Spesa', diet_food_db: 'Alimento', diet_meal_library: 'Ricetta', chef_menus: 'Menù', training_exercise_db: 'Esercizio', formule: 'Formula', studi: 'Studio', soggetti: 'Soggetto' };
const RECORD_DEPTH = 2; // elenchi fino a questa profondità = schede (si nominano nel resoconto); più dentro = dettagli

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isHeavy = (v) => !!v && typeof v === 'object';

export const equal = (a, b) => {
    if (a === b) return true;
    if (!isHeavy(a) || !isHeavy(b) || Array.isArray(a) !== Array.isArray(b)) return false;
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => equal(a[k], b[k]));
};

// elenco di oggetti con id → mappa (gli id ripetuti si numerano, così nessuno sparisce); altrimenti null
const keyed = (list) => {
    if (!Array.isArray(list) || !list.every((x) => isObj(x) && x.id !== undefined && x.id !== null && x.id !== '')) return null;
    const seen = new Map();
    return new Map(list.map((x) => {
        const n = seen.get(String(x.id)) || 0;
        seen.set(String(x.id), n + 1);
        return [n ? `${x.id}\u0000${n}` : String(x.id), x]; // separatore che in un codice non c'è
    }));
};

const norm = (s) => String(s || '').trim().toLowerCase();
const samePerson = (a, b) => norm(a.nome) === norm(b.nome) && norm(a.cognome) === norm(b.cognome);

// dove, fuori dalla scheda, è scritto il codice di un paziente (in più: `terminale.preferiti`, un elenco di codici)
const RIFERIMENTI = [['agenda', 'pid'], ['chef_menus', 'patientId']];

// archivio con i codici cambiati (`nuovi`: posto in elenco → codice), riferimenti compresi; `via` = posti da togliere
const conCodici = (db, nuovi, via = new Set()) => {
    if (!nuovi.size && !via.size) return db;
    const posti = [...keyed(db.pazienti)];
    const da = new Map(posti.filter(([k]) => nuovi.has(k)).map(([k, x]) => [String(x.id), nuovi.get(k)]));
    const cambia = (id) => da.get(String(id)) ?? id;
    const out = { ...db, pazienti: posti.filter(([k]) => !via.has(k)).map(([k, x]) => (nuovi.has(k) ? { ...x, id: nuovi.get(k) } : x)) };
    RIFERIMENTI.forEach(([dove, campo]) => {
        if (Array.isArray(db[dove])) out[dove] = db[dove].map((x) => (da.has(String(x?.[campo])) ? { ...x, [campo]: cambia(x[campo]) } : x));
    });
    if (Array.isArray(db.terminale?.preferiti)) out.terminale = { ...db.terminale, preferiti: db.terminale.preferiti.map(cambia) };
    return out;
};

// Due persone diverse nate con lo stesso codice sui due dispositivi: una prende un codice nuovo (`x-2`, `x-3`...), mai uno occupato.
// Se l'altro archivio l'ha già spostata, si usa lo stesso codice: così nessuno si sdoppia e i dati di due persone non si mescolano.
const separa = (base, mine, theirs) => {
    const mk = keyed(mine?.pazienti), tk = keyed(theirs?.pazienti), bk = keyed(base?.pazienti) || new Map();
    if (!mk || !tk) return [base, mine, theirs];
    const occupati = new Set([bk, mk, tk].flatMap((x) => [...x.keys()]));
    const gia = (dove, radice, p) => [...dove].find(([k, x]) => k.startsWith(`${radice}-`) && /^\d+$/.test(k.slice(radice.length + 1)) && samePerson(x, p))?.[0];
    const nuovi = { b: new Map(), m: new Map(), t: new Map() }, via = new Set();
    for (const [id, m] of mk) {
        const t = tk.get(id), b = bk.get(id);
        if (!t || samePerson(m, t)) continue;
        const radice = String(m.id);
        const diLa = gia(tk, radice, m), diQua = gia(mk, radice, t);
        let nuovo, chi = 't';
        if (diLa && !mk.has(diLa)) [nuovo, chi] = [diLa, 'm'];
        else if (diQua && !tk.has(diQua)) nuovo = diQua;
        else if (!b) {
            let n = 2;
            while (occupati.has(`${radice}-${n}`)) n++;
            occupati.add((nuovo = `${radice}-${n}`));
        } else continue; // stesso paziente con il nome corretto
        nuovi[chi].set(id, nuovo);
        if (b && !bk.has(nuovo) && samePerson(b, chi === 'm' ? m : t)) nuovi.b.set(id, nuovo);
        else if (b) via.add(id); // chi resta su questo codice non si cancella
    }
    return [base && conCodici(base, nuovi.b, via), conCodici(mine, nuovi.m), conCodici(theirs, nuovi.t)];
};

// Eliminare un paziente toglie anche i suoi appuntamenti. Se intanto l'altro dispositivo ci ha lavorato (un appuntamento,
// un menù), torna tutto intero.
const ricuci = (out, base, mine, theirs, recovered) => {
    const lista = (db, k) => (Array.isArray(db?.[k]) ? db[k] : []);
    if (!Array.isArray(out?.pazienti)) return out;
    const codice = (x) => String(x?.id);
    const [qui, la, prima, presenti] = [mine, theirs, base, out].map((db) => new Map(lista(db, 'pazienti').map((p) => [codice(p), p])));
    const pazienti = [...out.pazienti];
    for (const [dove, campo] of RIFERIMENTI) {
        const [vociQui, vociLa, vociPrima] = [mine, theirs, base].map((db) => new Map(lista(db, dove).map((x) => [codice(x), x])));
        for (const x of lista(out, dove)) {
            const pid = String(x?.[campo] ?? '');
            const p = qui.get(pid) || la.get(pid);
            if (!pid || !p || presenti.has(pid)) continue;
            // conta solo il lavoro di chi il paziente ce l'ha ancora: chi l'ha eliminato può ritoccare un suo vecchio menù
            const sua = (qui.has(pid) ? vociQui : vociLa).get(codice(x));
            if (!sua || equal(sua, vociPrima.get(codice(x)))) continue;
            pazienti.push(p);
            presenti.set(pid, p);
            recovered.push(`Paziente ${describe(p)}`);
        }
    }
    // tornati: eliminati da una parte sola
    const tornati = new Set([...presenti.keys()].filter((id) => prima.has(id) && qui.has(id) !== la.has(id)));
    const appunti = new Set(lista(out, 'agenda').map(codice));
    const persi = [...lista(mine, 'agenda'), ...lista(theirs, 'agenda')].filter((a) => {
        const id = String(a?.pid ?? '');
        return tornati.has(id) && !appunti.has(codice(a)) && appunti.add(codice(a));
    });
    return pazienti.length === out.pazienti.length && !persi.length ? out : { ...out, pazienti, ...(persi.length ? { agenda: [...lista(out, 'agenda'), ...persi] } : {}) };
};

export const describe = (v) => {
    if (v === undefined || v === null || v === '') return '(vuoto)';
    if (Array.isArray(v)) return v.every((x) => !isHeavy(x)) ? v.join(', ').slice(0, 140) : `elenco di ${v.length} voci`;
    if (typeof v === 'object') {
        const who = [v.nome, v.cognome].filter(Boolean).join(' ');
        return who || v.titolo || v.title || v.name || (v.data ? `del ${String(v.data).slice(0, 10)}` : '') || (v.numero ? `n. ${v.numero}` : '') || 'blocco di dati';
    }
    return String(v).slice(0, 140);
};

const vuoto = (v) => v === null || v === '';
const isText = (v) => typeof v === 'string' && (v.length > 30 || v.includes('\n'));
// solo dove unire non rovina niente: due elenchi di voci semplici o due testi (non due menù uno dopo l'altro)
const simple = (v) => Array.isArray(v) && v.every((x) => !isHeavy(x));
const canBoth = (a, b) => (simple(a) && simple(b)) || (isText(a) && isText(b));
const both = (a, b) => (Array.isArray(a) ? [...a, ...b.filter((x) => !a.some((y) => equal(x, y)))] : a.includes(b) ? a : b.includes(a) ? b : `${a}\n${b}`);

// `deleted` si passa da un'unione alla successiva: ciò che è stato cancellato non torna con una copia uguale
export const merge3 = (base, mine, theirs, prefix = '', deleted = new Map()) => {
    const conflicts = [];
    const removals = [];
    const recovered = [];
    const additions = []; // schede nuove arrivate dall'altro
    const kept = []; // pazienti non cancellati perché sparivano in troppi insieme

    // l'altro ha tolto qualcosa che qui è rimasto com'era
    const removedThere = (value, ctx) => {
        if (ctx.keep) {
            kept.push(ctx.label);
            return value;
        }
        if (ctx.depth <= RECORD_DEPTH && (ctx.item || isHeavy(value))) removals.push(ctx.label);
        deleted.set(ctx.path.join('/'), value);
        return undefined;
    };

    const walk = (b, m, t, ctx) => {
        if (equal(m, t)) return m;
        if (b !== undefined && equal(t, b)) return m; // cambiato solo qui (anche: cancellato qui)
        if (m === undefined) {
            if (deleted.has(ctx.path.join('/')) && equal(t, deleted.get(ctx.path.join('/')))) return undefined;
            if (b !== undefined) recovered.push(ctx.label); // cancellato qui ma modificato di là: torna
            return t;
        }
        if (t === undefined) {
            if (b === undefined) return m;
            if (equal(m, b)) return removedThere(m, ctx);
            recovered.push(ctx.label); // cancellato di là ma modificato qui: resta
            return m;
        }
        if (ctx.key === 'dallApp' && isObj(m) && isObj(t)) return unisciDallApp(m, t); // si accumula: non si sceglie
        if (isObj(m) && isObj(t)) {
            const out = {};
            new Set([...Object.keys(m), ...Object.keys(t)]).forEach((k) => {
                const v = DEVICE_KEYS.has(k) && !ctx.path.length ? m[k] : walk(isObj(b) ? b[k] : undefined, m[k], t[k], child(ctx, k));
                if (v !== undefined) out[k] = v;
            });
            return out;
        }
        const mk = keyed(m);
        const tk = keyed(t);
        if (mk && tk) return list(keyed(b) || new Map(), mk, tk, ctx);
        const key = ctx.path[ctx.path.length - 1];
        if (b !== undefined && equal(m, b)) return t; // cambiato solo di là
        if (b === undefined && vuoto(m) !== vuoto(t)) return vuoto(m) ? t : m; // senza antenato: ciò che è scritto vale più del vuoto
        if (STAMPS.has(key)) return String(t) > String(m) ? t : m;
        if (key === 'schemaVersion') return Math.max(m, t);
        // le impostazioni dell'app paziente non si incollano una sotto l'altra: il messaggio resta uno
        const tutti = canBoth(m, t) && ctx.path[0] !== 'appPaziente';
        conflicts.push({ id: ctx.id, label: ctx.label, mine: describe(m), theirs: describe(t), tutti, voce: ctx.voce, campi: ctx.campi, path: ctx.path, valori: !isHeavy(m) && !isHeavy(t) });
        return tutti ? both(m, t) : m;
    };

    // il nome di un elenco (pazienti, visite...) non si ripete: lo dice già la voce che contiene
    const child = (ctx, k) => ({ path: [...ctx.path, k], id: `${ctx.id}/${k}`, label: [ctx.label, NAMES[k] ? '' : k].filter(Boolean).join(' · '), depth: ctx.depth, key: k, item: false, voce: ctx.voce, campi: [...ctx.campi, k] });

    const list = (bk, mk, tk, ctx) => {
        const depth = ctx.depth + 1;
        const name = NAMES[ctx.key] || ctx.key || 'Voce';
        const out = [];
        let added = false;
        // l'ordine è di chi ha toccato l'elenco: se qui è rimasto com'era vale quello di là (se no due Mac si rincorrono)
        const untouched = equal([...mk.values()], [...bk.values()]);
        // più di metà dei pazienti spariti in un colpo (archivio azzerato per sbaglio?): non si cancella nessuno
        const gone = [...mk.keys()].filter((id) => bk.has(id) && !tk.has(id) && equal(mk.get(id), bk.get(id)));
        const keep = ctx.key === 'pazienti' && gone.length > 2 && gone.length * 2 > mk.size;
        new Set(untouched ? [...tk.keys(), ...mk.keys()] : [...mk.keys(), ...tk.keys()]).forEach((id) => {
            const m = mk.get(id);
            const t = tk.get(id);
            const b = bk.get(id);
            const label = [ctx.label, `${name} ${describe(m || t)}`].filter(Boolean).join(' · ');
            const item = { path: [...ctx.path, id], id: `${ctx.id}/${id}`, label, depth, key: ctx.key, item: true, keep, ...(depth <= RECORD_DEPTH && NAMES[ctx.key] ? { voce: label, campi: [] } : { voce: ctx.voce, campi: ctx.campi }) };
            const v = walk(b, m, t, item);
            if (v !== undefined) {
                out.push(v);
                if (!m) {
                    added = true;
                    if (depth <= RECORD_DEPTH) additions.push(item.label);
                }
            }
        });
        if (added && ctx.key === 'visite') out.sort((x, y) => String(y.data).localeCompare(String(x.data))); // l'app legge la prima come ultima visita
        return out;
    };

    const [b0, m0, t0] = separa(base, mine, theirs);
    const unito = walk(b0, m0, t0, { path: [], id: prefix, label: '', depth: 0, key: '', item: false, voce: '', campi: [] });
    const data = ricuci(unito, b0, m0, t0, recovered);
    return { data, conflicts, removals, recovered, additions, kept };
};

// cose che l'unione non può sistemare da sola ma il professionista deve sapere
export const warnings = (db) => {
    const out = [];
    const seen = new Set();
    const once = (key, text) => (seen.has(key) ? out.push(text) : seen.add(key));
    (db.pazienti || []).forEach((p) => {
        once(`p|${norm(p.nome)}|${norm(p.cognome)}|${p.dataNascita || ''}`, `Forse c’è due volte lo stesso paziente: ${describe(p)}`);
        (p.fatture || []).forEach((f) => once(`f|${f.prefisso || ''}|${f.numero}|${f.anno}`, `Due fatture con il numero ${f.prefisso || ''}${f.numero}/${f.anno}`));
    });
    return out;
};

const some = (list) => list.slice(0, 2).join(', ') + (list.length > 2 ? ` e altre ${list.length - 2} voci` : '');

// Stesso dato cambiato su due dispositivi: si dice quale e che cosa è rimasto. Dove sono rimasti tutti e due non serve.
const CAMPI = { biva_rz: 'Resistenza (Rz)', biva_xc: 'Reattanza (Xc)', cellulare: 'Telefono', dataNascita: 'Data di nascita', cf: 'Codice fiscale', citta: 'Città', start: 'Data e ora', dur: 'Durata', pid: 'Paziente', cap: 'CAP', status: 'Stato', dietStatus: 'Stato della dieta', pa_max: 'Pressione massima', pa_min: 'Pressione minima', hr: 'Frequenza cardiaca', spo2: 'Saturazione' };
const nomeCampo = ({ voce, campi, path }) => {
    // diete, schede e ricette hanno dentro nomi tecnici: basta dire quale
    if (path.some((k) => /^(diet_|chef_|training_|allenamento$)/.test(k))) return /(Scheda|Ricetta|Alimento|Menù|Esercizio) [^·]*$/.test(voce) ? '' : path.includes('allenamento') ? 'Allenamento' : 'Dieta';
    const k = (campi[campi.length - 1] || '').replace(/^f_/, '');
    if (k.startsWith('pl_')) return `Plica ${measureLabel(k).toLowerCase()}`;
    return CAMPI[k] || DEFAULT_RANGE_EMATO[k]?.label || measureLabel(k).replace(/([a-z])([A-Z])/g, (_, a, b) => `${a} ${b.toLowerCase()}`);
};
const leggibile = (x) => x.replace(/(\d{4})-(\d\d)-(\d\d)T?/g, (x0, a, m, g) => `${g}/${m}/${a}${x0.endsWith('T') ? ' ' : ''}`);
export const scelte = (conflicts) => {
    const out = new Map();
    conflicts.filter((c) => !c.tutti).forEach((c) => {
        const campo = nomeCampo(c);
        const dove = leggibile([c.voce.replace(/^Paziente /, '').replace(' · allenamento', '').replace(/ · (.)/g, (_, x) => `, ${x.toLowerCase()}`) || (c.campi[0] === 'utente' ? 'Profilo' : 'Impostazioni'), campo].filter(Boolean).join(', '));
        const breve = c.valori && campo && !['Dieta', 'Allenamento'].includes(campo) && [c.mine, c.theirs].every((x) => x.length <= 30 && !/^(true|false)$/.test(x));
        if (!out.has(dove)) out.set(dove, `Cambiato su due dispositivi: ${dove}. ${breve ? `Resta ${leggibile(c.mine)}, l’altro era ${leggibile(c.theirs)}` : 'Resta quello di questo dispositivo'}`);
    });
    return [...out.values()];
};

// una riga per dire cosa è successo, senza chiedere niente
export const summary = ({ additions, removals, conflicts = [], kept = [], warnings: notes = [] }) => {
    const [prima, ...altre] = scelte(conflicts);
    return [
        prima && prima + (altre.length ? ` (e ${altre.length > 1 ? `altre ${altre.length} voci` : 'un’altra voce'})` : ''),
        additions.length && `Arrivato: ${some(additions)}`,
        removals.length && `Cancellato: ${some(removals)}`,
        kept.length && `Non ho cancellato ${kept.length} pazienti in un colpo solo`,
        notes[0],
    ].filter(Boolean).join(' · ') || 'Aggiornato con le modifiche dell’altro dispositivo';
};
