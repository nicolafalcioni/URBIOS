// «Il paziente non mangia questo»: la richiesta di modifiche a una dieta che c'è già e la lettura della risposta.
// L'AI manda solo i pasti che cambiano: tutto il resto del piano resta com'è, alternative e grammi compresi. Pura (niente React).
import { FORMAT_NAME, FORMAT_VERSION, redactText } from './promptBuilder';
import { leggiJson } from './responseParser';
import { defaultChoice } from './dietSection';
import { foodValues, matchFood, normalize } from './foodMatcher';
import { dayTotals, planSummary, withGrams } from '../components/patient/diet/guided/guidedLogic';
import { calcolaPasto, totaliPasto } from '../components/patient/diet/logic/macroPasto';
import { genId } from '../components/patient/shared/planCommon';

const MAX_G = 1500, MAX_GIORNI = 14, MAX_ALIMENTI = 25;
const testo = (v) => String([].concat(v || []).join(', ')).trim();

// Ciò che si è toccato nell'anteprima della dieta, in parole. scelta: { giorno, pasto, nome, g, fai: 'cambia' | 'togli', con, ovunque }; senza nome è tutto il pasto
export const righeScelte = (scelte = []) => scelte.map((s) => {
    const dove = s.ovunque ? (s.nome ? `In ogni giorno e pasto in cui c'è` : `Ogni giorno, ${s.pasto}`) : `${s.giorno}, ${s.pasto}`, con = String(s.con || '').trim().replace(/\s+/g, ' ').slice(0, 200);
    if (!s.nome) return s.fai === 'togli' ? `${dove}: togli tutti gli alimenti e proponi un pasto diverso${con ? ` (${con})` : ''}.` : `${dove}: cambia tutto il pasto${con ? `, così: ${con}` : ''}.`;
    const cosa = `${s.nome}${s.ovunque ? '' : ` (${s.g} g)`}`;
    return s.fai === 'togli' ? `${dove}: togli ${cosa}, senza metterne un altro al suo posto.` : `${dove}: sostituisci ${cosa} con ${con || 'un alimento simile'}.`;
});

// i pasti cambiati che non erano fra quelli scelti: si segnalano, l'AI doveva lasciarli stare
export const fuoriScelta = (cambi, scelte, days) => {
    if (!scelte.length) return [];
    const chiave = (g, p) => `${normalize(g)}|${normalize(p)}`;
    const attesi = new Set(scelte.flatMap((s) => (s.ovunque ? days.flatMap((d) => d.meals.filter((m) => (s.nome ? m.items.some((i) => normalize(i.name) === normalize(s.nome)) : normalize(m.title) === normalize(s.pasto))).map((m) => chiave(d.title, m.title))) : [chiave(s.giorno, s.pasto)])));
    return cambi.filter((c) => !attesi.has(chiave(c.giorno, c.pasto)));
};

// il piano nuovo senza i cambi rifiutati: quei pasti tornano com'erano. rifiutati: ['giorno|pasto']
export const senzaCambi = (days, nuovi, rifiutati) => nuovi.map((d) => {
    const era = days.find((x) => x.id === d.id);
    return { ...d, meals: d.meals.map((m) => (rifiutati.includes(`${d.title}|${m.title}`) ? era?.meals.find((x) => x.id === m.id) || (era ? null : m) : m)).filter(Boolean) };
});

export const chiediModifiche = ({ patient, calc = {}, targets, days, richiesta, requestId }) => {
    const salute = [['Allergie e intolleranze', patient.allergie], ['Patologie', patient.patologie], ['Farmaci', patient.farmaci]].map(([l, v]) => [l, testo(v)]).filter(([, v]) => v);
    const kcal = Math.round(Number(targets?.kcal) || 0);
    const formato = {
        format: FORMAT_NAME, version: FORMAT_VERSION, richiesta: requestId, paziente_id: String(patient.id),
        modifiche: [{ giorno: days[0]?.title || 'Giorno 1', pasto: days[0]?.meals[0]?.title || 'Pranzo', motivo: '<perché, in poche parole>', alimenti: [{ nome: '<alimento>', grammi: 0 }] }],
        avvisi: ['<eventuale avviso>'],
    };
    return `Sei un assistente per un professionista della nutrizione. Devi modificare una dieta già pronta secondo le richieste qui sotto, toccando il meno possibile.

RICHIESTE:
${redactText(richiesta, patient).trim()}

PAZIENTE (anonimo): ${calc.sex === 'F' ? 'donna' : calc.sex === 'M' ? 'uomo' : 'sesso non indicato'}, ${calc.age || '?'} anni, ${calc.weight || '?'} kg, ${calc.height || '?'} cm.
${salute.map(([l, v]) => `${l}: ${redactText(v, patient)}.`).join('\n')}
${kcal ? `OBIETTIVO: ${kcal} kcal al giorno, carboidrati ${targets.c}% / proteine ${targets.p}% / grassi ${targets.f}%.` : ''}

DIETA ATTUALE:
${redactText(planSummary(days), patient)}

REGOLE:
- Rispondi con UN solo blocco di codice JSON, nel formato qui sotto, senza testo prima o dopo.
- In "modifiche" metti SOLO i pasti che cambiano. Di ogni pasto che cambia scrivi l'elenco COMPLETO degli alimenti, anche quelli che restano uguali (con lo stesso identico nome).
- "giorno" e "pasto" vanno scritti identici a come sono qui sopra. Se la stessa modifica vale per ogni giorno scrivi "giorno": "tutti".
- Se serve un giorno che non c'è (es. Sabato), usa il suo nome e scrivi solo i pasti diversi da "${days[0]?.title || 'Giorno 1'}": gli altri li copia URBIOS da lì.
- Quando la richiesta indica un giorno, un pasto o un alimento preciso cambia solo quello: gli altri alimenti dello stesso pasto restano identici, grammi compresi se possibile.
- Il pasto cambiato deve avere calorie e macro vicini a quelli di prima.
- Nomi degli alimenti semplici, comuni e in italiano, senza marche. Grammi a crudo.
- Se un alimento è insolito aggiungi "valori_100g": {"kcal":0,"p":0,"c":0,"f":0}. Non scrivere altre calorie.
- Rispetta sempre allergie, intolleranze, patologie e farmaci. Se una richiesta è in contrasto, non farla e spiegalo in "avvisi".

FORMATO:
\`\`\`json
${JSON.stringify(formato, null, 2)}
\`\`\``;
};

// → { ok, fatal, days, cambi: [{ giorno, pasto, nuovo, motivo, tolti, messi, grammi, kcalDa, kcalA }], note }
// pareggia: nei pasti cambiati ricalcola i grammi perché calorie e macro restino quelli di prima
export const leggiModifiche = (raw, { patient, days, foodIndex, requestId, targets, pareggia = false }) => {
    const res = { ok: false, fatal: null, days, cambi: [], note: [] };
    const { obj, errore } = leggiJson(raw);
    if (errore) return { ...res, fatal: errore };
    if (obj.format !== FORMAT_NAME) return { ...res, fatal: 'Questa non è la risposta alla richiesta di URBIOS: copiala tutta, dalla prima all’ultima parentesi.' };
    if (obj.paziente_id !== undefined && String(obj.paziente_id) !== String(patient.id)) return { ...res, fatal: 'Questa risposta è di un altro paziente: non cambio niente.' };
    if (obj.richiesta && requestId && obj.richiesta !== requestId) res.note.push('La risposta è di una richiesta precedente: controlla che sia quella giusta.');
    if (!Array.isArray(obj.modifiche)) return { ...res, fatal: 'Nella risposta non ci sono modifiche da applicare.' };

    const di = (o, ...k) => { for (const x of k) if (o?.[x] !== undefined) return o[x]; return undefined; };
    let dopo = days.map((d) => ({ ...d, meals: d.meals.map((m) => ({ ...m })) }));

    const alimento = (a, prima) => {
        const nome = String(di(a, 'nome', 'name') || '').trim().slice(0, 120);
        const g = Math.round(parseFloat(String(di(a, 'grammi', 'g') ?? '').replace(',', '.')) * 10) / 10;
        if (!nome || nome.startsWith('<')) return null;
        if (!(g > 0 && g <= MAX_G)) { res.note.push(`${nome}: quantità non valida, saltato.`); return null; }
        const match = matchFood(nome, foodIndex);
        // un alimento che c'era già resta il suo, con le alternative
        const gia = prima.find((i) => normalize(i.name) === normalize(nome)) || (match.best && match.status === 'ok' && prima.find((i) => normalize(i.name) === normalize(match.best.name)));
        if (gia) return Number(gia.weight) === g ? gia : withGrams(gia, g);
        const v = a.valori_100g, val = v && Number.isFinite(Number(v.kcal)) ? Object.fromEntries(['kcal', 'p', 'c', 'f'].map((k) => [k, Math.min(k === 'kcal' ? 900 : 100, Math.max(0, Number(v[k]) || 0))])) : null;
        const scelta = defaultChoice({ match, aiValues: val });
        if (scelta.type === 'skip') { res.note.push(`${nome}: non lo trovo fra gli alimenti, aggiungilo tu.`); return null; }
        const valori = scelta.type === 'db' ? foodValues(scelta.food) : scelta.values;
        return { id: genId(), name: scelta.type === 'db' ? scelta.food.name : nome, weight: g, kcal: valori.kcal, p: valori.p, c: valori.c, f: valori.f, ...(scelta.type === 'ai' && { aiEstimated: true }) };
    };

    obj.modifiche.slice(0, 200).forEach((x) => {
        const giorno = String(di(x, 'giorno', 'day') || '').trim().slice(0, 60), pasto = String(di(x, 'pasto', 'meal') || '').trim().slice(0, 60);
        if (!giorno || !pasto || !Array.isArray(x.alimenti)) return;
        const tutti = /^(tutti|ogni giorno|tutti i giorni)$/i.test(giorno);
        if (!tutti && !dopo.some((d) => normalize(d.title) === normalize(giorno))) {
            if (dopo.length >= MAX_GIORNI) return void res.note.push(`${giorno}: ci sono già ${MAX_GIORNI} giorni, non lo aggiungo.`);
            dopo = [...dopo, { id: genId(), title: giorno, nuovo: true, ...(targets?.isConfigured && { targets: { kcal: targets.kcal, c: targets.c, p: targets.p, f: targets.f } }), meals: (days[0]?.meals || []).map((m) => ({ ...m, id: genId(), items: m.items.map((i) => ({ ...i, id: genId() })) })) }];
            res.note.push(`${giorno} è un giorno nuovo: i pasti non elencati qui sono copiati da ${days[0]?.title || 'il primo giorno'}.`);
        }
        dopo.filter((d) => tutti || normalize(d.title) === normalize(giorno)).forEach((d) => {
            let m = d.meals.find((y) => normalize(y.title) === normalize(pasto));
            const prima = m?.items || [];
            let items = x.alimenti.slice(0, MAX_ALIMENTI).map((a) => a && alimento(a, prima)).filter(Boolean);
            if (!items.length) return void res.note.push(`${d.title}, ${pasto}: nessun alimento valido, resta com’era.`);
            if (!m) { m = { id: genId(), title: pasto, items: [] }; d.meals.push(m); res.note.push(`${pasto} è un pasto nuovo: dagli la sua quota di calorie negli Obiettivi.`); }
            // in un pasto vuoto non c'è niente da pareggiare
            const meta = totaliPasto({ items: prima });
            if (pareggia && meta.kcal > 0) {
                const r = calcolaPasto({ meal: { ...m, items }, macro: { unita: 'g', p: meta.p, c: meta.c, f: meta.f } });
                if (r) items = items.map((i) => (i.id in r.grammi && r.grammi[i.id] !== Number(i.weight) ? withGrams(i, r.grammi[i.id]) : i));
            }
            m.items = items;
            const nome = (i) => normalize(i.name);
            const cambio = {
                giorno: d.title, pasto: m.title, nuovo: !!d.nuovo, motivo: String(x.motivo || '').startsWith('<') ? '' : String(x.motivo || '').slice(0, 200),
                tolti: prima.filter((i) => !items.some((y) => nome(y) === nome(i))).map((i) => ({ name: i.name, g: Number(i.weight) || 0 })),
                messi: items.filter((i) => !prima.some((y) => nome(y) === nome(i))).map((i) => ({ name: i.name, g: Number(i.weight), stimato: !!i.aiEstimated })),
                grammi: items.map((i) => ({ i, p: prima.find((y) => nome(y) === nome(i)) })).filter(({ i, p }) => p && Number(p.weight) !== Number(i.weight)).map(({ i, p }) => ({ name: i.name, da: Number(p.weight) || 0, a: Number(i.weight) })),
                kcalDa: Math.round(meta.kcal), kcalA: Math.round(totaliPasto({ items }).kcal),
            };
            if (cambio.tolti.length || cambio.messi.length || cambio.grammi.length) res.cambi = [...res.cambi.filter((c) => c.giorno !== cambio.giorno || c.pasto !== cambio.pasto), cambio];
        });
    });
    // una giornata nuova rimasta vuota non serve
    res.days = dopo.filter((d) => !d.nuovo || dayTotals(d).kcal > 0).map(({ nuovo: _n, ...d }) => d);
    [].concat(obj.avvisi || []).filter((a) => typeof a === 'string' && a.trim() && !a.startsWith('<')).forEach((a) => res.note.push(a.trim().slice(0, 400)));
    if (!res.cambi.length) return { ...res, days, fatal: res.note[0] || 'La risposta non cambia niente nel piano.' };
    return { ...res, ok: true };
};
