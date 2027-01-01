// Il documento dello studio, da scaricare e da cui copiare: Materiali e metodi (metodi.js), Risultati con tutte le figure e le tabelle che il programma sa fare, bibliografia, citazione.
// Chi scrive toglie ciò che non serve: qui si mette tutto. Un elenco di blocchi, uguale sul foglio e in Word:
// { id, parte, sezione, tipo: 'capitolo' | 'titolo' | 'testo' | 'elenco' (voci) | 'tabella' (n, titolo, testa, righe, rientri, nota) | 'figura' (n, nome, che, dati) }. `che` dice quale grafico (ui/Figure.jsx).
import { CITAZIONE } from '../../brand/chiSiamo.js';
import { apaLine, fmt } from '../../research/logic/report.js';
import { clean, describe } from '../../research/logic/stats/descriptive.js';
import { loess } from '../../research/logic/stats/loess.js';
import { linearRegression } from '../../research/logic/stats/regression.js';
import { pearson, shapiroWilk, spearman } from '../../research/logic/stats/tests.js';
import { conUnita, disegnoDi } from './catalogo.js';
import { calcolo, conPotenza } from './campione.js';
import { coppiaP } from './categorie.js';
import { conBraccio, datiStudio, DELTA, risultato, tabella1, testoP } from './dati.js';
import { numera } from './fonti.js';
import { elenca, metodi, minuscola, nomeVar } from './metodi.js';
import { percorsi } from './percorsi.js';
import { sequenzaAssegnata } from './sequenza.js';
import { conCluster, flusso, inPeriodi, outcomeDi, variabile } from './studio.js';
import { toNum } from '../../dataExchange/util.js';

const maiuscola = (t) => String(t).replace(/^\p{Ll}/u, (c) => c.toUpperCase());
const una = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const conP = (p) => (/^</.test(testoP(p)) ? `p ${testoP(p)}` : `p = ${testoP(p)}`);
const ic = (x, d = 2) => (x ? `${fmt(x[0], d)}; ${fmt(x[1], d)}` : '-');
const decDi = (v) => Math.max(1, v.dec ?? 1);
const FIRMA = `Tabella creata con URBIOS ${CITAZIONE.nelTesto}.`;
const A_LARGO = 605; // larghezza del testo sul foglio, in pixel
const MAX_CORR = 9; // come la matrice nella pagina Analisi

const testoFlusso = (studio) => {
    const f = flusso(studio), d = disegnoDi(studio), perche = (m) => (m.length ? ` (${m.map(([x, n]) => `${minuscola(x)}, n = ${n}`).join('; ')})` : '');
    const bracci = f.bracci.map((b) => `${b.nome ? `${b.nome}: ${una(b.assegnati, 'assegnato', 'assegnati')}, ` : ''}${una(b.persi, 'drop-out', 'drop-out')}${perche(b.motivi)}, ${una(b.analizzati, 'analizzato', 'analizzati')}`).join('. ');
    return `${f.valutati === 1 ? 'È stato valutato' : 'Sono stati valutati'} per l’eleggibilità ${una(f.valutati, 'partecipante', 'partecipanti')}: ${una(f.esclusi, 'escluso', 'esclusi')}${perche(f.motivi)}, ${una(f.arruolati - (d.caso ? f.senzaBraccio : 0), d.caso ? 'randomizzato' : 'arruolato', d.caso ? 'randomizzati' : 'arruolati')}${d.caso && f.senzaBraccio ? `, ${f.senzaBraccio} non ancora assegnati` : ''}. ${maiuscola(bracci)}.`;
};
// il risultato detto in una frase, senza andare oltre ciò che il test dice
export const inParole = (studio, v, r) => {
    const m = r.res?.main, dec = decDi(v), u = v.unit ? ` ${v.unit}` : '', sig = m?.p < 0.05, nome = minuscola(v.label);
    if (!m) return r.frase;
    if (r.modo === 'categorie') return `La distribuzione di ${nome}${r.evento ? ` (evento: ${r.evento})` : ''} ${sig ? 'è risultata' : 'non è risultata'} diversa in modo statisticamente significativo ${r.titolo === 'Tra i bracci' ? 'tra i bracci' : `tra ${r.gruppi.map((g) => g.nome).join(' e ')}`} (${conP(m.p)}).`;
    const esito = sig ? 'statisticamente significativa' : 'non statisticamente significativa';
    if (r.modo === 'gruppi' && !Number.isFinite(m.diff)) {
        const s = (r.coppie || []).filter((c) => c.p < 0.05).map((c) => c.nome.replace(' - ', ' e '));
        return `Il confronto complessivo tra i bracci per ${nome} è risultato ${sig ? 'statisticamente significativo' : 'non statisticamente significativo'} (${apaLine(m).split(', p ')[0]}, ${conP(m.p)})${sig && s.length ? `; nei confronti a coppie sono risultate statisticamente significative le differenze tra ${s.join('; ')}` : ''}.`;
    }
    const conIc = m.ci ? `IC 95% ${ic(m.ci, dec)}; ` : '', tra = r.modo === 'gruppi' ? `tra ${r.gruppi.map((g) => g.name).join(' e ')}` : `tra ${r.titolo.replace(' - ', ' e ')}`, stat = apaLine(m).split(', p ')[0];
    if (!Number.isFinite(m.diff)) return `La differenza ${tra} per ${nome} è risultata ${esito} (${stat}, ${conP(m.p)}).`;
    const nota = !sig && m.ci ? ' Il risultato è compatibile sia con l’assenza di effetto sia con gli altri valori compresi nell’intervallo di confidenza, e non dimostra l’equivalenza.' : '';
    if (r.modo === 'appaiato' && disegnoDi(studio).id !== 'crossover') return `La variazione di ${nome} tra ${r.nomi[0]} e ${r.nomi[1]} è risultata pari a ${fmt(m.diff, dec)}${u} (${conIc}${stat}, ${conP(m.p)}), ${esito}.${nota}`;
    return `La differenza ${studio.tempi.length > 1 && r.modo === 'gruppi' && !m.aggiustate && !m.covariate ? 'di variazione ' : m.covariate?.length ? 'aggiustata ' : ''}${tra} per ${nome} è risultata pari a ${fmt(m.diff, dec)}${u} (${conIc}${stat}, ${conP(m.p)}), ${esito}.${nota}`;
};

// ---------------- tabelle ----------------
// le righe di un test: [test, stima, IC 95%, statistica, p, dimensione dell'effetto]
const rigaTest = (nome, t, v) => { const corto = apaLine(t).split(/, (?:p |z )/)[0]; return [nome, Number.isFinite(t.diff) ? `${t.diff > 0 ? '+' : ''}${fmt(t.diff, decDi(v))}` : '-', t.ci ? ic(t.ci, decDi(v)) : '-', t.stat ? corto : '-', testoP(t.p), t.effect && Number.isFinite(t.effect.value) ? `${t.effect.name} = ${fmt(t.effect.value)}` : '-']; };
const breve = (t) => t.replace('Modello misto per misure ripetute (MMRM)', 'MMRM').replace(/, corretto per l’effetto periodo/, '');
const righeTest = (v, r) => {
    if (!r.res) return [];
    const viste = new Set(), righe = [], una = (t, come) => { if (!t || t.error || !Number.isFinite(t.p) || viste.has(t.test)) return; viste.add(t.test); righe.push(rigaTest(`${breve(t.test)}, ${come}`, t, v)); };
    una(r.res.main, 'analisi principale'); una(r.res.alt, 'sensibilità'); una(r.aggiustata, 'supporto'); una(!r.dichiarato && r.misto?.main, 'supporto');
    const m = r.misura; // rischi e odds ratio degli outcome a categorie
    if (m && !r.caso) { righe.push(['Rischio relativo', m.rr ? fmt(m.rr.value) : 'Non stimabile', m.rr ? ic(m.rr.ci) : '-', '-', '-', '-'], ['Differenza tra rischi (p.p.)', `${m.rd.value > 0 ? '+' : ''}${fmt(m.rd.value * 100, 1)}`, coppiaP(m.rd.ci), '-', '-', '-']); }
    if (m && r.caso) righe.push(['Odds ratio', m.or ? fmt(m.or.value) : 'Non stimabile', m.or ? ic(m.or.ci) : '-', '-', '-', '-']);
    return righe;
};
const TESTA_TEST = ['Test', 'Differenza', 'IC 95%', 'Statistica', 'p', 'Effect size'];
// a gruppi: una riga con il nome e sotto le sue, rientrate
const aGruppi = (l) => { const righe = [], rientri = []; l.filter(([, x]) => x.length).forEach(([nome, x]) => { righe.push([nome, ...x[0].slice(1).map(() => '')]); rientri.push(false); x.forEach((r) => { righe.push(r); rientri.push(true); }); }); return { righe, rientri }; };

// i gruppi che si possono nominare: in cieco, dove anche le lettere tradirebbero, si descrive il campione intero
const bracciDi = (studio, ds) => { const l = studio.gruppi.filter((g) => ds.vars.some((v) => v.key === 'gruppo') && ds.rows.some((r) => r.gruppo === g.nome)); return l.length > 1 ? l.map((g) => ({ nome: g.nome, di: (r) => r.gruppo === g.nome })) : [{ nome: '', di: () => true }]; };
const descrittive = (studio, vars, per) => aGruppi(vars.map((v) => [conUnita(v), per.flatMap(({ t, ds, bracci }) => bracci.flatMap((b) => {
    const s = describe(ds.rows.filter(b.di).map((r) => r[v.key])), d = decDi(v), nome = [studio.tempi.length > 1 && t.nome, b.nome].filter(Boolean).join(', ') || 'Campione';
    return s.n ? [[nome, String(s.n), s.n > 1 ? `${fmt(s.mean, d)} ± ${fmt(s.sd, d)}` : fmt(s.mean, d), s.n > 1 ? ic(s.ci95, d) : '-', `${fmt(s.median, d)} [${fmt(s.q1, d)}; ${fmt(s.q3, d)}]`, `${fmt(s.min, d)}; ${fmt(s.max, d)}`]] : [];
}))]));

// ---------------- risultati ----------------
const assi = (tempi) => {
    const s = tempi.map((t, i) => (i === 0 && !String(t.settimana ?? '').trim() ? 0 : toNum(t.settimana))), ok = s.every((x, i) => Number.isFinite(x) && (!i || x > s[i - 1]));
    return { x: (i) => (ok ? s[i] : i), asse: ok ? 'Settimane' : 'Visita', nome: (i) => (ok ? fmt(s[i], Number.isInteger(s[i]) ? 0 : 1) : tempi[i].nome) };
};
const risultati = (studio, prima = 0) => {
    const intero = conBraccio(studio), base = datiStudio(intero, studio.tempi[0].id); if (!base.rows.length) return null;
    const b = []; let figure = prima, tabelle = 0, sezione = '';
    const h = (x) => { sezione = x; b.push({ tipo: 'titolo', testo: x }); }, t = (...x) => x.filter(Boolean).forEach((testo) => b.push({ tipo: 'testo', testo, sezione }));
    const fig = (nome, che, dati = {}) => { b.push({ tipo: 'figura', n: ++figure, nome, che, dati }); return figure; };
    const tab = (titolo, testa, { righe, rientri = [] }, nota = '', parole = false) => { const unito = testa.reduce((a, _, j) => a + (j ? 10 + 6.2 * Math.max(...righe.map((r) => r[j].length)) : 130), 0) < A_LARGO ? 24 : 19; /* una cella non va a capo, se la tabella ci sta: «[124,0; 139,0]» si spezzava dentro la parentesi */ if (righe.length) b.push({ tipo: 'tabella', n: ++tabelle, titolo, testa, righe: parole ? righe : righe.map((r) => r.map((x, j) => (j && x.length < unito ? x.replace(/ /g, '\u00a0') : x))), rientri, parole, nota: [nota, FIRMA].filter(Boolean).join(' ') }); return tabelle; };
    const piu = studio.tempi.length > 1, cross = inPeriodi(studio), d = disegnoDi(studio), fattore = d.tipo === 'Sperimentale' ? 'braccio' : 'gruppo', cluster = conCluster(studio);
    const visite = studio.tempi.map((x) => { const ds = datiStudio(studio, x.id); return { t: x, ds, bracci: bracciDi(studio, ds) }; }), bracci = visite[0].bracci, conBracci = bracci.length > 1;
    const memo = new Map(), ris = (v) => memo.get(v.key) || memo.set(v.key, risultato(studio, v.key)).get(v.key), primo = variabile(studio, studio.primario), secondi = (studio.secondari || []).map((k) => variabile(studio, k)).filter((v) => v && v.key !== studio.primario), scelti = [primo, ...secondi].filter(Boolean);
    const altre = outcomeDi(studio).filter((v) => !scelti.some((x) => x.key === v.key) && visite.some(({ ds }) => ds.vars.some((x) => x.key === v.key)));

    // il numero previsto nei metodi, quello raggiunto e quello su cui c'è il risultato: chi legge non deve ricavarselo
    const raccordo = () => {
        const f = flusso(studio), presi = f.arruolati - (d.caso ? f.senzaBraccio : 0), previsti = Number(studio.target) || calcolo(studio).r?.totale, fine = visite.at(-1), ha = (r) => (primo.type === 'num' ? Number.isFinite(r[primo.key]) : !!String(r[primo.key] ?? '').trim()), con = primo ? fine.ds.rows.filter(ha) : [], per = fine.bracci.length > 1 ? ` (${fine.bracci.map((g) => `${g.nome}, n = ${con.filter(g.di).length}`).join('; ')})` : '';
        return [previsti && `Il campione previsto era di ${una(previsti, 'partecipante', 'partecipanti')}: ${presi >= previsti ? 'la numerosità prevista è stata raggiunta' : `ne ${presi === 1 ? 'è stato' : 'sono stati'} ${d.caso ? (presi === 1 ? 'randomizzato' : 'randomizzati') : presi === 1 ? 'arruolato' : 'arruolati'} ${presi} (${fmt((presi / previsti) * 100, 0)}%) e la numerosità prevista non è stata raggiunta`}.`, primo && con.length && `Il dato dell’outcome primario${piu ? ` a ${fine.t.nome}` : ''} era disponibile per ${una(con.length, 'partecipante', 'partecipanti')}${per}.`].filter(Boolean).join(' ');
    };
    h('Flusso dei partecipanti'); t(testoFlusso(studio), raccordo()); fig(`Diagramma di flusso ${d.linea}`, 'flusso');
    const linee = percorsi(studio); if (linee) fig('Percorso dei partecipanti', 'percorsi', linee);

    h('Caratteristiche del campione');
    const t1 = tabella1(base), eta = clean(base.rows.map((r) => r.eta)), donne = base.rows.filter((r) => r.sesso === 'F').length, sessi = base.rows.filter((r) => r.sesso).length, chi = bracciDi(intero, base);
    t(`Il campione analizzato era costituito da ${una(base.rows.length, 'partecipante', 'partecipanti')}${eta.length ? `, di età compresa tra ${fmt(Math.min(...eta), 0)} e ${fmt(Math.max(...eta), 0)} anni (media ${fmt(describe(eta).mean, 1)}${eta.length > 1 ? ` ± ${fmt(describe(eta).sd, 1)}` : ''})`.replace(/di età compresa tra (\d+) e \1 anni \(.*\)$/, 'di $1 anni') : ''}${sessi ? `, ${donne} di sesso femminile (${fmt((donne / sessi) * 100, 0)}%)` : ''}. Le caratteristiche${piu ? ' basali' : ''} sono riportate nella Tabella ${tabelle + 1}.`);
    tab(`Caratteristiche${piu ? ' basali' : ''} del campione`, ['Variabile', ...t1.colonne.map((x) => x.replace(/ ?\(n = (\d+)\)$/, ' (n\u00a0=\u00a0$1)')), ...(t1.conP ? ['p'] : [])], { righe: t1.righe.map((r) => [r.rientro || !(r.n < base.rows.length) ? r.nome : `${r.nome}, n = ${r.n}`, ...r.celle, ...(t1.conP ? [r.p] : [])]), rientri: t1.righe.map((r) => !!r.rientro) }, `Media ± deviazione standard, mediana [primo quartile; terzo quartile] o numero (percentuale).${t1.righe.some((r) => !r.rientro && r.n < base.rows.length) ? ' Accanto alla variabile, n: partecipanti con il dato, se non tutti.' : ''}`);
    if (new Set(eta).size > 1) { if (chi.length > 1) fig(`Età per ${fattore}`, 'box', { groups: chi.map((g) => ({ name: g.nome, values: base.rows.filter(g.di).map((r) => r.eta) })), titolo: 'Età (anni)', fattore }); else fig('Distribuzione dell’età', 'istogramma', { values: eta, titolo: 'Età (anni)', nome: 'Distribuzione dell’età' }); }
    if (sessi) { const conta = (g, s) => base.rows.filter((r) => g.di(r) && r.sesso === s).length; if (chi.length > 1) fig(`Sesso per ${fattore}`, 'barre', { nome: `Sesso per ${fattore}`, righe: chi.map((g) => ({ nome: g.nome, parti: ['F', 'M'].map((s) => conta(g, s)) })), serie: ['Femmine', 'Maschi'] }); else fig('Distribuzione per sesso', 'barre', { nome: 'Distribuzione per sesso', righe: [['Femmine', 'F'], ['Maschi', 'M']].map(([nome, s]) => ({ nome, parti: [conta(chi[0], s)] })) }); }

    // le figure di un outcome; `tutto` = anche andamento, singoli e distribuzione
    const outcome = (v, tutto) => {
        const r = ris(v); if (r.manca) return;
        const nome = conUnita(v), num = v.type === 'num', gruppi = r.modo === 'gruppi';
        fig(gruppi && piu && !r.dichiarato ? `Variazione di ${nomeVar(v)} per ${fattore}` : r.dichiarato ? `${nome} nel tempo, medie stimate` : r.modo === 'appaiato' ? `${nome}, misure entro soggetto` : r.modo === 'descrittivo' ? `Distribuzione di ${nomeVar(v)}` : `${nome}${r.modo === 'categorie' ? ` per ${fattore}` : ''}`, 'outcome', { key: v.key });
        if (r.misto && !r.dichiarato) fig(`${nome} nel tempo, medie stimate`, 'misto', { key: v.key });
        if (r.dichiarato && gruppi) fig(`Variazione di ${nomeVar(v)} per ${fattore}`, 'box', { groups: r.gruppi, titolo: `Variazione di ${nomeVar(v)}`, fattore });
        if (!tutto || !num) return;
        if (r.dichiarato && r.modo === 'appaiato') fig(`${nome}, misure entro soggetto`, 'prepost', { pre: r.coppie.pre, post: r.coppie.post, names: r.nomi, titolo: nome });
        if (piu && !cross) {
            const a = assi(studio.tempi), serie = bracci.map((g) => ({ nome: g.nome, punti: visite.flatMap(({ ds }, i) => { const s = describe(ds.rows.filter(g.di).map((x) => x[v.key])); return s.n ? [{ x: a.x(i), media: s.mean, ci: s.n > 1 ? s.ci95 : null }] : []; }) })).filter((s) => s.punti.length);
            fig(`${nome} nel tempo, medie osservate`, 'andamento', { serie, tacche: studio.tempi.map((_, i) => ({ x: a.x(i), nome: a.nome(i) })), titolo: nome, asse: a.asse, nome: `${nome} nel tempo${conBracci ? `, per ${fattore}` : ''}`, cosa: 'medie osservate' });
            if (gruppi && conBracci) { const ds = visite[0].ds, c = ds.pairs(v.key), di = new Map(ds.rows.map((x) => [x._code, x])); bracci.forEach((g) => { const i = c.codes.map((x, k) => (g.di(di.get(x)) ? k : -1)).filter((k) => k >= 0); if (i.length) fig(`${nome}, misure entro soggetto, ${g.nome}`, 'prepost', { pre: i.map((k) => c.pre[k]), post: i.map((k) => c.post[k]), names: ds.tempi, titolo: nome, nome: `${nome}, misure entro soggetto, ${g.nome}` }); }); }
        }
        if (r.modo !== 'descrittivo') { const valori = gruppi ? r.gruppi.flatMap((g) => g.values) : r.coppie.post.map((x, i) => x - r.coppie.pre[i]), titolo = piu ? `Distribuzione della variazione di ${nomeVar(v)}` : `Distribuzione di ${nomeVar(v)}`; if (clean(valori).length > 1) fig(titolo, 'istogramma', { values: valori, titolo: piu ? `Variazione di ${nomeVar(v)}` : nome, nome: titolo }); }
    };
    const tabelleDi = (l, titolo) => {
        const con = l.map((v) => [v, ris(v)]).filter(([, r]) => !r.manca), x = aGruppi(con.map(([v, r]) => [conUnita(v), righeTest(v, r)]));
        tab(`${titolo}, analisi inferenziale`, TESTA_TEST, x, `${con[0]?.[1].titolo && con[0][1].titolo !== 'Tra i bracci' && x.righe.length ? `Differenza: ${con[0][1].titolo}. ` : ''}IC: intervallo di confidenza.`);
        con.forEach(([v, r]) => {
            const dec = decDi(v), nome = nomeVar(v), agg = (r.res?.main.aggiustate && r.res.main) || (r.aggiustata?.aggiustate && r.aggiustata) || null, m = r.misto;
            if (r.coppie?.length && r.coppie[0]?.nome) tab(`Confronti a coppie, ${nome}`, ['Confronto', 'Differenza', 'IC 95%', 'p corretto'], { righe: r.coppie.map((c) => [c.nome, Number.isFinite(c.r.diff) ? fmt(c.r.diff, dec) : '-', c.r.ci ? ic(c.r.ci, dec) : '-', testoP(c.p)]) }, 'p-value corretti con il metodo di Holm-Bonferroni.');
            if (m) {
                const F = m.perVisita[0]?.r.F !== undefined, per = new Map(m.perVisita.map((y) => [y.visita, y])), nomi = studio.tempi.map((y) => y.nome);
                tab(`Stime del modello misto per visita, ${nome}`, ['Visita', ...m.medie.map((g) => g.nome || 'Media stimata'), F ? 'F (gl)' : 'Differenza [IC 95%]', m.basaleComune ? 'p' : 'p corretto'], { righe: m.medie[0].punti.map((q, k) => { const p = per.get(nomi[q.i]); return [nomi[q.i], ...m.medie.map((g) => { const y = g.punti[k]; return !y ? '-' : `${fmt(y.media, dec)}${y.ci ? ` [${ic(y.ci, dec)}]` : ''}`; }), !p ? '-' : F ? `${fmt(p.r.F)} (${p.r.df.map((y) => fmt(y, Number.isInteger(y) ? 0 : 1)).join('; ')})` : `${fmt(p.r.diff, dec)} [${ic(p.r.ci, dec)}]`, p ? testoP(p.p) : '-']; }) }, `Medie stimate [IC 95%]. ${m.globale.nome}: F(${m.globale.df.map((y) => fmt(y, Number.isInteger(y) ? 0 : 1)).join('; ')}) = ${fmt(m.globale.F)}, ${conP(m.globale.p)}.${m.basaleComune ? ' Alla prima visita è riportata la media basale dell’intero campione.' : ' Differenze rispetto alla prima visita, correzione di Holm-Bonferroni.'}`);
            }
            if (agg) tab(`Medie aggiustate, ${nome}`, ['Braccio', 'n', 'Media aggiustata'], { righe: agg.aggiustate.map((g) => [g.nome, String(g.n), fmt(g.media, dec)]) }, `${breve(agg.test)}${agg.covariate?.length ? `, covariate: ${elenca(agg.covariate)}` : ''}.`);
            if (r.modo === 'categorie') tab(`Frequenze, ${nome}`, ['Categoria', ...r.gruppi.map((g) => `${g.nome} (n\u00a0=\u00a0${g.n})`)], { righe: r.livelli.map((l, i) => [l, ...r.gruppi.map((g) => `${g.parti[i]} (${fmt((g.parti[i] / g.n) * 100, 1)}%)`)]) }, `Numero (percentuale).${r.evento ? ` Evento: ${r.evento}.` : ''}`);
            if (r.modo === 'prevalenza') tab(`Prevalenza, ${nome}`, ['Categoria', 'n', '% [IC 95%]'], { righe: r.voci.map((y) => [y.nome, String(y.eventi), `${fmt((y.eventi / y.n) * 100, 1)} [${coppiaP(y.ic)}]`]) }, 'Intervalli di confidenza di Wilson.');
        });
        const verifiche = aGruppi(con.map(([v, r]) => [conUnita(v), (r.res?.checks || []).map((c) => { const i = c.indexOf(': '); return [c.slice(0, i), maiuscola(c.slice(i + 2))]; })]));
        tab(`${titolo}, verifica delle assunzioni`, ['Verifica', 'Esito'], verifiche, '', true);
    };

    h('Outcome primario');
    if (!primo) t('Outcome primario non definito.');
    else {
        const r = ris(primo);
        if (r.manca) t(r.manca);
        else {
            const alt = r.res?.alt, conAlt = Number.isFinite(alt?.p) && alt.test !== r.res.main.test;
            t(inParole(studio, primo, r), conAlt && `L’analisi di sensibilità (${breve(alt.test)}) ha fornito un risultato ${(alt.p < 0.05) === (r.res.main.p < 0.05) ? 'concorde' : 'discorde'} (${conP(alt.p)}).`, r.periodo);
            outcome(primo, true); tabelleDi([primo], 'Outcome primario');
        }
    }
    const usabili = secondi.filter((v) => !ris(v).manca);
    if (secondi.length) {
        h('Outcome secondari');
        if (!usabili.length) t(ris(secondi[0]).chiuso ? ris(secondi[0]).manca : 'Dati non disponibili.');
        else { t(...usabili.map((v) => inParole(studio, v, ris(v)).replace(/ Il risultato è compatibile.*$/, '')), usabili.some((v) => ris(v).res) && 'I p-value degli outcome secondari non sono stati corretti per confronti multipli e hanno valore esplorativo.'); usabili.forEach((v) => outcome(v, true)); tabelleDi(usabili, 'Outcome secondari'); }
    }

    const numeriche = [...scelti, ...altre].filter((v) => v.type === 'num');
    if (numeriche.length) {
        h('Statistiche descrittive'); t(`Le statistiche descrittive delle variabili numeriche${piu ? `, per ${cross ? 'periodo' : 'visita'}` : ''}${conBracci ? `${piu ? ' e' : ', per'} ${cross ? 'sequenza' : fattore}` : ''}, sono riportate nella Tabella ${tabelle + 1}.`);
        tab('Statistiche descrittive', ['Variabile', 'n', 'Media ± DS', 'IC 95%', 'Mediana [Q1; Q3]', 'Min; max'], descrittive(studio, numeriche, visite), 'DS: deviazione standard; IC: intervallo di confidenza della media; Q1 e Q3: primo e terzo quartile.');
    }

    const esplorative = altre.filter((v) => !ris(v).manca);
    if (esplorative.length) { h('Analisi esplorative'); t('Le altre variabili raccolte sono state analizzate a scopo esplorativo, con la stessa procedura degli outcome secondari. I p-value non sono stati corretti per confronti multipli.'); esplorative.forEach((v) => outcome(v, false)); tabelleDi(esplorative, 'Analisi esplorative'); }

    // correlazioni e regressioni: l'outcome primario con gli altri; con più visite, tra le variazioni
    const ds = datiStudio(studio, piu ? DELTA : studio.tempi[0].id), col = (k) => ds.rows.map((r) => r[k]), etichetta = (k) => { const v = variabile(studio, k); return !v ? ds.vars.find((x) => x.key === k)?.label || k : piu ? `Variazione di ${nomeVar(v)}` : conUnita(v); }, buona = (k) => new Set(clean(col(k))).size > 1 && clean(col(k)).length > 2;
    const chiavi = [...new Set([...scelti, { key: 'eta', type: 'num' }, ...altre].filter((v) => v.type === 'num').map((v) => v.key))].filter(buona).slice(0, MAX_CORR);
    if (!cross && chiavi.length > 1) {
        const primaria = chiavi[0], nomi = chiavi.map(etichetta), avviso = cluster ? ' L’unità di analisi è il singolo partecipante, senza correzione per i cluster.' : '';
        h('Correlazioni e regressioni');
        const coppie = chiavi.slice(1).map((k) => { const xs = col(k), ys = col(primaria), r = pearson(xs, ys), rho = spearman(xs, ys), m = linearRegression(ys, { [k]: xs }); return { k, xs, ys, r, rho, m, nome: etichetta(k) }; }).filter((c) => !c.r.error && !c.m.error), sig = coppie.filter((c) => c.r.p < 0.05);
        t(`${piu ? 'Le correlazioni riguardano le variazioni tra la prima e l’ultima visita. ' : ''}${sig.length ? `Per ${minuscola(etichetta(primaria))} è risultata statisticamente significativa la correlazione con ${elenca(sig.map((c) => `${minuscola(c.nome)} (r = ${fmt(c.r.stat.value)}, ${conP(c.r.p)})`))}.` : `Nessuna correlazione statisticamente significativa con ${minuscola(etichetta(primaria))}.`} Le associazioni osservate non consentono inferenze causali.${avviso}`);
        const matrice = (fn, nome) => tab(`Matrice di correlazione, ${nome}`, ['Variabile', ...chiavi.map((_, j) => String(j + 1))], { righe: chiavi.map((a, i) => [`${i + 1}. ${nomi[i]}`, ...chiavi.map((c, j) => { if (j <= i) return i === j ? '-' : ''; const r = fn(col(a), col(c)); return r.error ? '-' : `${fmt(r.stat.value)}${r.p < 0.001 ? '***' : r.p < 0.01 ? '**' : r.p < 0.05 ? '*' : ''}`; })]) }, '* p < 0,05; ** p < 0,01; *** p < 0,001, non corretti per confronti multipli. Dati mancanti: esclusione pairwise.');
        matrice(pearson, 'r di Pearson'); matrice(spearman, 'ρ di Spearman');
        tab(`Regressione lineare semplice, variabile dipendente: ${minuscola(etichetta(primaria))}`, ['Predittore', 'B', 'IC 95%', 'ES', 'R²', 'p'], { righe: coppie.map((c) => { const q = c.m.coefs[1]; return [c.nome, fmt(q.b), ic(q.ci), fmt(q.se), fmt(c.m.r2, 3), testoP(q.p)]; }) }, 'B: coefficiente non standardizzato; ES: errore standard. Minimi quadrati ordinari.');
        const resti = coppie.map((c) => { const w = c.m.resid.length >= 3 ? shapiroWilk(c.m.resid) : null; return w && !w.error ? [c.nome, fmt(w.stat.value, 3), testoP(w.p)] : null; }).filter(Boolean);
        tab('Normalità dei residui delle regressioni', ['Predittore', 'W di Shapiro-Wilk', 'p'], { righe: resti });
        coppie.forEach((c) => {
            const titoli = { xs: c.xs, ys: c.ys, titoloX: c.nome, titoloY: etichetta(primaria), nome: `${etichetta(primaria)} in funzione ${/^Variazione/.test(c.nome) ? 'della' : 'di'} ${minuscola(c.nome)}` }, curva = loess(c.xs, c.ys), tra = `${etichetta(primaria)} e ${minuscola(c.nome)}`;
            fig(`${tra}, regressione lineare`, 'punti', { ...titoli, line: { a: c.m.coefs[0].b, b: c.m.coefs[1].b }, extra: `r di Pearson = ${fmt(c.r.stat.value)}${c.r.ci ? ` (IC 95% ${ic(c.r.ci)})` : ''}, ${conP(c.r.p)}` });
            if (curva && !c.rho.error) fig(`${tra}, curva LOESS`, 'punti', { ...titoli, curva, extra: `ρ di Spearman = ${fmt(c.rho.stat.value)}, ${conP(c.rho.p)}` });
            fig(`${tra}, residui della regressione`, 'punti', { xs: c.m.fitted, ys: c.m.resid, titoloX: `Valori stimati, ${minuscola(etichetta(primaria))}`, titoloY: 'Residui', nome: `Residui della regressione su ${minuscola(c.nome)} in funzione dei valori stimati`, zero: true });
        });
    }
    return b;
};

// visto = come si può vedere (in doppio cieco i bracci sono coperti) · vero = quello salvato, per il protocollo → [blocco]; vuoto senza dati
export const documento = (visto, vero = visto) => {
    const sequenza = sequenzaAssegnata(vero), figure = {}; let n = 0; // le figure del metodo vengono prima di quelle dei risultati
    if (sequenza) figure['Randomizzazione e mascheramento'] = { tipo: 'figura', n: ++n, nome: 'Sequenza di assegnazione', che: 'sequenza', dati: sequenza };
    if (conPotenza(vero)) figure['Numerosità campionaria'] = { tipo: 'figura', n: ++n, nome: 'Distribuzione della statistica test e potenza', che: 'potenza', dati: { studio: vero } };
    const r = risultati(visto, n); if (!r) return [];
    const m = metodi(vero, r.some((b) => b.testo === 'Correlazioni e regressioni')).flatMap((s) => [{ tipo: 'titolo', testo: s.nome }, ...s.testi.map((testo) => ({ tipo: 'testo', testo })), ...(figure[s.nome] ? [figure[s.nome]] : [])]);
    const parte = (nome, l) => [{ tipo: 'capitolo', testo: nome }, ...l].map((b) => ({ ...b, parte: nome }));
    const { blocchi, fonti } = numera([...parte('Materiali e metodi', m), ...parte('Risultati', r)]);
    let sezione = '';
    return [...blocchi, ...parte('Bibliografia', [{ tipo: 'elenco', testo: '', voci: fonti }]), ...parte('Citazione del software', [{ tipo: 'testo', testo: `Analisi statistiche, tabelle e figure sono state prodotte con URBIOS ${CITAZIONE.nelTesto}. Riferimento da riportare in bibliografia:` }, { tipo: 'testo', testo: CITAZIONE.apa.join('') }])]
        .map((b, id) => { if (b.tipo === 'capitolo') sezione = b.testo; if (b.tipo === 'titolo') sezione = b.testo; return { ...b, id, sezione }; });
};
