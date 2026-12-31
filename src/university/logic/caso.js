// Tecniche di assegnazione. Ogni esito dipende solo da seme, impostazioni e ordine di elenco, quindi si può rifare e controllare.
//   semplice · blocchi (permutati, fissi o variabili) · stratificata (blocchi dentro ogni strato) · cluster (blocchi di gruppi interi)
//   minimizzazione (Pocock e Simon 1975): adattativa sulle covariate, il braccio che riduce lo squilibrio è favorito con probabilità `prob`
// studio.random = { metodo, blocchi:[multipli], rapporto:{ [braccio]:n }, strati:[{ key, taglio: '160;175' }], prob, seme, posti:{ [strato]: usati } }
// soggetto.rnd  = { strato, n, data } (n = posto nel suo strato, o numero d'ordine del cluster) · soggetto.cluster = nome del cluster
// random.ordine = chi è entrato nella sequenza, nell'ordine: serve a rifare l'esito e a riconoscere un nuovo tentativo
// soggetto.svelato = giorno in cui il suo braccio è stato aperto, per un'emergenza
// Regole sull'integrità (audit esterno del 31/12/2026): dopo `rnd` una persona non si elimina né si esclude, esce con un motivo; cieco, disegno e tecnica
// non cambiano; i bracci si correggono solo con un motivo; la randomizzazione si annulla solo prima dei dati successivi e l'assegnazione annullata resta nel registro.
import { toNum } from '../../dataExchange/util.js';
import { disegnoDi } from './catalogo.js';
import { arruolato, basaliDi, campi, conCluster, leggi, nomeCluster, rangeDi } from './studio.js';

// sfc32: generatore piccolo e noto, uguale su ogni computer (Math.random non si potrebbe rifare). Lo stato iniziale viene dal testo «seme|strato|tecnica»:
// con i semi da 128 bit lo prepara cyrb128 (128 bit di stato), con quelli a sei cifre degli studi di prima xmur3, così le loro sequenze non cambiano
const statoLungo = (testo) => {
    let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
    for (let i = 0; i < testo.length; i++) { const k = testo.charCodeAt(i); a = b ^ Math.imul(a ^ k, 597399067); b = c ^ Math.imul(b ^ k, 2869860233); c = d ^ Math.imul(c ^ k, 951274213); d = a ^ Math.imul(d ^ k, 2716044179); }
    a = Math.imul(c ^ (a >>> 18), 597399067); b = Math.imul(d ^ (b >>> 22), 2869860233); c = Math.imul(a ^ (c >>> 17), 951274213); d = Math.imul(b ^ (d >>> 19), 2716044179);
    a ^= b ^ c ^ d; b ^= a; c ^= a; d ^= a;
    return [a >>> 0, b >>> 0, c >>> 0, d >>> 0];
};
const statoCorto = (testo) => {
    let h = 1779033703 ^ testo.length;
    for (let i = 0; i < testo.length; i++) { h = Math.imul(h ^ testo.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    const pezzo = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return h >>> 0; };
    return [pezzo(), pezzo(), pezzo(), pezzo()];
};
const generatore = (testo) => {
    const lungo = /^[0-9a-f]{32}\|/.test(testo);
    let [a, b, c, d] = lungo ? statoLungo(testo) : statoCorto(testo);
    const uno = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; };
    for (let i = 0; i < (lungo ? 20 : 15); i++) uno();
    return uno;
};
export const nuovoSeme = () => [...crypto.getRandomValues(new Uint32Array(4))].map((x) => x.toString(16).padStart(8, '0')).join(''); // 128 bit
export const TECNICHE = [
    ['semplice', 'Randomizzazione semplice', 'Assegnazioni indipendenti, senza vincoli di numerosità.'],
    ['blocchi', 'Randomizzazione a blocchi permutati', 'Numerosità bilanciata per tutto l’arruolamento.'],
    ['stratificata', 'Randomizzazione stratificata', 'Blocchi permutati entro strato. Gli strati sono definiti da fattori prognostici basali.'],
    ['minimizzazione', 'Minimizzazione (Pocock-Simon)', 'Randomizzazione adattativa alle covariate.'],
    ['cluster', 'Randomizzazione a cluster', 'L’unità di randomizzazione è il cluster: scuola, reparto, ambulatorio.'],
];
const CON_STRATI = ['stratificata', 'minimizzazione'];
export const impostazioni = (studio) => {
    const r = { metodo: 'blocchi', blocchi: [2, 3], strati: [], seme: '', posti: {}, ...studio.random };
    const metodo = r.metodo === 'blocchi' && r.strati.length ? 'stratificata' : r.metodo, prob = Number(r.prob); // a blocchi con strati = stratificata
    return { ...r, metodo, strati: CON_STRATI.includes(metodo) ? r.strati : [], prob: prob > 50 && prob <= 100 ? prob : 80, rapporto: Object.fromEntries(studio.gruppi.map((g) => [g.id, Math.max(1, Number(studio.random?.rapporto?.[g.id]) || 1)])) };
};

// il rapporto di allocazione nell'ordine dei bracci, per la numerosità; undefined se non si assegna a caso
export const rapportoDi = (studio) => (conCaso(studio) ? studio.gruppi.map((g) => impostazioni(studio).rapporto[g.id]) : undefined);

// i blocchi di uno strato, interi, fino a coprire n posti (nella randomizzazione semplice ogni posto sta da solo)
export const blocchiDi = (studio, strato, n) => {
    const r = impostazioni(studio), caso = generatore(`${r.seme}|${strato}|${r.metodo === 'semplice' ? 'semplice' : 'blocchi'}`), base = studio.gruppi.flatMap((g) => Array(r.rapporto[g.id]).fill(g.id)), out = []; let posti = 0;
    const scegli = (l) => l[Math.floor(caso() * l.length)];
    while (posti < n) {
        if (r.metodo === 'semplice') { out.push([scegli(base)]); posti += 1; continue; }
        const b = Array.from({ length: scegli(r.blocchi.length ? r.blocchi : [2]) }, () => base).flat();
        for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
        out.push(b); posti += b.length;
    }
    return out;
};
// i primi n posti di uno strato
export const sequenza = (studio, strato, n) => blocchiDi(studio, strato, n).flat().slice(0, n);

export const fattori = (studio) => [{ key: 'sesso', label: 'Sesso', type: 'cat' }, { key: 'eta', label: 'Età', unit: 'anni', type: 'num' }, ...campi(studio, '', studio.tempi[0].id).filter((c) => ['num', 'cat'].includes(c.type) && !/^(medas_|q_)/.test(c.key))];
const numeroDi = (v) => String(v).replace('.', ',');
// le soglie di una variabile numerica, in ordine e senza doppioni: n soglie fanno n + 1 classi. Chi ha proprio quel valore va nella classe sopra
export const soglieDi = (taglio) => [...new Set(String(taglio ?? '').split(';').filter((x) => x.trim()).map(toNum).filter(Number.isFinite))].sort((a, b) => a - b);
// i livelli in chiaro: «< 160», «da 160 a < 175», «≥ 175»
export const classiDi = (taglio) => { const t = soglieDi(taglio), n = t.map(numeroDi); return !t.length ? [] : [`< ${n[0]}`, ...n.slice(1).map((x, i) => `da ${n[i]} a < ${x}`), `≥ ${n[n.length - 1]}`].map((x) => x.replace(/ /g, '\u00a0')); };
// quanti strati escono dalle variabili scelte, e se sono troppi: in media meno di un blocco intero per strato
export const quantiStrati = (studio) => {
    const r = impostazioni(studio), f = fattori(studio), base = studio.gruppi.reduce((a, g) => a + r.rapporto[g.id], 0);
    const n = r.strati.reduce((a, { key, taglio }) => { const v = f.find((x) => x.key === key); return a * (key === 'sesso' ? 2 : v?.type === 'cat' ? Math.max(1, v.options?.length || 1) : classiDi(taglio).length || 1); }, 1);
    return { n, troppi: Number(studio.target) > 0 && Number(studio.target) < n * Math.min(...r.blocchi) * base };
};
// i cut-off fuori dal range di plausibilità: quasi tutti i partecipanti cadrebbero nello stesso livello. → [{ label, range }]
// Le pliche hanno limiti propri: 2 mm è una misura possibile, ma non separa nessuno
export const tagliStrani = (studio) => { const f = fattori(studio); return impostazioni(studio).strati.flatMap(({ key, taglio }) => {
    const v = f.find((x) => x.key === key), r = v?.type !== 'num' ? null : key === 'eta' ? [1, 110] : /^pl_/.test(key) ? [4, 50] : rangeDi(v);
    return r && soglieDi(taglio).some((t) => t < r[0] || t > r[1]) ? [{ label: v.label, range: `${r.map(numeroDi).join('-')}${v.unit ? ` ${v.unit}` : ''}` }] : [];
}); };
// i nomi degli strati numerici ancora senza una soglia: finché manca, nessuno si può assegnare
export const senzaSoglia = (studio) => impostazioni(studio).strati.flatMap(({ key, taglio }) => { const f = fattori(studio).find((x) => x.key === key); return f?.type === 'num' && !soglieDi(taglio).length ? [f.label] : []; });
// che cosa manca alla tecnica scelta per poter assegnare; '' se è completa
export const mancaTecnica = (studio) => {
    const { metodo, strati } = impostazioni(studio), soglia = senzaSoglia(studio)[0];
    if (!CON_STRATI.includes(metodo)) return '';
    return !strati.length ? (metodo === 'stratificata' ? 'il fattore di stratificazione' : 'la covariata') : soglia ? `il cut-off di ${soglia.toLowerCase()}` : '';
};
// il livello di una persona per ogni variabile («F», «Età da 50»); null dove manca il dato
export const livelliDi = (studio, sogg) => impostazioni(studio).strati.map(({ key, taglio }) => {
    const f = fattori(studio).find((x) => x.key === key);
    if (!f) return null;
    if (key === 'sesso') return sogg.sesso || null;
    const grezzo = key === 'eta' ? sogg.eta : sogg.valori?.[studio.tempi[0].id]?.[key];
    if (f.type === 'cat') return grezzo ? `${f.label}: ${grezzo}` : null;
    const n = key === 'eta' ? toNum(grezzo) : leggi(f, grezzo), t = soglieDi(taglio), i = t.filter((x) => n >= x).length;
    if (!Number.isFinite(n) || !t.length) return null;
    return `${f.label} ${!i ? `sotto ${numeroDi(t[0])}` : i === t.length ? `da ${numeroDi(t[i - 1])}` : `da ${numeroDi(t[i - 1])} a meno di ${numeroDi(t[i])}`}`;
});
export const stratoDi = (studio, sogg) => { const l = livelliDi(studio, sogg); return l.includes(null) ? null : l.join(', '); };
// Aperto il doppio cieco l'arruolamento è chiuso: chi entrasse dopo non sarebbe in cieco, e si deciderebbe se continuare avendo visto i risultati.
// Niente nuovi partecipanti né randomizzazioni; i dati di chi è già dentro si completano
export const arruolamentoChiuso = (studio) => studio.cieco === 'doppio' && conCaso(studio) && !!studio.random?.aperto;
// chi si può assegnare adesso e chi aspetta, con il motivo
export const pronti = (studio) => {
    const liberi = studio.soggetti.filter((s) => !s.gruppo && !s.escluso && !s.ritirato), si = [], no = [], manca = mancaTecnica(studio), cluster = conCluster(studio);
    liberi.forEach((s) => { if (arruolamentoChiuso(studio)) no.push([s, 'non randomizzati prima dell’apertura del cieco']); else if (!arruolato(studio, s)) no.push([s, 'senza consenso']); else if (manca) no.push([s, `manca ${manca}`]); else if (cluster && !nomeCluster(s)) no.push([s, 'senza cluster']); else if (stratoDi(studio, s) === null) no.push([s, 'senza il dato di una covariata']); else si.push(s); });
    return { si, no };
};
// i cluster che aspettano il braccio, tra le persone date
export const clusterDi = (soggetti) => [...new Set(soggetti.map((s) => nomeCluster(s).toLowerCase()).filter(Boolean))];

// Con un rapporto sbilanciato ogni braccio vale tante quote quante ne ha nel rapporto (2:1 = «a#0», «a#1», «b#0»). La minimizzazione lavora alla pari sulle quote,
// così il rapporto si conserva a ogni assegnazione; pesando i bracci, 2:1 diventava 1,73:1 (Kuznetsova e Tymofyeyev 2012, 10.1002/sim.4447)
const quoteDi = (studio, r) => { const g = Object.values(r.rapporto).reduce(mcd); return studio.gruppi.flatMap(({ id }) => Array.from({ length: r.rapporto[id] / g }, (_, i) => `${id}#${i}`)); };
// Pocock e Simon: per ogni braccio, quanto sarebbe squilibrato lo studio se la persona ci entrasse (somma, sulle covariate, di massimo - minimo)
const minimizza = (studio, r, dentro, sogg, n) => {
    const caso = generatore(`${r.seme}|minimizzazione|${n}`), scegli = (l) => l[Math.floor(caso() * l.length)], miei = livelliDi(studio, sogg), quote = quoteDi(studio, r);
    const squilibrio = quote.map((q) => miei.reduce((tot, livello, i) => {
        const conti = quote.map((h) => dentro.filter((x) => x.quota === h && x.livelli[i] === livello).length + (h === q ? 1 : 0));
        return tot + Math.max(...conti) - Math.min(...conti);
    }, 0));
    const minimo = Math.min(...squilibrio), migliori = quote.filter((_, i) => squilibrio[i] - minimo < 1e-9), altri = quote.filter((q) => !migliori.includes(q));
    return !altri.length || caso() * 100 < r.prob ? scegli(migliori) : scegli(altri);
};
const mcd = (a, b) => (b ? mcd(b, a % b) : a);

// i parametri e l'ordine con cui si è entrati nella sequenza
const voceDi = (studio, s) => `${s.id}|${conCluster(studio) ? nomeCluster(s).toLowerCase() : stratoDi(studio, s)}`;
const parametri = (studio) => { const r = impostazioni(studio); return JSON.stringify([r.metodo, r.blocchi, r.strati.map((x) => [x.key, soglieDi(x.taglio)]), r.prob, studio.gruppi.map((g) => [g.id, r.rapporto[g.id]])]); };
// Dopo un annullamento il seme resta solo se si rifà la stessa cosa (stessi parametri, stesse persone nello stesso ordine, più eventuali nuove in fondo).
// Altrimenti se ne estrae uno nuovo: con il vecchio si potrebbe cercare l'ordine che dà il braccio voluto.
const altroTentativo = (studio, ordine) => {
    const prima = [...(studio.registro || [])].reverse().find((x) => x.annullata)?.annullata;
    return !!prima && !bloccata(studio) && (prima.parametri !== parametri(studio) || prima.ordine.some((x, i) => ordine[i] !== x));
};
const assegnato = (s) => !!s.gruppo && (!!s.rnd || !s.escluso);
export const randomizza = (studio, oggi) => {
    const { si } = pronti(studio);
    if (studio.gruppi.length < 2 || !si.length) return studio;
    const ordine = [...(studio.random?.ordine || []), ...si.map((s) => voceDi(studio, s))], random = { ...impostazioni(studio), seme: studio.random?.seme && !altroTentativo(studio, ordine) ? studio.random.seme : nuovoSeme(), ordine }, base = { ...studio, random }, ids = new Set(si.map((s) => s.id)), posti = { ...random.posti };
    const adattativa = random.metodo === 'minimizzazione', cluster = random.metodo === 'cluster', conta = (s) => (adattativa || cluster ? '' : s.rnd.strato);
    // il contatore non torna indietro nemmeno se una persona viene eliminata: un posto non si usa due volte
    studio.soggetti.forEach((s) => { if (s.rnd) posti[conta(s)] = Math.max(posti[conta(s)] || 0, s.rnd.n); });
    // chi non ha una quota scritta (studi di prima, assegnati a mano) prende a turno quelle del suo braccio
    const quote = quoteDi(base, random), turno = {}, quotaDi = (s) => { const mie = quote.filter((q) => q.startsWith(`${s.gruppo}#`)); if (s.rnd?.quota && mie.includes(s.rnd.quota)) return s.rnd.quota; turno[s.gruppo] = (turno[s.gruppo] ?? -1) + 1; return mie[turno[s.gruppo] % mie.length]; };
    const dentro = adattativa ? studio.soggetti.filter(assegnato).map((s) => ({ quota: quotaDi(s), livelli: livelliDi(base, s) })) : [];
    const noti = new Map(cluster ? studio.soggetti.filter((s) => s.gruppo && nomeCluster(s)).map((s) => [nomeCluster(s).toLowerCase(), { gruppo: s.gruppo, n: s.rnd?.n || 0 }]) : []);
    const soggetti = studio.soggetti.map((s) => {
        if (!ids.has(s.id)) return s;
        const strato = cluster ? '' : stratoDi(base, s), posto = () => { const k = adattativa ? '' : strato; posti[k] = (posti[k] || 0) + 1; return posti[k]; };
        if (cluster) { // chi arriva dopo segue il braccio del suo cluster
            const k = nomeCluster(s).toLowerCase();
            if (!noti.has(k)) { const n = posto(); noti.set(k, { gruppo: sequenza(base, '', n)[n - 1], n }); }
            return { ...s, gruppo: noti.get(k).gruppo, rnd: { strato: '', n: noti.get(k).n, data: oggi } };
        }
        const n = posto();
        if (!adattativa) return { ...s, gruppo: sequenza(base, strato, n)[n - 1], rnd: { strato, n, data: oggi } };
        const quota = minimizza(base, random, dentro, s, n);
        dentro.push({ quota, livelli: livelliDi(base, s) });
        return { ...s, gruppo: quota.slice(0, quota.lastIndexOf('#')), rnd: { strato, n, data: oggi, quota } };
    });
    return annota(conCodici({ ...base, soggetti, random: { ...random, posti } }), `${quantiDi(base, si)}: assegnazione. ${regole(base)}.`);
};
const quanti = (n, uno, piu) => `${n} ${n === 1 ? uno : piu}`;
// «24 partecipanti», oppure «6 cluster, 120 partecipanti»
export const quantiDi = (studio, l) => `${conCluster(studio) ? `${clusterDi(l).length} cluster, ` : ''}${quanti(l.length, 'partecipante', 'partecipanti')}`;
export const conCaso = (studio) => !!disegnoDi(studio).caso && studio.gruppi.length > 1;
export const bloccata = (studio) => studio.soggetti.some((s) => s.rnd);
// quanti per braccio: in ogni strato, a ogni livello delle covariate (adattativa) o in cluster e partecipanti
export const equilibrio = (studio) => {
    const righe = new Map(), dentro = studio.soggetti.filter(assegnato), { metodo } = impostazioni(studio);
    const piu = (k, g) => { if (!righe.has(k)) righe.set(k, {}); const r = righe.get(k); r[g] = (r[g] || 0) + 1; };
    if (metodo === 'cluster' && dentro.length) {
        new Map(dentro.filter(nomeCluster).map((s) => [nomeCluster(s).toLowerCase(), s.gruppo])).forEach((g) => piu('Cluster', g));
        dentro.forEach((s) => piu('Partecipanti', s.gruppo));
        return ['Cluster', 'Partecipanti'].map((strato) => ({ strato, n: righe.get(strato) || {} }));
    }
    dentro.forEach((s) => (!s.rnd ? ['Assegnazione non randomizzata'] : metodo === 'minimizzazione' ? livelliDi(studio, s).filter(Boolean) : [s.rnd.strato]).forEach((k) => piu(k, s.gruppo)));
    return [...righe].sort(([a], [b]) => a.localeCompare(b, 'it')).map(([strato, n]) => ({ strato, n }));
};
// Come si assegna, in parole: per la conferma, il registro e il file
export const regole = (studio) => {
    const r = impostazioni(studio), base = studio.gruppi.reduce((a, g) => a + r.rapporto[g.id], 0), f = fattori(studio);
    const blocchi = `blocchi permutati da ${r.blocchi.map((b) => b * base).join(' o ')}`, per = r.strati.map(({ key, taglio }) => { const x = f.find((y) => y.key === key), t = soglieDi(taglio); return `${x?.label.toLowerCase() || key}${t.length ? ` (cut-off ${t.map(numeroDi).join(' e ')}${x?.unit ? ` ${x.unit}` : ''})` : ''}`; }).join(' e ');
    return [
        TECNICHE.find(([id]) => id === r.metodo)[1] + (per ? ` per ${per}` : ''),
        ...(r.metodo === 'minimizzazione' ? [`biased coin ${r.prob}%`] : r.metodo === 'semplice' ? [] : [r.metodo === 'cluster' ? `${blocchi} cluster` : blocchi]),
        `rapporto di allocazione ${studio.gruppi.map((g) => r.rapporto[g.id]).join(':')}`,
        { singolo: 'singolo cieco', doppio: 'doppio cieco' }[studio.cieco] || 'in aperto (open-label)',
    ].join(', ');
};
// Perché la randomizzazione non si può più annullare; '' se si può. Contano i dati rilevati dopo l'assegnazione: nelle visite dopo la prima, oppure
// in tutte se la prima è già sotto trattamento (crossover, visita unica). Le misure che servono ad assegnare e quelle basali non contano, l'altezza si riporta da sola
export const definitiva = (studio) => {
    if (studio.random?.aperto) return 'il cieco è stato aperto';
    if (studio.soggetti.some((s) => s.svelato)) return 'il cieco è stato aperto in emergenza';
    const dopo = studio.tempi.length > 1 && studio.disegno !== 'crossover' ? studio.tempi.slice(1) : studio.tempi, prima = new Set(['altezza', ...basaliDi(studio), ...impostazioni(studio).strati.map((x) => x.key)]);
    const pieno = (v) => (Array.isArray(v) ? v.length > 0 : String(v ?? '').trim() !== '');
    return studio.soggetti.some((s) => s.rnd && dopo.some((t) => Object.entries(s.valori?.[t.id] || {}).some(([k, v]) => !prima.has(k) && pieno(v)) || Object.values(s.diari?.[t.id] || {}).some(pieno))) ? 'sono già stati raccolti dati dopo l’assegnazione' : '';
};
// Serve a rimediare a un errore, non a ritentare: l'assegnazione annullata, con parametri e ordine, resta nel registro (e nel file, foglio «Annullate»)
export const annullaCaso = (studio, motivo) => {
    const usciti = studio.soggetti.filter((s) => s.rnd), n = usciti.length;
    if (!n || definitiva(studio)) return studio;
    const annullata = { seme: studio.random?.seme || '', regole: regole(studio), parametri: parametri(studio), ordine: studio.random?.ordine || usciti.map((s) => voceDi(studio, s)), elenco: usciti.map((s) => ({ codice: s.codice, gruppo: s.gruppo, strato: s.rnd.strato, n: s.rnd.n, data: s.rnd.data })) };
    const dopo = annota({ ...studio, soggetti: studio.soggetti.map(({ rnd, svelato, ...s }) => (rnd ? { ...s, gruppo: '' } : s)), random: { ...studio.random, posti: {}, ordine: [] } }, `Randomizzazione annullata, ${n} ${n === 1 ? 'partecipante' : 'partecipanti'}: ${motivo}`);
    return { ...dopo, registro: dopo.registro.map((x, i, l) => (i === l.length - 1 ? { ...x, annullata } : x)) };
};

// ---- ciò che può cambiare solo in un certo modo, e resta scritto ----
export const cambiaCieco = (studio, cieco) => (bloccata(studio) ? studio : cieco === 'doppio' ? conCodici({ ...studio, cieco }) : { ...studio, cieco });
export const cambiaBraccio = (studio, id, nuovo, motivo = '') => {
    const g = studio.gruppi.find((x) => x.id === id), dopo = { ...studio, gruppi: studio.gruppi.map((x) => (x.id === id ? { ...x, ...nuovo } : x)) };
    if (!bloccata(studio)) return dopo;
    const cosa = [['nome', 'nome'], ['cosa', 'trattamento']].filter(([k]) => k in nuovo && (nuovo[k] || '') !== (g[k] || '')).map(([k, voce]) => `${voce} da «${g[k] || ''}» a «${nuovo[k]}»`);
    return !cosa.length || !motivo ? studio : annota(dopo, `Braccio «${g.nome}», ${cosa.join(', ')}. Motivo: ${motivo}`);
};
const haValori = (s) => Object.values(s.valori || {}).some((t) => Object.values(t).some((x) => String(x ?? '').trim()));
export const eliminaSoggetto = (studio, id) => {
    const s = studio.soggetti.find((x) => x.id === id);
    if (!s || s.rnd) return studio;
    const dopo = { ...studio, soggetti: studio.soggetti.filter((x) => x.id !== id) };
    return bloccata(studio) || studio.registro?.some((x) => x.annullata) ? annota(dopo, `${s.codice}, eliminato prima dell’assegnazione`) : haValori(s) ? annota(dopo, `${s.codice}, eliminato con i suoi dati`, 'dati', { torna: true }) : dopo;
};
// uscita dallo studio, con il motivo. `senzaDati`: i dati già raccolti non si usano (ritiro del consenso, se il protocollo lo prevede)
const conRegistro = (studio, id, fn, cosa) => { const s = studio.soggetti.find((x) => x.id === id), dopo = { ...studio, soggetti: studio.soggetti.map((x) => (x.id === id ? fn(x) : x)) }; return s.rnd ? annota(dopo, `${s.codice}, ${cosa}`) : dopo; };
export const registraUscita = (studio, id, motivo, senzaDati = false) => conRegistro(studio, id, (s) => ({ ...s, ritirato: true, motivo, senzaDati }), `drop-out: ${motivo}${senzaDati ? ', dati già raccolti esclusi dalle analisi' : ''}`);
export const annullaUscita = (studio, id) => conRegistro(studio, id, (s) => ({ ...s, ritirato: false, motivo: '', senzaDati: false, ...(s.rnd ? { escluso: '' } : {}) }), 'drop-out annullato');
export const escludi = (studio, id, motivo) => (motivo && studio.soggetti.find((s) => s.id === id)?.rnd ? registraUscita(studio, id, motivo) : { ...studio, soggetti: studio.soggetti.map((s) => (s.id === id ? { ...s, escluso: motivo } : s)) });
// Il file per chi custodisce il codice (o da allegare allo studio): chi è in quale braccio e con che regole si può rifare
export const fogliCaso = (studio) => {
    const r = impostazioni(studio), annullate = (studio.registro || []).filter((x) => x.annullata), c = studio.random?.codici || {}, g = (id) => studio.gruppi.find((x) => x.id === id), col = (key, label, width = 18) => ({ key, label, width });
    return [
        { name: 'Bracci', columns: [col('lettera', 'Codice'), col('nome', 'Braccio', 24), col('cosa', 'Trattamento', 48)], rows: studio.gruppi.map((x) => ({ lettera: studio.cieco === 'doppio' ? `Braccio ${c[x.id] || ''}` : '', nome: x.nome, cosa: x.cosa || '' })) },
        { name: 'Assegnazioni', columns: [col('codice', 'Partecipante'), col('braccio', 'Braccio', 24), ...(conCluster(studio) ? [col('cluster', 'Cluster', 24)] : [col('strato', 'Strato', 30)]), col('posto', 'Posto'), col('data', 'Data')], rows: studio.soggetti.filter((s) => s.gruppo).map((s) => ({ codice: s.codice, braccio: g(s.gruppo)?.nome || '', cluster: nomeCluster(s), strato: s.rnd?.strato || (s.rnd ? '' : 'manuale'), posto: s.rnd?.n ?? '', data: s.rnd?.data || '' })) },
        { name: 'Tecnica', columns: [col('voce', 'Voce'), col('valore', 'Valore', 70)], rows: [['Tecnica di assegnazione', regole(studio)], ['Seme', r.seme], ...(studio.registro || []).map((x) => [new Date(x.quando).toLocaleString('it-IT'), x.cosa])].map(([voce, valore]) => ({ voce, valore })) },
        ...(annullate.length ? [{ name: 'Annullate', columns: [col('quando', 'Annullata il'), col('codice', 'Partecipante'), col('braccio', 'Braccio', 24), col('strato', 'Strato', 30), col('posto', 'Posto'), col('data', 'Data'), col('seme', 'Seme', 36), col('regole', 'Tecnica di assegnazione', 70)], rows: annullate.flatMap((x) => x.annullata.elenco.map((s) => ({ quando: new Date(x.quando).toLocaleString('it-IT'), codice: s.codice, braccio: g(s.gruppo)?.nome || '', strato: s.strato || '', posto: s.n, data: s.data, seme: x.annullata.seme, regole: x.annullata.regole }))) }] : []),
    ];
};

// Cieco: '' aperto · 'singolo' il partecipante non sa · 'doppio' non lo sa nemmeno chi usa il programma: i bracci diventano «Braccio A», «Braccio B».
// Le lettere si estraggono a caso una volta sola. `random.aperto` = giorno in cui il codice è stato aperto.
const LETTERE = 'ABCDEFGH';
export const conCodici = (studio) => {
    if (studio.random?.codici && studio.gruppi.every((g) => studio.random.codici[g.id])) return studio;
    const ids = studio.gruppi.map((g) => g.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    return { ...studio, random: { ...studio.random, codici: Object.fromEntries(ids.map((id, i) => [id, LETTERE[i] || String(i + 1)])) } };
};
export const coperto = (studio) => studio.cieco === 'doppio' && conCaso(studio) && !studio.random?.aperto;
// Che cosa farebbe riconoscere i bracci anche con le lettere; '' se niente. Crossover: il segno della differenza tra trattamenti e l'ordine delle coppie dicono la sequenza.
// Rapporto sbilanciato: basta contare. Un cieco aperto in emergenza: il valore di quella persona, noto, si ritrova in una delle due lettere
const riconoscibile = (studio) => (studio.disegno === 'crossover' ? 'Nel crossover la differenza tra i trattamenti rivelerebbe la sequenza assegnata.' : new Set(Object.values(impostazioni(studio).rapporto)).size > 1 ? 'I bracci hanno numerosità diverse: basterebbe contare i partecipanti per riconoscerli.' : studio.soggetti.some((s) => s.svelato) ? 'Per almeno un partecipante il cieco è già stato aperto in emergenza: dal suo risultato si riconoscerebbe il braccio di tutti gli altri.' : '');
// lo studio come si può vedere: ciò che passa di qui (elenco, schede, analisi, file) non sa quale braccio è quale. Non si salva mai.
// Elenco e schede dicono solo `assegnato`, mai la lettera: aprire il cieco di uno rivelerebbe quello di tutti. Le lettere servono ai confronti;
// `muto` = nemmeno quelli si possono fare prima dell'apertura del cieco (il testo dice perché) e nessuno porta il suo braccio.
export const mascherato = (studio) => {
    if (!coperto(studio)) return studio;
    const c = studio.random?.codici || {}, muto = riconoscibile(studio);
    return { ...studio, coperto: true, muto, gruppi: studio.gruppi.map((g) => ({ id: g.id, nome: `Braccio ${c[g.id] || '?'}`, cosa: '' })).sort((a, b) => a.nome.localeCompare(b.nome)), soggetti: studio.soggetti.map((s) => ({ ...s, assegnato: !!s.gruppo, ...(muto ? { gruppo: '' } : {}), ...(s.svelato ? { vero: studio.gruppi.find((g) => g.id === s.gruppo)?.nome || '' } : {}) })) };
};
// su = 'piano' per le modifiche al piano di analisi (piano.js), 'dati' per correzioni ed eliminazioni di dati (correzioni.js)
export const annota = (studio, cosa, su, altro) => ({ ...studio, registro: [...(studio.registro || []), { quando: new Date().toISOString(), cosa, ...(su ? { su } : {}), ...altro }] });
// il braccio si può scegliere a mano? Mai con il cieco, e mai dopo che l'ha deciso la sequenza
export const aMano = (studio, sogg) => !(disegnoDi(studio).caso && (studio.cieco || sogg?.rnd));
