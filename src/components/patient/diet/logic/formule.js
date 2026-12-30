// Il libro delle formule della dieta: teoria, equazioni in LaTeX (le disegna guided/Tex.jsx), tabelle, verifica e verifica, con gli esempi sul giorno aperto. Le fonti sono in formuleFonti.js.
// Coefficienti, pesi e margini arrivano dal codice che calcola (metabolismo, grammi, macroPasto) e i test li controllano. Pura (niente React).
//
// Un capitolo è { titolo, blocchi }. Un blocco: { t: testo } | { h: titolo di paragrafo } | { eq, id, es, di } | { tab, id, testa, righe } | { voci: [testo] } | { fig: didascalia, id, g: dati per guided/Figura.jsx }
// Nei testi: $simbolo$, e i rimandi {eq:id}, {tab:id}, {fig:id}, {cap:id}, {cit:chiave,chiave}, che diventano numeri in `componi`.
import { FONTI } from './formuleFonti.js';
import { sessoNoto } from '../../../../logic/sesso.js';
import { calculateIdealWeight, calculateRMR } from './clinicalFormulas.js';
import { MIN_KNOWN } from '../analysis/indices.js';
import { DII_TOTAL, INFLAMMATION } from '../data/indexTables.js';
import { AGIO, AGIO_PASTO, GIRI, MAX, MIN, PASSO, PESO, SUO, TETTO } from './grammi.js';
import { PESO_TOTALE, TOLLERANZA, partiDelPasto, percentualiMacro, totaliPasto } from './macroPasto.js';
import { METABOLISMO } from './metabolismo.js';
import { daMostrare, obiettiviPasti } from './obiettiviPasti.js';
import { ripartizioneDi } from './ripartizione.js';
import { FIGURE, PERSONE } from './figureDati.js';
import { PROVE, RISULTATI } from './validazione.js';

const v = (x) => parseFloat(String(x ?? '').replace(',', '.')) || 0;
export const it = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: false });
const cifra = (x) => it(x, x < 10 ? 3 : 1); // i numeri piccoli con più decimali: chi rifà il conto deve ritrovare il risultato
const perc = (x) => it(x * 100, 1), migliaia = (x) => x.toLocaleString('it-IT', { useGrouping: 'always' });
const tex = String.raw;
const lineare = (c, nomi, d = 4) => ['w', 'h', 'a', 'k'].filter((x) => c[x]).map((x, i) => `${c[x] < 0 ? '- ' : i ? '+ ' : ''}${it(Math.abs(c[x]), d)}${nomi[x] ? tex` \cdot ${nomi[x]}` : ''}`).join(' ');
const perSesso = (id) => { const f = (s) => lineare(METABOLISMO[id][s], { w: 'm', h: 'h', a: 'a' }); return tex`B = \cases{ ${f('M')} & \text{uomo} \\ ${f('F')} & \text{donna} }`; };
const testo = (x) => String(x || '').replace(/[{}$\\]/g, '');
// l'equazione di Schofield come è stata pubblicata: MJ al giorno, statura in metri
const inMJ = (id) => { const f = ({ w, h, k }) => lineare({ w: w / 239, h: (h * 100) / 239, k: k / 239 }, { w: 'm', h: tex`h_{\text{m}}` }, 3); return tex`B_{\text{MJ}} = \cases{ ${f(METABOLISMO[id].M)} & \text{uomo} \\ ${f(METABOLISMO[id].F)} & \text{donna} }`; };
// dove sta scritta nel libro l'equazione scelta
const RIF = { mifflin: 'la {eq:mifflin}', harris: 'la {eq:harris}', katch: 'la {eq:katch}', schofield_wh_18_29: 'la {eq:wh18}', schofield_wh_30_59: 'la {eq:wh30}' };
const rif = (f) => RIF[f] || (/^schofield/.test(f) ? 'l’equazione della {tab:fao}' : 'l’equazione prescelta');

export { FONTI };
export const TITOLO = 'Formulario e metodi di calcolo del piano alimentare';
export const SOTTOTITOLO = 'Fondamenti teorici, equazioni e verifica numerica del modulo Dieta di URBIOS';
export const SOMMARIO = [
    'Il presente formulario documenta i procedimenti di calcolo adottati da URBIOS nell’elaborazione del piano alimentare. Vi sono riportati per esteso i modelli, le equazioni e i parametri numerici con i quali il sistema stima il fabbisogno energetico, ripartisce energia e macronutrienti fra i pasti, determina l’apporto degli alimenti e ne ricalcola le quantità.',
    'Di ciascuna grandezza sono esposti il fondamento teorico, la formulazione matematica e, ove i dati lo consentono, l’applicazione numerica alla giornata in esame. I capitoli conclusivi descrivono i metodi e gli esiti della verifica del codice di calcolo e i limiti di applicabilità del modello. La finalità del documento è rendere ogni risultato comprensibile, riproducibile e verificabile dal professionista.',
];
export const SIMBOLI = [
    ['m, h, a', 'massa corporea, statura, età', 'kg, cm, anni'],
    ['B', 'metabolismo basale', 'kcal/die'],
    [tex`\lambda`, 'livello di attività fisica (LAF)', '-'],
    [tex`\delta`, 'variazione energetica programmata', '%'],
    ['E', 'fabbisogno energetico della giornata', 'kcal/die'],
    [tex`\text{TEE}`, 'dispendio energetico totale', 'kcal/die'],
    [tex`\Delta E`, 'bilancio energetico', 'kcal/die'],
    [tex`k \in \text{C, P, G}`, 'macronutriente: carboidrati, proteine, grassi', '-'],
    [tex`\varepsilon_k`, 'equivalente energetico del macronutriente $k$', 'kcal/g'],
    ['p_k', 'quota di energia fornita dal macronutriente $k$', '%'],
    ['q_i', 'quota energetica del pasto $i$', '%'],
    ['E_i', 'energia assegnata al pasto $i$', 'kcal'],
    ['x_j', 'quantità dell’alimento $j$', 'g'],
    ['v_{jk}', 'contenuto in $k$ (o in energia) di 100 g dell’alimento $j$', 'g o kcal'],
    ['T_k, O_k', 'apporto effettivo e valore obiettivo', 'g o kcal'],
    ['R_u, c_u', 'riferimento e copertura per il nutriente $u$', 'mg o µg, %'],
    [tex`w_k, \alpha_k`, 'peso e margine dell’obiettivo $k$ nel ricalcolo', '-, %'],
];

// l'applicazione dell'equazione scelta al paziente del piano
const casoBasale = (calc) => {
    const formula = calc.formula || 'mifflin', sesso = sessoNoto(calc.sex), w = v(calc.weight), h = v(calc.height), a = v(calc.age), f = v(calc.fatPct), x = METABOLISMO[formula], out = [];
    const ideale = calculateIdealWeight(calc.sex, h), scelto = formula === 'katch' ? '' : calc.weightTarget, corretto = ideale + 0.25 * (w - ideale);
    const m = scelto === 'ideal' ? ideale : scelto === 'adjusted' ? corretto : w, B = Math.round(calculateRMR({ ...calc, formula, weight: w, height: h, age: a, fatPct: f })) || 0;
    if (!(B > 0) || !(x || formula === 'katch')) return { B: 0, blocchi: [{ t: 'I dati antropometrici disponibili non sono sufficienti ad applicare l’equazione selezionata.' }] };
    const massa = scelto === 'ideal' ? 'la massa ideale' : scelto === 'adjusted' ? 'la massa aggiustata' : 'la massa misurata';
    out.push({ t: `Per il piano in esame è selezionata l’equazione ${x ? x.nome : 'di Katch-McArdle'}${sesso && x ? `, nella forma per il sesso ${sesso === 'M' ? 'maschile' : 'femminile'}` : ''}, con ${massa}. Applicando ${rif(formula)} si ottiene:` });
    if (scelto === 'ideal' || scelto === 'adjusted') out.push({ t: `La massa di riferimento è ricavata dalla {eq:ideale}${scelto === 'adjusted' ? ' e dalla {eq:aggiustata}' : ''}; il metabolismo basale segue da ${rif(formula)}:` }, { es: tex`${it(h, 1)} - 100 - \frac{${it(h, 1)} - 150}{${sesso === 'M' ? 4 : 2}} = ${it(ideale, 1)} \text{ kg}` });
    if (scelto === 'adjusted') out.push({ es: tex`${it(ideale, 1)} + 0,25 \cdot \left( ${it(w, 1)} - ${it(ideale, 1)} \right) = ${it(corretto, 1)} \text{ kg}` });
    out.push({ es: x ? tex`${lineare(x[sesso || 'M'], { w: it(m, 1), h: it(h, 1), a: it(a, 1) })} = ${B} \text{ kcal}` : tex`370 + 21,6 \cdot ${it(w, 1)} \cdot \left( 1 - \frac{${it(f, 1)}}{100} \right) = ${B} \text{ kcal}` });
    return { B, blocchi: out };
};

// la costante della regola statica: la stessa di src/rotta/logic/calcoli.js (la prova lo controlla)
export const KCAL_KG = 7700;
const meno = (x) => String(x).replace('-', '- '), elenco = (l) => l.map((x) => x.replace(/^./, (c) => c.toLowerCase())).join(', ').replace(/, ([^,]+)$/, ' e $1');
const FASCE = [['schofield_0_3', '0-2'], ['schofield_3_9', '3-9'], ['schofield_10_17', '10-17'], ['schofield_18_29', '18-29'], ['schofield_30_59', '30-59'], ['schofield_60', '60 e oltre']];
export const LIVELLI = [['Sedentario', 1.2], ['Poco attivo', 1.375], ['Moderato', 1.55], ['Attivo', 1.725], ['Molto attivo', 1.9]];

// ---- le figure: i dati simulati vengono da figureDati.js, le curve dalle equazioni del testo
const F = FIGURE, ETICHETTE = { mifflin: 'Mifflin-St Jeor', harris: 'Harris-Benedict', katch: 'Katch-McArdle', schofield_30_59: 'FAO/OMS/UNU', schofield_wh_30_59: 'Schofield', kcal: 'Energia', c: 'Carboidrati', p: 'Proteine', f: 'Grassi' };
const estremi = (l) => [Math.min(...l), Math.max(...l)], uomini = estremi(F.formule.map((x) => x[1][0])), donne = estremi(F.formule.map((x) => x[2][0]));
const SETTIMANE = Array.from({ length: 14 }, (_, i) => i * 8), DEFICIT = 250, statico = (t) => (7 * t * DEFICIT) / KCAL_KG, dinamico = (t) => (DEFICIT / 24) * (1 - 0.5 ** (t / 52));
const gauss = (x, { media, ds }) => (200 / (ds * Math.sqrt(2 * Math.PI))) * Math.exp(-((x - media) ** 2) / (2 * ds * ds)); // in % per classe di 2 punti
const nota = (l) => l.map(([k, m, e]) => `${k} ${it(m, 1)}${e ? ` ± ${it(e, 1)}` : ''}`).join('; ');

const capitoli = ({ calcData, day, kcal = 0, macro = {}, laf = 0 }) => {
    const K = Math.round(kcal), obiettivi = daMostrare(obiettiviPasti({ meals: day.meals, kcal: K, macro, dist: ripartizioneDi(calcData, day) }));
    const i = Math.max(0, day.meals.findIndex((m) => m.items.length)), pasto = day.meals[i], o = K > 0 ? obiettivi[i] : null, del = testo(pasto?.title);
    const cibo = pasto?.items.find((x) => v(x.kcal) > 0 && v(x.weight) > 0), g = v(cibo?.weight), y = (v(cibo?.kcal) * g) / 100, tot = pasto && totaliPasto(pasto), pct = tot && percentualiMacro(tot);
    const coppia = (pasto?.items || []).flatMap((x) => (x.subs || []).map((s) => [x, s, s.mode || 'kcal'])).find(([x, s, m]) => v(s[m]) > 0 && v(x[m]) > 0 && v(x.weight) > 0);
    const p = { c: v(macro.c), p: v(macro.p), f: v(macro.f) }, e100 = tot && 4 * tot.c + 4 * tot.p + 9 * tot.f, nome = testo(cibo?.name);
    const { B, blocchi: basale } = casoBasale(calcData), LAF = laf || v(calcData.laf) || 1.2, adj = v(calcData.kcalAdjustPct), R = RISULTATI, var100 = `1 ${adj < 0 ? '-' : '+'} \\frac{${it(Math.abs(adj), 1)}}{100}`, torna = Math.round(B * LAF * (1 + adj / 100)) === K, tol = it(TOLLERANZA, 2);
    const W = v(calcData.weight), LAFnoto = (laf || v(calcData.laf)) > 0, TEE = Math.round(B * LAF), D = K - TEE;
    // quanto cambia il fabbisogno calcolato se si sposta un solo dato
    const energia = (x = {}, l = LAF, d = adj) => calculateRMR({ ...calcData, formula: calcData.formula || 'mifflin', weight: W, height: v(calcData.height), age: v(calcData.age), fatPct: v(calcData.fatPct), ...x }) * l * (1 + d / 100), base = B > 0 ? energia() : 0;
    const sens = B > 0 && base > 0 && [['Livello di attività, +0,1', energia({}, LAF + 0.1)], ['Metabolismo basale, +10%', base * 1.1], ['Massa corporea, +1 kg', energia({ weight: W + 1 })], ['Statura, +1 cm', energia({ height: v(calcData.height) + 1 })], ['Età, +1 anno', energia({ age: v(calcData.age) + 1 })], ['Variazione programmata, +1 punto percentuale', energia({}, LAF, adj + 1)]].map(([a, b]) => [a, b - base]).filter(([, b]) => Number.isFinite(b));
    const piatti = K > 0 && day.meals.some((m) => m.items.length) ? day.meals.map((m, n) => [testo(m.title) || `Pasto ${n + 1}`, [[obiettivi[n].kcal, obiettivi[n].kcal * TOLLERANZA], [Math.round(totaliPasto(m).kcal) || 0]]]) : [];
    return [
        { titolo: 'Introduzione', id: 'intro', blocchi: [
            { h: 'Oggetto e struttura del modello' },
            { t: 'Il modello procede per livelli successivi. Dai dati antropometrici si stima il metabolismo basale (capitolo {cap:basale}, {eq:lineare}); da questo, noto il livello di attività fisica, il fabbisogno energetico giornaliero (capitolo {cap:energia}, {eq:energia}); il fabbisogno è quindi ripartito fra i macronutrienti (capitolo {cap:macro}, {eq:grammi}) e fra i pasti (capitoli {cap:pasti} e {cap:obiettivi}, {eq:quota} e {eq:pasto}). Si perviene così a un insieme di valori obiettivo.' },
            { t: 'Indipendentemente, dalla composizione degli alimenti si calcola l’apporto effettivo del menù (capitolo {cap:alimenti}, {eq:totale}). Il confronto fra apporto e obiettivo, espresso dalla {eq:scostamento}, orienta le sostituzioni (capitolo {cap:sostituti}, {eq:sostituto}) e il ricalcolo delle quantità, formulato come problema di ottimizzazione (capitolo {cap:grammi}, {eq:costo}). La qualità del piano è descritta dalla copertura di vitamine e minerali (capitolo {cap:micro}, {eq:copertura}) e dagli indici della dieta (capitolo {cap:indici}).' },
            { h: 'Livelli di conoscenza' },
            { t: 'Un algoritmo può essere matematicamente corretto e fondarsi, al tempo stesso, su un’approssimazione fisiologica. Per questo motivo l’esposizione distingue tre livelli:' },
            { voci: ['il fondamento scientifico, ossia quanto è sostenuto dalla letteratura citata;', 'il modello matematico, ossia la rappresentazione del fenomeno mediante equazioni, numerate;', 'l’implementazione, ossia il modo in cui URBIOS applica tali equazioni, descritta nei paragrafi «Implementazione in URBIOS».'] },
            { t: 'Alcuni argomenti sono trattati per completezza teorica, ma non intervengono nel calcolo del piano. La {tab:stato} riepiloga ciò che il sistema calcola e ciò che non calcola.' },
            { h: 'Convenzioni numeriche' },
            { t: 'Il metabolismo basale e il fabbisogno giornaliero sono arrotondati alla chilocaloria. Le grandezze da essi derivate sono conservate senza arrotondamento e arrotondate soltanto all’atto della visualizzazione; piccole differenze fra i valori mostrati e quelli ricalcolati a mano sono pertanto attese. I simboli impiegati sono raccolti nella {tab:simboli}.' },
            { tab: 'Simboli e unità di misura', id: 'simboli', testa: ['Simbolo', 'Significato', 'Unità'], righe: SIMBOLI.map(([a, b, c]) => [`$${a}$`, b, c]) },
        ] },
        { titolo: 'Metabolismo basale', id: 'basale', blocchi: [
            { h: 'Fondamenti teorici' },
            { t: 'Il metabolismo basale rappresenta il dispendio energetico necessario al mantenimento delle funzioni vitali in condizioni di riposo, digiuno e neutralità termica. Il metodo di riferimento per la sua determinazione è la calorimetria indiretta; quando la misura non è disponibile si ricorre a equazioni predittive, ottenute per regressione su campioni di popolazione.' },
            { t: 'Il principale determinante del dispendio a riposo è la massa magra {cit:cunningham}. Nelle equazioni basate su massa, statura, età e sesso, tali variabili operano come indicatori indiretti della composizione corporea {cit:roza}: ciò spiega sia la presenza di coefficienti distinti per uomini e donne, sia il segno negativo del termine legato all’età. La forma generale è lineare:' },
            { eq: tex`B = \beta_0 + \beta_1 \cdot m + \beta_2 \cdot h + \beta_3 \cdot a`, id: 'lineare' },
            { t: 'dove i coefficienti $\\beta$ dipendono dall’equazione prescelta e dal sesso. Le equazioni di Mifflin-St Jeor, Harris-Benedict e Katch-McArdle stimano propriamente il dispendio energetico a riposo, qui assunto come stima di $B$.' },
            { h: 'Massa corporea di riferimento' },
            { t: 'La massa $m$ da introdurre nelle equazioni è, a scelta del professionista, quella misurata, quella ideale o quella aggiustata. La massa ideale $m_{\\text{id}}$ è ricavata dalla statura mediante la formula di Lorentz, con $h$ in centimetri:' },
            { eq: tex`m_{\text{id}} = \cases{ h - 100 - \frac{h - 150}{4} & \text{uomo} \\ h - 100 - \frac{h - 150}{2} & \text{donna} }`, id: 'ideale' },
            { t: 'Per il sesso femminile la letteratura riporta anche la variante con denominatore 2,5 {cit:bouillanne}; il sistema adotta il denominatore 2, come nella {eq:ideale}. La variante è:' },
            { eq: tex`m_{\text{id}} = h - 100 - \frac{h - 150}{2,5} \quad \text{donna}`, id: 'ideale25' },
            { t: 'La massa aggiustata attribuisce peso metabolico a un quarto della differenza fra la massa misurata $m_0$ e quella ideale:' },
            { eq: tex`m_{\text{agg}} = m_{\text{id}} + 0,25 \cdot \left( m_0 - m_{\text{id}} \right)`, id: 'aggiustata' },
            { t: 'Il ricorso alla massa aggiustata nel soggetto con obesità è oggetto di discussione in letteratura {cit:krenitsky} e resta affidato al giudizio clinico.' },
            { t: 'La massa ideale è un riferimento antropometrico convenzionale: non è una grandezza fisiologica misurabile, né una stima della massa ottimale del singolo individuo.' },
            { h: 'Equazione di Mifflin-St Jeor' },
            { t: 'Derivata nel 1990 da misure di calorimetria indiretta su 498 soggetti sani di età compresa fra 19 e 78 anni, normopeso e con obesità, con coefficiente di determinazione $R^2 = 0,71$ {cit:mifflin}. La regressione originaria, con $s = 1$ per l’uomo e $s = 0$ per la donna, è:' },
            { eq: tex`B = 9,99 \cdot m + 6,25 \cdot h - 4,92 \cdot a + 166 \cdot s - 161`, id: 'mifflinPiena' },
            { t: 'Gli autori ne propongono la forma semplificata, separata per sesso, che conserva il valore predittivo della {eq:mifflinPiena}. È quella adottata dal sistema, che la propone in assenza di diversa indicazione:' },
            { eq: perSesso('mifflin'), id: 'mifflin' },
            { t: 'Nello stesso studio il miglior predittore singolo è risultato la massa magra $m_{\\text{FFM}}$, con $R^2 = 0,64$:' },
            { eq: tex`B = 19,7 \cdot m_{\text{FFM}} + 413`, id: 'mifflinMagra' },
            { h: 'Equazione di Harris-Benedict' },
            { t: 'Le equazioni pubblicate nel 1918 {cit:harris} sono:' },
            { eq: tex`B = \cases{ 13,7516 \cdot m + 5,0033 \cdot h - 6,755 \cdot a + 66,473 & \text{uomo} \\ 9,5634 \cdot m + 1,8496 \cdot h - 4,6756 \cdot a + 655,0955 & \text{donna} }`, id: 'harris18' },
            { t: 'Il sistema impiega la revisione del 1984, che amplia il campione originario di 239 soggetti con altri 98 di età più varia. Gli autori della revisione stimano una precisione del 14% nel soggetto normonutrito e ne segnalano l’inattendibilità nel soggetto malnutrito {cit:roza}. In luogo della {eq:harris18} si applica pertanto:' },
            { eq: perSesso('harris'), id: 'harris' },
            { h: 'Equazione sulla massa magra (Cunningham, detta di Katch-McArdle)' },
            { t: 'Esprime il dispendio in funzione della sola massa magra. Nella pratica è nota con il nome di Katch-McArdle, adottato anche nelle schermate di URBIOS. La relazione generalizzata proposta da Cunningham, che spiega fra il 65% e il 90% della variabilità del dispendio a riposo {cit:cunningham}, è:' },
            { eq: tex`B = 370 + 21,6 \cdot m_{\text{FFM}}`, id: 'cunningham' },
            { t: 'Poiché la composizione corporea è esplicita, l’equazione è unica per i due sessi. Detta $g$ la percentuale di massa grassa, si ha $m_{\\text{FFM}} = m_0 \\cdot ( 1 - g / 100 )$ e la {eq:cunningham} diventa:' },
            { eq: tex`B = 370 + 21,6 \cdot m_0 \cdot \left( 1 - \frac{g}{100} \right)`, id: 'katch' },
            { t: 'Il calcolo utilizza sempre la massa misurata $m_0$ ed è eseguito soltanto per valori di $g$ compresi fra 2% e 75%.' },
            { h: 'Equazioni FAO/OMS/UNU per fascia di età' },
            { t: 'Le equazioni della consultazione del 1985 {cit:fao85} dipendono dalla sola massa corporea e sono distinte per sesso e fascia di età, inclusa l’età evolutiva. Sono riportate nella {tab:fao}.' },
            { tab: 'Equazioni FAO/OMS/UNU 1985: metabolismo basale in kcal/die', id: 'fao', testa: ['Età (anni)', 'Uomo', 'Donna'], righe: FASCE.map(([id, eta]) => [eta, ...['M', 'F'].map((s) => `$${lineare(METABOLISMO[id][s], { w: 'm' })}$`)]) },
            { h: 'Equazioni di Schofield con massa e statura' },
            { t: 'L’analisi di Schofield {cit:schofield} comprende equazioni che includono la statura; l’autore osserva tuttavia che il guadagno predittivo rispetto alle forme basate sulla sola massa è modesto. Le equazioni sono pubblicate in MJ/die, con la statura $h_{\\text{m}}$ in metri {cit:kruizenga}. Per la fascia 18-29 anni:' },
            { eq: inMJ('schofield_wh_18_29'), id: 'mj18' },
            { t: 'e per la fascia 30-59 anni:' },
            { eq: inMJ('schofield_wh_30_59'), id: 'mj30' },
            { t: 'Il sistema le applica convertite in kcal/die, con la statura in centimetri (1 kcal = 4,184 kJ, ossia 1 MJ = 239 kcal). La {eq:mj18} diventa:' },
            { eq: perSesso('schofield_wh_18_29'), id: 'wh18' },
            { t: 'e la {eq:mj30}:' },
            { eq: perSesso('schofield_wh_30_59'), id: 'wh30' },
            { h: 'Scelta dell’equazione e accuratezza' },
            { t: 'L’accuratezza di un’equazione predittiva è comunemente espressa come percentuale di soggetti per i quali la stima $B$ dista non più del 10% dal valore misurato $B_{\\text{mis}}$:' },
            { eq: tex`\frac{\lvert B - B_{\text{mis}} \rvert}{B_{\text{mis}}} \le 0,10`, id: 'accuratezza' },
            { t: 'In una revisione sistematica su adulti con e senza obesità, l’equazione di Mifflin-St Jeor {eq:mifflin} è risultata la più affidabile fra quelle di uso comune, soddisfacendo con maggiore frequenza la {eq:accuratezza} {cit:frankenfield}. In una popolazione ospedaliera la percentuale di stime che la soddisfano è risultata compresa, secondo l’equazione, fra l’8% e il 49% {cit:kruizenga}. Il valore di $B$ va quindi inteso come stima iniziale, da correggere in base all’andamento osservato; ove possibile è preferibile la misura calorimetrica.' },
            { t: `La {fig:formule} confronta le equazioni sulle medesime persone. I valori medi differiscono di ${uomini[1] - uomini[0]} kcal/die negli uomini e di ${donne[1] - donne[0]} kcal/die nelle donne, valori che dipendono anche dalla popolazione simulata: la scelta dell’equazione comporta quindi uno spostamento sistematico della stima, che si somma all’errore individuale. Il confronto descrive la concordanza fra equazioni, non la loro accuratezza, che richiede la misura calorimetrica.` },
            { fig: `Metabolismo basale stimato da cinque equazioni sulle stesse persone simulate, ${migliaia(PERSONE.n)} uomini e ${migliaia(PERSONE.n)} donne. Media e deviazione standard; la barra di errore esprime la variabilità fra le persone. Età (${PERSONE.eta.join('-')} anni), indice di massa corporea (${PERSONE.bmi.join('-')} kg/m²), statura (uomini ${PERSONE.M.h.join('-')} cm, donne ${PERSONE.F.h.join('-')} cm) e massa grassa (${PERSONE.M.grasso.join('-')}% e ${PERSONE.F.grasso.join('-')}%) sono estratte in modo uniforme e indipendente. FAO/OMS/UNU: equazione della {tab:fao}.`, id: 'formule', g: { tipo: 'barre', asseY: 'Metabolismo basale (kcal/die)', serie: [['Uomini', 'righe'], ['Donne', 'punti']], gruppi: F.formule.map(([k, m, f]) => [ETICHETTE[k], [m, f]]), descrizione: `Uomini e donne: ${F.formule.map(([k, m, f]) => `${ETICHETTE[k]} ${m[0]} e ${f[0]} kcal`).join('; ')}` } },
            { h: 'Applicazione al caso in esame' },
            ...basale,
        ] },
        { titolo: 'Fabbisogno e bilancio energetico', id: 'energia', blocchi: [
            { h: 'Componenti del dispendio energetico' },
            { t: 'Il dispendio energetico totale (TEE) è la somma del metabolismo basale, della termogenesi indotta dalla dieta (TEF), dell’esercizio fisico programmato (EAT) e delle attività quotidiane non sportive (NEAT):' },
            { eq: tex`\text{TEE} = B + \text{TEF} + \text{EAT} + \text{NEAT}`, id: 'tee' },
            { t: 'La termogenesi indotta dalla dieta rappresenta, per una dieta mista in equilibrio energetico, dal 5% al 15% del dispendio giornaliero, con valori più elevati al crescere della quota proteica {cit:westerterp}. La componente NEAT costituisce la parte prevalente del dispendio non a riposo nella maggioranza degli individui, varia ampiamente con l’occupazione e lo stile di vita, aumenta nella sovralimentazione e si riduce nella restrizione {cit:levine}. Il livello di attività di una persona non coincide quindi con le ore dedicate allo sport. La scomposizione è concettuale: il sistema non stima le singole componenti.' },
            { h: 'Metodo fattoriale' },
            { t: 'Il dispendio energetico totale è espresso come multiplo del metabolismo basale. Il livello di attività fisica $\\lambda$ è il rapporto fra dispendio totale delle 24 ore e metabolismo basale {cit:fao04}:' },
            { eq: tex`\lambda = \frac{\text{TEE}}{B}`, id: 'pal' },
            { t: 'Per la {eq:tee}, $\\lambda$ è un moltiplicatore complessivo che comprende già TEF, EAT e NEAT: nessuna di queste componenti deve essere aggiunta una seconda volta. Introducendo la variazione programmata $\\delta$, negativa per la riduzione ponderale e positiva per l’incremento di massa, il fabbisogno assegnato è:' },
            { eq: tex`E = B \cdot \lambda \cdot \left( 1 + \frac{\delta}{100} \right)`, id: 'energia', es: B > 0 && torna && tex`${B} \cdot ${it(LAF, 4)} \cdot \left( ${var100} \right) = ${K} \text{ kcal}` },
            ...(B > 0 && K > 0 && !torna ? [
                { t: `${LAFnoto ? `Con i parametri selezionati, livello di attività ${it(LAF, 3)} e variazione programmata ${it(adj, 1)}%, la {eq:energia} fornirebbe ${Math.round(B * LAF * (1 + adj / 100))} kcal. ` : ''}Nel piano in esame l’energia di ${K} kcal è stata ${LAFnoto ? 'invece ' : ''}assegnata direttamente. Invertendo la {eq:energia} si ricava il valore di $\\lambda$ che la riprodurrebbe; è un parametro soltanto numerico, non una stima dell’attività svolta:` },
                { es: tex`\frac{${K}}{${B} \cdot \left( ${var100} \right)} = ${it(K / (B * (1 + adj / 100)), 3)}` },
            ] : []),
            { t: 'Quando le giornate sono differenziate, la {eq:energia} è applicata a ciascuna con il proprio valore di $\\lambda$.' },
            { h: 'Determinazione del livello di attività' },
            { t: 'Il valore di $\\lambda$ può essere scelto fra i livelli predefiniti della {tab:laf}, indicato direttamente oppure calcolato come media ponderata dei coefficienti $c_s$ delle attività svolte, ciascuna per $t_s$ ore, sonno compreso:' },
            { eq: tex`\lambda = \frac{1}{24} \cdot \sum_{s} c_s \cdot t_s \quad \sum_{s} t_s = 24`, id: 'laf' },
            { t: 'I coefficienti $c_s$ sono valori lordi, cioè multipli del metabolismo basale che comprendono il riposo. L’elenco consultabile nel calcolatore riporta quelli della consultazione FAO/OMS/UNU {cit:fao04}, distinti per sesso; le giornate tipo contengono valori indicativi, modificabili. Il calcolo è eseguito soltanto se le ore sommano 24.' },
            { tab: 'Livelli di attività predefiniti', id: 'laf', testa: ['Livello', '$\\lambda$'], righe: LIVELLI.map(([a, b]) => [a, it(b, 3)]) },
            { t: 'A titolo di confronto, la consultazione FAO/OMS/UNU classifica come sedentario o poco attivo l’intervallo 1,40-1,69, attivo l’intervallo 1,70-1,99 e molto attivo l’intervallo 2,00-2,40 {cit:fao04}. I primi due livelli predefiniti sono inferiori a tale scala e conducono a stime più basse.' },
            { h: 'Bilancio energetico' },
            { t: 'Per il principio di conservazione dell’energia, la differenza fra energia introdotta e dispendio è accumulata o ceduta dalle riserve corporee:' },
            { eq: tex`\Delta E = E - \text{TEE}`, id: 'bilancio', es: B > 0 && K > 0 && LAFnoto && D !== 0 && tex`${K} - ${TEE} = ${meno(D)} \text{ kcal/die}`, di: 'dispendio stimato con il livello di attività selezionato' },
            ...(B > 0 && K > 0 && LAFnoto && !torna ? [{ t: `Rispetto al dispendio stimato, l’energia assegnata corrisponde a una variazione effettiva del ${it((100 * D) / TEE, 1)}%, diversa da quella programmata del ${it(adj, 1)}%.` }] : []),
            { t: 'Un bilancio negativo comporta la perdita di massa corporea, un bilancio nullo la sua stabilità, un bilancio positivo il suo aumento. Quando $E$ è calcolata con la {eq:energia}, il bilancio programmato è $\\Delta E = \\delta \\cdot B \\cdot \\lambda / 100$.' },
            { h: 'Dalla variazione energetica al peso: la regola statica' },
            { t: `La conversione convenzionale attribuisce a ogni chilogrammo di massa corporea un contenuto energetico costante di circa ${migliaia(KCAL_KG)} kcal, ossia 3.500 kcal per libbra {cit:wishnofsky}. In $t$ settimane la variazione di massa risulterebbe:` },
            { eq: tex`\Delta m = \frac{7 \cdot t \cdot \Delta E}{${KCAL_KG}}`, id: 'statica', es: B > 0 && K > 0 && LAFnoto && D !== 0 && tex`\frac{7 \cdot 1 \cdot ( ${meno(D)} )}{${KCAL_KG}} = ${meno(it((7 * D) / KCAL_KG, 2))} \text{ kg}`, di: 'una settimana' },
            { t: 'La {eq:statica} è un’approssimazione di breve periodo. Il deficit necessario per unità di peso perso dipende dalla massa grassa iniziale e dall’entità del calo: il valore convenzionale è adeguato nel soggetto con oltre 30 kg di massa grassa, mentre sovrastima il deficit richiesto nei soggetti più magri {cit:hall08}. Applicata a periodi prolungati, la regola sovrastima inoltre in misura marcata il calo effettivo {cit:thomas}.' },
            { h: 'Adattamento metabolico e modelli dinamici' },
            { t: 'Il dispendio non è costante, ma varia con la massa e con l’introito. Il mantenimento di un peso inferiore del 10% o più a quello iniziale si associa a una riduzione del dispendio totale di 6 ± 3 kcal per kg di massa magra al giorno nei soggetti mai obesi e di 8 ± 5 nei soggetti con obesità {cit:leibel}. Detta $\\rho_m$ la densità energetica del tessuto perso o acquistato, il bilancio assume la forma di un’equazione differenziale:' },
            { eq: tex`\rho_m \cdot \frac{d m}{d t} = E - \text{TEE} \left( m , E , t \right)`, id: 'dinamica' },
            { t: 'Poiché il dispendio si riduce insieme alla massa, la differenza a secondo membro si annulla progressivamente e il peso tende a un nuovo equilibrio. Il modello di Hall e collaboratori indica una risposta lenta, con tempo di dimezzamento di circa un anno, e una variazione finale approssimativamente proporzionale alla variazione stabile dell’introito, nell’ordine di 1 kg ogni 100 kJ/die, circa 24 kcal/die {cit:hall11}:' },
            { eq: tex`\Delta m_{\infty} \approx \frac{\Delta E_0}{24}`, id: 'equilibrio' },
            { t: 'dove $\\Delta E_0$ è la variazione stabile dell’introito in kcal/die. La relazione descrive l’adulto medio in sovrappeso e variazioni moderate; non è estrapolabile a restrizioni marcate né al singolo individuo. La risposta ponderale osservata dipende inoltre dall’aderenza, dalle variazioni idriche e dalla composizione corporea, e può discostarsi dalla previsione anche quando il calcolo è corretto.' },
            { t: `La {fig:peso} applica le due relazioni a una riduzione stabile di ${DEFICIT} kcal/die. Dopo 104 settimane la regola statica {eq:statica} prevede un calo di ${it(statico(104), 1)} kg, l’andamento dinamico di ${it(dinamico(104), 1)} kg.` },
            { fig: `Calo di massa corporea previsto per una riduzione stabile dell’introito di ${DEFICIT} kcal/die. Regola statica: {eq:statica}. Andamento dinamico: valore finale della {eq:equilibrio}, raggiunto con legge esponenziale e tempo di dimezzamento di 52 settimane. La forma esponenziale è un’ipotesi aggiuntiva a scopo illustrativo: non è una conseguenza della {eq:equilibrio} né la soluzione della {eq:dinamica}.`, id: 'peso', g: { tipo: 'linee', asseX: 'Settimane', asseY: 'Calo di massa (kg)', scalaX: [0, 104], scalaY: [0, 25], taccheX: [0, 26, 52, 78, 104], serie: [{ nome: 'Regola statica', segno: 'pieno', punti: SETTIMANE.map((t) => [t, statico(t), 0, t % 104 && 1]) }, { nome: 'Andamento dinamico', segno: 'quadro', punti: SETTIMANE.map((t) => [t, dinamico(t), 0, t % 104 && 1]) }, { nome: 'Valore finale', tratto: '9 6', punti: [[0, DEFICIT / 24], [104, DEFICIT / 24]] }], descrizione: `A 104 settimane: regola statica ${it(statico(104), 1)} kg, andamento dinamico ${it(dinamico(104), 1)} kg` } },
            { h: 'Implementazione in URBIOS' },
            { t: 'Il piano applica la variazione programmata $\\delta$ mediante la {eq:energia} e non simula la dinamica del peso: la {eq:dinamica} e la {eq:equilibrio} sono riportate a fini interpretativi. La relazione statica {eq:statica} è impiegata soltanto negli strumenti di calcolo della schermata Rotta, dove è indicata come costante convenzionale. Il fabbisogno va perciò rivalutato periodicamente in base al peso misurato.' },
        ] },
        { titolo: 'Macronutrienti, fibra e qualità proteica', id: 'macro', blocchi: [
            { h: 'Equivalenti energetici' },
            { t: 'La conversione fra massa ed energia impiega i fattori generali di Atwater {cit:fao77}: $\\varepsilon_{\\text{C}} = 4$, $\\varepsilon_{\\text{P}} = 4$ e $\\varepsilon_{\\text{G}} = 9$ kcal/g. Si tratta di valori medi di energia metabolizzabile, al netto delle perdite fecali e urinarie, e non dell’energia di combustione misurata in bomba calorimetrica. La normativa europea sull’etichettatura {cit:ue1169} estende i coefficienti ad altri componenti, come riportato nella {tab:coefficienti}.' },
            { tab: 'Coefficienti di conversione energetica del regolamento (UE) 1169/2011', id: 'coefficienti', testa: ['Componente', 'kcal/g'], righe: [['Carboidrati, esclusi i polialcoli', '4'], ['Proteine', '4'], ['Grassi', '9'], ['Fibra alimentare', '2'], ['Polialcoli', '2,4'], ['Eritritolo', '0'], ['Alcol etilico', '7'], ['Acidi organici', '3']] },
            { h: 'Obiettivi giornalieri' },
            { t: 'La composizione della dieta è assegnata come ripartizione percentuale dell’energia, soggetta al vincolo:' },
            { eq: tex`\sum_{k} p_k = p_{\text{C}} + p_{\text{P}} + p_{\text{G}} = 100`, id: 'cento', es: K > 0 && tex`${it(p.c, 1)} + ${it(p.p, 1)} + ${it(p.f, 1)} = ${it(p.c + p.p + p.f, 1)}` },
            { t: 'dalla quale discendono le quantità in grammi:' },
            { eq: tex`O_k = \frac{p_k \cdot E}{100 \cdot \varepsilon_k}`, id: 'grammi', di: 'carboidrati', es: K > 0 && tex`\frac{${it(p.c, 1)} \cdot ${K}}{100 \cdot 4} = ${Math.round((K * p.c) / 400)} \text{ g}` },
            { h: 'Carboidrati disponibili e fibra' },
            { t: 'I carboidrati disponibili sono la frazione digerita e assorbita nell’intestino tenue: zuccheri e amido. La fibra alimentare giunge invece al colon, dove è parzialmente fermentata; le si attribuisce un valore energetico medio di 2 kcal/g. Nelle tabelle di composizione i carboidrati disponibili $C$ sono espressi come monosaccaridi equivalenti, dalla somma di zuccheri solubili $Z$ e amido $A$:' },
            { eq: tex`C = Z + 1,1 \cdot A`, id: 'disponibili' },
            { t: 'Il fattore 1,1 tiene conto dell’acqua acquisita nell’idrolisi dell’amido. Per la stessa ragione l’equivalente energetico dei carboidrati così espressi non è 4, ma 3,75 kcal/g {cit:southgate}.' },
            { h: 'Convenzione energetica della banca dati' },
            { t: `La banca dati predefinita deriva dalle tabelle CREA {cit:crea}. L’analisi dei suoi ${R.banca.alimenti} alimenti mostra che l’energia dichiarata $E_{100}$, per 100 g, è ricostruibile numericamente mediante la relazione:` },
            { eq: tex`E_{100} = 3,75 \cdot C + 4 \cdot P + 9 \cdot G + 2 \cdot F + 7 \cdot \text{Alc}`, id: 'crea' },
            { t: `dove $F$ è la fibra e $\\text{Alc}$ l’alcol etilico, in grammi. Lo scarto massimo è di ${it(R.banca.scarto, 1)} kcal, pari al solo arrotondamento, su tutti gli alimenti, compresi gli alcolici e quelli con dati mancanti, che la banca dati riporta come zero. La relazione descrive la convenzione di calcolo delle tabelle, non dimostra l’energia effettivamente metabolizzata. La fibra è dunque già compresa nell’energia dichiarata e non va aggiunta nuovamente. I polialcoli non sono rilevati dalla banca dati.` },
            { t: 'Gli obiettivi in grammi impiegano invece i fattori generali 4, 4 e 9 della {eq:grammi}. Fra le due convenzioni sussiste, per la stessa quantità di alimenti, la differenza:' },
            { eq: tex`\left( 4 \cdot C + 4 \cdot P + 9 \cdot G \right) - E_{100} = 0,25 \cdot C - 2 \cdot F - 7 \cdot \text{Alc}`, id: 'convenzioni' },
            { t: `Il termine dei carboidrati e quello della fibra hanno segno opposto e in larga misura si compensano: su ${R.incertezza.menu} giornate generate a caso la differenza mediana è dello ${it(R.incertezza.fattori, 1)}% dell’energia, con 95° percentile del ${it(R.incertezza.fattori95, 1)}%, raggiunto in presenza di alcol o di quantità elevate di fibra.` },
            { t: 'La {fig:categorie} mostra la differenza per categoria: è trascurabile per carni, pesce e formaggi, che contengono quasi soltanto proteine e grassi, ed è negativa per ortaggi e legumi, nei quali prevale il termine della fibra.' },
            { fig: 'Differenza fra l’energia calcolata con i fattori 4, 4 e 9 e quella dichiarata, in percentuale di quest’ultima, per le categorie con almeno 30 alimenti. Media e deviazione standard fra gli alimenti della categoria; fra parentesi il loro numero.', id: 'categorie', g: { tipo: 'righe', asseX: 'Differenza (%)', voci: [], righe: F.categorie.map(([k, n, m, e]) => [`${k}\u00a0(${n})`, m, e, 'righe']), descrizione: nota(F.categorie.map(([k, , m, e]) => [k, m, e])) } },
            { h: 'Fabbisogno proteico' },
            { t: 'Il fabbisogno proteico è espresso in rapporto alla massa corporea. L’assunzione di riferimento per l’adulto sano è di 0,83 g/kg al giorno, a fronte di un fabbisogno medio di 0,66 g/kg {cit:proteine}. L’apporto relativo del piano è:' },
            { eq: tex`P_{\text{rel}} = \frac{O_{\text{P}}}{m_0}`, id: 'relativo', di: 'obiettivo della giornata', es: K > 0 && W > 0 && p.p > 0 && tex`\frac{${it((K * p.p) / 400, 1)}}{${it(W, 1)}} = ${it((K * p.p) / 400 / W, 2)} \text{ g/kg}` },
            { t: 'Il valore di riferimento corrisponde, per la stessa massa, a:' },
            ...(W > 0 ? [{ es: tex`0,83 \cdot ${it(W, 1)} = ${it(0.83 * W, 1)} \text{ g/die}` }] : [{ t: '0,83 g moltiplicati per la massa corporea, non disponibile nel piano in esame.' }]),
            { t: 'Condizioni quali accrescimento, gravidanza, allattamento, età avanzata, malattia, restrizione energetica e attività sportiva richiedono una valutazione specifica.' },
            { h: 'Qualità proteica' },
            { t: 'La qualità di una proteina dipende dal contenuto di aminoacidi indispensabili e dalla loro digeribilità. Le proteine animali ne presentano in genere un profilo completo; in quelle vegetali un aminoacido può risultare limitante, tipicamente la lisina nei cereali e gli aminoacidi solforati nei legumi, e la complementarità fra fonti diverse compensa tale limite. Il valore biologico esprime la frazione dell’azoto assorbito che è trattenuta dall’organismo. L’indice PDCAAS corregge il punteggio dell’aminoacido limitante per la digeribilità fecale vera $d$ della proteina e tronca il risultato a 100 {cit:schaafsma}:' },
            { eq: tex`\text{PDCAAS} = \min \left( 100 ; 100 \cdot d \cdot \min_{i} \frac{a_i}{a_i^{\text{rif}}} \right)`, id: 'pdcaas' },
            { t: 'dove $a_i$ e $a_i^{\\text{rif}}$ sono i milligrammi dell’aminoacido $i$ in 1 g della proteina in esame e della proteina di riferimento. La FAO ne ha raccomandato la sostituzione con l’indice DIAAS {cit:fao92}, che impiega la digeribilità ileale vera $d_i$ di ciascun aminoacido {cit:wolfe} e non è troncato per la singola fonte proteica:' },
            { eq: tex`\text{DIAAS} = 100 \cdot \min_{i} \frac{d_i \cdot a_i}{a_i^{\text{rif}}}`, id: 'diaas' },
            { h: 'Distribuzione dell’apporto proteico' },
            { t: 'In uno studio incrociato su 8 adulti sani, a parità di apporto giornaliero, una distribuzione uniforme fra i tre pasti (circa 30 g ciascuno) ha determinato nelle 24 ore una sintesi proteica muscolare superiore del 25% rispetto a una distribuzione concentrata nel pasto serale {cit:mamerow}. La ridotta numerosità del campione e la durata di 7 giorni non consentono di dedurne effetti sulla massa muscolare a lungo termine.' },
            { h: 'Implementazione in URBIOS' },
            { t: 'Il sistema calcola le quantità con la {eq:grammi}, visualizza l’apporto relativo {eq:relativo} e ne consente la distribuzione fra i pasti mediante la {eq:pasto}. Utilizza l’energia dichiarata dalla banca dati senza ricalcolarla. Non calcola PDCAAS né DIAAS: la {eq:pdcaas} e la {eq:diaas} hanno valore di riferimento teorico, poiché la digeribilità non è disponibile per gli alimenti della banca dati e il profilo aminoacidico lo è soltanto per una parte di essi.' },
        ] },
        { titolo: 'Ripartizione dell’energia fra i pasti', id: 'pasti', blocchi: [
            { h: 'Vincolo di conservazione' },
            { t: 'A ogni pasto è assegnata una quota $q_i$ dell’energia giornaliera. Le quote sono non negative e hanno somma costante, cosicché l’energia complessiva della giornata non varia qualunque sia la ripartizione:' },
            { eq: tex`E_i = \frac{q_i \cdot E}{100} \quad \sum_{i} q_i = 100 \quad q_i \ge 0`, id: 'quota', di: del, es: o && tex`\frac{${it(o.quota, 1)} \cdot ${K}}{100} = ${o.kcal} \text{ kcal}` },
            { t: 'Se il professionista assegna l’energia del pasto anziché la quota, si applica l’inversa della {eq:quota}:' },
            { eq: tex`q_i = \frac{100 \cdot E_i}{E}`, id: 'quotaInversa', di: del, es: o && tex`\frac{100 \cdot ${o.kcal}}{${K}} = ${it((o.kcal * 100) / K, 1)} \text{ %}` },
            { t: 'Ogni giornata dispone di una ripartizione propria, indipendente dalle altre. Le schermate Obiettivi e Menù accedono al medesimo dato.' },
            { h: 'Ridistribuzione a seguito di una modifica' },
            { t: 'Sia $q_i$ la quota appena assegnata. Si indichi con $L$ l’insieme dei pasti la cui quota non è mai stata assegnata manualmente e con $S$ la somma delle altre quote assegnate manualmente. Le quote dei pasti in $L$ sono riscalate secondo:' },
            { eq: tex`q_j \leftarrow q_j \cdot \frac{\max \left( 0 ; 100 - q_i - S \right)}{\sum_{l \in L} q_l} \quad j \in L`, id: 'ridistribuzione' },
            { t: 'La trasformazione conserva la somma e lascia invariati i rapporti $q_j / q_l$ fra i pasti di $L$: sommando la {eq:ridistribuzione} su $L$ si ottiene infatti $100 - q_i - S$, purché tale valore non sia negativo. Quando i pasti di $L$ non sono sufficienti a compensare la modifica, sono adeguate le quote assegnate manualmente, a partire dalla meno recente: è questo passaggio, parte integrante del procedimento, a mantenere la somma pari a 100.' },
            { t: 'La {eq:ridistribuzione} non è applicata se $L$ è vuoto o se le sue quote sono tutte nulle: anche in questo caso la differenza è attribuita alle quote assegnate manualmente. Se tutte le altre quote sono nulle, la differenza è ripartita secondo le proporzioni che avevano prima di annullarsi o, in mancanza, in parti uguali. Con un solo pasto la quota è sempre 100.' },
            { h: 'Arrotondamento a somma costante' },
            { t: 'L’arrotondamento indipendente dei singoli valori non garantisce che la somma visualizzata coincida con il totale. Si adotta pertanto il metodo dei resti più alti: fissata l’unità $u$ (0,1% per le quote, 1 kcal per l’energia), ogni valore $z_i$ è troncato e le unità mancanti sono attribuite ai valori con il resto maggiore. Con $r_i$ pari a 1 per questi ultimi e a 0 per gli altri:' },
            { eq: tex`z_i \leftarrow u \cdot \left( \lfloor \frac{z_i}{u} \rfloor + r_i \right) `, id: 'resti' },
            { t: 'L’errore su ciascun valore è inferiore a $u$ e la somma è conservata.' },
        ] },
        { titolo: 'Obiettivi nutrizionali del pasto', id: 'obiettivi', blocchi: [
            { h: 'Relazioni fondamentali' },
            { t: 'Detta $p_{ik}$ la quota dell’energia del pasto $i$ fornita dal macronutriente $k$, la quantità obiettivo è:' },
            { eq: tex`O_{ik} = \frac{p_{ik} \cdot E_i}{100 \cdot \varepsilon_k}`, id: 'pasto', di: `${del}, carboidrati`, es: o && tex`\frac{${o.pct.c} \cdot ${o.kcal}}{100 \cdot 4} = ${Math.round((o.kcal * o.pct.c) / 400)} \text{ g}` },
            { t: 'Quando è assegnata la quantità in grammi si utilizza l’inversa della {eq:pasto}. La quantità è limitata superiormente dall’energia del pasto:' },
            { eq: tex`p_{ik} = \frac{100 \cdot \varepsilon_k \cdot O_{ik}}{E_i} \quad O_{ik} \le \frac{E_i}{\varepsilon_k}`, id: 'pastoInversa', di: `${del}, limite per i carboidrati`, es: o?.kcal > 0 && tex`\frac{${o.kcal}}{4} = ${Math.floor(o.kcal / 4)} \text{ g}` },
            { h: 'Modifica di un macronutriente' },
            { t: 'A energia del pasto costante le tre quote hanno due soli gradi di libertà. Assegnata la quota del macronutriente $r$, si mantiene quella assegnata più di recente fra le altre due, $s$, e si determina per differenza la terza, $t$:' },
            { eq: tex`p_{it} = 100 - p_{ir} - p_{is}`, id: 'terzo' },
            { t: 'Quando nessuna delle altre due è stata assegnata, in luogo della {eq:terzo} entrambe sono riscalate mantenendone il rapporto.' },
            { h: 'Coerenza con gli obiettivi giornalieri' },
            { t: 'Sia $W$ l’insieme dei pasti con macronutrienti assegnati manualmente. I rimanenti si ripartiscono in parti proporzionali la quota residua $\\rho_k$ di ciascun macronutriente:' },
            { eq: tex`\rho_k = \max \left( 0 ; 100 \cdot p_k - \sum_{l \in W} q_l \cdot p_{lk} \right) \quad p_{ik} = \frac{100 \cdot \rho_k}{\sum_{n} \rho_n} \quad i \notin W`, id: 'residuo' },
            { t: 'Poiché le quote dei pasti e quelle dei macronutrienti hanno entrambe somma 100, i residui, se nessuno è negativo, corrispondono esattamente all’energia dei pasti non assegnati. Se dunque esiste almeno un pasto non assegnato con quota maggiore di zero, e se per ogni macronutriente i pasti in $W$ non richiedono più dell’obiettivo giornaliero, la {eq:residuo} garantisce che la somma dei pasti riproduca esattamente gli obiettivi giornalieri della {eq:grammi}: $\\sum_{i} O_{ik} = O_k$. In caso contrario il sistema segnala lo scostamento.' },
        ] },
        { titolo: 'Composizione degli alimenti e densità nutrizionale', id: 'alimenti', blocchi: [
            { h: 'Qualità e provenienza dei dati' },
            { t: `La banca dati predefinita contiene ${R.banca.alimenti} alimenti delle tabelle CREA {cit:crea}. Il professionista può aggiungere o correggere alimenti e importare una banca dati propria: energia e macronutrienti sono registrati nel piano al momento dell’inserimento dell’alimento, vitamine e minerali sono letti dall’archivio in uso. I valori di riferimento per vitamine e minerali provengono invece dall’EFSA (capitolo {cap:micro}).` },
            { h: 'Contributo del singolo alimento e totali' },
            { t: 'I dati di composizione sono espressi per 100 g di parte edibile. Assumendo la proporzionalità fra quantità e contenuto, il contributo dell’alimento $j$ è:' },
            { eq: tex`y_{jk} = \frac{v_{jk} \cdot x_j}{100}`, id: 'contributo', di: nome, es: cibo && tex`\frac{${cifra(v(cibo.kcal))} \cdot ${it(g, 1)}}{100} = ${cifra(y)} \text{ kcal}` },
            { t: 'e il totale del pasto, o della giornata, è la somma dei contributi espressi dalla {eq:contributo}:' },
            { eq: tex`T_k = \sum_{j} y_{jk}`, id: 'totale' },
            { t: 'Quando il professionista assegna direttamente il contributo desiderato, la quantità corrispondente si ricava invertendo la {eq:contributo}:' },
            { eq: tex`x_j = \frac{100 \cdot y_{jk}}{v_{jk}}`, id: 'inversa', di: nome, es: cibo && y >= 1 && tex`\frac{100 \cdot ${cifra(y)}}{${cifra(v(cibo.kcal))}} = ${it(g)} \text{ g}` },
            { h: 'Indicatori di composizione' },
            { t: 'L’incidenza $r_j$ dell’alimento sull’energia del pasto, riportata nella colonna «del pasto», è:' },
            { eq: tex`r_j = \frac{100 \cdot y_{j \text{E}}}{T_{\text{E}}}`, id: 'incidenza', di: nome, es: cibo && tot.kcal > 0 && tex`\frac{100 \cdot ${cifra(y)}}{${cifra(tot.kcal)}} = ${partiDelPasto(pasto)[cibo.id]} \text{ %}` },
            { t: 'mentre la quota energetica effettiva $\\pi_k$ di ciascun macronutriente è calcolata sull’energia dei soli macronutrienti, con i fattori della {eq:grammi}, così che le tre quote abbiano somma 100:' },
            { eq: tex`\pi_k = \frac{100 \cdot \varepsilon_k \cdot T_k}{\sum_{l} \varepsilon_l \cdot T_l}`, id: 'effettiva', di: `${del}, carboidrati`, es: pct && tex`\frac{100 \cdot 4 \cdot ${cifra(tot.c)}}{${cifra(e100)}} = ${pct.c} \text{ %}` },
            { h: 'Densità energetica e densità nutrizionale' },
            { t: 'La densità energetica è l’energia per unità di massa dell’alimento:' },
            { eq: tex`\text{DE} = \frac{E_{100}}{100}`, id: 'densita', di: nome, es: cibo && tex`\frac{${cifra(v(cibo.kcal))}}{100} = ${it(v(cibo.kcal) / 100, 2)} \text{ kcal/g}` },
            { t: 'La densità nutrizionale rapporta il contenuto di un nutriente all’energia, di norma per 1.000 kcal, e consente di distinguere alimenti che forniscono la stessa energia con composizione molto diversa {cit:drewnowski}:' },
            { eq: tex`\text{DN}_k = \frac{1000 \cdot v_k}{E_{100}}`, id: 'densitaNutriente', di: `${nome}, proteine`, es: cibo && v(cibo.p) > 0 && tex`\frac{1000 \cdot ${cifra(v(cibo.p))}}{${cifra(v(cibo.kcal))}} = ${it((1000 * v(cibo.p)) / v(cibo.kcal), 1)} \text{ g per 1000 kcal}` },
            { h: 'Normalizzazione degli indicatori' },
            { t: 'Lo stesso contenuto può essere riferito a basi diverse, ciascuna adatta a un confronto differente. La {tab:basi} riporta le relazioni a partire dal valore per 100 g.' },
            { tab: 'Basi di normalizzazione', id: 'basi', testa: ['Base', 'Relazione', 'Impiego'], righe: [['100 g di alimento', '$v_k$', 'confronto fra alimenti'], ['Porzione di $x$ grammi', '$v_k \\cdot x / 100$', 'apporto effettivo'], ['1.000 kcal', '$1000 \\cdot v_k / E_{100}$', 'densità nutrizionale'], ['kg di massa corporea', '$T_k / m_0$', 'proteine'], ['Riferimento giornaliero', '$100 \\cdot T_u / R_u$', 'vitamine e minerali']] },
            { h: 'Parte edibile, cottura e ricette' },
            { t: 'Le quantità del piano sono riferite alla parte edibile. Detta $e$ la frazione edibile, la massa da acquistare è:' },
            { eq: tex`x_{\text{lordo}} = \frac{x_{\text{netto}}}{e}`, id: 'edibile' },
            { t: 'La cottura modifica la massa per assorbimento o perdita di acqua e, in misura minore, per cessione di grassi. In assenza di perdite di nutrienti, il contenuto totale si conserva e quello per 100 g varia in ragione inversa della resa $Y$, rapporto fra massa cotta e cruda:' },
            { eq: tex`v_{\text{cotto}} = \frac{v_{\text{crudo}}}{Y} \quad Y = \frac{x_{\text{cotto}}}{x_{\text{crudo}}}`, id: 'resa' },
            { t: 'Per la pasta di semola, che la banca dati riporta a 341 kcal per 100 g da cruda e a 175 kcal da cotta, la {eq:resa} implica una resa di:' },
            { es: tex`\frac{341}{175} = 1,95` },
            { t: 'Impiegare il valore dell’alimento crudo per una quantità pesata da cotta, o viceversa, comporta dunque in questo caso un errore prossimo a un fattore 2. Le vitamine termolabili e idrosolubili subiscono inoltre perdite reali, descritte da fattori di ritenzione $\\phi_u$ inferiori a 1, per i quali la {eq:resa} diventa $v_{\\text{cotto}} = \\phi_u \\cdot v_{\\text{crudo}} / Y$. Per una ricetta di ingredienti $x_j$ e massa finale $X$, i valori per 100 g sono:' },
            { eq: tex`v_k = \frac{100}{X} \cdot \sum_{j} \frac{v_{jk} \cdot x_j}{100}`, id: 'ricetta' },
            { h: 'Zero e dato mancante' },
            { t: 'Un contenuto nullo e un contenuto non determinato hanno significato opposto. La banca dati predefinita rappresenta entrambi con zero. Il sistema adotta perciò un criterio prudenziale: nella valutazione di vitamine e minerali lo zero è considerato dato non disponibile e concorre al giudizio di incompletezza descritto nel capitolo {cap:micro}.' },
            { h: 'Scostamento dall’obiettivo' },
            { t: `Lo scostamento $\\Delta_k$ è classificato con una tolleranza relativa dell’${perc(TOLLERANZA)}%, che tiene conto della variabilità naturale degli alimenti e dell’incertezza dei dati di composizione. A ciascuna classe corrisponde il colore indicato:` },
            { eq: tex`\Delta_k = T_k - O_k \quad \cases{ \text{difetto (giallo)} & \Delta_k < - ${tol} \cdot O_k \\ \text{raggiunto (verde)} & \lvert \Delta_k \rvert \le ${tol} \cdot O_k \\ \text{eccesso (rosso)} & \Delta_k > ${tol} \cdot O_k }`, id: 'scostamento', di: `${del}, energia`, es: o && tot && tex`${it(tot.kcal)} - ${o.kcal} = ${it(Math.round(tot.kcal) - o.kcal).replace('-', '- ')} \text{ kcal}` },
            ...(piatti.length ? [
                { t: 'La {fig:pasti} riporta il confronto per i pasti della giornata in esame.' },
                { fig: `Energia dei pasti della giornata in esame: valore obiettivo e apporto del menù. La barra di errore indica la tolleranza dell’${perc(TOLLERANZA)}% della {eq:scostamento}.`, id: 'pasti', g: { tipo: 'barre', asseY: 'Energia (kcal)', serie: [['Obiettivo', 'vuoto'], ['Menù', 'righe']], gruppi: piatti, descrizione: piatti.map(([k, [a, b]]) => `${k}: obiettivo ${it(a[0])}, menù ${it(b[0])} kcal`).join('; ') } },
            ] : []),
            { h: 'Implementazione in URBIOS' },
            { t: 'Il sistema applica la {eq:contributo}, la {eq:totale} e la {eq:ricetta}; per quest’ultima, se la massa finale non è indicata, è assunta pari alla somma degli ingredienti. Alimenti crudi e cotti sono voci distinte della banca dati e la scelta fra essi spetta al professionista. La frazione edibile è registrata, ma la {eq:edibile} non è applicata automaticamente; non sono applicati nemmeno i fattori di ritenzione.' },
        ] },
        { titolo: 'Sostituzioni ed equivalenze nutrizionali', id: 'sostituti', blocchi: [
            { h: 'Definizione di equivalenza' },
            { t: 'Due porzioni sono definite equivalenti rispetto a una grandezza $k$, energia o macronutriente, quando ne forniscono la stessa quantità. Imponendo $y_{sk} = y_{jk}$ nella {eq:contributo}, la quantità del sostituto $s$ risulta:' },
            { eq: tex`x_s = \frac{v_{jk} \cdot x_j}{v_{sk}}`, id: 'sostituto', di: coppia && `${testo(coppia[1].name)} in sostituzione di ${testo(coppia[0].name)}`, es: coppia && (() => { const [x, s, m] = coppia; return tex`\frac{${cifra(v(x[m]))} \cdot ${it(v(x.weight), 1)}}{${cifra(v(s[m]))}} = ${it((v(x[m]) * v(x.weight)) / v(s[m]))} \text{ g}`; })() },
            { t: 'L’equivalenza riguarda la sola grandezza prescelta: le altre componenti nutrizionali possono differire anche in misura rilevante. A parità di energia, il confronto fra le densità nutrizionali {eq:densitaNutriente} indica quale alternativa fornisca una maggiore quantità del nutriente di interesse.' },
            { h: 'Implementazione in URBIOS' },
            { t: 'Le alternative sono proposte fra gli alimenti della stessa categoria e ordinate in base alla differenza fra le rispettive quote energetiche dei macronutrienti, con preferenza per gli alimenti di uso comune e nello stesso stato di cottura. Il criterio non considera vitamine, minerali e densità nutrizionale. Quando cambia la quantità dell’alimento di partenza, la {eq:sostituto} è ricalcolata per tutte le sue alternative.' },
        ] },
        { titolo: 'Ottimizzazione matematica delle quantità', id: 'grammi', blocchi: [
            { h: 'Inquadramento teorico' },
            { t: 'La determinazione delle quantità di alimenti che soddisfano un insieme di requisiti nutrizionali è un problema classico della ricerca operativa, formulato da Stigler {cit:stigler} e risolto da Dantzig mediante la programmazione lineare {cit:dantzig}. Nella forma classica si cerca la dieta di costo minimo che soddisfa i requisiti $b_i$, essendo $c_j$ il costo e $a_{ij}$ il contenuto del nutriente $i$ nell’alimento $j$:' },
            { eq: tex`\min_{x} \sum_{j} c_j \cdot x_j \quad \sum_{j} a_{ij} \cdot x_j \ge b_i \quad x_j \ge 0`, id: 'dieta' },
            { t: 'Le $x_j$ sono le variabili decisionali, la sommatoria da minimizzare è la funzione obiettivo e l’insieme dei punti che soddisfano tutti i vincoli è la regione ammissibile. Essendo questa un poliedro convesso, se una soluzione ottima esiste almeno una si trova in un suo vertice. Quando i vincoli sono incompatibili la regione è vuota e il problema non ha soluzione. La funzione «Sistema i grammi» adotta della {eq:dieta} una variante per obiettivi: i requisiti non sono vincoli rigidi, ma traguardi il cui mancato raggiungimento comporta una penalità. Il problema ammette così sempre una soluzione, anche quando gli alimenti del menù non consentono di soddisfare tutti gli obiettivi.' },
            { h: 'Funzione obiettivo' },
            { t: 'Si cercano le quantità $x$ che minimizzano la somma di due termini, lo scarto dagli obiettivi $D$, definito dalla {eq:scarto}, e lo spostamento $R$ rispetto al menù di partenza, definito dalla {eq:spostamento}:' },
            { eq: tex`\min_{x} J = D + R`, id: 'costo' },
            { eq: tex`D = \sum_{k} w_k \cdot \frac{\max \left( 0 ; \lvert T_k - O_k \rvert - \alpha_k \cdot O_k \right)}{O_k}`, id: 'scarto' },
            { eq: tex`R = \frac{${PESO.spostamento}}{n} \cdot \sum_{j} \sigma_j + ${PESO.massimo === 1 ? '' : tex`${PESO.massimo} \cdot `}\max_{j} \sigma_j \quad \sigma_j = \frac{\lvert x_j - x_j^0 \rvert}{x_j^0}`, id: 'spostamento' },
            { t: 'dove $w_k$ è il peso dell’obiettivo, $\\alpha_k$ il margine entro il quale lo si considera raggiunto, $x_j^0$ la quantità iniziale e $n$ il numero di alimenti modificabili. Il termine $R$ fa sì che, a parità di scarto, sia preferita la soluzione più vicina al menù redatto dal professionista; la componente di massimo evita di concentrare la correzione su un solo alimento. I parametri sono riportati nella {tab:pesi}.' },
            { tab: 'Pesi e margini della funzione obiettivo', id: 'pesi', testa: ['Obiettivo', '$w_k$', '$\\alpha_k$'], righe: [['Energia della giornata', PESO.kcal, `${perc(AGIO)}%`], ['Ciascun macronutriente della giornata', PESO.c, `${perc(AGIO)}%`], ['Energia di ciascun pasto (scarto rapportato a $E$)', PESO.pasto, `${perc(AGIO_PASTO)}%`], ['Pasto con obiettivi assegnati manualmente', SUO.peso, `${perc(SUO.agio)}%`]].map((r) => r.map(String)) },
            { h: 'Vincoli' },
            { t: `Le quantità sono vincolate a un intervallo che preserva la plausibilità delle porzioni. Il limite di ${TETTO} g non si applica agli alimenti che già lo superavano, i quali possono conservare la quantità iniziale. Il limite inferiore è arrotondato ai ${PASSO} g superiori, senza mai superare la quantità iniziale. Sono variabili soltanto gli alimenti modificabili; quelli bloccati, quelli sotto i ${PASSO} g e quelli di apporto energetico trascurabile (meno di 5 kcal per 100 g) restano invariati, ma contano nei totali. La quantità iniziale $x_j^0$ è dunque sempre almeno ${PASSO} g e la {eq:spostamento} è sempre definita.` },
            { eq: tex`${it(MIN, 1)} \cdot x_j^0 \le x_j \le \max \left( x_j^0 ; \min \left( ${TETTO} ; ${it(MAX, 1)} \cdot x_j^0 \right) \right)`, id: 'limiti' },
            { h: 'Risoluzione' },
            { t: 'I valori assoluti e i massimi si linearizzano introducendo variabili ausiliarie non negative. Per ogni obiettivo, posti $d_k^-$ il difetto e $d_k^+$ l’eccesso, la {eq:scarto} equivale a:' },
            { eq: tex`D = \sum_{k} w_k \cdot \frac{d_k^- + d_k^+}{O_k} \quad \left( 1 - \alpha_k \right) \cdot O_k \le T_k + d_k^- - d_k^+ \le \left( 1 + \alpha_k \right) \cdot O_k`, id: 'lineare2' },
            { t: `Il problema risultante è lineare e convesso ed è risolto con il metodo del simplesso, che ne individua il minimo globale. Le quantità ottenute sono poi arrotondate a multipli di ${PASSO} g e affinate con una ricerca locale: a ogni giro si provano, per ciascun alimento modificabile, un passo in più e uno in meno entro i limiti della {eq:limiti}, e si applica la sola variazione che riduce maggiormente la {eq:costo}. Il procedimento termina quando nessuna variazione la riduce o dopo ${GIRI} giri. Poiché si minimizza la somma, una singola voce può allontanarsi dal proprio obiettivo se le altre ne traggono un vantaggio maggiore. In assenza di alimenti modificabili il ricalcolo non è eseguito. L’ottimalità globale è dunque garantita per il problema continuo, non per quello arrotondato.` },
            { h: 'Dualità e sensibilità dei vincoli' },
            { t: 'A ogni problema lineare è associato un problema duale. Per la {eq:dieta} esso è:' },
            { eq: tex`\max_{u} \sum_{i} b_i \cdot u_i \quad \sum_{i} a_{ij} \cdot u_i \le c_j \quad u_i \ge 0`, id: 'duale' },
            { t: 'All’ottimo i valori delle due funzioni obiettivo coincidono. Il moltiplicatore $u_i$ misura di quanto varierebbe l’ottimo $J^*$ al variare unitario del requisito $i$, finché non cambia l’insieme dei vincoli attivi:' },
            { eq: tex`u_i = \frac{\partial J^*}{\partial b_i}`, id: 'moltiplicatori' },
            { t: 'Un vincolo non attivo ha moltiplicatore nullo; un moltiplicatore elevato individua il requisito che più condiziona la soluzione. Quanto precede riguarda il problema classico. La variante adottata è anch’essa lineare, ma nella {eq:lineare2} le variabili $d_k^-$ e $d_k^+$ hanno costo $w_k / O_k$: a ciascuna corrisponde un vincolo del duale, e insieme impongono:' },
            { eq: tex`\lvert u_k \rvert \le \frac{w_k}{O_k}`, id: 'dualePesi' },
            { t: 'Il peso di un obiettivo limita quindi il costo che il suo raggiungimento può imporre al resto della soluzione. La proprietà vale per il problema continuo, prima dell’arrotondamento. Il sistema non visualizza i moltiplicatori: segnala gli obiettivi non raggiunti.' },
            { h: 'Assegnazione del totale di un pasto' },
            { t: 'Quando il professionista assegna direttamente il totale di un pasto, la {eq:costo} è applicata a quel solo pasto, con margine nullo e pesi che stabiliscono un ordine di priorità:' },
            { eq: tex`\alpha_k = 0 \quad w_k = \cases{ ${PESO_TOTALE.scritto} & \text{valore appena assegnato} \\ ${PESO_TOTALE.prima} & \text{valori assegnati in precedenza} \\ ${PESO_TOTALE.resto} & \text{macronutrienti, se è assegnata solo l’energia} }`, id: 'priorita' },
            { t: 'I limiti della {eq:limiti} sono in questo caso più ampi: per gli alimenti oltre 550 kcal per 100 g, quali oli e frutta secca, da 5 a 50 g con passo di 1 g; per gli altri, dal 20% della quantità iniziale fino a 400 g, o 500 g sotto le 60 kcal per 100 g.' },
        ] },
        { titolo: 'Vitamine, minerali e biodisponibilità', id: 'micro', blocchi: [
            { h: 'Valori di riferimento' },
            { t: 'Gli apporti sono confrontati con i valori dietetici di riferimento dell’EFSA {cit:efsa}, selezionati per età, sesso e condizione fisiologica. Il fabbisogno medio (AR) soddisfa le necessità di metà della popolazione; l’assunzione di riferimento (PRI) quelle della quasi totalità; l’assunzione adeguata (AI) è impiegata quando i dati non consentono di stabilire le precedenti; il livello massimo tollerabile (UL) indica la soglia oltre la quale aumenta il rischio di effetti avversi.' },
            { h: 'Copertura' },
            { t: 'Detto $R_u$ il riferimento per il nutriente $u$ (PRI o, in mancanza, AI), la copertura percentuale è:' },
            { eq: tex`c_u = \frac{100}{R_u} \cdot \sum_{j} \frac{v_{ju} \cdot x_j}{100}`, id: 'copertura' },
            { t: 'I riferimenti espressi per chilogrammo di massa corporea o per MJ di energia sono preliminarmente convertiti in quantità giornaliere. I criteri di giudizio applicati alla {eq:copertura} sono riportati nella {tab:giudizio}.' },
            { tab: 'Criteri di classificazione della copertura', id: 'giudizio', testa: ['Giudizio', 'Condizione'], righe: [['Adeguato', '$c_u \\ge 95$'], ['Da migliorare', 'sotto il 95%, ma non inferiore ad AR (o al 50% di AI)'], ['Insufficiente', 'inferiore ad AR, o al 50% di AI se AR non è definito'], ['Sopra il limite', 'superiore a UL, quando applicabile agli alimenti'], ['Dato incompleto', 'dati di composizione insufficienti']] },
            { h: 'Trattamento dei dati mancanti' },
            { t: 'L’assenza di un valore nella banca dati non equivale a un contenuto nullo. Una carenza non viene dichiarata se il nutriente è documentato in meno del 25% degli alimenti della banca dati, o in meno del 50% in peso di quelli del piano. Il giudizio di adeguatezza resta invece valido anche con dati parziali, poiché l’apporto calcolato costituisce una stima per difetto; per la stessa ragione, con dati parziali il mancato superamento di UL non è garantito.' },
            { t: `Con la sola banca dati predefinita, ${R.banca.scarsi.length} dei ${R.banca.nutrienti} nutrienti considerati sono documentati in meno del 25% degli alimenti e non consentono quindi di dichiarare una carenza: ${elenco(R.banca.scarsi)}. La completezza per singolo nutriente è riportata nella {fig:copertura}.` },
            { fig: `Completezza della banca dati predefinita: percentuale dei ${R.banca.alimenti} alimenti con un valore maggiore di zero. La banca dati non distingue il contenuto nullo dal dato mancante: per i nutrienti assenti per natura da molti alimenti, come la vitamina B12, la completezza reale è superiore a quella indicata.`, id: 'copertura', g: { tipo: 'righe', asseX: 'Alimenti con valore riportato (%)', scala: [0, 100], soglia: 25, voci: [{ nome: 'Almeno 25%', trama: 'righe' }, { nome: 'Meno del 25%', trama: 'vuoto' }, { nome: 'Soglia', tratto: '9 6' }], righe: F.copertura.map(([k, q]) => [k, q, 0, q < 25 ? 'vuoto' : 'righe']), descrizione: nota(F.copertura) } },
            { h: 'Biodisponibilità' },
            { t: 'La quantità presente nell’alimento non coincide con quella assorbita e utilizzata. Detta $a_u$ la frazione assorbita del nutriente $u$, la quota biodisponibile è:' },
            { eq: tex`T_u^{\text{ass}} = a_u \cdot T_u`, id: 'assorbito' },
            { t: 'La frazione assorbita dipende dalla forma chimica, dagli altri componenti del pasto, dalla preparazione e dallo stato dell’individuo. Per il ferro è stimata fra il 14% e il 18% nelle diete miste e fra il 5% e il 12% in quelle vegetariane, in soggetti privi di riserve {cit:hurrell}. L’acido ascorbico e il tessuto muscolare ne favoriscono l’assorbimento, mentre fitati, polifenoli e calcio lo ostacolano; in una dieta varia, tuttavia, l’effetto dei singoli componenti è più modesto di quello osservato nel singolo pasto, e lo stato marziale ha in genere un peso maggiore della composizione della dieta {cit:hurrell}. L’assorbimento delle vitamine liposolubili richiede la presenza di grassi nel pasto.' },
            { t: 'L’effetto dei fitati è valutato mediante il rapporto molare fra fitato e minerale, con $M$ massa molare:' },
            { eq: tex`\text{RM} = \frac{x_{\text{fitato}} / 660}{x_{\text{min}} / M_{\text{min}}}`, id: 'fitati' },
            { t: 'Sono considerati desiderabili valori inferiori a 1 per il ferro, a 18 per lo zinco e a 0,17 per il calcio {cit:gibson}. Ammollo, germinazione e lievitazione riducono il contenuto di fitati.' },
            { h: 'Implementazione in URBIOS' },
            { t: 'La {eq:copertura} è calcolata sul contenuto degli alimenti. I valori di riferimento EFSA incorporano già ipotesi medie di assorbimento; per lo zinco è adottato il riferimento relativo a un apporto di fitati di 900 mg al giorno. La {eq:assorbito} e la {eq:fitati} non sono applicate al singolo pasto. La copertura descrive pertanto l’adeguatezza dell’apporto e non costituisce una misura dello stato nutrizionale, che richiede la valutazione clinica e biochimica.' },
        ] },
        { titolo: 'Indici della dieta', id: 'indici', blocchi: [
            { h: 'Significato e completezza' },
            { t: `Gli indici sintetizzano in un solo valore un aspetto qualitativo del piano. Sono calcolati dalla sezione Analisi nutrienti sulle quantità medie giornaliere. Ciascuno è accompagnato dalla quota del piano per la quale il dato è disponibile; al di sotto del ${perc(MIN_KNOWN)}% il sistema non esprime un giudizio.` },
            { h: 'Qualità nutrizionale' },
            { t: 'L’indice di qualità nutrizionale (INQ) è il rapporto fra la copertura di un nutriente e quella dell’energia {cit:sorenson}. Un valore pari o superiore a 1 indica che il piano, a parità di energia, fornisce il nutriente in quantità adeguata:' },
            { eq: tex`\text{INQ}_u = \frac{T_u / R_u}{T_{\text{E}} / E}`, id: 'inq' },
            { h: 'Indice e carico glicemico' },
            { t: 'L’indice glicemico (IG) è l’area sotto la curva glicemica dopo l’assunzione di una quantità standard di carboidrati di un alimento, in percentuale di quella prodotta dalla stessa quantità di glucosio {cit:jenkins}. Il carico glicemico (CG) tiene conto anche della quantità consumata:' },
            { eq: tex`\text{CG} = \sum_{j} \frac{\text{IG}_j \cdot C_j}{100} \quad \text{IG}_{\text{dieta}} = \frac{100 \cdot \text{CG}}{\sum_{j} C_j}`, id: 'glicemico' },
            { t: 'dove $C_j$ sono i grammi di carboidrati disponibili della porzione. Per una porzione con 30 g di carboidrati e IG 55, ad esempio:' },
            { es: tex`\frac{55 \cdot 30}{100} = 16,5` },
            { t: 'La banca dati non riporta l’indice glicemico. I valori sono attribuiti per nome dalle tabelle internazionali {cit:atkinson} e il sistema distingue quelli misurati da quelli stimati per similitudine. L’indice varia con varietà, cottura, maturazione e composizione del pasto: si tratta di un indicatore della dieta, non di una previsione della risposta glicemica individuale.' },
            { h: 'Qualità dei grassi' },
            { t: 'Gli indici di aterogenicità (AI) e di trombogenicità (TI) {cit:ulbricht} pesano gli acidi grassi secondo l’effetto attribuito a ciascuno. Nel secondo le quantità sono espresse in percentuale degli acidi grassi:' },
            { eq: tex`\text{AI} = \frac{\text{C12:0} + 4 \cdot \text{C14:0} + \text{C16:0}}{\text{MUFA} + \text{PUFA}}`, id: 'ai' },
            { eq: tex`\text{TI} = \frac{\text{C14:0} + \text{C16:0} + \text{C18:0}}{0,5 \cdot \text{MUFA} + 0,5 \cdot n_6 + 3 \cdot n_3 + \frac{n_3}{n_6}}`, id: 'ti' },
            { t: 'L’indice colesterolo-saturi (CSI) {cit:connor} combina i grassi saturi in grammi e il colesterolo in milligrammi:' },
            { eq: tex`\text{CSI} = 1,01 \cdot \text{SFA} + 0,05 \cdot \text{Col}`, id: 'csi' },
            { t: 'Il rapporto fra acidi grassi essenziali è infine:' },
            { eq: tex`\frac{n_6}{n_3} = \frac{\text{C18:2} + \text{C20:4}}{\text{C18:3} + \text{EPA} + \text{DHA}}`, id: 'omega' },
            { h: 'Carico acido, modello mediterraneo e potenziale infiammatorio' },
            { t: 'Il carico acido renale potenziale (PRAL), in mEq, è stimato da proteine (g), fosforo, potassio, magnesio e calcio (mg) {cit:remer}. Valori positivi indicano un effetto acidificante, valori negativi un effetto alcalinizzante delle urine:' },
            { eq: tex`\text{PRAL} = 0,49 \cdot \text{Prot} + 0,037 \cdot \text{Fosf} - 0,021 \cdot \text{K} - 0,026 \cdot \text{Mg} - 0,013 \cdot \text{Ca}`, id: 'pral' },
            { t: 'dove $\\text{Prot}$ sono le proteine, in grammi, e $\\text{Fosf}$ il fosforo, in milligrammi come gli altri minerali. L’indice di adeguatezza mediterranea (MAI) è il rapporto fra l’energia fornita dagli alimenti tipici del modello mediterraneo e quella fornita dagli altri; nella popolazione di riferimento di Nicotera, nel 1960, il valore mediano era 7,2 {cit:fidanza}:' },
            { eq: tex`\text{MAI} = \frac{E_{\text{med}}}{E_{\text{altri}}}`, id: 'mai' },
            { t: 'L’indice infiammatorio della dieta (DII) {cit:shivappa} confronta l’assunzione $x_k$ di ogni componente con la media $\\mu_k$ e la deviazione standard $\\sigma_k$ mondiali, la trasforma in percentile centrato mediante la distribuzione normale cumulata $\\Phi$ e la moltiplica per l’effetto $e_k$:' },
            { eq: tex`\text{DII} = \sum_{k} e_k \cdot \left( 2 \cdot \Phi \left( \frac{x_k - \mu_k}{\sigma_k} \right) - 1 \right)`, id: 'dii' },
            { h: 'Implementazione in URBIOS' },
            { t: `Tutti gli indici da {eq:inq} a {eq:dii} sono calcolati dal sistema. Per il DII sono impiegati ${INFLAMMATION.length} dei ${DII_TOTAL} componenti originari, con esclusione di quelli privi di dati sufficienti: il valore è quindi parziale e non confrontabile con quelli pubblicati. La capacità antiossidante (ORAC) è riportata a solo scopo descrittivo, poiché la tabella di origine è stata ritirata nel 2012. Gli indici non intervengono nel ricalcolo delle quantità.` },
        ] },
        { titolo: 'Verifica del codice di calcolo', id: 'verifica', blocchi: [
            { h: 'Finalità e metodi' },
            { t: 'La verifica accerta che il codice risolva correttamente le equazioni esposte nei capitoli precedenti. È distinta dalla validazione clinica, ossia dalla corrispondenza fra il modello e la fisiologia del singolo, per la quale si rinvia agli studi citati. Sono stati impiegati quattro metodi complementari:' },
            { voci: ['confronto con un calcolo indipendente: le equazioni dalla {eq:mifflin} alla {eq:wh30}, trascritte separatamente, devono fornire risultati coincidenti;', 'verifica di proprietà su dati casuali {cit:quickcheck}: anziché singoli esempi si enunciano proprietà che devono valere sempre, e un generatore cerca attivamente un caso che le contraddica;', 'soluzione costruita: si pone un problema di cui è nota a priori una soluzione esatta e si misura quanto il calcolo vi si avvicini;', 'casi limite: valori nulli, estremi, mancanti, incoerenti o alterati.'] },
            { h: 'Proprietà verificate' },
            { t: 'La {tab:prove} elenca le principali proprietà sottoposte a verifica. Il numero di casi si riferisce a una singola esecuzione ed è distinto da quello degli esperimenti del paragrafo successivo; nelle proprietà su sequenze, ogni caso comprende più modifiche consecutive e il controllo è ripetuto dopo ciascuna.' },
            { tab: 'Proprietà verificate e casi generati a ogni esecuzione', id: 'prove', testa: ['Proprietà', 'Casi'], righe: PROVE.map(([a, n]) => [a, n ? migliaia(n) : 'esempi']) },
            { h: 'Risultati numerici' },
            { t: `Equazioni del metabolismo basale (dalla {eq:mifflin} alla {eq:wh30} e {tab:fao}). Su ${migliaia(R.equazioni.casi)} combinazioni di equazione, sesso, massa, statura ed età, lo scarto massimo fra le due trascrizioni è inferiore a $10^{-9}$ kcal, cioè al solo errore di rappresentazione numerica. La coincidenza dimostra che le equazioni sono state trascritte correttamente, non che siano accurate per il singolo individuo.` },
            { t: `Obiettivi dei pasti: {eq:quota}, {eq:ridistribuzione} e {eq:residuo}. Dopo ognuna di ${migliaia(R.vincoli.casi)} modifiche casuali, ottenute da ${migliaia(R.vincoli.casi / 10)} sequenze di 10, la somma delle quote si discosta da 100 e la somma delle energie da $E$ per meno di $10^{-9}$. Le somme dei valori visualizzati sono risultate esatte, e il valore riletto identico a quello assegnato, in ${R.vincoli.schermo + R.vincoli.riletti ? `tutti i casi tranne ${R.vincoli.schermo + R.vincoli.riletti}` : 'tutti i casi'}.` },
            { t: `Convenzione energetica. La {eq:crea} riproduce l’energia dichiarata di tutti i ${R.banca.alimenti} alimenti della banca dati con scarto massimo di ${it(R.banca.scarto, 1)} kcal. La {eq:disponibili} è soddisfatta entro 0,2 g in ${R.banca.amidiEsatti} dei ${R.banca.amidi} alimenti che riportano sia amido sia zuccheri.` },
            { t: `Dal valore alla quantità. Su ${migliaia(R.inversa.casi)} applicazioni della {eq:inversa} l’errore massimo è di ${it(R.inversa.grammi, 1)} g, pari a quello dell’arrotondamento al grammo.` },
            { t: `Ottimizzazione delle quantità: {eq:costo}. Sono stati generati ${R.grammature.casi} menù casuali dalla banca dati, assumendone i totali come obiettivo; le quantità sono state poi alterate a caso fra -40% e +60% e sottoposte al ricalcolo. La {tab:risultati} riporta lo scarto più grande fra energia e macronutrienti. Il valore mediano finale è prossimo al margine del ${perc(AGIO)}%, come atteso: raggiunto il margine, il metodo preferisce non modificare ulteriormente il menù.` },
            { tab: 'Ricalcolo delle quantità: scarto massimo dagli obiettivi, prima e dopo', id: 'risultati', testa: ['Indicatore', 'Prima', 'Dopo'], righe: [['Scarto mediano', `${it(R.grammature.medianaPrima, 1)}%`, `${it(R.grammature.mediana, 1)}%`], ['95° percentile', `${it(R.grammature.p95Prima, 1)}%`, `${it(R.grammature.p95, 1)}%`], [`Menù entro la tolleranza dell’${perc(TOLLERANZA)}%`, `${it((100 * R.grammature.entro8prima) / R.grammature.casi, 1)}%`, `${it((100 * R.grammature.entro8) / R.grammature.casi, 1)}%`], ['Quantità fuori dai limiti', '-', String(R.grammature.limiti)]] },
            { t: 'La {fig:ricalcolo} riporta lo scarto delle singole voci per gli stessi menù.' },
            { fig: `Scarto assoluto dall’obiettivo prima e dopo il ricalcolo delle quantità, per ${R.grammature.casi} menù casuali. Media e deviazione standard.`, id: 'ricalcolo', g: { tipo: 'barre', asseY: 'Scarto (%)', serie: [['Prima', 'punti'], ['Dopo', 'righe']], gruppi: F.ricalcolo.map(([k, a, b]) => [ETICHETTE[k], [a, b]]), descrizione: F.ricalcolo.map(([k, a, b]) => `${ETICHETTE[k]}: prima ${it(a[0], 1)}%, dopo ${it(b[0], 1)}%`).join('; ') } },
            { t: `Totale del pasto assegnato: {eq:priorita}. Su ${R.totali.casi} pasti casuali, con richieste comprese fra -30% e +30% del totale iniziale, il valore è stato raggiunto in ${R.totali.centrati === R.totali.casi ? 'tutti i casi' : `${R.totali.centrati} casi`}, con scarto mediano dello ${it(R.totali.mediana, 2)}% e 95° percentile dello ${it(R.totali.p95, 1)}%.` },
            { h: 'Difetti individuati' },
            { t: 'La verifica di proprietà ha rivelato due difetti, successivamente corretti: lo scambio delle quote fra due pasti aggiunti con lo stesso nome e la perdita delle proporzioni originarie dopo l’assegnazione dell’intera energia a un solo pasto. I casi corrispondenti sono coperti dalle prove attuali.' },
            { h: 'Riproducibilità' },
            { t: 'Gli esperimenti di questo capitolo utilizzano un generatore a seme fisso e sono pertanto ripetibili. Una prova automatica li riesegue e ne confronta l’esito con i valori qui riportati: se il codice di calcolo o la banca dati cambiano e i risultati non corrispondono più, la prova fallisce. I semi, da 1 a 6, sono indicati nel file degli esperimenti (test/esperimenti.js). Il formulario è parte del programma e descrive la versione in cui è contenuto.' },
        ] },
        { titolo: 'Incertezza e analisi di sensibilità', id: 'incertezza', blocchi: [
            { h: 'Fonti di incertezza' },
            { t: 'La correttezza del codice, trattata nel capitolo {cap:verifica}, non elimina l’incertezza dei dati e dei parametri. Le fonti principali sono riportate nella {tab:fontiErrore}, in ordine indicativo di rilevanza.' },
            { tab: 'Fonti di incertezza', id: 'fontiErrore', testa: ['Fonte', 'Grandezza interessata', 'Entità'], righe: [['Equazione predittiva', '$B$', 'spesso oltre il 10% nel singolo {cit:kruizenga}'], ['Livello di attività', '$E$', 'proporzionale all’errore su $\\lambda$'], ['Composizione degli alimenti', '$T_k$', 'varietà, stagione, cottura, marca'], ['Pesatura e porzionamento', '$x_j$', 'maggiore se la quantità è stimata a occhio'], ['Dati mancanti', '$c_u$', 'stima per difetto'], ['Arrotondamenti', 'tutte', `fino a 0,5 kcal; ${it(PASSO / 2, 1)} g nel ricalcolo`]] },
            { h: 'Sensibilità del fabbisogno' },
            { t: 'La sensibilità di un risultato a un parametro è la derivata parziale del primo rispetto al secondo. Dalla {eq:energia} si ottiene:' },
            { eq: tex`\frac{\partial E}{\partial \lambda} = B \cdot \left( 1 + \frac{\delta}{100} \right) \quad \frac{\partial E}{\partial B} = \lambda \cdot \left( 1 + \frac{\delta}{100} \right)`, id: 'sensibilita' },
            { t: 'e, per la massa corporea, tramite il coefficiente $\\beta_1$ della {eq:lineare}:' },
            { eq: tex`\frac{\partial E}{\partial m} = \beta_1 \cdot \lambda \cdot \left( 1 + \frac{\delta}{100} \right)`, id: 'sensibilitaMassa' },
            ...(sens ? [
                { t: 'Nel caso in esame, una variazione di 0,1 del livello di attività comporta:' },
                { es: tex`0,1 \cdot ${B} \cdot \left( ${var100} \right) = ${it(sens[0][1])} \text{ kcal/die}` },
                { t: `La {tab:sens} riporta gli effetti di piccole variazioni dei singoli parametri sull’energia calcolata con la {eq:energia}, a parità degli altri.${torna ? '' : ' Poiché nel piano in esame l’energia è stata assegnata direttamente, i valori indicano quanto varierebbe la stima, non l’obiettivo.'}` },
                { tab: 'Sensibilità del fabbisogno nel caso in esame', id: 'sens', testa: ['Variazione', 'Effetto (kcal/die)'], righe: sens.map(([a, b]) => [a, `${b > 0 ? '+' : ''}${it(b)}`]) },
            ] : []),
            { h: 'Propagazione dell’errore' },
            { t: 'Essendo $E$ un prodotto, per piccoli errori indipendenti le incertezze relative $u_r$ si compongono in quadratura:' },
            { eq: tex`u_r (E) = \sqrt{u_r (B)^2 + u_r (\lambda)^2}`, id: 'propagazione' },
            { t: 'Con un’incertezza del 10% sia su $B$ sia su $\\lambda$, ad esempio, quella su $E$ è di circa il 14%. Per i totali del menù, somma di contributi con incertezza relativa $u_j$ indipendente, vale invece:' },
            { eq: tex`u_r (T) = \frac{\sqrt{\sum_{j} \left( u_j \cdot y_j \right)^2}}{T}`, id: 'propagazioneTotale' },
            { t: 'Gli errori dei singoli alimenti si compensano in parte, e l’incertezza relativa del totale è minore di quella di ciascun alimento. Ciò non vale per gli errori sistematici, come una bilancia non tarata o l’omissione dei condimenti, che si sommano.' },
            { h: 'Simulazione numerica' },
            { t: `La {eq:propagazioneTotale} è stata verificata per simulazione. A ${R.incertezza.menu} giornate casuali, ciascuna di 8-20 alimenti, sono state applicate 40 perturbazioni con deviazione standard del 10% sulla composizione e del 5% sulla pesata. Tali valori sono ipotesi di lavoro, non stime misurate. Su ${migliaia(R.incertezza.casi)} casi la deviazione tipica dell’energia giornaliera è risultata del ${it(R.incertezza.tipico, 1)}%, a fronte di un valore mediano atteso del ${it(R.incertezza.atteso, 1)}%, con 95° percentile del ${it(R.incertezza.p95, 1)}%. Nel ${it(R.incertezza.entro8, 1)}% dei casi lo scostamento non supera l’${perc(TOLLERANZA)}%.` },
            { t: 'La {fig:distribuzione} mostra la distribuzione degli scostamenti in una seconda simulazione, indipendente dalla prima e di pari ampiezza: è simmetrica e ben approssimata da una curva normale.' },
            { fig: `Distribuzione dello scostamento dell’energia giornaliera su ${migliaia(R.incertezza.casi)} casi simulati, in classi di 2 punti percentuali. Curva: distribuzione normale con la stessa media e deviazione standard (${it(F.distribuzione.ds, 1)}%). Linee tratteggiate: tolleranza di ±${perc(TOLLERANZA)}%.`, id: 'distribuzione', g: { tipo: 'istogramma', asseX: 'Scostamento (%)', asseY: 'Casi (%)', taccheX: [-16, -8, 0, 8, 16], limiti: [-100 * TOLLERANZA, 100 * TOLLERANZA], voci: [{ nome: 'Entro la tolleranza', trama: 'righe' }, { nome: 'Oltre', trama: 'vuoto' }, { nome: 'Curva normale' }], classi: F.distribuzione.classi.map((q, i) => [-16 + 2 * i, -14 + 2 * i, q, Math.abs(-15 + 2 * i) < 100 * TOLLERANZA ? 'righe' : 'vuoto']), curva: Array.from({ length: 65 }, (_, i) => [-16 + i / 2, gauss(-16 + i / 2, F.distribuzione)]), descrizione: `Scostamento medio ${it(F.distribuzione.media, 1)}%, deviazione standard ${it(F.distribuzione.ds, 1)}%` } },
            { t: `L’incertezza del totale si riduce al crescere del numero di alimenti, come illustra la {fig:numero}: da ${it(F.numero[0][1], 1)}% per un solo alimento a ${it(F.numero.at(-1)[1], 1)}% per ${F.numero.at(-1)[0]}. Se tutti gli alimenti fornissero la stessa energia, la {eq:propagazioneTotale} si ridurrebbe a:` },
            { eq: tex`u_r (T) = \frac{u}{\sqrt{n}} \quad u = \sqrt{0,10^2 + 0,05^2} = 0,112`, id: 'radice' },
            { t: 'I valori simulati sono superiori a questo minimo teorico, poiché nei menù reali pochi alimenti forniscono gran parte dell’energia.' },
            { fig: 'Incertezza relativa dell’energia in funzione del numero di alimenti. Media e deviazione standard fra 200 menù casuali per ciascun valore, con 100 perturbazioni per menù. Linea tratteggiata: {eq:radice}.', id: 'numero', g: { tipo: 'linee', asseX: 'Numero di alimenti', asseY: 'Incertezza (%)', scalaX: [0, 34], scalaY: [0, 15], taccheX: [1, 4, 8, 16, 32], serie: [{ nome: 'Simulazione', segno: 'pieno', punti: F.numero }, { nome: 'Minimo teorico', tratto: '9 6', punti: Array.from({ length: 63 }, (_, i) => 1 + i / 2).map((n) => [n, 100 * Math.sqrt((0.1 ** 2 + 0.05 ** 2) / n)]) }], descrizione: nota(F.numero.map(([n, m, e]) => [`${n} alimenti`, m, e])) } },
            { h: 'Implementazione in URBIOS' },
            { t: `Il sistema non associa un intervallo di incertezza ai singoli valori. Ne tiene conto mediante la tolleranza dell’${perc(TOLLERANZA)}% della {eq:scostamento}, che nelle condizioni della simulazione corrisponde all’incirca all’intervallo al 95%. Non è una garanzia valida per qualsiasi menù: con pochi alimenti, o con errori correlati fra loro, l’incertezza è maggiore. Scostamenti inferiori alla tolleranza non sono in genere distinguibili dall’incertezza dei dati. Ne segue che non è giustificato perseguire una coincidenza alla chilocaloria fra menù e obiettivo.` },
        ] },
        { titolo: 'Limiti del modello e applicabilità clinica', id: 'limiti', blocchi: [
            { h: 'Ipotesi e limiti' },
            { t: 'I risultati vanno interpretati alla luce delle ipotesi adottate. In particolare:' },
            { voci: ['le equazioni predittive forniscono stime medie di popolazione e l’errore sul singolo può essere rilevante, soprattutto agli estremi di età e di composizione corporea, nella malnutrizione e nella malattia acuta;', 'il livello di attività fisica è una valutazione soggettiva e costituisce una delle principali fonti di incertezza sul fabbisogno;', 'i dati di composizione degli alimenti sono valori medi e non considerano varietà, stagionalità, cottura e biodisponibilità, salvo diversa indicazione;', 'il modello è statico: non descrive l’adattamento metabolico conseguente alla variazione di peso, rappresentato dalla {eq:dinamica};', 'la verifica numerica attesta la correttezza dei calcoli, non l’appropriatezza clinica del piano.'] },
            { h: 'Stato di implementazione' },
            { tab: 'Argomenti trattati e loro impiego nel calcolo', id: 'stato', testa: ['Argomento', 'Equazioni', 'Impiego in URBIOS'], righe: [
                ['Metabolismo basale e fabbisogno', '{eq:mifflin}-{eq:wh30}, {eq:energia}', 'calcolato'],
                ['Relazione statica energia-peso', '{eq:statica}', 'solo negli strumenti di calcolo della schermata Rotta'],
                ['Dinamica del peso e adattamento', '{eq:dinamica}, {eq:equilibrio}', 'non calcolato'],
                ['Energia della fibra', '{eq:crea}', 'compresa nell’energia della banca dati'],
                ['Proteine per kg', '{eq:relativo}', 'calcolato'],
                ['Qualità proteica', '{eq:pdcaas}, {eq:diaas}', 'non calcolato'],
                ['Densità nutrizionale', '{eq:densitaNutriente}, {eq:inq}', 'calcolata per il piano come INQ'],
                ['Indice e carico glicemico', '{eq:glicemico}', 'calcolato'],
                ['Parte edibile e fattori di ritenzione', '{eq:edibile}, {eq:resa}', 'non applicati automaticamente'],
                ['Biodisponibilità', '{eq:assorbito}, {eq:fitati}', 'non calcolata; riferimento dedicato per lo zinco'],
                ['Moltiplicatori duali', '{eq:moltiplicatori}', 'non visualizzati'],
                ['Propagazione dell’errore', '{eq:propagazione}, {eq:propagazioneTotale}', 'non calcolata; tolleranza fissa'],
            ] },
            { h: 'Applicabilità clinica' },
            { t: 'Il sistema costituisce uno strumento di supporto. La valutazione del paziente, la scelta dei parametri e la responsabilità del piano competono al professionista.' },
        ] },
    ];
};

// numera capitoli, paragrafi, equazioni, tabelle e fonti (nell'ordine in cui compaiono) e scioglie i rimandi
const componi = (cap) => {
    const eq = {}, tab = {}, fig = {}, cc = {}, cit = []; let t = 0, f = 0;
    cap.forEach((c, i) => { let e = 0, h = 0; c.n = i + 1; cc[c.id] = c.n; c.blocchi.forEach((b) => { if (b.h) b.n = `${c.n}.${++h}`; if (b.eq) eq[b.id] = b.n = `(${c.n}.${++e})`; if (b.tab) tab[b.id] = b.n = ++t; if (b.fig) fig[b.id] = b.n = ++f; }); });
    const numero = (k) => { if (!FONTI[k]) throw new Error(`fonte ${k}`); if (!cit.includes(k)) cit.push(k); return cit.indexOf(k) + 1; };
    const trova = (m, k) => { if (!(k in m)) throw new Error(`rimando ${k}`); return m[k]; };
    const s = (x) => x.replace(/\{(eq|tab|fig|cap|cit):([\w,]+)\}/g, (_, tipo, k) => (tipo === 'cit' ? `[${k.split(',').map(numero).join(', ')}]` : tipo === 'eq' ? trova(eq, k) : tipo === 'tab' ? `Tabella ${trova(tab, k)}` : tipo === 'fig' ? `Figura ${trova(fig, k)}` : trova(cc, k)));
    const fatti = cap.map((c) => ({ ...c, blocchi: c.blocchi.map((b) => ({ ...b, ...(b.t && { t: s(b.t) }), ...(b.fig && { fig: s(b.fig) }), ...(b.voci && { voci: b.voci.map(s) }), ...(b.tab && { righe: b.righe.map((r) => r.map(s)) }), ...('es' in b && { es: b.es || null }) })) }));
    return { capitoli: fatti, fonti: cit.map((k) => ({ testo: FONTI[k][0], doi: FONTI[k][1] })) };
};
// → { capitoli: [{ n, titolo, blocchi }], fonti: [{ testo, doi }] }; `es` manca quando il giorno aperto non ha i dati per l'esempio
export const libroDieta = (dati) => componi(capitoli(dati));
