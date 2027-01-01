// Lo studio di una tesi: `db.studi[]`, dentro l'archivio cifrato e quindi già coperto da password, salvataggi e sincronizzazione.
// studio   = { id, titolo, domanda, ipotesi, pico:{p,i,c,o}, disegno, primario, secondari:[chiave], target, campione:{}, criteri:{inclusione,esclusione},
//              consenso:'firmato'|'non_serve', popolazione:'pp'|'tutti' (nei trial si parte da 'tutti'), moduli:[id], campi:{ [modulo]:[chiave] }, prove:{ [chiave]:n }, calendario:{ [modulo]:[tempo] },
//              equazioni:[id] (la prima è la principale, vedi pliche.js), conversione:'siri'|'brozek', formule:[], questionari:[], cieco:''|'singolo'|'doppio', random:{}, registro:[{quando,cosa,su?}], test:'parametric'|'nonparametric'|'ancova'|'auto' (piano.js) (formule.js, questionari.js, caso.js),
//              piani:['dieta','allenamento'], tempi:[{id,nome,settimana}], gruppi:[{id,nome,cosa}], variabili:[{id,key,label,unit,type,options,prove,sintesi,modulo}],
//              controlli:{}, soggetti:[] }
// soggetto = { id, codice, sesso, eta, gruppo, consenso:'AAAA-MM-GG', escluso: motivo (prima dell'assegnazione), ritirato, motivo, senzaDati, paziente: id nell'archivio,
//              date:{ [tempo]:'AAAA-MM-GG' }, valori:{ [tempo]: { [campo]: testo } }, diari:{ [tempo]: { [giorno]: [alimento] } }, cartella:{ visite, allenamento } }
// Una misura con più prove si salva «32;34;33». Mai nome, contatti o data di nascita. `paziente` non esce mai da qui (vedi fogli in dati.js).
import { toNum } from '../../dataExchange/util.js';
import { bodyIndices } from '../../views/analisi/logic/composition.js';
import { limitiDi } from '../../logic/limiti.js';
import { DERIVATE, DISEGNI, disegnoDi, GIORNI, MODULI, PROTOCOLLI } from './catalogo.js';
import { nomi, valuta } from './formule.js';
import { punteggioMedas } from './medas.js';
import { equazioniDi, massaGrassa, SITI } from './pliche.js';
import { domandeCampi, haTotale, ipaq, totale, totaleKey } from './questionari.js';

// casuale: due dispositivi possono creare entrambi «S05» per due persone diverse, e la sincronizzazione non deve fonderle
export const nuovoId = (p) => `${p}_${crypto.randomUUID().slice(0, 13)}`;

const idTempo = (i) => `t${i}`, idGruppo = (i) => `g${i + 1}`;
// nei trial randomizzati l'analisi principale è l'intention-to-treat; negli altri disegni chi ha completato
const popolazioneDi = (d) => (d.caso ? 'tutti' : 'pp');
export const creaStudio = ({ titolo, disegno, protocollo, moduli = ['antropometria'], tempi, piani = [], primario = '', ...resto }) => {
    const d = DISEGNI.find((x) => x.id === disegno) || DISEGNI[0];
    return {
        domanda: '', ipotesi: '', pico: {}, secondari: [], target: '', campione: {}, criteri: {}, consenso: 'firmato', popolazione: popolazioneDi(d), campi: {}, prove: {}, calendario: {}, equazioni: ['jp7'], conversione: 'siri',
        formule: [], questionari: [], cieco: '', random: {}, registro: [], variabili: [], controlli: {}, soggetti: [], ...resto,
        id: nuovoId('st'), titolo: titolo.trim(), disegno: d.id, ...(d.id === 'crossover' ? { periodi: true } : {}), moduli, piani, primario, creato: new Date().toISOString().slice(0, 10),
        tempi: (tempi || d.tempi).map((nome, i) => ({ id: idTempo(i), nome, settimana: '' })),
        gruppi: d.gruppi.map((nome, i) => ({ id: idGruppo(i), nome, cosa: '' })),
    };
};
export const daProtocollo = (id, titolo) => { const { nome, icon, solo, ...p } = PROTOCOLLI.find((x) => x.id === id); return creaStudio({ ...p, titolo: titolo || nome }); };

// Cambiare disegno sistema bracci e visite senza perdere dati: si aggiunge ciò che manca, i nomi di serie si aggiornano, il resto resta.
// Crossover 2×2: due sequenze (la prima è AB, la seconda BA) e due periodi. Con `periodi` i dati sono salvati nell'ordine in cui avvengono;
// negli studi creati prima di quel campo sono salvati per trattamento (t0 = A, t1 = B)
export const inPeriodi = (studio) => studio.disegno === 'crossover' && studio.tempi.length === 2 && studio.gruppi.length === 2;
export const sequenzaDi = (studio, sogg) => (!inPeriodi(studio) || !studio.gruppi.some((g) => g.id === sogg.gruppo) ? '' : sogg.gruppo === studio.gruppi[0].id ? 'AB' : 'BA');
// che cosa contiene la misurazione numero i di una persona → { periodo: 1|2, trattamento: 'A'|'B' }; null se la sequenza non è assegnata
export const cellaDi = (studio, sogg, i) => { const q = sequenzaDi(studio, sogg), altro = q === 'AB' ? i : 1 - i; return !q ? null : studio.periodi ? { periodo: i + 1, trattamento: 'AB'[altro] } : { periodo: altro + 1, trattamento: 'AB'[i] }; };
// le visite dopo T0 stanno in ordine cronologico, in settimane da T0. → indici di quelle con un valore non valido o non successivo alle precedenti
export const visiteFuoriOrdine = (studio) => { let prima = 0; return studio.tempi.flatMap((t, i) => { if (!i || !pieno(t.settimana)) return []; const n = toNum(t.settimana), ok = n > prima; if (ok) prima = n; return ok ? [] : [i]; }); };
export const washoutGiorni = (studio) => (pieno(studio.washout) ? Number(studio.washout) * (studio.washoutUnita === 'settimane' ? 7 : 1) : NaN);
// i nomi dati dai disegni si aggiornano da soli; quelli scritti da chi fa lo studio restano
const DI_SERIE = new Set(['Condizione A', 'Condizione B', ...DISEGNI.flatMap((x) => [...x.tempi, ...x.gruppi])]);
export const cambiaDisegno = (studio, id) => {
    if (studio.disegno === id || studio.soggetti.some((s) => s.rnd)) return studio; // un crossover con i dati per trattamento non passa per sbaglio ai periodi
    const d = DISEGNI.find((x) => x.id === id), usato = studio.soggetti.length > 0;
    const allinea = (attuali, nomi, nuovoId_, vuoto) => {
        const out = nomi.map((nome, i) => (attuali[i] ? { ...attuali[i], nome: DI_SERIE.has(attuali[i].nome) ? nome : attuali[i].nome } : { id: nuovoId_(i), nome, ...vuoto }));
        return usato ? [...out, ...attuali.slice(nomi.length)] : out;
    };
    return { ...studio, disegno: id, popolazione: usato ? studio.popolazione : popolazioneDi(d), periodi: id === 'crossover', tempi: allinea(studio.tempi, d.tempi, (i) => (studio.tempi.some((t) => t.id === idTempo(i)) ? nuovoId('t') : idTempo(i)), { settimana: '' }), gruppi: allinea(studio.gruppi, d.gruppi, (i) => (studio.gruppi.some((g) => g.id === idGruppo(i)) ? nuovoId('g') : idGruppo(i)), { cosa: '' }) };
};

export const codiceDa = (n) => `S${String(n).padStart(2, '0')}`;
// «s1», «S 01», «01» sono lo stesso soggetto
export const normCodice = (c) => {
    const t = String(c ?? '').trim().toUpperCase().replace(/\s+/g, '');
    const m = t.match(/^S?0*(\d+)$/);
    return m ? codiceDa(Number(m[1])) : t;
};
// un codice, non un nome: al massimo quattro lettere, poi un numero, e un'eventuale coda breve (S01, AB-012, CTRL3, 12-A)
export const codiceValido = (c) => /^[A-Z]{0,4}[-_.]?\d{1,5}([-_.]?[A-Z]|[-_.][A-Z0-9]{1,3})?$/.test(normCodice(c));
export const FORMATO_CODICE = 'al massimo quattro lettere e cinque cifre, per esempio S01 o AB-012';
export const nuovoSoggetto = (studio, codice) => {
    const usati = studio.soggetti.map((s) => Number(s.codice.match(/^S(\d+)$/)?.[1]) || 0);
    return { id: nuovoId('sg'), codice: codice || codiceDa(Math.max(0, ...usati) + 1), sesso: '', eta: '', gruppo: '', consenso: '', escluso: '', ritirato: false, motivo: '', date: {}, valori: {}, diari: {} };
};

export const modificaStudio = (db, id, fn) => ({ ...db, studi: (db.studi || []).map((s) => (s.id === id ? fn(s) : s)) });
export const modificaSoggetto = (studio, id, fn) => ({ ...studio, soggetti: studio.soggetti.map((s) => (s.id === id ? fn(s) : s)) });

// Scrive una misura. L'altezza di un adulto non cambia: passa da sola alle misurazioni che non ne hanno una propria,
// altrimenti BMI e rapporti di «Dopo» resterebbero vuoti. Resta scritta nella casella, quindi si vede e si corregge.
export const scriviValore = (studio, sogg, tempo, key, v) => {
    const valori = { ...sogg.valori, [tempo]: { ...sogg.valori?.[tempo], [key]: v } };
    if (key === 'altezza' && toNum(sogg.eta) >= 18) {
        const prima = String(sogg.valori?.[tempo]?.altezza ?? '');
        studio.tempi.slice(studio.tempi.findIndex((t) => t.id === tempo) + 1).forEach(({ id }) => {
            const c = String(valori[id]?.altezza ?? '');
            if (!c || c === prima) valori[id] = { ...valori[id], altezza: v };
        });
    }
    return { ...sogg, valori };
};
// lo stesso per i dati importati: riempie solo le altezze mancanti
export const riportaAltezza = (studio, sogg) => {
    const t = studio.tempi.find(({ id }) => String(sogg.valori?.[id]?.altezza ?? ''));
    return t ? scriviValore(studio, sogg, t.id, 'altezza', sogg.valori[t.id].altezza) : sogg;
};

// Gli ambiti di questo studio: quelli del catalogo, i questionari propri e le variabili che non stanno in nessun ambito
const daQuestionario = (q) => ({ id: q.id, area: 'Questionari', icon: 'ph-list-checks', label: q.nome, questionario: q, campi: () => domandeCampi(q) });
export const moduliTutti = (studio) => [...MODULI, ...(studio.questionari || []).map(daQuestionario), ...(studio.variabili.some((v) => !v.modulo) ? [{ id: 'proprie', area: '', icon: 'ph-pencil-simple-line', label: 'Variabili personalizzate', sempre: true, campi: () => studio.variabili.filter((v) => !v.modulo) }] : [])];
export const moduloDi = (studio, id) => moduliTutti(studio).find((m) => m.id === id);
const attivi = (studio, tempo) => moduliTutti(studio).filter((m) => (m.sempre || studio.moduli.includes(m.id)) && (!tempo || inVisita(studio, m, tempo)));
// una visita prevede un ambito se il calendario non dice altro; le caratteristiche basali solo la prima
export const inVisita = (studio, m, tempo) => (m.basale ? tempo === studio.tempi[0].id : studio.calendario?.[m.id] ? studio.calendario[m.id].includes(tempo) : true);
// tutte le misure possibili di un ambito, comprese quelle aggiunte da chi fa lo studio
export const campiTutti = (studio, m, sesso) => (m.solo && sesso && sesso !== m.solo ? [] : [...m.campi(studio, sesso), ...(m.sempre ? [] : studio.variabili.filter((v) => v.modulo === m.id))]);
// ciò che si rileva solo alla prima visita vale per tutto lo studio
export const basaliDi = (studio) => new Set(MODULI.filter((m) => m.basale).flatMap((m) => campiTutti(studio, m)).map((c) => c.key));
// quelle scelte, con il loro numero di prove. `serve`: la vuole un'equazione delle pliche, non si toglie
export const campiModulo = (studio, m, sesso) => {
    const scelti = studio.campi?.[m.id], propria = new Set(studio.variabili.map((v) => v.key));
    // estradiolo e progesterone stanno anche in Ciclo: se si misurano lì, qui non si chiedono due volte
    const altrove = new Set(m.id === 'esami' && sesso !== 'M' && studio.moduli.includes('ciclo') ? campiModulo(studio, MODULI.find((x) => x.id === 'ciclo'), sesso).map((c) => c.key) : []);
    return campiTutti(studio, m, sesso).filter((c) => !altrove.has(c.key)).filter((c) => c.serve || propria.has(c.key) || (scelti ? scelti.includes(c.key) : !c.off)).map((c) => (c.prove ? { ...c, prove: Number(studio.prove?.[c.key]) || Number(c.prove) } : c));
};
export const moduliDi = (studio, sesso, tempo) => attivi(studio, tempo).filter((m) => !(m.solo && sesso && sesso !== m.solo));
// tutti i campi da compilare: di una visita, o dell'intero studio se `tempo` manca
export const campi = (studio, sesso, tempo) => attivi(studio, tempo).flatMap((m) => campiModulo(studio, m, sesso));
const percentuale = (e) => ({ key: `fm_${e.id}`, label: `Massa grassa, ${e.label.split(',')[0]}`, unit: '%', type: 'num' });
export const derivateModulo = (studio, id) => {
    const ci = new Set(campi(studio).map((c) => c.key)), q = (studio.questionari || []).find((x) => x.id === id);
    return [
        ...DERIVATE.filter(([m, , serve]) => m === id && serve.every((k) => ci.has(k))).map(([, v]) => v),
        ...(id === 'pliche' ? equazioniDi(studio).slice(1).map(percentuale) : []),
        ...(q && haTotale(q) ? [{ key: totaleKey(q), label: `${q.nome}, totale`, unit: 'punti', type: 'num', dec: q.calcolo === 'media' ? 2 : 0 }] : []),
        ...(studio.formule || []).filter((f) => !f.esce && f.modulo === id).map((f) => ({ key: f.key, label: f.label, unit: f.unit, type: 'num', dec: Number(f.dec ?? 1), formula: f })),
    ];
};
export const derivateDi = (studio) => attivi(studio).flatMap((m) => derivateModulo(studio, m.id));
// i nomi che una formula può usare: ogni misura del catalogo e dello studio, ciò che si calcola, età e sesso
export const datiPerFormule = (studio) => {
    const m = new Map([['eta', 'Età'], ['uomo', 'Uomo (1 o 0)'], ['sesso', 'Sesso']]);
    moduliTutti(studio).forEach((x) => campiTutti(studio, x).filter((c) => c.type === 'num').forEach((c) => m.set(c.key, c.label)));
    [...DERIVATE.map(([, v]) => v), ...derivateDi(studio)].filter((v) => v.type === 'num').forEach((v) => m.set(v.key, v.label));
    return m;
};
// accende le misure che una formula usa, nel loro ambito
export const accendi = (studio, chiavi) => {
    const out = { ...studio, moduli: [...studio.moduli], campi: { ...studio.campi } };
    chiavi.forEach((k) => {
        const m = MODULI.find((x) => x.campi(studio).some((c) => c.key === k));
        if (!m) return;
        // un ambito spento si accende con questa misura sola, non con tutte le solite
        const acceso = out.moduli.includes(m.id), ora = acceso ? campiModulo(out, m).map((c) => c.key) : [];
        if (!acceso) out.moduli.push(m.id);
        if (!acceso || !ora.includes(k)) out.campi[m.id] = [...ora, k];
    });
    return out;
};
// Un outcome a categorie si confronta tra bracci indipendenti, o si descrive in uno studio trasversale: non con misure appaiate o cluster (servono altri modelli)
export const conCategorie = (studio) => !conCluster(studio) && !disegnoDi(studio).appaiato && (studio.gruppi.length > 1 || studio.tempi.length === 1);
// le variabili che possono fare da outcome: numeriche e, dove si possono analizzare, a categorie (senza le singole domande dei questionari)
export const outcomeDi = (studio) => [...campi(studio), ...derivateDi(studio)].filter((v) => v.key !== 'diario_giorni' && !/^q_.*_\d+$/.test(v.key) && (v.type === 'num' || (v.type === 'cat' && v.options?.length > 1 && conCategorie(studio) && !/^medas_/.test(v.key) && (studio.tempi.length === 1 || !basaliDi(studio).has(v.key)))));
export const variabile = (studio, key) => [...campi(studio), ...derivateDi(studio)].find((v) => v.key === key);

// «32;34;33» → la prova che conta (la migliore o la media). Un valore solo resta com'è.
export const prove = (grezzo) => String(grezzo ?? '').split(';').map((x) => x.trim());
export const leggi = (campo, grezzo) => {
    if (campo.type !== 'num') return String(grezzo ?? '');
    const n = prove(grezzo).map(toNum).filter(Number.isFinite);
    if (!n.length) return NaN;
    return campo.sintesi === 'min' ? Math.min(...n) : campo.sintesi === 'media' ? n.reduce((a, b) => a + b, 0) / n.length : Math.max(...n);
};
const GIORNO = 86400000;

const oNaN = (v) => (v > 0 ? v : NaN);
const somma = (cibi, k) => cibi.reduce((a, c) => a + ((Number(c[k]) || 0) * (Number(c.weight) || 0)) / 100, 0);
// Brzycki 1993, valida fino a 10 ripetizioni; con una sola è il carico sollevato
export const unRM = (kg, rip) => (kg > 0 && rip >= 1 && rip <= 10 ? kg / (1.0278 - 0.0278 * rip) : NaN);
export const PROG_NMOL = 3.18; // ng/mL → nmol/L

export const derivati = (studio, sogg, tempo) => {
    const eta = toNum(sogg.eta), grezzi = sogg.valori?.[tempo] || {};
    const n = Object.fromEntries(campi(studio, sogg.sesso).filter((c) => c.type === 'num').map((c) => [c.key, leggi(c, grezzi[c.key])]));
    const i = bodyIndices(Object.fromEntries(Object.entries(n).filter(([k, v]) => Number.isFinite(v) && !SITI[k]).map(([k, v]) => [k, String(v)])), {}, sogg.sesso, eta > 0 ? eta : null);
    const giorni = GIORNI.map(([g]) => sogg.diari?.[tempo]?.[g] || []).filter((c) => c.length);
    const media = (k) => (giorni.length ? giorni.reduce((a, g) => a + somma(g, k), 0) / giorni.length : NaN);
    const h = n.altezza / 100, hg = Math.max(n.hg_dx, n.hg_sx);
    const inizio = Date.parse(grezzi.mc_inizio), visita = Date.parse(sogg.date?.[tempo]);
    const giorno = Math.round((visita - inizio) / GIORNO) + 1;
    const uomo = sogg.sesso === 'M' ? 1 : sogg.sesso === 'F' ? 0 : NaN, dati = { ...n, eta: eta > 0 ? eta : NaN, sesso: sogg.sesso, uomo };
    const [fmPrima, ...altre] = studio.moduli.includes('pliche') ? equazioniDi(studio).map((e) => [e, massaGrassa(studio, e, dati)]) : [[null, NaN]];
    const fm = fmPrima[1], pl = Object.keys(SITI).filter((k) => k in n).map((k) => n[k]);
    const ri = n.altezza ** 2 / n.biva_rz, ffmK = -4.104 + 0.518 * ri + 0.231 * n.peso + 0.13 * n.biva_xc + 4.229 * uomo; // Kyle 2001, 10.1016/s0899-9007(00)00553-0
    const att = studio.moduli.includes('ipaq') ? ipaq(n) : { met: NaN, livello: '' }, curva = [0, 30, 60, 90, 120].map((m) => n[`ogtt_${m}`]);
    // un nutriente si conta solo se lo hanno tutti gli alimenti: una parte darebbe un totale troppo basso
    const nutre = (k) => (giorni.length && giorni.flat().every((c) => c[k] !== undefined) ? media(k) : NaN);
    const out = {
        bmi: oNaN(i.bmi), whr: oNaN(i.whr), whtr: oNaN(i.whtr), pha: oNaN(i.pha), rz_h: oNaN(i.rzH), xc_h: oNaN(i.xcH),
        fm_perc: fm, fm_kg: (n.peso * fm) / 100, ffm_kg: n.peso * (1 - fm / 100), ...Object.fromEntries(altre.map(([e, v]) => [`fm_${e.id}`, v])),
        pl_somma: pl.length ? pl.reduce((a, b) => a + b, 0) : NaN, bsa: Math.sqrt((n.peso * n.altezza) / 3600), area_musc: (n.circ_braccio_dx - (Math.PI * n.pl_tricipite) / 10) ** 2 / (4 * Math.PI), // Mosteller 1987
        bia_ffm_k: ffmK, bia_fm_k: 100 * (1 - ffmK / n.peso), bia_smm: ri * 0.401 + 3.825 * uomo - 0.071 * dati.eta + 5.102, // Janssen 2000, 10.1152/jappl.2000.89.2.465
        bia_asmm: eta >= 60 ? -3.964 + 0.227 * ri + 0.095 * n.peso + 1.384 * uomo + 0.064 * n.biva_xc : NaN, // Sergi 2015, 10.1016/j.clnu.2014.07.010
        alm_h2: n.dxa_alm / h ** 2,
        diario_giorni: giorni.length || NaN, energia: media('kcal'), proteine: media('p'), carboidrati: media('c'), grassi: media('f'), fibra: media('fibra'), proteine_kg: media('p') / n.peso,
        medas: punteggioMedas(grezzi), ipaq_met: att.met, ipaq_liv: att.livello,
        d_saturi: nutre('saturi'), d_zuccheri: nutre('zuccheri'), d_sodio: nutre('sodio'), d_calcio: nutre('calcio'), d_ferro: nutre('ferro'), d_vitd: nutre('vitd'), d_vitc: nutre('vitc'), d_folati: nutre('folati'),
        ree_mif: eta >= 18 ? 10 * n.peso + 6.25 * n.altezza - 5 * eta - 161 + 166 * uomo : NaN, // Mifflin 1990
        ree: 1.44 * (3.941 * n.vo2_r + 1.106 * n.vco2_r), rq: n.vco2_r / n.vo2_r, // Weir 1949, con i gas in mL/min
        hg_max: hg, hg_rel: hg / n.peso, panca_1rm: unRM(n.panca_kg, n.panca_rip), squat_1rm: unRM(n.squat_kg, n.squat_rip), stacco_1rm: unRM(n.stacco_kg, n.stacco_rip), leg_1rm: unRM(n.leg_kg, n.leg_rip), lat_1rm: unRM(n.lat_kg, n.lat_rip), mil_1rm: unRM(n.mil_kg, n.mil_rip), rsi: (n.dj_h * 10) / n.dj_tc, hq: n.iso_fle / n.iso_est,
        ogtt_auc: curva.slice(1).reduce((a, x, k) => a + (x + curva[k]) / 4, 0), ogtt_picco: Math.max(...curva),
        cooper_vo2: (n.cooper - 504.9) / 44.73, srpe: n.rpe * n.seduta_min, watt_kg: n.watt / n.peso, // Cooper 1968 · Foster 2001
        mc_giorno: giorno >= 1 && giorno <= 120 ? giorno : NaN,
        pam: (n.pa_max + 2 * n.pa_min) / 3, homa: (n.bg_glicemia * n.bg_insulina) / 405, nonhdl: n.bl_col_tot - n.bl_hdl, // Matthews 1985
        disidr: ((n.kg_pre - n.kg_post) / n.kg_pre) * 100, sudore: (n.kg_pre - n.kg_post + n.liquidi) / (n.idr_min / 60),
        adh: (n.adh_fatte / n.adh_prev) * 100,
    };
    (studio.questionari || []).forEach((q) => { out[totaleKey(q)] = totale(q, grezzi); });
    // le formule proprie, nell'ordine in cui dipendono l'una dall'altra; due che si richiamano a vicenda restano vuote
    const mie = (studio.formule || []).filter((f) => !f.esce), tutti = { ...out, ...dati };
    for (let resta = mie, giro = 0; resta.length && giro <= mie.length; giro++) {
        const ora = resta.filter((f) => !nomi(f.equazione).some((k) => resta.some((x) => x.key === k)));
        ora.forEach((f) => { tutti[f.key] = out[f.key] = valuta(f.equazione, tutti); });
        resta = resta.filter((f) => !ora.includes(f));
    }
    return out;
};

const pieno = (x) => String(x ?? '').trim() !== '';
const conta = (elenco, fatto) => ({ fatti: elenco.filter(fatto).length, totali: elenco.length });
// quanto manca: di un ambito in una visita, di una visita, dell'arruolamento, di tutto
export const pienoModulo = (studio, sogg, id, tempo) => {
    if (id === 'diario') return conta(GIORNI, ([g]) => sogg.diari?.[tempo]?.[g]?.length);
    const elenco = campiModulo(studio, moduloDi(studio, id), sogg.sesso);
    return conta(elenco, (c) => pieno(sogg.valori?.[tempo]?.[c.key]));
};
const somme = (l) => l.reduce((a, x) => ({ fatti: a.fatti + x.fatti, totali: a.totali + x.totali }), { fatti: 0, totali: 0 });
export const ambitiVisita = (studio, sogg, tempo) => moduliDi(studio, sogg.sesso, tempo).map((m) => ({ id: m.id, label: m.label, icon: m.icon, m })).filter((a) => a.id === 'diario' || campiModulo(studio, a.m, sogg.sesso).length);
export const pienoVisita = (studio, sogg, tempo) => somme(ambitiVisita(studio, sogg, tempo).map((a) => pienoModulo(studio, sogg, a.id, tempo)));
// studio a cluster: si assegna il gruppo intero (scuola, reparto) e la persona dice a quale appartiene
export const conCluster = (studio) => studio.random?.metodo === 'cluster' && !!disegnoDi(studio).caso && studio.gruppi.length > 1;
export const nomeCluster = (sogg) => String(sogg.cluster || '').trim().replace(/\s+/g, ' ');
export const pienoArruolamento = (studio, sogg) => conta([sogg.sesso, sogg.eta, ...(conCluster(studio) ? [sogg.cluster] : []), ...(studio.gruppi.length ? [sogg.gruppo || sogg.assegnato || ''] : []), ...(studio.consenso === 'firmato' ? [sogg.consenso] : [])], pieno);
export const completezza = (studio, sogg) => somme([pienoArruolamento(studio, sogg), ...studio.tempi.map((t) => pienoVisita(studio, sogg, t.id))]);
// uscito dopo essere entrato. `escluso` insieme a `rnd` c'è solo negli studi di prima: vale come uscita, chi è stato randomizzato resta tra gli assegnati
export const uscito = (sogg) => !!(sogg.ritirato || (sogg.escluso && sogg.rnd));
export const statoDi = (studio, sogg) => {
    if (sogg.escluso && !sogg.rnd) return 'escluso';
    if (uscito(sogg)) return 'ritirato';
    const { fatti, totali } = completezza(studio, sogg);
    return fatti === totali ? 'completo' : fatti === 0 ? 'vuoto' : 'parziale';
};

const v = (x) => String(x).replace('.', ',');
// il range di plausibilità di una misura: il suo, o quello comune a tutto URBIOS; null se non ne ha
export const rangeDi = (campo) => (campo.min !== undefined ? [campo.min, campo.max] : campo.da !== undefined ? [campo.da, campo.a] : limitiDi(campo.key));
export const dubbioCampo = (campo, valore) => {
    if (campo.type !== 'num' || !pieno(valore)) return '';
    const r = rangeDi(campo);
    for (const p of prove(valore).filter(Boolean)) {
        const n = toNum(p);
        if (!Number.isFinite(n)) return 'Valore non numerico.';
        if (r && (n < r[0] || n > r[1])) return `Fuori dal range ${campo.min !== undefined ? 'ammesso' : 'di plausibilità'} (${v(r[0])}-${v(r[1])}${campo.unit ? ` ${campo.unit}` : ''}).`;
    }
    return '';
};
// Fasi e soglie: Elliott-Sale e altri 2021, doi 10.1007/s40279-021-01435-8 (fase 1 fino al giorno 5, ciclo 21-35 giorni, progesterone oltre 16 nmol/L in fase 4)
const dubbiCiclo = (g, d) => {
    const righe = [], fase = String(g.mc_fase || '')[0], prog = toNum(g.br_progesterone) * PROG_NMOL, durata = toNum(g.mc_durata);
    if (fase === '1' && d.mc_giorno > 5) righe.push(`fase 1 non compatibile con il giorno ${d.mc_giorno} (attesi 1-5).`);
    if (fase === '4' && prog <= 16) righe.push(`progesterone ${v(prog.toFixed(1))} nmol/L: sotto il cut-off di 16 per confermare la fase luteale.`);
    if (g.mc_stato === 'Eumenorrea' && (durata < 21 || durata > 35)) righe.push('eumenorrea definita da cicli di 21-35 giorni.');
    if (g.mc_stato === 'Eumenorrea' && g.mc_lh === 'Negativo') righe.push('eumenorrea definita da ovulazione verificata.');
    return righe;
};
// valori da verificare di un partecipante, già in parole
export const dubbi = (studio, sogg) => {
    const righe = [];
    const eta = toNum(sogg.eta);
    if (pieno(sogg.eta) && !(eta > 0 && eta < 110)) righe.push('Età: fuori dal range di plausibilità.');
    studio.tempi.forEach(({ id, nome }) => {
        const dove = studio.tempi.length > 1 ? ` (${nome})` : '', g = sogg.valori?.[id] || {};
        campi(studio, sogg.sesso, id).forEach((c) => { const d = dubbioCampo(c, g[c.key]); if (d) righe.push(`${c.label}${dove}: ${d}`); });
        const d = derivati(studio, sogg, id);
        if (d.energia < 500 || d.energia > 5000) righe.push(`Diario${dove}: ${Math.round(d.energia)} kcal/die, fuori dal range di plausibilità (500-5000).`);
        if (d.rq < 0.67 || d.rq > 1.3) righe.push(`Calorimetria${dove}: quoziente respiratorio fuori dal range fisiologico (0,67-1,30).`);
        if (d.adh > 100) righe.push(`Compliance${dove}: superiore al 100%.`);
        if (studio.moduli.includes('ciclo') && sogg.sesso !== 'M') dubbiCiclo(g, d).forEach((r) => righe.push(`Ciclo${dove}: ${r}`));
    });
    if (inPeriodi(studio) && washoutGiorni(studio) > 0) {
        const [x, y] = studio.tempi.map((t) => Date.parse(sogg.date?.[t.id] || '')), g = Math.round(Math.abs(y - x) / 864e5);
        if (g < washoutGiorni(studio)) righe.push(`Washout: ${g} giorni tra i due periodi, previsti ${washoutGiorni(studio)}. Verificare le date.`);
    }
    const [a, b] = [studio.tempi[0], studio.tempi[studio.tempi.length - 1]].map((t) => toNum(sogg.valori?.[t.id]?.peso));
    if (a > 0 && Math.abs(b - a) / a > 0.2) righe.push('Peso: variazione superiore al 20% tra la prima e l’ultima visita.');
    return righe;
};

// Con un elenco codici-nomi, o un collegamento all'archivio pazienti, i dati sono pseudonimizzati e non anonimi (GDPR, considerando 26)
export const anonimo = (studio) => studio.consenso !== 'firmato' && !studio.controlli?.chiave && !studio.soggetti.some((s) => s.paziente);
// arruolato: eleggibile e, se lo studio lo richiede, con il consenso
export const arruolato = (studio, sogg) => (!sogg.escluso || !!sogg.rnd) && (studio.consenso !== 'firmato' || pieno(sogg.consenso));
// entra nelle analisi e nei file: arruolato e, salvo diversa scelta della popolazione, non ritirato
export const incluso = (studio, sogg) => arruolato(studio, sogg) && !sogg.senzaDati && (!uscito(sogg) || studio.popolazione === 'tutti');
export const codiciDoppi = (studio) => { const visti = new Set(); return [...new Set(studio.soggetti.map((s) => s.codice).filter((c) => visti.has(c) || !visti.add(c)))]; };

// i numeri del diagramma di flusso (CONSORT)
export const flusso = (studio) => {
    const tutti = studio.soggetti, dentro = tutti.filter((s) => s.rnd || arruolato(studio, s)), aBracci = studio.gruppi.length > 0 && !studio.muto; // chi è stato randomizzato conta sempre
    const motivi = (l, k) => Object.entries(l.reduce((a, s) => ({ ...a, [s[k] || 'Altro']: (a[s[k] || 'Altro'] || 0) + 1 }), {}));
    const esclusi = tutti.filter((s) => s.escluso && !s.rnd), attesa = tutti.length - esclusi.length - dentro.length;
    const bracci = (aBracci ? studio.gruppi : [{ id: '', nome: '' }]).map((g) => {
        const qui = dentro.filter((s) => (aBracci ? s.gruppo === g.id : !studio.gruppi.length || s.assegnato)), persi = qui.filter(uscito).map((s) => ({ ...s, motivo: s.motivo || s.escluso }));
        return { ...g, assegnati: qui.length, persi: persi.length, motivi: motivi(persi, 'motivo'), analizzati: qui.filter((s) => incluso(studio, s)).length };
    });
    return { valutati: tutti.length, esclusi: esclusi.length, motivi: motivi(esclusi, 'escluso'), attesa, arruolati: dentro.length, senzaBraccio: studio.gruppi.length ? dentro.filter((s) => !s.gruppo && !s.assegnato).length : 0, bracci };
};
// il titolo dello studio come nome di file
export const nomeFile = (studio) => studio.titolo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'studio';
