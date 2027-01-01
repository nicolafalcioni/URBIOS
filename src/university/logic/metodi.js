// «Materiali e metodi» scritto dal protocollo: dice solo ciò che lo studio contiene, al passato e in forma impersonale, con le fonti dei metodi usati.
// Riceve lo studio vero anche in doppio cieco: qui i nomi dei bracci descrivono il protocollo e non dicono chi riceve che cosa.
import { equazioniDi } from './pliche.js';
import { disegnoDi, GIORNI, MODULI, conUnita } from './catalogo.js';
import { anonimo, arruolato, campi, campiModulo, conCluster, derivateModulo, variabile } from './studio.js';
import { aggiustato, calcolo, CAMPI, medie } from './campione.js';
import { conCaso, impostazioni, regole } from './caso.js';
import { eventoDi } from './categorie.js';
import { cita, URBIOS } from './fonti.js';
import { modifichePiano, testDichiarato, testUsato } from './piano.js';
import { toNum } from '../../dataExchange/util.js';

const pieno = (x) => String(x ?? '').trim() !== '';
const punto = (t) => { const x = String(t || '').trim(); return !x ? '' : /[.!?]$/.test(x) ? x : `${x}.`; };
export const minuscola = (t) => String(t).replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase());
export const elenca = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);
const righe = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
export const nomeVar = (v) => minuscola(conUnita(v));
const COSA = { trasversale: 'studio osservazionale trasversale', gruppi: 'studio osservazionale caso-controllo', coorte: 'studio osservazionale longitudinale', prepost: 'studio pre-post a braccio singolo', prepost_gruppi: 'studio randomizzato controllato a bracci paralleli', crossover: 'studio randomizzato crossover' };
const FONTE_EQ = { jp7: ['jpUomini', 'jpDonne'], jp3: ['jpUomini', 'jpDonne'], dw: ['dw'], evans7: ['evans'], evans3: ['evans'], withers: ['withers'], reilly: ['reilly'], slaughter: ['slaughter'] };
const usate = (studio) => new Set([...campi(studio).map((c) => c.key), ...studio.moduli.flatMap((m) => derivateModulo(studio, m).map((v) => v.key))]);
const comeSiMisura = (studio, m) => {
    const scelti = campiModulo(studio, m), ci = usate(studio), frasi = [];
    if (m.id === 'diario') return `Gli apporti nutrizionali sono stati stimati con un diario alimentare di ${GIORNI.length} giorni, due feriali e uno festivo, come media dei giorni compilati. La composizione degli alimenti è stata ricavata dal database di ${URBIOS}, basato sulle tabelle CREA.`;
    if (m.id === 'medas') return `L’aderenza alla dieta mediterranea è stata valutata con il questionario MEDAS a 14 voci (punteggio 0-14) ${cita('medas')}.`;
    if (m.id === 'ipaq') return `L’attività fisica è stata rilevata con l’International Physical Activity Questionnaire, forma breve (IPAQ), ed espressa in MET-min/settimana ${cita('ipaq')}.`;
    if (!scelti.length) return '';
    if (m.id === 'pliche') {
        const eq = equazioniDi(studio)[0], [nome, quante] = eq.label.split(/, (?=[^,]*$)/), conv = studio.conversione === 'brozek' ? 'brozek' : 'siri';
        return `Le pliche sono state misurate in ${scelti.length} punti. La massa grassa è stata stimata con l’equazione di ${nome}${quante ? ` (${quante})` : ''}${FONTE_EQ[eq.id] ? ` ${cita(...FONTE_EQ[eq.id])}` : ''}${eq.dens ? ` e la formula di ${conv === 'siri' ? 'Siri' : 'Brozek'} ${cita(conv)}` : ''}.`;
    }
    frasi.push(`${m.label}: ${elenca(scelti.filter((c) => c.type !== 'data').map((c) => minuscola(c.label)))}.`);
    const conProve = scelti.filter((c) => c.prove > 1);
    if (conProve.length) frasi.push(`${conProve.map((c) => `${c.label}: ${c.prove} prove, ${c.sintesi === 'media' ? 'media' : 'la migliore'}`).join('; ')}.`);
    if (m.id === 'forza' && ['panca_1rm', 'squat_1rm', 'stacco_1rm'].some((k) => ci.has(k))) frasi.push(`Il massimale (1RM) è stato stimato con l’equazione di Brzycki da serie fino a 10 ripetizioni ${cita('brzycki')}.`);
    if (ci.has('cooper_vo2') && m.id === 'performance') frasi.push(`Il VO₂max è stato stimato dalla distanza percorsa in 12 minuti con l’equazione di Cooper ${cita('cooper')}.`);
    if (ci.has('yoyo') && m.id === 'performance') frasi.push(`La capacità di recupero è stata valutata con lo Yo-Yo intermittent recovery test ${cita('yoyo')}.`);
    if (ci.has('srpe') && m.id === 'performance') frasi.push(`Il carico interno è il prodotto tra RPE della seduta (scala CR10) e durata in minuti ${cita('foster')}.`);
    if (m.id === 'calorimetria') frasi.push(`Il dispendio energetico a riposo è stato calcolato con l’equazione di Weir abbreviata ${cita('weir')}.`);
    if (m.id === 'ciclo') frasi.push(`Le fasi del ciclo mestruale seguono la classificazione di Elliott-Sale et al. ${cita('ciclo')}: fase 1, giorni 1-5; fase 2, nelle 14-26 ore prima dell’ovulazione; fase 3, entro 24-36 ore dal test LH positivo; fase 4, sette giorni dopo l’ovulazione confermata, con progesterone oltre 16 nmol/L.`);
    if (ci.has('homa') && m.id === 'esami') frasi.push(`L’indice HOMA-IR è stato calcolato come glicemia (mg/dL) × insulina (μU/mL) / 405 ${cita('homa')}.`);
    return frasi.join(' ');
};

const statistica = (studio) => {
    const d = disegnoDi(studio), piu = studio.tempi.length > 1, primo = variabile(studio, studio.primario), secondari = (studio.secondari || []).map((k) => variabile(studio, k)).filter(Boolean), k = studio.gruppi.length, usato = testUsato(studio), dichiarato = testDichiarato(studio);
    const appaiato = piu && (d.appaiato || !k), indipendenti = !appaiato && k > 1, cat = primo?.type === 'cat', numerici = [...(cat ? [] : [primo]), ...secondari.filter((v) => v.type !== 'cat')].filter(Boolean), categorie = k > 1 && (cat || secondari.some((v) => v.type === 'cat'));
    const ordinali = [...new Map(campi(studio).filter((v) => v.type === 'num' && /\((NRS|VAS)\)/.test(v.label)).map((v) => [v.key, minuscola(v.label)])).values()];
    const frasi = ['Le variabili continue sono state riportate come media ± deviazione standard se la distribuzione è compatibile con la normale (test di Shapiro-Wilk) o se ogni gruppo ha almeno 30 osservazioni, altrimenti come mediana [primo quartile; terzo quartile]; quelle categoriche come numero e percentuale.', ordinali.length && `Le scale ordinali (${elenca(ordinali)}) sono state trattate come variabili numeriche${indipendenti || appaiato ? `, con lo stesso criterio; per ogni confronto è riportato anche il risultato del ${appaiato ? 'test di Wilcoxon' : k > 2 ? 'test di Kruskal-Wallis' : 'test U di Mann-Whitney'}, che non presuppone la normalità` : ''}.`].filter(Boolean);
    const coppia = d.id === 'crossover' ? 'il test t per crossover 2×2, corretto per l’effetto periodo, o il test U di Mann-Whitney tra le sequenze' : appaiato ? 'il test t per dati appaiati o il test di Wilcoxon per ranghi con segno' : k > 2 ? 'l’ANOVA a una via o il test di Kruskal-Wallis' : 'il test t di Welch o il test U di Mann-Whitney';
    const che = appaiato ? (d.id === 'crossover' ? 'i due trattamenti, entro soggetto' : 'la prima e l’ultima visita, entro soggetto') : piu ? `la variazione tra la prima e l’ultima visita ${k > 2 ? 'tra i bracci' : 'tra i due bracci'}` : 'i gruppi';
    const auto = `${coppia}, secondo la normalità della distribuzione (test di Shapiro-Wilk; con almeno 30 osservazioni per gruppo si applica il test parametrico)`;
    if ((indipendenti || appaiato) && primo && !cat) {
        const cosa = { ancova: `del valore all’ultima visita, con ${['valore basale', ...((conCaso(studio) && impostazioni(studio).strati.length) ? ['fattori di stratificazione'] : [])].join(' e ')} come covariate`, mmrm: `con confronto principale ${k > 1 ? 'tra i bracci all’ultima visita' : 'tra l’ultima e la prima visita'}` }[usato] || (piu && !appaiato ? 'della variazione tra la prima e l’ultima visita' : '');
        frasi.push(dichiarato && usato !== 'auto' ? `Analisi dell’outcome primario, ${nomeVar(primo)}, definita a priori nel protocollo: ${dichiarato}${cosa ? `, ${cosa}` : ''}.` : `Per l’outcome primario, ${nomeVar(primo)}, il confronto ha riguardato ${che}, con ${auto}.${dichiarato ? ' La regola di selezione del test è definita nel protocollo.' : ''}`);
        if (usato === 'mmrm') frasi.push(`Il modello ${cita('mmrm')} comprende ${k > 1 ? 'braccio, visita, la loro interazione, il valore basale per visita e gli eventuali fattori di stratificazione' : 'la visita come effetto fisso'}, con matrice di covarianza non strutturata entro soggetto (a simmetria composta in caso di mancata convergenza), stima REML e metodo di Kenward-Roger per errori standard e gradi di libertà ${cita('kr')}. I dati mancanti non sono stati imputati e sono stati assunti missing at random.`);
    }
    if ((indipendenti || appaiato) && numerici.some((v) => v !== primo)) frasi.push(`Per gli outcome secondari continui il confronto ha riguardato ${che}, con ${dichiarato && usato !== 'auto' ? auto : 'la stessa regola'}.`);
    if (d.id === 'crossover') frasi.push('Il carryover non è stato valutato con un test formale.');
    if (categorie) frasi.push(`Gli outcome categorici${piu ? ', rilevati all’ultima visita,' : ''} sono stati confrontati con il test chi quadro di Pearson o, con frequenze attese basse secondo la regola di Cochran, con il test esatto di Fisher. ${d.id === 'gruppi' ? 'L’associazione è stata espressa come odds ratio' : 'Per gli eventi sono stati stimati il rischio relativo e la differenza tra rischi'} con intervallo di confidenza al 95%.`);
    if (cat && dichiarato && usato !== 'auto') frasi.push(`Analisi dell’outcome primario definita nel protocollo: ${dichiarato}.`);
    if (cat && eventoDi(studio, primo)) frasi.push(`Evento dell’outcome primario: ${eventoDi(studio, primo)}.`);
    if (indipendenti && k > 2) frasi.push(`I confronti a coppie sono stati corretti con il metodo di Holm-Bonferroni ${cita('holm')}.`);
    if (conCluster(studio)) frasi.push('L’unità di analisi è il cluster: sono state confrontate le medie di cluster.');
    modifichePiano(studio).forEach((x) => frasi.push(`Modifica del piano di analisi a raccolta iniziata, ${new Date(x.quando).toLocaleDateString('it-IT')}. ${punto(x.cosa)}`));
    frasi.push(`Le analisi hanno compreso ${studio.popolazione === 'tutti' ? `tutti i partecipanti ${d.caso ? 'randomizzati, nel braccio di assegnazione (intention-to-treat), ' : 'arruolati '}con il dato disponibile` : `i partecipanti che non si sono ritirati${d.caso ? ' (per-protocol)' : ''}`}. Il livello di significatività è stato fissato a 0,05, a due code${secondari.length ? '; i p-value degli outcome secondari non sono stati corretti per confronti multipli e hanno valore esplorativo' : ''}. Le analisi statistiche, le tabelle e le figure sono state prodotte con il software ${URBIOS}.`);
    return frasi.join(' ');
};
const testoCampione = (studio) => {
    const c = studio.campione || {}, { modello, r } = calcolo(studio), n = (x) => toNum(x), v = (x) => String(x).replace('.', ','), previsti = Number(studio.target);
    if (!r) return previsti ? `Il campione previsto era di ${previsti} partecipanti.` : '';
    if (modello === 'prev') return `Per stimare una prevalenza attesa del ${v(c.p)}% con un margine del ${v(c.e)}% erano necessari ${r.base} partecipanti. Il calcolo è stato eseguito con ${URBIOS}.`;
    const unita = variabile(studio, studio.primario)?.unit || '', perdita = c.perdita || CAMPI.perdita[3], bracci = ['gruppi', 'prop'].includes(modello), agg = aggiustato(studio, modello);
    const ipotesi = medie(modello) && c.effetto ? `un effetto standardizzato d = ${v(c.effetto)} ${cita('cohen')}` : { gruppi: `una differenza di ${v(c.delta)} ${unita} tra i bracci (DS ${v(c.ds)})`, prop: `una differenza tra proporzioni del ${v(c.p1)}% e del ${v(c.p2)}%`, appaiato: `una variazione di ${v(c.delta)} ${unita} (DS delle differenze ${v(c.ds)})`, corr: `una correlazione di ${v(c.r)}` }[modello];
    return `Per rilevare ${ipotesi}${studio.gruppi.length > 2 && bracci ? ' tra i due bracci più distanti' : ''}${agg ? `, con correlazione di ${v(c.rho || CAMPI.rho[3])} tra valore basale e finale ${cita('borm')}` : ''}, con α = ${v(c.alfa || 5)}% e potenza ${v(c.potenza || 80)}%, erano necessari ${r.base} partecipanti${bracci ? ' per braccio' : ''}${n(perdita) > 0 ? `, ${r.perGruppo} assumendo il ${v(perdita)}% di drop-out` : ''}.${previsti && previsti !== r.totale ? ` Il campione previsto era di ${previsti} partecipanti.` : ''} Il calcolo è stato eseguito con ${URBIOS}.`;
};
const mese = (x) => new Date(`${x}T12:00`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
const periodo = (studio) => {
    const l = studio.soggetti.filter((s) => arruolato(studio, s)).flatMap((s) => Object.values(s.date || {})).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
    return !l.length ? '' : mese(l[0]) === mese(l.at(-1)) ? `Le rilevazioni sono state eseguite a ${mese(l[0])}.` : `Le rilevazioni sono state eseguite tra ${mese(l[0])} e ${mese(l.at(-1))}.`;
};
// → [{ nome, testi: [frase] }]. `esplora` = nei risultati ci sono anche correlazioni e regressioni
export const metodi = (studio, esplora) => {
    const d = disegnoDi(studio), p = studio.pico || {}, cross = d.id === 'crossover', n = studio.tempi.length, voci = [], h = (nome, ...testi) => voci.push({ nome, testi: testi.filter(Boolean) });
    const inc = righe(studio.criteri?.inclusione), esc = righe(studio.criteri?.esclusione), lista = (l) => l.map((x) => minuscola(x).replace(/[.;]$/, '')).join('; ');
    h('Disegno dello studio', `È stato condotto uno ${COSA[d.id]}, riportato secondo le raccomandazioni ${d.linea} ${cross ? cita('CONSORT', 'crossover') : cita(d.linea)}.${n > 1 ? ` Le rilevazioni sono state effettuate in ${n} ${cross ? 'periodi' : 'visite'}: ${elenca(studio.tempi.map((x) => `${x.nome}${pieno(x.settimana) ? ` (settimana ${x.settimana})` : ''}`))}.` : ''}${cross && pieno(studio.washout) ? ` Tra i periodi è stato previsto un washout di ${studio.washout} ${studio.washoutUnita || 'giorni'}.` : ''}`,
        studio.domanda && `Quesito di ricerca: ${punto(minuscola(studio.domanda))}${studio.ipotesi ? ` Ipotesi: ${punto(minuscola(studio.ipotesi))}` : ''}`);
    h('Partecipanti', [p.p && `La popolazione in studio era costituita da ${punto(minuscola(p.p))}`, periodo(studio)].filter(Boolean).join(' '), inc.length && `Criteri di inclusione: ${lista(inc)}.`, esc.length && `Criteri di esclusione: ${lista(esc)}.`);
    if (studio.gruppi.length) h(d.tipo === 'Sperimentale' ? 'Interventi' : 'Gruppi a confronto', `${d.tipo === 'Sperimentale' ? 'Sono stati confrontati' : 'I gruppi a confronto erano'} ${elenca(studio.gruppi.map((g) => `${g.nome}${g.cosa ? ` (${minuscola(g.cosa).trim().replace(/[.;]$/, '')})` : ''}`))}.`);
    else if (p.i && d.tipo === 'Sperimentale') h('Intervento', punto(p.i));
    if (conCaso(studio)) h('Randomizzazione e mascheramento', `La sequenza di assegnazione è stata generata con il software ${URBIOS}, mediante un algoritmo pseudocasuale${impostazioni(studio).metodo === 'minimizzazione' ? ` secondo il metodo di Pocock e Simon ${cita('minimizzazione')}` : ''}: ${minuscola(regole(studio)).replace('blocchi permutati, blocchi permutati da', 'blocchi permutati, blocchi da')}. Il seme del generatore e la sequenza sono conservati nel file di randomizzazione. L’assegnazione è stata rivelata solo dopo l’arruolamento (allocation concealment). ${{ singolo: 'I partecipanti non conoscevano il trattamento assegnato.', doppio: 'Né i partecipanti né gli sperimentatori conoscevano il trattamento assegnato.' }[studio.cieco] || 'Partecipanti e sperimentatori conoscevano il trattamento assegnato.'}`);
    const primo = variabile(studio, studio.primario), secondi = (studio.secondari || []).map((k) => variabile(studio, k)).filter(Boolean);
    h('Outcome', [primo && `L’outcome primario era ${nomeVar(primo)}.`, secondi.length > 0 && `Gli outcome secondari erano ${elenca(secondi.map(nomeVar))}.`].filter(Boolean).join(' '));
    h('Misure', ...MODULI.filter((m) => studio.moduli.includes(m.id)).map((m) => comeSiMisura(studio, m)), studio.variabili.length > 0 && `Altre variabili raccolte: ${elenca(studio.variabili.map((x) => minuscola(x.label)))}.`);
    h('Raccolta e gestione dei dati', `I dati sono stati registrati in forma ${anonimo(studio) ? 'anonima' : 'pseudonimizzata'}, con un codice per ciascun partecipante, nel software ${URBIOS}, che verifica i range di plausibilità e conserva l’audit trail delle correzioni.`);
    h('Numerosità campionaria', testoCampione(studio));
    h('Analisi statistica', statistica(studio), esplora && 'A scopo esplorativo sono stati calcolati i coefficienti di correlazione di Pearson e di Spearman e modelli di regressione lineare semplice con l’outcome primario come variabile dipendente; le relazioni non lineari sono state esaminate con curve LOESS. I relativi p-value non sono stati corretti per confronti multipli.');
    h('Aspetti etici', `${pieno(studio.parere) ? `Parere del comitato etico: ${punto(studio.parere)} ` : ''}${studio.consenso === 'firmato' ? 'Tutti i partecipanti arruolati hanno firmato il consenso informato.' : anonimo(studio) ? 'La raccolta è avvenuta in forma anonima.' : 'Il consenso informato non è stato richiesto.'}`);
    return voci.filter((v) => v.testi.length);
};
