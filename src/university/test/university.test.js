// node --test src/university/test/*.test.js
import { percorsi } from '../logic/percorsi.js';
import { cambiata, cosaCambia, unisci } from '../logic/modifiche.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDAS, puntoMedas, punteggioMedas } from '../logic/medas.js';
import { domandeCampi, estremi, ipaq, leggiDomande, leggiRisposte, nuovaDomanda, scriptModulo, totale } from '../logic/questionari.js';
import { cambiaPiano, modifichePiano, notaPiano, testDichiarato, testPossibili } from '../logic/piano.js';
import { GLOSSARIO } from '../logic/glossario.js';
import { loess } from '../../research/logic/stats/loess.js';
import { linearRegression } from '../../research/logic/stats/regression.js';
import { scala, sciame } from '../../research/logic/assi.js';
import { passi, percorso, adesso } from '../logic/percorso.js';
import { conMisto, MMRM } from '../logic/misto.js';
import { stimaMisto } from '../../research/logic/stats/mixed.js';
import { calcolo, distribuzioni, modelliDi, numerosita, potenzaCon, seguiProtocollo } from '../logic/campione.js';
import { scriviPico } from '../logic/spunti.js';
import { arruolamentoChiuso, bloccata, cambiaBraccio, cambiaCieco, definitiva, eliminaSoggetto, escludi, nuovoSeme, registraUscita, annullaUscita, sequenza, classiDi, quantiStrati, stratoDi, tagliStrani, fogliCaso, impostazioni, mancaTecnica, regole, senzaSoglia, aMano, annota, annullaCaso, equilibrio, mascherato, pronti, randomizza } from '../logic/caso.js';
import { erroreDi, normalizza } from '../logic/formule.js';
import { impagina, moduliCarta, senzaNumero } from '../logic/carta.js';
import { codiceValido, outcomeDi, derivateDi, flusso, visiteFuoriOrdine, accendi, cambiaDisegno, campi, campiModulo, daProtocollo, datiPerFormule, completezza, creaStudio, derivati, dubbi, incluso, moduloDi, normCodice, nuovoSoggetto, scriviValore, statoDi } from '../logic/studio.js';
import { ancova, datiStudio, DELTA, fogli, risultato, tabella1, crossover22, holm } from '../logic/dati.js';
import { applica, identifica, proponi } from '../logic/importa.js';
import { documento } from '../logic/risultati.js';
import { sequenzaAssegnata, sequenzaChiusa, sequenzaEsempio } from '../logic/sequenza.js';
import { buildDocx } from '../../dataExchange/docx.js';
import { buildPdf, spezza } from '../../dataExchange/pdf.js';
import { DERIVATE, GIORNI, MODULI } from '../logic/catalogo.js';
import { arruola, scollega } from '../logic/pazienti.js';
import { anovaWelch, fisherRC, mannWhitney, tTestIndependent, wilcoxonSigned } from '../../research/logic/stats/tests.js';
import { compareGroups, sentence } from '../../research/logic/report.js';
import { studioEsempio } from '../logic/esempio.js';
import { metodi } from '../logic/metodi.js';
import { studioPiccolo } from './studioPiccolo.js';
import { buildXlsx } from '../../dataExchange/xlsx.js';

const studio = (extra) => creaStudio({ titolo: 'Prova', disegno: 'prepost_gruppi', moduli: ['antropometria'], ...extra });
const conSoggetti = (s, n) => { for (let i = 0; i < n; i++) s.soggetti.push({ ...nuovoSoggetto(s), consenso: '2026-01-01' }); return s; };

test('MEDAS: chi risponde sempre bene fa 14, sempre male 0, con una risposta in meno niente punteggio', () => {
    const bene = Object.fromEntries(MEDAS.map((v) => [v.key, v.tipo === 'min' ? v.opzioni[1] : v.opzioni[0]]));
    const male = Object.fromEntries(MEDAS.map((v) => [v.key, v.tipo === 'min' ? v.opzioni[0] : v.opzioni[1]]));
    assert.equal(punteggioMedas(bene), 14);
    assert.equal(punteggioMedas(male), 0);
    assert.ok(Number.isNaN(punteggioMedas({ ...bene, medas_7: '' })));
});
test('MEDAS: numeri scritti a mano, sulla soglia', () => {
    const [olio, dolci] = [MEDAS[1], MEDAS[10]];
    assert.deepEqual(['4', '3,5', '3', 'boh', ''].map((r) => puntoMedas(olio, r)), [1, 0, 0, null, null]);
    assert.deepEqual(['2', '3', 'Meno di 3', '3 o più'].map((r) => puntoMedas(dolci, r)), [1, 0, 1, 0]);
});
test('lo script del modulo è JavaScript valido e non raccoglie email', () => {
    const s = studio({ titolo: 'L\'olio "nuovo"', moduli: ['medas'] });
    s.variabili = [{ key: 'x', label: 'Fumi?', type: 'cat', options: ['Sì', 'No'] }];
    const testo = scriptModulo('Prova', campi(s));
    new Function(testo); // lancia se la sintassi è sbagliata
    assert.match(testo, /setCollectEmail\(false\)/);
    assert.equal(testo.match(/addMultipleChoiceItem/g).length, 15);
});
test('derivate: BMI, rapporti, e una sola equazione delle pliche', () => {
    const s = studio({ moduli: ['antropometria', 'pliche'], equazioni: ['jp3'] });
    const v = { peso: '70', altezza: '175', cm_vita_min: '80', cm_fianchi_max: '100', pl_pettorale: '10', pl_addome: '20', pl_coscia: '15', pl_bicipite: '5', pl_tricipite: '10', pl_sottoscap: '12', pl_sovrailiaca: '14' };
    const d = derivati(s, { sesso: 'M', eta: '30', valori: { t0: v } }, 't0');
    assert.ok(Math.abs(d.bmi - 22.857) < 0.001 && d.whr === 0.8);
    // Jackson-Pollock 1978, tre pliche: S=45, 30 anni
    const bd = 1.10938 - 0.0008267 * 45 + 0.0000016 * 2025 - 0.0002574 * 30;
    assert.ok(Math.abs(d.fm_perc - (495 / bd - 450)) < 1e-9);
    // a 65 anni l'equazione non vale: nessun valore, non un'altra equazione
    assert.ok(Number.isNaN(derivati(s, { sesso: 'M', eta: '65', valori: { t0: v } }, 't0').fm_perc));
});
test('diario: media dei soli giorni compilati', () => {
    const s = studio({ moduli: ['antropometria', 'diario'] });
    const cibo = (kcal, weight) => ({ kcal, p: 10, c: 0, f: 0, fibra: 1, weight });
    const d = derivati(s, { sesso: 'F', eta: '30', valori: { t0: { peso: '50' } }, diari: { t0: { feriale1: [cibo(100, 200)], feriale2: [cibo(400, 100)], festivo: [] } } }, 't0');
    assert.equal(d.energia, 300);
    assert.equal(d.diario_giorni, 2);
    assert.equal(d.proteine_kg, 15 / 50);
});
test('chi non ha il consenso o si è ritirato resta fuori da analisi e file', () => {
    const s = { ...conSoggetti(studio(), 4), popolazione: 'pp' };
    s.soggetti[1].consenso = '';
    s.soggetti[2].ritirato = true;
    assert.deepEqual(s.soggetti.map((x) => incluso(s, x)), [true, false, false, true]);
    assert.equal(datiStudio(s, 't0').rows.length, 2);
    assert.equal(fogli(s).largo.rows.length, 2);
    assert.equal(fogli(s).lungo.rows.length, 4);
});
const circa = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) < d, `${a} invece di ${b}`);
const con = (s, valori, extra) => ({ ...nuovoSoggetto(s), sesso: 'M', eta: '30', consenso: '2026-01-01', ...extra, valori: { [s.tempi[0].id]: valori } });
const der = (s, valori, extra) => derivati(s, con(s, valori, extra), s.tempi[0].id);

test('pliche: ogni equazione dà il valore fatto a mano, la prima è la principale', () => {
    const s = studio({ moduli: ['pliche'] }), dieci = Object.fromEntries(['tricipite', 'sottoscap', 'bicipite', 'sovraspinale', 'addome', 'coscia', 'polpaccio'].map((k) => [`pl_${k}`, '10']));
    const una = (id, v, extra) => der({ ...s, equazioni: [id] }, v, extra).fm_perc;
    circa(una('withers', dieci), 12.271);
    assert.ok(Number.isNaN(una('withers', dieci, { sesso: 'F' })));
    circa(una('evans3', { pl_addome: 20, pl_coscia: 25, pl_tricipite: 15 }), 17.449);
    circa(una('reilly', { pl_coscia: 12, pl_addome: 15, pl_tricipite: 10, pl_polpaccio: 8 }), 11.867);
    circa(una('slaughter', { pl_tricipite: 10, pl_polpaccio: 12 }, { eta: '12' }), 17.17);
    assert.ok(Number.isNaN(una('slaughter', { pl_tricipite: 10, pl_polpaccio: 12 })));
    const due = der({ ...s, equazioni: ['withers', 'reilly'], conversione: 'brozek' }, dieci);
    circa(due.fm_perc, 457 / 1.0708 - 414.2); circa(due.fm_reilly, 11.144); circa(due.pl_somma, 70);
    // uno studio di prima, che aveva solo `pliche`, dà gli stessi numeri
    const jp3 = { pl_pettorale: 10, pl_addome: 20, pl_coscia: 15 }, { equazioni, ...vecchio } = s;
    circa(der({ ...vecchio, pliche: 'jp3' }, jp3).fm_perc, una('jp3', jp3), 1e-9);
});
test('bioimpedenza, Mifflin e curva da carico: valori fatti a mano', () => {
    const s = studio({ moduli: ['antropometria', 'bia', 'calorimetria', 'ogtt'] }), v = { altezza: 175, peso: 70, biva_rz: 500, biva_xc: 55, ogtt_0: 90, ogtt_30: 150, ogtt_60: 130, ogtt_90: 110, ogtt_120: 100 };
    const a = der(s, v);
    circa(a.bia_ffm_k, 55.1725); circa(a.bia_smm, 31.358); circa(a.ree_mif, 1648.75); circa(a.ogtt_auc, 242.5); circa(a.ogtt_picco, 150);
    assert.ok(Number.isNaN(a.bia_asmm));
    circa(der(s, v, { eta: '70' }).bia_asmm, 21.494);
    assert.ok(Number.isNaN(der(s, { ...v, ogtt_60: '' }).ogtt_auc));
});
test('IPAQ: MET e livello secondo il protocollo', () => {
    const f = (vg, vm, mg, mm, cg, cm) => ipaq({ ipaq_vig_g: vg, ipaq_vig_m: vm, ipaq_mod_g: mg, ipaq_mod_m: mm, ipaq_cam_g: cg, ipaq_cam_m: cm });
    assert.deepEqual(f(3, 30, 2, 45, 5, 40), { met: 1740, livello: 'Alto' });
    assert.equal(f(0, NaN, 0, NaN, 5, 30).livello, 'Moderato');
    assert.deepEqual(f(5, 8, 0, 0, 0, 0), { met: 0, livello: 'Basso' }); // meno di 10 minuti non conta
    circa(f(0, 0, 0, 0, 7, 300).met, 3.3 * 180 * 7); // oltre 3 ore si conta 3 ore
    assert.ok(Number.isNaN(f(1, 400, 1, 400, 1, 400).met)); // più di 16 ore: si esclude
    assert.ok(Number.isNaN(f(3, NaN, 0, 0, 0, 0).met));
});
test('questionario proprio: domande incollate, punti invertiti, totale solo se completo', () => {
    assert.deepEqual(leggiDomande('1. Mangi frutta?\n\n2) Bevi vino?\n- Fumi?'), ['Mangi frutta?', 'Bevi vino?', 'Fumi?']);
    assert.deepEqual(leggiRisposte('Mai = 0\nA volte = 1,5\nSempre = 3'), [{ t: 'Mai', p: 0 }, { t: 'A volte', p: 1.5 }, { t: 'Sempre', p: 3 }]);
    const q = { id: 'q_prova', nome: 'Prova', risposte: leggiRisposte('Mai, A volte, Sempre'), domande: [], calcolo: 'somma' };
    leggiDomande('Uno\nDue\nTre').forEach((t, i) => q.domande.push(nuovaDomanda(q, t, { inversa: i === 2 })));
    const v = { q_prova_1: 'Sempre', q_prova_2: 'A volte', q_prova_3: 'Sempre' };
    assert.equal(totale(q, v), 3); assert.equal(totale({ ...q, calcolo: 'media' }, v), 1); assert.deepEqual(estremi(q), [0, 6]);
    assert.ok(Number.isNaN(totale(q, { ...v, q_prova_2: '' })));
    const s = { ...studio({ moduli: ['q_prova'] }), questionari: [q] };
    assert.equal(campi(s).length, 3); assert.equal(der(s, v).q_prova_tot, 3); assert.equal(domandeCampi(q)[0].options.length, 3);
    assert.equal(moduliCarta(s)[0][3], 'questionario');
});
test('formule proprie: si scrivono come a mano, si concatenano, senza un dato restano vuote', () => {
    assert.equal(normalizza('BD = 1,0988 − 0,0004 × (a)^2'), '1.0988 - 0.0004 * (a)**2');
    const s = { ...studio(), formule: [{ key: 'f_b', id: 'f_b', label: 'B', modulo: 'antropometria', equazione: 'f_a * 2' }, { key: 'f_a', id: 'f_a', label: 'A', modulo: 'antropometria', equazione: 'peso / (altezza / 100)^2 + uomo' }] };
    circa(der(s, { peso: 70, altezza: 175 }).f_b, 47.714); assert.ok(Number.isNaN(der(s, { peso: 70 }).f_a));
    const giro = { ...s, formule: [{ ...s.formule[0], equazione: 'f_a' }, { ...s.formule[1], equazione: 'f_b' }] };
    assert.ok(!Number.isFinite(der(giro, { peso: 70, altezza: 175 }).f_a));
    const noti = datiPerFormule(s);
    assert.equal(erroreDi('peso / altezza', noti), ''); assert.match(erroreDi('peso / pippo', noti), /pippo/); assert.ok(erroreDi('peso / (', noti)); assert.match(erroreDi('log(peso)', noti), /log10/);
    const grassa = { ...studio({ moduli: ['pliche'] }), equazioni: ['f_g'], formule: [{ key: 'f_g', id: 'f_g', label: 'Mia', esce: 'percento', modulo: 'pliche', equazione: '5 + pl_tricipite' }] };
    assert.equal(der(grassa, { pl_tricipite: 12 }).fm_perc, 17); assert.ok(campi(grassa).some((c) => c.key === 'pl_tricipite'));
});
test('parametri: nessuna chiave doppia, e uno studio di prima non ne guadagna', () => {
    const s = studio(), k = MODULI.filter((m) => m.id !== 'ciclo').flatMap((m) => m.campi(s).map((c) => c.key));
    assert.equal(new Set(k).size, k.length);
    assert.ok(k.length > 380);
    const due = campi({ ...s, moduli: ['ciclo', 'esami'], campi: { ciclo: ['br_progesterone'], esami: ['br_progesterone', 'bg_glicemia'] } }).map((c) => c.key);
    assert.deepEqual(due, ['br_progesterone', 'bg_glicemia']);
});

const daCaso = (n, extra) => { const s = conSoggetti(studio(), n); s.soggetti.forEach((x, i) => { x.sesso = i % 3 ? 'F' : 'M'; }); return { ...s, random: { blocchi: [2], strati: [{ key: 'sesso' }], seme: '7' }, ...extra }; };
test('randomizzazione: bracci pari in ogni strato, uguale se rifatta con lo stesso seme', () => {
    const a = randomizza(daCaso(24), '2026-01-02'), b = randomizza(daCaso(24), '2026-01-02'), g = (s) => s.soggetti.map((x) => s.gruppi.findIndex((y) => y.id === x.gruppo));
    assert.deepEqual(g(a), g(b));
    assert.notDeepEqual(g(a), g(randomizza(daCaso(24, { random: { blocchi: [2], strati: [{ key: 'sesso' }], seme: '8' } }), '')));
    equilibrio(a).forEach((r) => assert.equal(r.n[a.gruppi[0].id], r.n[a.gruppi[1].id]));
    // chi arriva dopo prende il posto successivo, chi c'era non si sposta
    const c = randomizza(conSoggetti({ ...a, soggetti: [...a.soggetti] }, 4), ''); assert.deepEqual(g(c).slice(0, 24), g(a)); assert.equal(pronti(a).si.length, 0);
    assert.equal(pronti(c).no.length, 4); // manca il sesso: aspettano
});
test('randomizzazione: rapporto 2 a 1, e senza consenso non si entra', () => {
    const s = daCaso(12, { random: { blocchi: [1], strati: [], seme: '3' } }); s.random.rapporto = { [s.gruppi[0].id]: 2 }; s.soggetti[0].consenso = '';
    const r = randomizza(conSoggetti(s, 1), ''); assert.equal(r.soggetti[0].gruppo, ''); assert.equal(equilibrio(r)[0].n[s.gruppi[0].id], 8);
});
test('annullata e rifatta: stessi bracci, e il motivo resta scritto', () => {
    const a = randomizza(daCaso(10, { random: { strati: [], blocchi: [2] } }), ''), z = annullaCaso(a, 'tocco per errore'), b = randomizza(z, '');
    assert.ok(z.soggetti.every((x) => !x.gruppo && !x.rnd)); assert.match(z.registro.at(-1).cosa, /10 partecipanti: tocco per errore/);
    assert.deepEqual(b.soggetti.map((x) => x.gruppo), a.soggetti.map((x) => x.gruppo)); assert.equal(b.registro.length, 3);
});
test('doppio cieco: nomi coperti in elenco, analisi e file; niente scelta a mano né da file', () => {
    const s = randomizza(daCaso(12, { cieco: 'doppio' }), ''), m = mascherato(s);
    assert.deepEqual(m.gruppi.map((g) => g.nome), ['Braccio A', 'Braccio B']);
    const testo = JSON.stringify([fogli(m), tabella1(datiStudio(m, m.tempi[0].id))]); s.gruppi.forEach((g) => assert.ok(!testo.includes(g.nome)));
    assert.equal(aMano(s, s.soggetti[0]), false);
    const letto = { headers: ['Codice', 'Gruppo'], rows: [{ Codice: 'S01', Gruppo: 'Altro' }] };
    assert.equal(applica(s, letto, { mappa: { Codice: 'codice', Gruppo: 'gruppo' }, tempo: 't0' }).studio.gruppi.length, 2);
    assert.equal(mascherato({ ...s, random: { ...s.random, aperto: '2026-01-01' } }).gruppi[0].nome, s.gruppi[0].nome);
});
test('carta: il numero si toglie solo se è quello della risposta', () => {
    assert.deepEqual(senzaNumero(['Meno di 2', '2 o più']), ['Meno di 2', '2 o più']);
    assert.deepEqual(senzaNumero(['1 Follicolare precoce', '2 Ovulatoria']), ['Follicolare precoce', 'Ovulatoria']);
});
test('carta: i pezzi non superano il foglio', () => assert.deepEqual(impagina([400, 400, 400, 900, 50], 1000), [[0, 1], [2], [3, 4]]));

test('completezza e valori da controllare', () => {
    const s = conSoggetti(studio(), 1);
    assert.deepEqual(completezza(s, s.soggetti[0]), { fatti: 1, totali: 4 + 8 });
    const pieno = { ...s.soggetti[0], sesso: 'F', eta: '30', gruppo: 'g1', valori: { t0: { peso: '60', altezza: '165', cm_vita_min: '70', cm_fianchi_max: '95' }, t1: { peso: '600', altezza: '1.65', cm_vita_min: '70', cm_fianchi_max: '95' } } };
    assert.equal(statoDi(s, pieno), 'completo');
    assert.equal(dubbi(s, pieno).length, 3); // peso, altezza in metri, salto di peso
});
test('codici scritti in modi diversi', () => assert.deepEqual(['s1', 'S 01', '1', ' S01 ', 'S120', 'ab-3'].map(normCodice), ['S01', 'S01', 'S01', 'S01', 'S120', 'AB-3']));

test('Google Moduli: abbina, calcola, non fa entrare nomi ed email', () => {
    const s = conSoggetti(studio({ moduli: ['medas'] }), 2);
    const riga = (codice, r) => ({ 'Informazioni cronologiche': '2026/10/01', 'Indirizzo email': 'a@b.it', 'Nome e cognome': 'Tizio', Codice: codice, ...Object.fromEntries(MEDAS.map((v) => [v.domanda, r(v)])), Note: 'testo libero lungo' + codice });
    const bene = (v) => (v.tipo === 'min' ? v.opzioni[1] : v.opzioni[0]);
    const rows = [riga('s1', bene), riga('S9', bene), riga('02', (v) => (v.tipo === 'si' ? 'forse' : '0'))];
    const file = { headers: Object.keys(rows[0]), rows };
    const mappa = proponi(s, file);
    assert.equal(mappa.Codice, 'codice');
    assert.deepEqual(['Informazioni cronologiche', 'Indirizzo email', 'Nome e cognome'].map((h) => mappa[h]), ['ignora', 'ignora', 'ignora']);
    // anche forzando la colonna del nome non entra
    const { studio: dopo, rapporto } = applica(s, file, { mappa: { ...mappa, 'Nome e cognome': 'nuova' }, tempo: 't0', crea: false });
    assert.deepEqual(rapporto.sconosciuti, ['S09']);
    assert.equal(rapporto.nonCapite, 2);
    assert.equal(dopo.soggetti.length, 2);
    assert.equal(derivati(dopo, dopo.soggetti[0], 't0').medas, 14);
    assert.ok(!/Tizio|a@b\.it/.test(JSON.stringify(dopo)));
});
test('Excel: crea soggetti, gruppi e variabili nuove; le celle vuote non cancellano', () => {
    const s = studio();
    const rows = [{ ID: 1, Sesso: 'donna', 'Età': 25, Gruppo: 'Dieta A', 'Peso (kg)': 60.5, Glicemia: 90, Fumo: 'no' }, { ID: 2, Sesso: 'M', 'Età': 31, Gruppo: 'intervento', 'Peso (kg)': 80, Glicemia: '95,5', Fumo: 'sì' }, { ID: 3, Sesso: 'x', 'Età': '', Gruppo: '', 'Peso (kg)': '', Glicemia: 99, Fumo: 'no' }];
    const file = { headers: Object.keys(rows[0]), rows };
    const mappa = proponi(s, file);
    assert.deepEqual([mappa['Peso (kg)'], mappa.Glicemia, mappa.Fumo], ['peso', 'ignora', 'ignora']); // le colonne non riconosciute entrano solo se scelte
    const uno = applica(s, file, { mappa: { ...mappa, Glicemia: 'nuova', Fumo: 'nuova' }, tempo: 't0', crea: true });
    assert.equal(uno.rapporto.nuovi, 3);
    assert.deepEqual(uno.studio.gruppi.map((g) => g.nome), ['Intervento', 'Controllo', 'Dieta A']);
    const due = applica(uno.studio, { headers: ['ID', 'Peso (kg)'], rows: [{ ID: 'S01', 'Peso (kg)': '' }] }, { mappa: { ID: 'codice', 'Peso (kg)': 'peso' }, tempo: 't0', crea: false });
    assert.equal(due.studio.soggetti[0].valori.t0.peso, '60.5');
});
test('esempio: analisi, variazioni, tabella 1, fogli e metodi stanno in piedi', () => {
    const s = studioPiccolo();
    assert.ok(s.soggetti.every((x) => statoDi(s, x) === 'completo' && !dubbi(s, x).length));
    const base = datiStudio(s, 't0'), delta = datiStudio(s, DELTA);
    const peso = (t) => Number(s.soggetti[0].valori[t].peso);
    assert.ok(Math.abs(delta.rows[0].peso - (peso('t1') - peso('t0'))) < 1e-9);
    assert.equal(base.pairs('medas').pre.length, 24);
    const t = tabella1(base);
    assert.equal(t.colonne.length, 3);
    assert.equal(t.conP, false); // trial randomizzato: niente p nella Tabella 1
    const f = fogli(s);
    const colonne = f.largo.columns.map((c) => c.key);
    assert.equal(new Set(colonne).size, colonne.length);
    assert.deepEqual(f.dizionario.rows.map((r) => r.colonna).sort(), [...colonne].sort()); // ogni colonna è spiegata
    assert.ok(buildXlsx([f.largo, f.lungo, f.dizionario]));
    assert.ok(campi(s).length === 20);
});
test('studio di esempio: un trial intero, sempre uguale, pronto da guardare', () => {
    const finto = { nome: 'Pino', visite: [{ id: 1, note: 'Pino', dettagli: { diet_plan_data: [{ id: 'd' }], Anamnesi: 'Pino' } }], allenamento: { schede: [{ id: 'x', cliente: 'Pino' }] } }, s = studioEsempio(finto), e = percorso(s), f = flusso(s);
    assert.equal(JSON.stringify(studioEsempio().soggetti.map((x) => x.valori)), JSON.stringify(s.soggetti.map((x) => x.valori))); assert.ok(!/Pino/.test(JSON.stringify(s)));
    assert.match(s.titolo, /esempio, dati simulati/); assert.equal(f.arruolati, Number(s.target)); assert.ok(f.arruolati > 100 && f.esclusi > 10 && f.bracci.every((g) => g.persi > 2));
    assert.deepEqual(s.soggetti.flatMap((x) => dubbi(s, x)), []); assert.ok(s.soggetti.every((x) => statoDi(s, x) !== 'parziale')); assert.equal(e.manca, undefined); assert.ok(e.fasi[0].fatta && e.fasi[1].fatta); // chi è uscito non blocca la raccolta
    assert.ok(s.registro.every((x, i, l) => x.quando && (!i || x.quando >= l[i - 1].quando))); assert.equal(s.registro.filter((x) => x.su === 'dati').length, 3); assert.ok(documento(s, s).filter((x) => x.tipo === 'figura').length > 30);
});
test('altezza: passa a «Dopo» solo negli adulti e senza coprire quella misurata', () => {
    const s = studio(), adulto = { ...nuovoSoggetto(s), eta: '30' };
    const scritta = ['1', '17', '170'].reduce((x, v) => scriviValore(s, x, 't0', 'altezza', v), adulto);
    assert.equal(scritta.valori.t1.altezza, '170');
    const misurata = scriviValore(s, scritta, 't1', 'altezza', '169');
    assert.equal(misurata.valori.t0.altezza, '170');
    assert.equal(scriviValore(s, misurata, 't0', 'altezza', '171').valori.t1.altezza, '169');
    assert.equal(scriviValore(s, { ...adulto, eta: '12' }, 't0', 'altezza', '150').valori.t1, undefined);
});
test('altezza: importando il peso di «Dopo» il BMI c’è', () => {
    const s = conSoggetti(studio(), 1);
    s.soggetti[0] = { ...s.soggetti[0], eta: '30', valori: { t0: { peso: '80', altezza: '200' } } };
    const dopo = applica(s, { headers: ['Codice', 'Peso'], rows: [{ Codice: 'S01', Peso: '76' }] }, { mappa: { Codice: 'codice', Peso: 'peso' }, tempo: 't1', crea: false }).studio;
    assert.equal(derivati(dopo, dopo.soggetti[0], 't1').bmi, 19);
});

test('archivio pazienti: si copiano le misure, mai il nome, e la cartella non tocca i pazienti', async () => {
    const { arruola, scriviCartella, visiteUtili } = await import('../logic/pazienti.js');
    const paziente = { id: 'p1', nome: 'Ada', cognome: 'Bianchi', sesso: 'F', dataNascita: '1990-01-01', visite: [{ id: 'v1', data: '2026-01-10', peso: 70, dettagli: { altezza: 165 } }, { id: 'v2', data: '2026-05-10', peso: 66, dettagli: { altezza: 165 } }] };
    const base = { ...creaStudio({ titolo: 'x', disegno: 'prepost', moduli: ['antropometria'] }), id: 'st' }, dopo = arruola(base, [paziente]), s = dopo.soggetti[0], t0 = base.tempi[0].id;
    assert.equal(s.valori[t0].peso, '66'); // la visita più recente
    assert.equal(s.sesso, 'F'); assert.equal(s.paziente, 'p1'); assert.equal(s.consenso, '');
    assert.ok(!/Ada|Bianchi/.test(JSON.stringify(dopo)));
    assert.equal(visiteUtili(base, paziente, t0).length, 2);
    assert.ok(!/"p1"/.test(JSON.stringify(fogli({ ...dopo, consenso: 'non_serve' }))));
    const db = { pazienti: [paziente], studi: [dopo], libri: [] };
    const scritto = scriviCartella(db, 'st', s.id, (d) => ({ ...d, libri: [1], pazienti: d.pazienti.map((p) => ({ ...p, visite: [{ id: 'dieta' }] })) }));
    assert.equal(scritto.pazienti, db.pazienti);
    assert.deepEqual(scritto.studi[0].soggetti[0].cartella, { visite: [{ id: 'dieta' }] });
    assert.deepEqual(scritto.libri, [1]);
    assert.equal(scriviCartella(db, 'st', s.id, (d) => d), db);
});

test('numerosità, prove ripetute e flusso', async () => {
    const { flusso, leggi } = await import('../logic/studio.js');
    assert.equal(numerosita({ modello: 'gruppi', delta: 0.5, ds: 1, alfa: 0.05, potenza: 0.8, perdita: 0, bracci: 2 }).base, 64);
    assert.equal(numerosita({ modello: 'gruppi', delta: 0.8, ds: 1, alfa: 0.05, potenza: 0.8, perdita: 0, bracci: 2 }).base, 26);
    assert.equal(numerosita({ modello: 'prev', p: 0.5, e: 0.05, alfa: 0.05, perdita: 0 }).base, 385);
    assert.equal(leggi({ key: 'hg_dx', type: 'num', prove: 3 }, '30;32;31'), 32);
    const s = { ...studioPiccolo(), popolazione: 'pp' }; s.soggetti[0].ritirato = true; s.soggetti[0].motivo = 'Altro'; s.soggetti[1].escluso = 'Ha rifiutato'; delete s.soggetti[1].rnd;
    const f = flusso(s);
    assert.deepEqual([f.valutati, f.esclusi, f.arruolati, f.bracci.reduce((a, b) => a + b.persi, 0), f.bracci.reduce((a, b) => a + b.analizzati, 0)], [24, 1, 23, 1, 22]);
});

test('percorso: i passi seguono il disegno e dicono che cosa manca', () => {
    const rct = daProtocollo('dieta'), p = percorso(rct);
    assert.deepEqual(p.passi.map((x) => x.id), ['quesito', 'disegno', 'bracci', 'assegnazione', 'cieco', 'visite', 'misure', 'outcome', 'test', 'campione', 'criteri', 'etica']);
    assert.equal(p.manca.id, 'quesito');
    assert.deepEqual(passi(daProtocollo('abitudini')).map((x) => x.id).filter((x) => ['bracci', 'assegnazione'].includes(x)), []);
    const e = percorso(studioPiccolo());
    assert.equal(e.manca, undefined); assert.ok(e.fasi[0].fatta && e.fasi[1].fatta && !e.fasi[2].fatta);
});

test('PICO: scrive domanda, ipotesi e bracci finché non si cambiano a mano', () => {
    let s = daProtocollo('dieta');
    [['p', 'Adulti sani'], ['i', 'Dieta chetogenica'], ['c', 'Dieta abituale'], ['o', 'Peso']].forEach(([k, v]) => { s = scriviPico(s, k, v); });
    assert.match(s.domanda, /adulti sani.*dieta chetogenica.*dieta abituale.*peso\?/i); assert.ok(s.ipotesi);
    assert.deepEqual(s.gruppi.map((g) => g.cosa), ['Dieta chetogenica', 'Dieta abituale']);
    s = scriviPico({ ...s, domanda: 'La mia?', gruppi: s.gruppi.map((g, i) => (i ? g : { ...g, cosa: 'Mio' })) }, 'i', 'Digiuno');
    assert.equal(s.domanda, 'La mia?'); assert.equal(s.gruppi[0].cosa, 'Mio');
});

test('raccolta: una cosa da fare per volta, prima il consenso e poi il caso', () => {
    let s = { ...daProtocollo('dieta'), consenso: 'firmato' };
    assert.equal(adesso(s), null);
    s = { ...s, soggetti: ['S01', 'S02'].map((c) => ({ ...nuovoSoggetto(s, c), sesso: 'F', eta: '30' })) };
    assert.equal(adesso(s).che, 'consenso'); assert.equal(adesso(s).ids.length, 2);
    s = { ...s, soggetti: s.soggetti.map((x) => ({ ...x, consenso: '2026-12-01' })) };
    assert.equal(adesso(s).che, 'caso');
    assert.equal(adesso(randomizza(s, '2026-12-02')), null);
});

test('cercare una misura accende solo quella', () => {
    const s = accendi(daProtocollo('dieta'), ['br_ferritina']);
    assert.deepEqual(campiModulo(s, moduloDi(s, 'esami')).map((c) => c.key), ['br_ferritina']);
});

test('strati: senza la soglia nessuno si assegna e si dice che cosa manca, con la soglia si parte', () => {
    const base = { ...daProtocollo('dieta'), consenso: 'firmato' }, con = (taglio) => ({ ...base, random: { strati: [{ key: 'eta', taglio }], blocchi: [1], seme: '5' }, soggetti: ['20', '40', '30', '50'].map((eta, i) => ({ ...nuovoSoggetto(base, `S0${i + 1}`), sesso: 'F', eta, consenso: '2026-12-01' })) });
    ['', 'boh', undefined].forEach((t) => {
        const s = con(t);
        assert.deepEqual(senzaSoglia(s), ['Età']); assert.equal(pronti(s).si.length, 0); assert.equal(pronti(s).no[0][1], 'manca il cut-off di età');
        assert.equal(adesso(s).che, 'tecnica'); assert.equal(passi(s).find((x) => x.id === 'assegnazione').fatto, false); assert.equal(randomizza(s, ''), s);
    });
    const s = con('35');
    assert.deepEqual(senzaSoglia(s), []); assert.equal(adesso(s).che, 'caso'); assert.ok(passi(s).find((x) => x.id === 'assegnazione').fatto);
    assert.deepEqual(equilibrio(randomizza(s, '')).map((x) => x.strato), ['Età da 35', 'Età sotto 35']);
    assert.deepEqual(senzaSoglia({ ...base, random: { strati: [{ key: 'sesso' }] } }), []);
});

test('più soglie: classi in chiaro, in ordine, il valore esatto va nella classe sopra', () => {
    const inChiaro = (t) => classiDi(t).map((x) => x.replace(/\u00a0/g, ' '));
    assert.deepEqual(inChiaro('170'), ['< 170', '≥ 170']); assert.deepEqual(inChiaro('175;160;;160'), ['< 160', 'da 160 a < 175', '≥ 175']); assert.deepEqual(classiDi(' ; '), []);
    const s = trial({ metodo: 'stratificata', strati: [{ key: 'eta', taglio: '40;25,5' }] }, 0), di = (eta) => stratoDi(s, { eta });
    assert.deepEqual(['25', '25,5', '39', '40'].map(di), ['Età sotto 25,5', 'Età da 25,5 a meno di 40', 'Età da 25,5 a meno di 40', 'Età da 40']);
    assert.match(regole(s), /per età \(cut-off 25,5 e 40 anni\)/);
    const due = (target) => quantiStrati({ ...s, target, random: { ...s.random, strati: [{ key: 'sesso' }, { key: 'eta', taglio: '25;40' }] } });
    assert.deepEqual(due('12'), { n: 6, troppi: false }); assert.deepEqual(due('10'), { n: 6, troppi: true });
    const a = randomizza(trial({ metodo: 'stratificata', strati: [{ key: 'eta', taglio: '30;45' }] }, 30), ''); assert.equal(equilibrio(a).length, 3); assert.ok(a.soggetti.every((x) => x.gruppo));
});

test('dopo il cambio di disegno i nomi di serie seguono il disegno, quelli scritti a mano restano; un cut-off impossibile si segnala', () => {
    const s = { ...daProtocollo('dieta') }; s.soggetti = [nuovoSoggetto(s, 'S01')];
    const x = cambiaDisegno(cambiaDisegno(s, 'coorte'), 'crossover'); assert.deepEqual(x.gruppi.slice(0, 2).map((g) => g.nome), ['Sequenza AB', 'Sequenza BA']);
    const mio = cambiaDisegno({ ...s, gruppi: s.gruppi.map((g, i) => (i ? g : { ...g, nome: 'Creatina' })) }, 'crossover'); assert.deepEqual(mio.gruppi.map((g) => g.nome), ['Creatina', 'Sequenza BA']);
    const con = (key, taglio) => tagliStrani({ ...s, random: { metodo: 'stratificata', strati: [{ key, taglio }] } }).map((x) => x.label);
    assert.deepEqual([con('altezza', '170'), con('altezza', '17'), con('eta', '40'), con('eta', '400')], [[], ['Altezza'], [], ['Età']]);
    const p = accendi(s, ['pl_coscia']), plica = (taglio) => tagliStrani({ ...p, random: { metodo: 'stratificata', strati: [{ key: 'pl_coscia', taglio }] } }).map((x) => x.label); assert.deepEqual([plica('2'), plica('20')], [['Plica coscia'], []]);
});

// 11 persone, sequenze sbilanciate, periodo 2 più alto di circa 4. Valori attesi: modello lineare con soggetto, periodo e trattamento (minimi quadrati, calcolo indipendente)
const INCROCIO = [['AB', 50, 57.1], ['AB', 61.2, 68], ['AB', 47.5, 55.9], ['AB', 55, 60.2], ['AB', 58.3, 66.1], ['AB', 49.9, 55.4], ['AB', 63, 70.7], ['BA', 56, 57.4], ['BA', 48.8, 51.9], ['BA', 60.1, 60.9], ['BA', 53.7, 56.2]];
const incrocio = (x = {}) => { const s = { ...daProtocollo('integratore'), consenso: 'non_serve', primario: 'peso', washout: '7', ...x }; return { ...s, soggetti: INCROCIO.map(([q, a, b], i) => ({ ...nuovoSoggetto(s, `S${i + 1}`), gruppo: s.gruppi[q === 'AB' ? 0 : 1].id, date: { t0: '2026-10-01', t1: '2026-10-08' }, valori: { t0: { peso: String(a) }, t1: { peso: String(b) } } })) }; };
test('crossover 2×2: trattamento e periodo separati, uguali al modello lineare; il cieco non svela il periodo', () => {
    const s = incrocio(), r = risultato(s, 'peso'), t = [r.res.main, r.res.alt].find((x) => x.ci), vicino = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} invece di ${b}`);
    assert.equal(t.df, 9); vicino(t.diff, 2.48928571); vicino(t.stat.value, 6.92395494); vicino(t.p, 0.00006881); vicino((t.ci[1] - t.ci[0]) / 2 / 2.2621571628, 0.35951790);
    const pe = crossover22(datiStudio(s, 't0').pairs('peso')).periodo; vicino(pe.diff, 4.43928571); vicino(pe.p, 0.00000060);
    assert.equal(r.n, 11); assert.match(r.frase, /Effetto periodo \(periodo 2 - periodo 1\)/); assert.equal(r.titolo, 'Trattamento B - Trattamento A');
    const m = mascherato(conCieco(s)); assert.match(risultato(m, 'peso').manca, /crossover.*dopo l’apertura del cieco/); assert.equal(datiStudio(m, 't0').pairs('peso').pre.length, 0); // né stime né coppie prima dell'apertura
    // gli stessi dati salvati per trattamento, come negli studi di prima, danno lo stesso risultato
    const prima = { ...s, periodi: undefined, soggetti: s.soggetti.map((x) => (x.gruppo === s.gruppi[0].id ? x : { ...x, valori: { t0: x.valori.t1, t1: x.valori.t0 } })) }, tp = [risultato(prima, 'peso').res.main, risultato(prima, 'peso').res.alt].find((x) => x.ci); vicino(tp.diff, t.diff); vicino(tp.p, t.p);
    assert.match(risultato({ ...s, soggetti: s.soggetti.slice(0, 8) }, 'peso').avviso, /non corretta per l’effetto periodo/);
    const l = fogli(s).lungo.rows; assert.deepEqual([l[0], l[1], l[14], l[15]].map((x) => [x.periodo, x.trattamento]), [[1, 'A'], [2, 'B'], [1, 'B'], [2, 'A']]);
    assert.ok(!fogli(mascherato(conCieco(s))).lungo.columns.some((c) => c.key === 'trattamento'));
});
const conCieco = (s) => ({ ...s, cieco: 'doppio', random: { ...s.random, codici: { [s.gruppi[0].id]: 'B', [s.gruppi[1].id]: 'A' } } });
test('visite: le settimane da T0 devono crescere', () => {
    const s = daProtocollo('dieta'), con = (l) => ({ ...s, tempi: l.map((settimana, i) => ({ id: `t${i}`, nome: `V${i}`, settimana })) }), fatto = (x) => passi(x).find((p) => p.id === 'visite').fatto;
    assert.deepEqual(visiteFuoriOrdine(con(['', '2', '10', '8', '2', '1'])), [3, 4, 5]); assert.equal(fatto(con(['', '2', '10', '8'])), false);
    assert.deepEqual(visiteFuoriOrdine(con(['0', '1,5', '4', '12'])), []); assert.ok(fatto(con(['', '4', '12']))); assert.deepEqual(visiteFuoriOrdine(con(['', '0', ''])), [1]);
});
test('washout: è richiesto nel protocollo del crossover e si controlla sulle date', () => {
    const s = incrocio(), passo = (x) => passi(x).find((p) => p.id === 'visite');
    assert.equal(passo({ ...s, washout: '' }).fatto, false); assert.ok(passo(s).fatto); assert.equal(passo(s).titolo, 'Periodi e washout'); assert.match(passo(s).breve, /washout 7 giorni/);
    assert.ok(!dubbi(s, s.soggetti[0]).some((x) => /Washout/.test(x))); assert.ok(dubbi({ ...s, washoutUnita: 'settimane' }, s.soggetti[0]).some((x) => /7 giorni tra i due periodi, previsti 49/.test(x)));
});

test('grafici: tacche su valori tondi, estremi compresi', () => {
    const t = (xs, n) => { const s = scala(xs, n); return s.tacche.map((x) => x.toFixed(s.dec)); };
    assert.deepEqual(t([-7.1, 2.2]), ['-8', '-6', '-4', '-2', '0', '2', '4']); assert.deepEqual(t([0.71, 0.93]), ['0.70', '0.75', '0.80', '0.85', '0.90', '0.95']);
    for (const xs of [[2120, 2590], [5, 5], [0, 0], [-3, -1], [0.001, 0.0042], [68.8, 101.3]]) { const s = scala(xs); assert.ok(s.lo <= Math.min(...xs) && s.hi >= Math.max(...xs) && s.tacche.length >= 3 && s.tacche.length <= 9, JSON.stringify(s)); }
    // nessun punto sopra un altro o sotto il rombo della media
    const p = sciame([1, 1, 1, 1.01, 1.02, 3], (v) => v * 20, 1.7, 30, 20);
    p.forEach((a, i) => { assert.ok(Math.abs(a.dx) + Math.abs(a.v * 20 - 20) >= 4.5); p.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.dx - b.dx, (a.v - b.v) * 20) >= 3.3)); });
});

test('post hoc di Holm: come p.adjust di R; glossario: definizione estesa e fonte per ogni voce', () => {
    assert.deepEqual(holm([0.01, 0.04, 0.03].map((p) => ({ r: { p } }))).map((x) => +x.p.toFixed(4)), [0.03, 0.06, 0.06]); // p.adjust(c(.01,.04,.03), 'holm')
    for (const [k, v] of Object.entries(GLOSSARIO)) { assert.equal(v.length, 4, k); assert.ok(v[1].length > 90 && /\d{4}/.test(v[3]), k); assert.doesNotMatch(v.join(' '), /[\u2013\u2014]/, k); }
});

test('regressione: Longley (NIST StRD, collinearità alta) riprodotto; collinearità perfetta segnalata', () => {
    const y = [60323, 61122, 60171, 61187, 63221, 63639, 64989, 63761, 66019, 67857, 68169, 66513, 68655, 69564, 69331, 70551];
    const X = { deflator: [83, 88.5, 88.2, 89.5, 96.2, 98.1, 99, 100, 101.2, 104.6, 108.4, 110.8, 112.6, 114.2, 115.7, 116.9], gnp: [234289, 259426, 258054, 284599, 328975, 346999, 365385, 363112, 397469, 419180, 442769, 444546, 482704, 502601, 518173, 554894], disocc: [2356, 2325, 3682, 3351, 2099, 1932, 1870, 3578, 2904, 2822, 2936, 4681, 3813, 3931, 4806, 4007], militari: [1590, 1456, 1616, 1650, 3099, 3594, 3547, 3350, 3048, 2857, 2798, 2637, 2552, 2514, 2572, 2827], pop: [107608, 108632, 109773, 110929, 112075, 113270, 115094, 116219, 117388, 118734, 120445, 121950, 123366, 125368, 127852, 130081], anno: y.map((_, i) => 1947 + i) };
    const r = linearRegression(y, X), vicino = (a, b) => assert.ok(Math.abs(a / b - 1) < 1e-6, `${a} invece di ${b}`);
    [-3482258.63459582, 15.0618722713733, -0.0358191792925910, -2.02022980381683, -1.03322686717359, -0.0511041056535807, 1829.15146461355].forEach((v, i) => vicino(r.coefs[i].b, v));
    vicino(r.coefs[0].se, 890420.383607373); vicino(r.coefs[1].se, 84.9149257747669); vicino(r.r2, 0.995479004577296);
    assert.match(linearRegression(y, { a: X.gnp, b: X.gnp.map((v) => v * 0.9 + 12) }).error, /Collinearità perfetta/); assert.match(linearRegression(y, { a: y.map(() => 3) }).error, /costante/);
});

test('piano di analisi: il test dichiarato vale per l’outcome primario; a dati raccolti ogni modifica resta con il motivo', () => {
    const vuoto = daProtocollo('dieta'), a = cambiaPiano(vuoto, { test: 'nonparametric' });
    assert.equal(a.test, 'nonparametric'); assert.equal(a.registro.length, 0); assert.equal(testDichiarato(a), 'Test U di Mann-Whitney');
    const s = studioPiccolo(), r = (x, k = 'peso') => risultato(x, k).res.main;
    assert.match(r(s).test, /Welch/); assert.match(notaPiano(s), /^Test prespecificato/);
    const b = cambiaPiano(s, { test: 'nonparametric' }, 'Emendamento al protocollo');
    assert.match(r(b).test, /Mann-Whitney/); assert.deepEqual(risultato(b, 'cm_vita_min').res, risultato(s, 'cm_vita_min').res); // i secondari non cambiano
    assert.match(b.registro.at(-1).cosa, /da «Test t di Welch» a «Test U di Mann-Whitney».*Emendamento/); assert.equal(modifichePiano(b).length, 1); assert.match(notaPiano(b), /modificato a raccolta iniziata/);
    const c = cambiaPiano({ ...s, test: undefined }, { test: 'auto' }, 'Non definito'); assert.match(c.registro.at(-1).cosa, /dichiarato a raccolta iniziata/); assert.match(notaPiano({ ...s, test: undefined }), /non dichiarato/);
    assert.match(cambiaPiano(s, { primario: 'medas', secondari: [] }, 'Errore').registro.at(-1).cosa, /Outcome primario: da «Peso»/);
    const x = incrocio(); assert.match(r({ ...x, test: 'parametric' }).test, /Student per crossover/); assert.match(r({ ...x, test: 'nonparametric' }).test, /Koch/);
    assert.deepEqual(testPossibili(daProtocollo('abitudini')), []); assert.equal(passi(daProtocollo('abitudini')).some((p) => p.id === 'test'), false);
    const tre = { ...s, gruppi: [...s.gruppi, { id: 'g3', nome: 'Terzo', cosa: 'x' }], soggetti: s.soggetti.map((q, i) => (i % 3 ? q : { ...q, gruppo: 'g3' })) }, t = risultato(tre, 'peso'); assert.match(t.res.main.test, /ANOVA/); assert.deepEqual(t.coppie.map((k) => [k.a, k.b]), [[0, 1], [0, 2], [1, 2]]);
});

test('LOESS: uguale a lowess() di R (delta = 0), outlier compreso; con pochi dati non si disegna', () => {
    const x = [18, 21, 22, 22, 23, 25, 25, 28, 28, 30, 31, 32, 35, 37, 37, 42, 45, 50, 51, 56, 59, 59, 60, 60], y = [84.6, 82.8, 80.5, 81.8, 84.3, 78.4, 79.8, 109.8, 68.3, 70.7, 72.6, 70.1, 71.4, 73.7, 73.9, 74.3, 81.8, 91.4, 87.5, 88.2, 91.4, 85.8, 94.4, 86.3];
    const atteso = [85.16743960, 82.37107679, 81.45684023, 81.45684023, 80.55619809, 78.80748221, 78.80748221, 76.32875301, 76.32875301, 74.70500681, 74.29540875, 73.73271240, 73.36062552, 74.18381769, 74.18381769, 78.48660465, 80.72470344, 83.96198106, 84.68216108, 88.27868483, 90.37721555, 90.37721555, 91.06314337, 91.06314337], c = loess(x, y);
    x.forEach((u, i) => assert.ok(Math.abs(c(u) - atteso[i]) < 1e-7, `${c(u)} invece di ${atteso[i]}`));
    assert.equal(loess(x.slice(0, 9), y.slice(0, 9)), null); assert.equal(loess(x.map((_, i) => i % 3), y), null);
});

const persone = (base, n, f = () => ({})) => Array.from({ length: n }, (_, i) => ({ ...nuovoSoggetto(base, `P${i + 1}`), sesso: i % 3 ? 'F' : 'M', eta: String(20 + ((i * 7) % 40)), consenso: '2026-12-01', ...f(i) }));
const trial = (random, n, f) => { const base = { ...daProtocollo('dieta'), consenso: 'firmato' }; return { ...base, random: { blocchi: [1], strati: [], seme: '11', ...random }, soggetti: persone(base, n, f) }; };
const perBraccio = (s, l = s.soggetti) => s.gruppi.map((g) => l.filter((x) => x.gruppo === g.id).length);

test('tecniche: gli studi a blocchi con strati di prima sono stratificati, e senza strati si dice che cosa manca', () => {
    assert.equal(impostazioni(trial({ metodo: 'blocchi', strati: [{ key: 'sesso' }] }, 0)).metodo, 'stratificata');
    assert.deepEqual(impostazioni(trial({ metodo: 'semplice', strati: [{ key: 'sesso' }] }, 0)).strati, []);
    assert.equal(mancaTecnica(trial({ metodo: 'stratificata' }, 0)), 'il fattore di stratificazione'); assert.equal(mancaTecnica(trial({ metodo: 'minimizzazione' }, 0)), 'la covariata');
    assert.match(regole(trial({ metodo: 'stratificata', strati: [{ key: 'eta', taglio: '40' }] }, 0)), /^Randomizzazione stratificata per età \(cut-off 40 anni\), blocchi permutati da 2, rapporto di allocazione 1:1, in aperto \(open-label\)$/);
});

test('adattativa: bilancia ogni covariata più della semplice, si rifà uguale e chi arriva dopo non cambia gli altri', () => {
    const strati = [{ key: 'sesso' }, { key: 'eta', taglio: '40' }];
    const scarto = (s) => Math.max(...[(x) => x.sesso === 'M', (x) => x.sesso === 'F', (x) => Number(x.eta) >= 40, (x) => Number(x.eta) < 40].map((f) => { const [a, b] = perBraccio(s, s.soggetti.filter(f)); return Math.abs(a - b); }));
    const media = (metodo) => { let t = 0; for (let i = 0; i < 60; i++) t += scarto(randomizza(trial({ metodo, strati, seme: `s${i}` }, 40), '')); return t / 60; };
    assert.ok(media('minimizzazione') < media('semplice') / 2);
    assert.ok(scarto(randomizza(trial({ metodo: 'minimizzazione', strati, prob: 100 }, 40), '')) <= 2);
    const s = trial({ metodo: 'minimizzazione', strati }, 20), a = randomizza(s, ''), b = randomizza(s, ''), dopo = randomizza({ ...a, soggetti: [...a.soggetti, ...persone(a, 6).map((x, i) => ({ ...x, id: `z${i}`, codice: `Z${i}` }))] }, '');
    assert.deepEqual(a.soggetti.map((x) => x.gruppo), b.soggetti.map((x) => x.gruppo));
    assert.deepEqual(dopo.soggetti.slice(0, 20).map((x) => x.gruppo), a.soggetti.map((x) => x.gruppo)); assert.deepEqual(dopo.soggetti.map((x) => x.rnd.n), Array.from({ length: 26 }, (_, i) => i + 1));
});

test('cluster: tutto il gruppo ha lo stesso braccio, chi arriva dopo lo segue, chi non ha cluster aspetta', () => {
    const s = trial({ metodo: 'cluster' }, 40, (i) => ({ cluster: i === 39 ? '' : ` Scuola ${i % 8} ` })), a = randomizza(s, '');
    assert.equal(adesso(s).che, 'cluster'); assert.equal(pronti(s).no[0][1], 'senza cluster'); assert.equal(a.soggetti[39].gruppo, '');
    for (let k = 0; k < 8; k++) assert.equal(new Set(a.soggetti.filter((x, i) => i < 39 && i % 8 === k).map((x) => x.gruppo)).size, 1);
    assert.deepEqual(equilibrio(a)[0], { strato: 'Cluster', n: Object.fromEntries(a.gruppi.map((g) => [g.id, 4])) });
    const dopo = randomizza({ ...a, soggetti: a.soggetti.map((x, i) => (i === 39 ? { ...x, cluster: 'scuola 2' } : x)) }, '');
    assert.equal(dopo.soggetti[39].gruppo, a.soggetti[2].gruppo); assert.equal(fogliCaso(dopo)[1].rows[39].cluster, 'scuola 2');
});

test('cluster: numerosità con effetto del disegno e analisi sulle medie di cluster', () => {
    const c = { modello: 'gruppi', delta: 0.5, ds: 1, alfa: 0.05, potenza: 0.8, perdita: 0, bracci: 2 }, r = numerosita({ ...c, cluster: { m: 20, icc: 0.05 } });
    assert.equal(r.cluster, 8); assert.equal(r.totale, 320); assert.ok(Math.abs(r.deff - 1.95) < 1e-9);
    assert.ok(potenzaCon({ ...c, cluster: { m: 20, icc: 0.05 } }, r.base) >= 0.8); assert.ok(potenzaCon({ ...c, cluster: { m: 20, icc: 0.05 } }, r.base - 20) < 0.8);
    assert.equal(numerosita({ ...c, cluster: { m: NaN, icc: 0.05 } }), null);
    let s = randomizza(trial({ metodo: 'cluster' }, 40, (i) => ({ cluster: `R${i % 8}` })), '');
    const [t0, t1] = [s.tempi[0].id, s.tempi[s.tempi.length - 1].id];
    s = { ...s, primario: 'peso', soggetti: s.soggetti.map((x, i) => ({ ...x, valori: { [t0]: { peso: '80' }, [t1]: { peso: String(80 - (i % 8) - (x.gruppo === s.gruppi[0].id ? 3 : 0) - (i % 5) / 10) } } })) };
    const e = risultato(s, 'peso');
    assert.equal(e.n, 8); assert.match(e.frase, /Unità di analisi: cluster/); assert.equal(tabella1(datiStudio(s, t0)).conP, false);
    assert.ok(fogli(s).largo.columns.some((x) => x.key === 'cluster'));
});

// ---------------- audit esterno del 31/12/2026: una prova per ogni punto ----------------
const vicino = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} invece di ${b}`);
const doppio = (n, extra) => randomizza(daCaso(n, { cieco: 'doppio', ...extra }), '2026-01-02');
test('cieco: aprirlo per uno non rivela gli altri, né in elenco né in analisi né nei file', () => {
    const s = doppio(12), m = mascherato(s);
    assert.ok(m.soggetti.every((x) => x.assegnato && !x.vero)); assert.equal(m.muto, '');
    const a = mascherato({ ...s, soggetti: s.soggetti.map((x, i) => (i ? x : { ...x, svelato: '2026-01-03' })) });
    assert.equal(a.soggetti[0].vero, s.gruppi.find((g) => g.id === s.soggetti[0].gruppo).nome); assert.ok(a.soggetti.slice(1).every((x) => !x.vero));
    assert.ok(a.soggetti.every((x) => x.gruppo === '')); assert.match(a.muto, /emergenza/); assert.match(risultato(a, 'peso').manca, /apertura del cieco/);
    assert.ok(!fogli(a).largo.columns.some((c) => c.key === 'gruppo')); assert.doesNotMatch(JSON.stringify([fogli(a), datiStudio(a, 't0').rows]), /Braccio [AB]|Intervento|Controllo/);
    assert.equal(flusso(a).bracci.length, 1); assert.equal(flusso(a).bracci[0].assegnati, 12); assert.equal(completezza(a, a.soggetti[1]).fatti, completezza(s, s.soggetti[1]).fatti);
});
test('cieco: con un rapporto sbilanciato i conteggi per braccio non si vedono', () => {
    const base = daCaso(12), m = mascherato(doppio(12, { random: { blocchi: [1], strati: [], seme: '3', rapporto: { [base.gruppi[0].id]: 2 } } }));
    assert.match(m.muto, /numerosità diverse/); assert.deepEqual(flusso(m).bracci.map((b) => b.assegnati), [12]); assert.equal(tabella1(datiStudio(m, 't0')).colonne.length, 1);
});
test('dopo la randomizzazione: cieco e disegno fermi, bracci solo con un motivo che resta scritto', () => {
    const s = doppio(12), g = s.gruppi[0].id;
    assert.equal(cambiaCieco(s, ''), s); assert.equal(cambiaDisegno(s, 'trasversale'), s); assert.equal(cambiaBraccio(s, g, { nome: 'Altro' }), s);
    const b = cambiaBraccio(s, g, { nome: 'Dieta', cosa: 'Mediterranea' }, 'Errore di battitura');
    assert.equal(b.gruppi[0].nome, 'Dieta'); assert.match(b.registro.at(-1).cosa, /nome da «Intervento» a «Dieta», trattamento da «» a «Mediterranea»\. Motivo: Errore/);
    const p = daCaso(4); assert.equal(cambiaCieco(p, 'doppio').cieco, 'doppio'); assert.equal(cambiaBraccio(p, g, { nome: 'X' }).registro.length, 0);
});
test('chi è randomizzato non si elimina né si esclude: esce con un motivo e resta tra gli assegnati', () => {
    const s = randomizza(daCaso(12), '2026-01-02'), [x, y, z] = s.soggetti, tot = (k) => flusso(k).bracci.reduce((a, b) => a + b.assegnati, 0);
    assert.equal(eliminaSoggetto(s, x.id), s);
    const e = escludi(s, x.id, 'Non soddisfa i criteri'); assert.equal(e.soggetti[0].escluso, ''); assert.equal(e.soggetti[0].ritirato, true); assert.match(e.registro.at(-1).cosa, /^S01, drop-out: Non soddisfa/); assert.equal(tot(e), 12); assert.equal(incluso(e, e.soggetti[0]), true);
    assert.equal(annullaUscita(e, x.id).soggetti[0].ritirato, false); assert.match(annullaUscita(e, x.id).registro.at(-1).cosa, /drop-out annullato/);
    const c = registraUscita(s, y.id, 'Ritiro del consenso', true); assert.equal(incluso(c, c.soggetti[1]), false); assert.equal(tot(c), 12); assert.match(c.registro.at(-1).cosa, /esclusi dalle analisi/);
    const vecchio = { ...s, soggetti: s.soggetti.map((k) => (k.id === z.id ? { ...k, escluso: 'Rifiuto' } : k)) }; assert.equal(tot(vecchio), 12); assert.equal(flusso(vecchio).esclusi, 0); assert.equal(statoDi(vecchio, vecchio.soggetti[2]), 'ritirato'); // studi di prima
    const libero = conSoggetti({ ...s, soggetti: [...s.soggetti] }, 1); assert.match(eliminaSoggetto(libero, libero.soggetti[12].id).registro.at(-1).cosa, /^S13, eliminato/);
    const prima = daCaso(2); assert.equal(escludi(prima, prima.soggetti[0].id, 'Rifiuto').soggetti[0].escluso, 'Rifiuto'); assert.equal(eliminaSoggetto(prima, prima.soggetti[0].id).registro.length, 0);
    assert.equal(fogli(e).largo.rows[0].drop_out, 'sì');
});
test('annullare: solo prima dei dati, l’assegnazione annullata resta, e cambiando ordine o parametri il seme è nuovo', () => {
    const s = daCaso(10, { random: { strati: [], blocchi: [2] } }), a = randomizza(s, '2026-01-02'), z = annullaCaso(a, 'errore'), v = z.registro.at(-1).annullata;
    assert.deepEqual(v.elenco.map((x) => x.gruppo), a.soggetti.map((x) => x.gruppo)); assert.equal(fogliCaso(z).at(-1).name, 'Annullate'); assert.equal(fogliCaso(z).at(-1).rows.length, 10);
    assert.equal(randomizza(z, '').random.seme, a.random.seme); assert.equal(randomizza(conSoggetti({ ...z, soggetti: [...z.soggetti] }, 2), '').random.seme, a.random.seme); // le stesse persone, più due in fondo
    assert.notEqual(randomizza({ ...z, soggetti: [...z.soggetti].reverse() }, '').random.seme, a.random.seme); assert.notEqual(randomizza({ ...z, random: { ...z.random, blocchi: [1] } }, '').random.seme, a.random.seme); assert.notEqual(randomizza({ ...z, soggetti: z.soggetti.slice(1) }, '').random.seme, a.random.seme);
    const con1 = (t, valori, extra) => ({ ...a, soggetti: a.soggetti.map((x, i) => (i ? x : { ...x, valori: { [t]: valori }, ...extra })) });
    assert.equal(definitiva(con1('t0', { peso: '80' })), ''); assert.equal(definitiva(con1('t1', { altezza: '170' })), ''); assert.match(definitiva(con1('t1', { peso: '79' })), /dati/); assert.equal(annullaCaso(con1('t1', { peso: '79' }), 'x').registro.length, 1);
    assert.match(definitiva(con1('t0', {}, { svelato: '2026-01-03' })), /emergenza/);
});
test('seme: 128 bit, sequenze equilibrate; i semi a sei cifre danno le sequenze di prima', () => {
    assert.match(nuovoSeme(), /^[0-9a-f]{32}$/); assert.notEqual(nuovoSeme(), nuovoSeme());
    const s = daCaso(0), [a] = s.gruppi.map((g) => g.id), tutte = (seme, metodo, n) => sequenza({ ...s, random: { metodo, blocchi: [2], strati: [], seme } }, '', n);
    let tot = 0; for (let i = 0; i < 400; i++) tot += tutte(nuovoSeme(), 'semplice', 50).filter((x) => x === a).length;
    assert.ok(Math.abs(tot / 20000 - 0.5) < 0.02, String(tot)); // sei errori standard
    assert.equal(tutte('123456', 'semplice', 24).map((x) => (x === a ? 'A' : 'B')).join(''), 'BABBABABABBBBBBBABBAAAAB');
});
test('minimizzazione 2:1: il rapporto si conserva (Kuznetsova e Tymofyeyev 2012)', () => {
    const strati = [{ key: 'sesso' }, { key: 'eta', taglio: '40' }]; let uno = 0, tutti = 0;
    for (let i = 0; i < 80; i++) { const b = trial({ metodo: 'minimizzazione', strati, prob: 70, seme: `m${i}` }, 45); b.random.rapporto = { [b.gruppi[0].id]: 2 }; const n = perBraccio(randomizza(b, '')); uno += n[0]; tutti += 45; }
    assert.ok(Math.abs(uno / tutti - 2 / 3) < 0.012, String(uno / tutti));
});
test('importa: niente colonne sconosciute, niente dati identificativi, niente nomi al posto del codice', () => {
    ['Paziente', 'Medico', 'Tel.', 'Cell', 'Matricola', 'CAP', 'Tessera sanitaria', 'Residenza', 'Nome del padre', 'E-mail', 'N. telefono'].forEach((h) => assert.ok(identifica(h), h));
    ['Peso (kg)', 'Glicemia', 'Via di somministrazione', 'Codice', 'ID partecipante', 'Codice paziente'].forEach((h) => assert.ok(!identifica(h), h));
    MODULI.forEach((m) => m.campi(studio()).forEach((c) => [c.label, c.domanda].filter(Boolean).forEach((x) => assert.ok(!identifica(x), x)))); // nessuna misura del catalogo è scambiata per un dato personale
    const r = (v) => v.map((x) => ({ X: x })); assert.ok(identifica('X', r(['a@b.it', 'c@d.it']))); assert.ok(identifica('X', r(['RSSMRA85T10A562S']))); assert.ok(identifica('X', r(['333 1234567', '+39 3331234567']))); assert.ok(!identifica('X', r(['1850', '2100'])));
    assert.ok(!identifica('Paziente', [{ Paziente: 'S01' }, { Paziente: '2' }])); assert.ok(identifica('Paziente', [{ Paziente: 'Mario Rossi' }]));
    assert.deepEqual(['S01', '7', 'ab-012', 'CTRL3', '12-A', 'AB12.X'].map(codiceValido), Array(6).fill(true)); assert.deepEqual(['Mario Rossi', 'MARIO', 'ROSSI01', '3331234567', 'RSSMRA85T10A562S', ''].map(codiceValido), Array(6).fill(false));
    const s = studio(), f = { headers: ['Codice', 'Peso'], rows: [{ Codice: 'Mario Rossi', Peso: '80' }, { Codice: 'S01', Peso: '70' }] }, { studio: d, rapporto } = applica(s, f, { mappa: { Codice: 'codice', Peso: 'peso' }, tempo: 't0', crea: true });
    assert.equal(rapporto.codiciNo, 1); assert.deepEqual(d.soggetti.map((x) => x.codice), ['S01']); assert.doesNotMatch(JSON.stringify([d, rapporto]), /MARIO ?ROSSI/i);
});
test('derivate: ogni voce del catalogo è calcolata; indice di massa magra appendicolare da DXA', () => {
    const s = studio({ moduli: MODULI.map((m) => m.id) }), d = derivati(s, con(s, {}), 't0');
    DERIVATE.forEach(([, v]) => assert.ok(v.key in d, v.key)); derivateDi(s).forEach((v) => assert.ok(v.key in d, v.key));
    const x = studio({ moduli: ['antropometria', 'dxa'] }); if (campi(x).some((c) => c.key === 'dxa_alm')) vicino(der(x, { altezza: '170', dxa_alm: '22' }).alm_h2, 7.6124567, 1e-6); else assert.fail('dxa_alm non è nel modulo');
});
test('popolazione: i trial partono dall’intention-to-treat e a raccolta iniziata si cambia solo con un motivo', () => {
    assert.equal(studio().popolazione, 'tutti'); assert.equal(daProtocollo('abitudini').popolazione, 'pp');
    const s = studioPiccolo(), b = cambiaPiano(s, { popolazione: 'pp' }, 'Emendamento'); assert.match(b.registro.at(-1).cosa, /Popolazione di analisi: da «Intention-to-treat \(ITT\)» a «Per-protocol \(PP\)».*Emendamento/); assert.equal(modifichePiano(b).length, 1);
});
test('numerosità con rapporto sbilanciato: potenza 75,5% a 2:1 e 68% a 3:1 con 128 persone', () => {
    const c = { modello: 'gruppi', delta: 0.5, ds: 1, alfa: 0.05, potenza: 0.8, perdita: 0, bracci: 2 };
    vicino(potenzaCon(c, 64), 0.8, 0.005); vicino(potenzaCon({ ...c, rapporto: [2, 1] }, 128 / 3), 0.755, 0.005); vicino(potenzaCon({ ...c, rapporto: [3, 1] }, 32), 0.68, 0.005);
    const r = numerosita({ ...c, rapporto: [2, 1] }); assert.equal(r.totale % 3, 0); assert.ok(r.totale > 128 && r.totale < 150); assert.ok(potenzaCon({ ...c, rapporto: [2, 1] }, r.base) >= 0.8); assert.ok(potenzaCon({ ...c, rapporto: [2, 1] }, r.base - 1) < 0.8);
    assert.deepEqual(numerosita({ ...c, rapporto: [1, 1] }), numerosita(c));
});
test('test per ranghi: p esatto, Hodges-Lehmann e intervallo come in R; mediana e quartili nella frase', () => {
    const a = [1.1, 2.3, 3.2, 4.8, 5.5, 6.1, 7.9, 8.4], b = [5.2, 6.6, 7.1, 8.8, 9.3, 10.4, 11.7, 4.1], r = mannWhitney(a, b);
    assert.equal(r.stat.value, 13); vicino(r.p, 0.0498834498834, 1e-12); vicino(r.diff, -3.1); vicino(r.ci[0], -6); vicino(r.ci[1], -0.4);
    const q = mannWhitney([12.1, 15.4, 9.8, 20.3, 17.7], [8.1, 11.2, 13.9, 7.7, 10.5, 9.1, 6.4]); vicino(q.p, 0.030303030303, 1e-12); vicino(q.diff, 5.7); vicino(q.ci[0], 0.9); vicino(q.ci[1], 10);
    const w = wilcoxonSigned([80.1, 75.3, 92.4, 68.8, 71.2, 85.5, 79.9, 88.8, 95.1], [78, 75.9, 88.1, 66.1, 71.5, 80.2, 76.3, 87.9, 89.7]); vicino(w.p, 0.01953125, 1e-12); vicino(w.diff, -2.55); vicino(w.ci[0], -4.5); vicino(w.ci[1], -0.75);
    assert.match(sentence(r, { outcome: 'x' }), /mediana 5,15 \[Q1-Q3: /); assert.doesNotMatch(sentence(r), /DS =/); assert.equal(mannWhitney([1, 2], [3, 4]).ci, undefined);
    const z = sentence(tTestIndependent([5, 5, 5], [5, 5, 5]), { outcome: 'x' }); assert.match(z, /p-value non calcolabile, varianza nulla/); assert.doesNotMatch(z, /significativa/);
});
test('ANCOVA: uguale a lm(y ~ braccio + basale + sesso) di R; dichiarata diventa l’analisi dell’outcome primario', () => {
    const y1 = [81.7, 82.2, 85.5, 79.7, 75.8, 83.5, 73.3, 79.4, 82.7, 76.9, 73, 80.7, 91.2, 71, 79.9, 94.8, 70.2, 77.9, 88.4, 68.2, 71.5, 92, 67.4, 75.1, 85.6, 86.1, 68.7, 83.6, 85.3, 72.3], b0 = [85, 84, 91, 83, 82, 89, 81, 80, 87, 79, 78, 85, 100, 76, 83, 98, 74, 81, 96, 72, 79, 94, 70, 77, 92, 91, 75, 90, 89, 73];
    const b = studio({ primario: 'peso' }), s = { ...b, random: { metodo: 'stratificata', strati: [{ key: 'sesso' }], blocchi: [2], seme: '1' }, soggetti: y1.map((y, i) => ({ ...nuovoSoggetto(b, `P${i + 1}`), consenso: '2026-01-01', sesso: i % 3 ? 'F' : 'M', eta: '30', gruppo: b.gruppi[i % 2].id, rnd: { strato: '', n: i + 1, data: '' }, valori: { t0: { peso: String(b0[i]) }, t1: { peso: String(y) } } })) };
    const r = ancova(s, 'peso'); vicino(r.diff, -2.15891802602); vicino(r.stat.value, -3.39304065655); vicino(r.p, 0.00222345983869, 1e-8); vicino(r.ci[0], -3.46680673331, 1e-5); vicino(r.ci[1], -0.851029318722, 1e-5); assert.equal(r.df, 26); assert.deepEqual(r.covariate, ['valore basale', 'sesso']);
    assert.match(risultato(s, 'peso').res.main.test, /Welch|Mann/); vicino(risultato(s, 'peso').aggiustata.diff, r.diff);
    const d = risultato({ ...s, test: 'ancova' }, 'peso'); assert.equal(d.res.main.test, 'ANCOVA'); assert.match(d.frase, /ANCOVA su Peso \(kg\) a .*, aggiustata per valore basale e sesso/); assert.ok(testPossibili(s).some(([id]) => id === 'ancova')); assert.equal(ancova(incrocio(), 'peso'), null);
});
test('file: i valori piccoli non diventano zero; scollegare toglie ogni legame con l’archivio', () => {
    const b = studio(); b.variabili = [{ id: 'v', key: 'x_pcr', label: 'PCR', unit: '', type: 'num' }]; const s = { ...b, soggetti: [{ ...con(b, { x_pcr: '0,00003' }), paziente: 'paz1' }] };
    assert.equal(fogli(s).largo.rows[0].x_pcr_t0, 0.00003); assert.ok(!('paziente' in scollega(s).soggetti[0])); assert.equal(bloccata(s), false);
});

test('audit trail: in doppio cieco né pagina né file dicono i bracci, dopo l’apertura c’è tutto', async () => {
    const { fogliRegistro, htmlRegistro, vociRegistro } = await import('../logic/registro.js');
    let s = { ...daProtocollo('dieta', 'Prova'), consenso: 'non_serve' };
    s.gruppi = s.gruppi.map((g, i) => ({ ...g, nome: ['Zeta', 'Omega'][i] }));
    s = { ...cambiaCieco(s, 'doppio'), soggetti: Array.from({ length: 6 }, (_, i) => ({ ...nuovoSoggetto(s, `S0${i + 1}`), sesso: 'F', eta: '40' })) };
    s = randomizza({ ...s, random: { ...s.random, metodo: 'semplice', strati: [] } }, '2026-12-31');
    s = annota(annota(s, 'S01, assegnazione manuale a Zeta'), 'Apertura del cieco in emergenza, S02: Evento avverso serio');
    const tutto = (x) => JSON.stringify([vociRegistro(x), fogliRegistro(x)]) + htmlRegistro(x);
    assert.doesNotMatch(tutto(s), /Zeta|Omega|Braccio [AB]/); assert.ok(!tutto(s).includes(s.random.seme));
    assert.deepEqual(vociRegistro(s).map((x) => x.ambito), ['Randomizzazione', 'Randomizzazione', 'Cieco']);
    assert.match(tutto({ ...s, random: { ...s.random, aperto: '2026-12-31' } }), /manuale a Zeta/);
    assert.match(htmlRegistro(annota(s, 'x <b>y')), /x &lt;b>y/);
    assert.ok(fogliRegistro(s)[1].rows.every((r) => r.valore), 'ogni voce della testata ha un valore');
});

test('correzioni dei dati: valore precedente, nuovo e motivo; il primo inserimento non conta', async () => {
    const { annotaCorrezioni, correzioni } = await import('../logic/correzioni.js'), { fogliRegistro } = await import('../logic/registro.js');
    const s = { ...daProtocollo('dieta', 'Prova'), consenso: 'non_serve' }, [t0, t1] = s.tempi.map((t) => t.id);
    const a = { ...nuovoSoggetto(s, 'S01'), sesso: 'F', eta: '40', valori: { [t0]: { peso: '80.5' } }, diari: { [t0]: { [GIORNI[0][0]]: [{ id: 'x', name: 'Pane', weight: '80' }] } } };
    const cambia = (fn, base = a) => correzioni(s, a, base, fn(base));
    assert.deepEqual(cambia((x) => scriviValore(s, x, t0, 'peso', '78')).map((x) => [x.visita, x.prima, x.dopo]), [[s.tempi[0].nome, '80.5', '78']]);
    assert.equal(cambia((x) => scriviValore(s, x, t0, 'peso', '80,5')).length, 0, 'lo stesso numero scritto con la virgola');
    assert.equal(cambia((x) => scriviValore(s, x, t1, 'peso', '78')).length, 0, 'campo vuoto');
    const inserito = scriviValore(s, a, t1, 'peso', '7');
    assert.equal(correzioni(s, a, inserito, scriviValore(s, inserito, t1, 'peso', '78')).length, 0, 'mentre si inserisce la prima volta');
    assert.equal(cambia((x) => scriviValore(s, x, t0, 'peso', ''))[0].dopo, '', 'cancellare è una correzione');
    assert.equal(cambia((x) => ({ ...x, codice: 'S09' })).length, 1); assert.equal(cambia((x) => ({ ...x, sesso: 'M', eta: '41' })).length, 2);
    const giorno = GIORNI[0][0], pane = a.diari[t0][giorno][0], diario = (l) => (x) => ({ ...x, diari: { [t0]: { [giorno]: l } } });
    assert.equal(cambia(diario([pane, { id: 'y', name: 'Mela', weight: '150' }])).length, 0, 'aggiungere un alimento non cancella niente');
    assert.match(cambia(diario([]))[0].prima, /Pane, 80 g/);
    const dopo = annotaCorrezioni({ ...s, soggetti: [a] }, 'S01', cambia((x) => scriviValore(s, x, t0, 'peso', '78')), 'Errore di trascrizione');
    assert.match(dopo.registro[0].cosa, /^S01, Peso \(kg\), .+: da 80,5 a 78\. Motivo: Errore di trascrizione$/);
    assert.equal(fogliRegistro(dopo).find((f) => f.name === 'Correzioni dei dati').rows[0].prima, '80.5');
});
test('importazione: i valori sostituiti restano nel registro, in cieco senza dire il braccio', () => {
    let s = { ...daProtocollo('dieta', 'Prova'), consenso: 'non_serve' };
    const t = s.tempi[0].id;
    s = { ...cambiaCieco(s, 'doppio'), soggetti: ['S01', 'S02', 'S03', 'S04'].map((c) => ({ ...nuovoSoggetto(s, c), sesso: 'F', eta: '40', valori: { [t]: { peso: '80' } } })) };
    s = randomizza({ ...s, random: { ...s.random, metodo: 'semplice', strati: [] } }, '2026-12-31');
    const file = { headers: ['Codice', 'Peso', 'Vita'], rows: [{ Codice: 'S01', Peso: '75', Vita: '90' }, { Codice: 'S02', Peso: '80', Vita: '91' }] };
    const { studio: d, rapporto } = applica(s, file, { mappa: { Codice: 'codice', Peso: 'peso', Vita: 'vita' }, tempo: t, crea: false });
    assert.equal(rapporto.sostituiti, 1);
    assert.match(d.registro.at(-1).cosa, /S01, Peso \(kg\), .+: da 80 a 75\. Motivo: importazione da file/);
    assert.equal(d.registro.length, s.registro.length + 1);
});
// valori di riferimento calcolati con R 4.6.2: oneway.test, t.test, lm + anova, chisq.test, fisher.test, prop.test, power.prop.test
const TRE = [[5.1, 6.2, 7.3, 5.8, 6.6, 7.9, 6.1], [7.4, 9.9, 12.1, 6.3, 10.8, 8.2, 11.5, 9.0], [6.9, 7.1, 7.6, 6.4, 7.0, 7.3]];
const piccolo = (a, b, d = 1e-7) => assert.ok(Math.abs(a - b) < d, `${a} invece di ${b}`);
const treBracci = (test) => {
    const b = studio({ primario: 'peso', test }), base = [5, 6, 7, 6, 6, 8, 6.5, 7, 9, 11, 6, 10, 8, 11, 9, 7, 7, 8, 6.5, 7.2, 7.4];
    const s = { ...b, gruppi: [...b.gruppi, { id: 'g3', nome: 'Terzo', cosa: '' }], random: { metodo: 'stratificata', strati: [{ key: 'sesso' }], blocchi: [3], seme: '1' } };
    return { ...s, soggetti: TRE.flatMap((l, g) => l.map((y) => [g, y])).map(([g, y], i) => ({ ...nuovoSoggetto(b, `P${i + 1}`), consenso: '2026-01-01', sesso: i % 2 ? 'M' : 'F', eta: '30', gruppo: s.gruppi[g].id, rnd: { strato: '', n: i + 1, data: '' }, valori: { t0: { peso: String(base[i] * 10) }, t1: { peso: String(y * 10) } } })) };
};
const conRisposte = (bracci, opzioni = ['No', 'Sì'], extra = {}) => {
    const b = studio({ primario: 'esito', ...extra }), s = { ...b, variabili: [{ key: 'esito', label: 'Remissione', type: 'cat', options: opzioni }], gruppi: bracci.map((_, i) => b.gruppi[i] || { id: `g${i + 1}`, nome: `Braccio ${i + 1}`, cosa: '' }) };
    return { ...s, soggetti: bracci.flatMap((c, g) => c.flatMap((n, j) => Array.from({ length: n }, () => [g, opzioni[j]]))).map(([g, v], i) => ({ ...nuovoSoggetto(b, `P${i + 1}`), consenso: '2026-01-01', gruppo: s.gruppi[g].id, valori: { t0: {}, t1: { esito: v } } })) };
};
test('ANOVA di Welch e t di Student: come R; l’omoschedasticità è detta tra le assunzioni', () => {
    const g = TRE.map((values, i) => ({ name: `g${i}`, values })), w = compareGroups(g, { force: 'welch' }), s = compareGroups(g.slice(0, 2), { force: 'student' });
    assert.equal(w.main.test, 'ANOVA di Welch'); piccolo(w.main.stat.value, 6.4354941464768); piccolo(w.main.df[1], 10.4588657486935); piccolo(w.main.p, 0.0150633693735); assert.match(w.alt.test, /Kruskal/);
    assert.match(s.main.test, /t di Student/); piccolo(s.main.stat.value, -3.52973586507232); assert.equal(s.main.df, 13); piccolo(s.main.p, 0.00369718602414); piccolo(s.main.ci[0], -4.79008622628422); assert.match(s.alt.test, /Welch/); assert.match(s.checks.at(-1), /omoschedasticità (non )?rifiutata/);
    assert.match(anovaWelch([{ name: 'a', values: [1, 1, 1] }, { name: 'b', values: [1, 2, 3] }, { name: 'c', values: [2, 3, 5] }]).error, /Varianza nulla/);
});
test('tre bracci: ANCOVA con F parziale, medie aggiustate e contrasti come R; ANOVA di Welch dichiarabile', () => {
    const s = treBracci('ancova'), r = risultato(s, 'peso'), m = r.res.main;
    piccolo(m.stat.value, 3.5191010856707); assert.deepEqual(m.df, [2, 16]); piccolo(m.p, 0.0541216689455); piccolo(m.effect.value, 0.305501363301);
    [77.1260894656, 79.7743735136, 74.4870642719].forEach((x, i) => piccolo(m.aggiustate[i].media, x, 1e-6));
    const c = r.coppie.find((x) => x.a === 1 && x.b === 2); piccolo(c.r.diff, 5.287309241732, 1e-6); piccolo(c.r.p, 0.0205104554730); piccolo(c.p, 0.061531366419); piccolo(r.coppie.find((x) => x.a === 0 && x.b === 2).r.diff, 2.639025193725, 1e-6);
    assert.match(r.frase, /ANCOVA su Peso \(kg\) a .*F\(2, 16\)/); assert.deepEqual(testPossibili(s).map(([id]) => id), ['parametric', 'welch', 'nonparametric', 'ancova', 'auto']);
    assert.equal(risultato(treBracci('welch'), 'peso').res.main.test, 'ANOVA di Welch'); assert.match(risultato(treBracci('student'), 'peso').res.main.test, /ANOVA a una via|Kruskal/); // Student non vale con tre bracci: come non dichiarato
    assert.equal(testDichiarato(treBracci('student')), ''); assert.ok(testPossibili(studio()).some(([id]) => id === 'student'));
    testPossibili(s).concat(testPossibili(studio()), testPossibili(conRisposte([[8, 12], [16, 5]]))).forEach(([, , , voce]) => assert.ok(GLOSSARIO[voce], voce));
});
test('categorie: chi quadro, Fisher, rischio relativo, differenza tra rischi e odds ratio come R', () => {
    const s = conRisposte([[8, 12], [16, 5]]), r = risultato({ ...s, test: 'chi' }, 'esito'), f = risultato({ ...s, test: 'fisher' }, 'esito');
    piccolo(r.res.main.p, 0.0187153643457); piccolo(r.res.main.stat.value, 5.5279178338); piccolo(f.res.main.p, 0.0277826702146); assert.equal(r.evento, 'Sì');
    piccolo(r.misura.rr.value, 2.52); piccolo(r.misura.rr.ci[0], 1.082876288884, 1e-5); piccolo(r.misura.rr.ci[1], 5.864381799834, 1e-3); piccolo(r.gruppi[0].ic[0], 0.386581500762, 1e-8); piccolo(r.gruppi[1].ic[1], 0.450911736830, 1e-7);
    // Newcombe, metodo 10, dagli intervalli di Wilson di R
    const [p1, p2] = [12 / 20, 5 / 21]; piccolo(r.misura.rd.ci[0], p1 - p2 - Math.hypot(p1 - 0.386581500762, 0.450911736830 - p2), 1e-7); piccolo(r.misura.rd.ci[1], p1 - p2 + Math.hypot(0.781193467627 - p1, p2 - 0.106280130226), 1e-7);
    assert.match(r.frase, /12\/20 \(60,0%\).*5\/21 \(23,8%\)\. Rischio relativo 2,52 .*χ²\(1, N = 41\) = 5,53, p = 0,019/);
    const contrario = risultato({ ...s, evento: 'No' }, 'esito'); assert.equal(contrario.evento, 'No'); piccolo(contrario.misura.rd.value, -r.misura.rd.value);
    const caso = risultato({ ...s, disegno: 'gruppi' }, 'esito'); assert.match(caso.frase, /Odds ratio 4,80/); assert.doesNotMatch(caso.frase, /Rischio relativo/);
    piccolo(fisherRC([[5, 2, 1], [3, 6, 2], [1, 4, 7]]).p, 0.0583381704739); piccolo(fisherRC([[3, 1, 0, 6], [0, 4, 2, 5]]).p, 0.0849862212091);
    const grande = fisherRC([[12, 8, 14, 6], [9, 11, 10, 10], [5, 15, 8, 12]]); assert.ok(grande.simulato); piccolo(grande.p, 0.18946297589, 0.006);
    const zero = risultato(conRisposte([[9, 0], [5, 4]]), 'esito'); assert.equal(zero.misura.rr, null); assert.match(zero.res.main.test, /Fisher/); assert.ok(Number.isFinite(zero.misura.rd.ci[0]));
    assert.match(risultato(conRisposte([[9, 0], [5, 0]]), 'esito').manca, /Una sola categoria/);
});
test('categorie: tre bracci con Holm, più di due livelli, evento nel registro, disegni adatti, numerosità', () => {
    const t = risultato(conRisposte([[4, 14], [9, 9], [15, 3]]), 'esito'); assert.equal(t.coppie.length, 3); assert.ok(t.coppie.every((c) => c.p >= c.r.p)); assert.equal(t.misura, null); piccolo(t.coppie[0].r.diff, (14 / 18 - 9 / 18) * 100);
    const l = conRisposte([[5, 2, 1], [3, 6, 2], [1, 4, 7]], ['Basso', 'Medio', 'Alto']), m = risultato(l, 'esito'); assert.equal(m.evento, ''); assert.deepEqual(m.livelli, ['Basso', 'Medio', 'Alto']); piccolo(m.res.main.p, 0.0583381704739); assert.match(m.res.main.test, /Fisher/);
    const e = cambiaPiano(l, { evento: 'Alto' }, 'Prova'); assert.equal(risultato(e, 'esito').evento, 'Alto'); assert.match(modifichePiano(e)[0].cosa, /Evento.*da «tutte le categorie» a «Alto»/);
    assert.deepEqual(testPossibili(l).map(([id]) => id), ['chi', 'fisher', 'auto']); assert.match(notaPiano({ ...l, test: 'parametric' }), /non dichiarato.*Cochran/);
    const chiavi = (s) => outcomeDi(s).map((v) => v.key); assert.ok(chiavi(l).includes('esito')); assert.ok(!chiavi({ ...l, disegno: 'crossover' }).includes('esito')); assert.match(risultato({ ...l, disegno: 'crossover', periodi: undefined }, 'esito').manca, /bracci indipendenti/);
    const solo = { ...l, disegno: 'trasversale', gruppi: [], tempi: [l.tempi[1]] }, p = risultato(solo, 'esito'); assert.equal(p.modo, 'prevalenza'); assert.deepEqual(p.voci.map((x) => x.eventi), [9, 12, 10]); assert.deepEqual(testPossibili(solo), []);
    const c = { modello: 'prop', p1: 0.6, p2: 0.35, bracci: 2 }; assert.equal(numerosita(c).base, 62); assert.equal(numerosita({ ...c, p1: 0.1, p2: 0.3, potenza: 0.9 }).base, 82); piccolo(potenzaCon(c, 61.4417842564), 0.8, 1e-4);
    const r21 = numerosita({ ...c, rapporto: [2, 1] }); assert.ok(r21.totale > 124 && r21.totale % 3 === 0); assert.deepEqual(modelliDi(l).map((x) => x.id), ['prop', 'prev']); assert.ok(!modelliDi(studio({ primario: 'peso' })).some((x) => x.id === 'prop'));
    assert.match(risultato(mascherato(conCieco({ ...conRisposte([[8, 12], [16, 5]]), random: {} })), 'esito').frase || 'chiuso', /Braccio [AB]|chiuso/);
});
// modello misto: riferimenti da R 4.6.2, nlme::gls per le stime e Kenward-Roger scritto per esteso con le matrici intere; con dati completi aov e T² di Hotelling
const BASE = [72.3, 77.7, 82.1, 70.8, 81.6, 80.2, 80.7, 88.9, 70.2, 90.1, 74, 71, 74.3, 82, 81.2, 77.5, 72.4, 74.8, 89.8, 81.6, 75.4, 72.5, 78.4, 66.7];
const DOPO = [71.7, 68.6, 67.9, 72.4, 73.6, 71.3, 77.3, 75.9, 78.1, 67.9, 65.1, null, 75.5, 76.3, 74.3, 74.9, 75.4, 76.2, 75.7, null, null, 88.9, 87.7, 89.5, 70.5, 68.9, 68.3, 84.4, 87.3, 85.1, 72.8, 75, null, 65.3, 66.5, 66.7, 69.3, 68.1, 69.1, 76.2, 77.2, 78.4, 76.4, null, 79.9, 74, 72.2, 71.7, 68.4, 67.2, 67.3, 70.2, 69.7, null, 87.9, 84.3, 85.7, 78.8, 76.8, 79.6, 72, 71.1, 71.1, 69.2, 70.7, 69.9, 77, 77.9, 75.2, 64, 63.4, 62.1]; // tre visite per 24 persone, con mancanti
const PIENI = [71.7, 68.6, 67.9, 72.4, 73.6, 71.3, 77.3, 75.9, 78.1, 67.9, 65.1, 64.1, 75.5, 76.3, 74.3, 74.9, 75.4, 76.2, 75.7, 72.8, 70.1, 88.9, 87.7, 89.5, 70.5, 68.9, 68.3, 84.4, 87.3, 85.1, 72.8, 75, 73.1, 65.3, 66.5, 66.7, 69.3, 68.1, 69.1, 76.2, 77.2, 78.4, 76.4, 79.5, 79.9, 74, 72.2, 71.7, 68.4, 67.2, 67.3, 70.2, 69.7, 72.2, 87.9, 84.3, 85.7, 78.8, 76.8, 79.6, 72, 71.1, 71.1, 69.2, 70.7, 69.9, 77, 77.9, 75.2, 64, 63.4, 62.1];
const conVisite = (bracci, y = DOPO, extra = {}) => {
    const b = studio({ primario: 'peso', test: 'mmrm', ...(bracci ? {} : { disegno: 'coorte' }), ...extra }), tempi = [0, 1, 2, 3].map((i) => ({ id: `t${i}`, nome: `V${i}`, settimana: String(i * 4) }));
    const s = { ...b, tempi, gruppi: bracci ? Array.from({ length: bracci }, (_, i) => b.gruppi[i] || { id: 'g3', nome: 'Terzo', cosa: '' }) : [], random: {} };
    return { ...s, soggetti: BASE.map((x, i) => ({ ...nuovoSoggetto(b, `P${i + 1}`), consenso: '2026-01-01', gruppo: bracci ? s.gruppi[i % bracci].id : '', valori: { t0: { peso: String(x) }, ...Object.fromEntries([0, 1, 2].map((v) => [`t${v + 1}`, y[i * 3 + v] === null ? {} : { peso: String(y[i * 3 + v]) }])) } })) };
};
test('modello misto con tre bracci e dati mancanti: stime, Kenward-Roger e F come R', () => {
    const s = conVisite(3), r = risultato(s, 'peso'), m = r.misto, c = r.coppie.find((x) => x.a === 0 && x.b === 2).r;
    assert.equal(r.res.main.test, MMRM); assert.equal(m.main.n, 24); assert.equal(m.main.osservazioni, 66); assert.match(m.checks.join(), /non strutturata.*Dati mancanti: 6 rilevazioni su 72/);
    piccolo(c.diff, -1.41227071271, 1e-6); piccolo(c.es, 1.03168741275, 1e-6); piccolo(c.df, 18.6349658633, 1e-5); piccolo(c.p, 0.18730822391, 1e-7);
    piccolo(m.main.stat.value, 1.05348153017, 1e-6); piccolo(m.main.df[1], 18.393383104, 1e-5); piccolo(m.main.p, 0.36884144051, 1e-7); assert.equal(m.globale.df[0], 4); assert.equal(m.perVisita.length, 3);
    const media = BASE.reduce((a, b) => a + b, 0) / 24, sog = BASE.map((b, i) => { const t = [0, 1, 2].filter((v) => DOPO[i * 3 + v] !== null); return { t, y: t.map((v) => DOPO[i * 3 + v]), X: t.map((v) => [...Array.from({ length: 9 }, (_, k) => (Math.floor(k / 3) === i % 3 && k % 3 === v ? 1 : 0)), ...[0, 1, 2].map((u) => (u === v ? b - media : 0))]) }; });
    const cs = stimaMisto(sog, 3, 'CS').contrasto([0, 0, 1, 0, 0, 0, 0, 0, -1, 0, 0, 0]); piccolo(cs.diff, -1.42595203703, 1e-6); piccolo(cs.es, 1.08015555886, 1e-6); piccolo(cs.df, 37.86861000585, 1e-4);
    assert.match(r.frase, /MMRM\) su Peso \(kg\) a V3, aggiustato per valore basale/); assert.equal(risultato({ ...s, test: 'parametric' }, 'peso').dichiarato, false);
});
test('modello misto con dati completi: ANOVA per misure ripetute e T² di Hotelling esatte; due bracci completi come ANCOVA all’ultima visita', () => {
    const sog = BASE.map((_, i) => ({ t: [0, 1, 2], y: PIENI.slice(i * 3, i * 3 + 3), X: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] })), L = [[-1, 1, 0], [-1, 0, 1]];
    const un = stimaMisto(sog, 3, 'UN').prova(L), cs = stimaMisto(sog, 3, 'CS').prova(L); piccolo(un.F, 0.8384340941); piccolo(un.df[1], 22); piccolo(un.p, 0.44574108796); piccolo(cs.F, 1.13355, 1e-5); piccolo(cs.df[1], 46); piccolo(cs.p, 0.33071, 1e-5);
    const s = conVisite(2, PIENI), r = risultato(s, 'peso').res.main, a = ancova(s, 'peso'); piccolo(r.diff, a.diff, 1e-6); piccolo(r.p, a.p, 1e-6); piccolo(r.df, a.df, 1e-5); piccolo(r.ci[0], a.ci[0], 1e-5);
    const u = risultato(conVisite(0, PIENI), 'peso'); assert.equal(u.modo, 'appaiato'); assert.equal(u.misto.perVisita.length, 3); const t = risultato(conVisite(0, PIENI, { test: 'parametric' }), 'peso').res.main; piccolo(u.res.main.diff, t.diff, 1e-6); piccolo(u.res.main.p, t.p, 1e-6); // stessa cosa del t appaiato, con dati completi
});
test('modello misto: solo dove è adatto, ripiego sulla simmetria composta, errori detti a parole, cieco', () => {
    const ha = (s) => testPossibili(s).some(([id]) => id === 'mmrm'); assert.ok(ha(conVisite(2))); assert.ok(ha(conVisite(0))); assert.ok(!ha(studio({ primario: 'peso' }))); assert.ok(!conMisto({ ...conVisite(2), disegno: 'crossover' }));
    const pochi = conVisite(2, PIENI), r = risultato({ ...pochi, soggetti: pochi.soggetti.slice(0, 5) }, 'peso'); assert.match(r.misto.checks.join(), /simmetria composta, perché/);
    const senza = conVisite(2, PIENI.map((x, i) => (i % 3 === 2 ? null : x))); assert.match(risultato(senza, 'peso').manca, /Modello misto: servono almeno due rilevazioni per braccio all’ultima visita/);
    assert.ok(GLOSSARIO.mmrm && GLOSSARIO.cohen && GLOSSARIO.rho); assert.match(risultato(mascherato(conCieco(conVisite(2))), 'peso').manca || 'x', /cieco|x/);
});
test('numerosità automatica: segue il protocollo, provvisoria senza dati, uguale a power.anova.test con più bracci', () => {
    const c = { modello: 'gruppi', delta: 0.5, ds: 1 }; assert.equal(numerosita({ ...c, bracci: 3 }).base, 79); assert.equal(numerosita({ ...c, delta: 0.8, bracci: 4, potenza: 0.9 }).base, 46); piccolo(potenzaCon({ ...c, delta: 0.8, bracci: 3 }, 30), 0.783706, 1e-6);
    piccolo(potenzaCon({ modello: 'prop', p1: 0.6, p2: 0.35, bracci: 3 }, 76), 0.7951132, 1e-6); assert.equal(numerosita({ modello: 'prop', p1: 0.6, p2: 0.35, bracci: 3 }).base, 77);
    const s = studio({ primario: 'peso', test: 'parametric' }), con = (x, d = s) => ({ ...d, campione: { ...d.campione, ...x } }), tot = (x) => calcolo(x).r?.totale; assert.equal(tot(s), undefined); assert.equal(calcolo(s).provvisoria.base, 64); assert.equal(calcolo(con({ effetto: '0.5' })).r.base, 64); assert.equal(calcolo(con({ delta: '2', ds: '4' })).r.base, 64);
    const m = { ...con({ effetto: '0.5' }), target: String(tot(con({ effetto: '0.5' }))) }, anc = seguiProtocollo(m, { ...m, test: 'ancova' }); assert.equal(calcolo(anc).r.base, 49); assert.equal(anc.target, String(tot(anc))); assert.ok(Number(anc.target) < Number(m.target));
    assert.ok(calcolo({ ...m, test: 'nonparametric' }).r.base > 64); const tre = seguiProtocollo(m, { ...m, gruppi: [...m.gruppi, { id: 'g3', nome: 'C' }] }); assert.equal(Number(tre.target) % 3, 0); assert.ok(Number(tre.target) > Number(m.target));
    assert.equal(seguiProtocollo({ ...m, target: '50' }, { ...m, target: '50', test: 'ancova' }).target, '50'); // scritto a mano: resta
    const avviato = conSoggetti({ ...m, soggetti: [] }, 1); avviato.soggetti[0].valori = { t0: { peso: '70' } }; assert.equal(seguiProtocollo(avviato, { ...avviato, test: 'ancova' }).target, m.target); // raccolta iniziata: fermo
    const d = con({ delta: '2', ds: '4' }), dt = { ...d, target: String(tot(d)) }, altro = seguiProtocollo(dt, { ...dt, primario: 'cm_vita_min' }); assert.equal(altro.campione.delta, ''); assert.equal(altro.target, '');
});
test('aperto il doppio cieco l’arruolamento è chiuso: nessun nuovo partecipante, nessuna randomizzazione, i dati degli altri si completano', () => {
    const s = conCieco(randomizza(conSoggetti(studio({ random: { blocchi: [1], strati: [], seme: '11' }, target: '40' }), 6), '2026-02-01')), oggi = '2026-03-01', altri = conSoggetti({ ...s, soggetti: [...s.soggetti] }, 2), aperto = { ...altri, random: { ...altri.random, aperto: oggi } };
    assert.equal(arruolamentoChiuso(altri), false); assert.equal(pronti(altri).si.length, 2); assert.equal(arruolamentoChiuso(aperto), true); assert.equal(arruolamentoChiuso({ ...aperto, cieco: 'singolo' }), false);
    assert.equal(pronti(aperto).si.length, 0); assert.equal(randomizza(aperto, oggi), aperto); assert.equal(arruola(aperto, [{ id: 'p', sesso: 'M', visite: [] }]).soggetti.length, 8); assert.equal(percorso(aperto).n, 6); assert.notEqual(adesso(aperto)?.che, 'caso');
    const c = s.soggetti[0].codice, { studio: dopo, rapporto } = applica(aperto, { headers: ['Codice', 'Peso'], rows: [{ Codice: c, Peso: '71' }, { Codice: 'ZZ99', Peso: '80' }] }, { mappa: { Codice: 'codice', Peso: 'peso' }, tempo: s.tempi[0].id, crea: true });
    assert.equal(dopo.soggetti.length, 8); assert.deepEqual(rapporto.sconosciuti, ['ZZ99']); assert.equal(dopo.soggetti[0].valori[s.tempi[0].id].peso, '71');
});
const inParole = (l) => l.map((x) => (x.tipo === 'tabella' ? [x.titolo, x.testa.join('\t'), ...x.righe.map((r) => r.join('\t')), x.nota].join('\n') : x.tipo === 'figura' ? x.nome : x.voci ? x.voci.join('\n') : x.testo)).join('\n'), sezioni = (l) => l.filter((x) => x.tipo === 'titolo').map((x) => x.testo);
test('documento: metodi, risultati con figure e tabelle numerate, bibliografia, citazione; senza dati è vuoto', () => {
    const s = randomizza(conSoggetti(studio({ primario: 'peso', secondari: ['cm_vita_min'], test: 'parametric' }), 8), '2026-02-01'); s.soggetti.forEach((x, i) => { x.sesso = i % 2 ? 'M' : 'F'; x.eta = String(30 + i); s.tempi.forEach((t, j) => { x.valori[t.id] = { peso: String(70 + i - j * (i % 3)), cm_vita_min: String(80 + i + j * (i % 4)) }; }); });
    const l = documento(s), testo = inParole(l); assert.deepEqual(l.filter((x) => x.tipo === 'capitolo').map((x) => x.testo), ['Materiali e metodi', 'Risultati', 'Bibliografia', 'Citazione del software']);
    ['Disegno dello studio', 'Randomizzazione e mascheramento', 'Analisi statistica', 'Flusso dei partecipanti', 'Outcome primario', 'Outcome secondari', 'Statistiche descrittive', 'Correlazioni e regressioni'].forEach((x) => assert.ok(sezioni(l).includes(x), x));
    ['figura', 'tabella'].forEach((che) => { const n = l.filter((x) => x.tipo === che).map((x) => x.n); assert.ok(n.length > 7); assert.deepEqual(n, n.map((_, i) => i + 1)); });
    ['flusso', 'outcome', 'box', 'barre', 'andamento', 'prepost', 'istogramma', 'punti'].forEach((che) => assert.ok(l.some((x) => x.che === che), che));
    assert.ok(!/undefined|NaN|null|—|–|\[@/.test(testo)); assert.match(testo, /software URBIOS \(Falcioni et al\., 2027\) \[\d+\]/); assert.ok(l.filter((x) => x.tipo === 'tabella').every((x) => /Tabella creata con URBIOS \(Falcioni et al\., 2027\)\.$/.test(x.nota) && x.righe.every((r) => r.length === x.testa.length)));
    const fonti = l.find((x) => x.tipo === 'elenco').voci, citati = [...testo.matchAll(/\[(\d[\d, -]*)\](?=[\s.,;:])/g)].flatMap((m) => m[1].split(/[, -]+/).map(Number)); assert.ok(fonti.every((x) => x && !/undefined/.test(x)) && fonti.some((x) => /URBIOS/.test(x))); assert.ok(citati.length && Math.max(...citati) <= fonti.length);
    assert.match(testo, /Welch/);
    assert.deepEqual(documento(studio({ primario: 'peso' })), []);
});
test('documento: i test dichiarati e le modifiche al piano si leggono nei metodi', () => {
    const fai = (x) => { const s = randomizza(conSoggetti(studio({ primario: 'peso', ...x }), 8), '2026-02-01'); s.soggetti.forEach((y, i) => s.tempi.forEach((t, j) => { y.valori[t.id] = { peso: String(70 + i - j * (i % 3)) }; })); return documento(s).filter((y) => y.tipo === 'testo' && y.sezione === 'Analisi statistica').map((y) => y.testo).join('\n'); };
    assert.match(fai({ test: 'parametric' }), /Welch/); assert.match(fai({ test: 'parametric' }), /Shapiro-Wilk/);
    const tre = [...studio({}).tempi, { id: 't9', nome: 'Follow-up', settimana: '24' }]; assert.match(fai({ tempi: tre, test: 'misto' }), /Kenward-Roger|Welch/);
});
test('documento: in doppio cieco i risultati non nominano i bracci veri', () => {
    const s = conCieco(randomizza(conSoggetti(studio({ primario: 'peso' }), 8), '2026-02-01')); s.soggetti.forEach((x, i) => s.tempi.forEach((t, j) => { x.valori[t.id] = { peso: String(70 + i * j) }; }));
    const solo = (l) => l.filter((x) => x.parte === 'Risultati'), tutto = (l) => inParole(l) + JSON.stringify(l.map((x) => x.dati || ''));
    assert.ok(!/Intervento|Controllo/.test(tutto(solo(documento(mascherato(s), s))))); assert.match(tutto(solo(documento(s))), /Intervento/);
});
test('Word: titoli, figura e tabella numerate, testo con caratteri speciali', () => {
    const b = buildDocx({ titolo: 'A & <B>', piede: 'Con URBIOS', testata: { logo: { bytes: new Uint8Array([3]), w: 10, h: 10 }, nome: 'URBIOS', destra: 'A & B' }, blocchi: [{ tipo: 'capitolo', testo: 'Risultati' }, { tipo: 'tabella', titolo: 'T', testa: ['x', 'y'], righe: [['1', '< 0,001']], nota: '' }, { tipo: 'figura', png: { bytes: new Uint8Array([1, 2]), w: 100, h: 50 }, mm: 100, didascalia: 'Prova.' }] }), t = new TextDecoder().decode(b instanceof Uint8Array ? b : new Uint8Array(b));
    assert.match(t, /A &amp; &lt;B&gt;/); assert.match(t, /&lt; 0,001/); assert.match(t, /SEQ Figura/); assert.match(t, /SEQ Tabella/); assert.match(t, /cx="3600000" cy="1800000"/); assert.match(t, /media\/figura1\.png/); assert.match(t, /<w:hdr[^]*rIdLogo[^]*A &amp; B[^]*<\/w:hdr>/); assert.match(t, /<w:ftr[^]*Con URBIOS[^]*NUMPAGES[^]*<\/w:ftr>/); assert.match(t, /headerReference/);
});
test('PDF: testo vero, lettere fuori dal carattere base, riferimenti dei blocchi esatti', () => {
    assert.deepEqual(spezza('ρ = 1').map((x) => x.simbolo), [true, false]); assert.equal(spezza('VO₂ č’').map((x) => String.fromCharCode(...x.codici)).join(''), 'VO2 c\u0092');
    const b = buildPdf({ titolo: 'Però', pagine: [{ testi: [{ x: 10, y: 20, corpo: 12, nero: true, testo: 'Età', spazio: true }], linee: [{ x: 1, y: 2, w: 3, h: 1 }], figure: [{ i: 0, x: 0, y: 0, w: 10, h: 10 }] }, { testi: [], linee: [], figure: [] }], immagini: [{ w: 1, h: 1, dati: new Uint8Array([1, 200, 3]) }] }), t = String.fromCharCode(...b);
    assert.match(t, /^%PDF-1\.4/); assert.match(t, /<4574e020>/); assert.match(t, /\/Count 2/); assert.equal(Number(t.match(/startxref\n(\d+)/)[1]), t.indexOf('xref\n0'));
    [...t.slice(t.indexOf('xref\n0')).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => assert.ok(t.startsWith(`${i + 1} 0 obj`, Number(m[1]))));
    [...t.matchAll(/\/Length (\d+)>>stream\n/g)].forEach((m) => assert.ok(t.startsWith('\nendstream', m.index + m[0].length + Number(m[1]))));
});
test('figura della potenza: le aree delle curve sono α e potenza del calcolo, anche con tre bracci', () => {
    const area = (p, j, da) => p.slice(1).reduce((a, x, i) => (p[i][0] >= da ? a + ((x[0] - p[i][0]) * (x[j] + p[i][j])) / 2 : a), 0);
    for (const dati of [{ modello: 'gruppi', delta: 4, ds: 8, alfa: 0.05 }, { modello: 'gruppi', delta: 4, ds: 8, alfa: 0.05, cluster: { m: 10, icc: 0.05 } }, { modello: 'prop', p1: 0.5, p2: 0.3, alfa: 0.05 }, { modello: 'appaiato', delta: 2, ds: 5, alfa: 0.01 }, { modello: 'corr', r: 0.4, alfa: 0.05 }, { modello: 'gruppi', delta: 5, ds: 8, alfa: 0.05, bracci: 3 }, { modello: 'prop', p1: 0.5, p2: 0.25, alfa: 0.05, bracci: 3 }]) {
        const d = distribuzioni(dati, 60, 6000);
        assert.ok(Math.abs(d.potenza - potenzaCon(dati, 60)) < 1e-12); assert.ok(Math.abs(area(d.punti, 2, d.critico) - d.potenza) < 0.006, `${JSON.stringify(dati)} ${area(d.punti, 2, d.critico)} ${d.potenza}`);
        assert.ok(Math.abs(area(d.punti, 1, d.critico) - dati.alfa / d.code) < 0.003, `${JSON.stringify(dati)} α ${area(d.punti, 1, d.critico)}`);
    }
    assert.equal(distribuzioni({ modello: 'prev' }, 100), null);
});
test('sequenza di assegnazione: mai in cieco né ad arruolamento aperto; poi blocchi interi, equilibrati e uguali alle assegnazioni', () => {
    const s = studioEsempio(), f = sequenzaAssegnata(s), dentro = s.soggetti.filter((x) => x.rnd && x.gruppo);
    assert.ok(f && f.aBlocchi); assert.equal(f.strati.flatMap((x) => x.blocchi.flat()).filter((x) => x >= 0).length, dentro.length);
    for (const st of f.strati) for (const b of st.blocchi) if (!b.includes(-1)) assert.equal(b.filter((x) => x === 0).length, b.length / 2);
    for (const x of dentro) assert.equal(f.strati.find((y) => y.nome === (x.rnd.strato || '')).blocchi.flat()[x.rnd.n - 1], s.gruppi.findIndex((g) => g.id === x.gruppo));
    const doppio = { ...s, cieco: 'doppio', random: { ...s.random, aperto: undefined } }; assert.equal(sequenzaAssegnata(doppio), null); assert.match(sequenzaChiusa(doppio), /cieco/); assert.ok(!documento(mascherato(doppio), doppio).some((b) => b.che === 'sequenza'));
    const ultima = s.tempi.at(-1).id, aperto = { ...s, target: String(dentro.length + 50) }, inCorso = { ...s, target: '', soggetti: s.soggetti.map((x) => ({ ...x, valori: { ...x.valori, [ultima]: {} } })) };
    for (const x of [aperto, inCorso]) { assert.equal(sequenzaAssegnata(x), null); assert.match(sequenzaChiusa(x), /concealment/); }
    const e = sequenzaEsempio(doppio); assert.ok(e.esempio); const vera = f.strati.map((x) => x.blocchi.flat().slice(0, 16).join('')); e.strati.forEach((x, i) => assert.notEqual(x.blocchi.flat().slice(0, 16).join(''), vera[i]));
    assert.equal(sequenzaEsempio({ ...s, random: { ...s.random, metodo: 'minimizzazione' } }), null);
});

test('le modifiche a un passo già impostato si dicono prima di salvarle e non cancellano il resto', () => {
    const prima = studioEsempio(), dopo = seguiProtocollo(prima, { ...prima, campione: { ...prima.campione, alfa: '1' } });
    assert.deepEqual(cosaCambia(prima, dopo, 'campione')[0], ['Errore di I tipo (α)', '5%', '1%']);
    assert.equal(cambiata(prima, { ...prima, campione: { ...prima.campione } }), false);
    const riga = { quando: 'x', cosa: 'da un altro dispositivo' }, ora = { ...prima, titolo: 'Titolo nuovo', registro: [...(prima.registro || []), riga] };
    const n = unisci(ora, prima, { ...dopo, registro: [...(prima.registro || []), { quando: 'y', cosa: 'piano' }] });
    assert.equal(n.titolo, 'Titolo nuovo'); assert.equal(n.campione.alfa, '1');
    assert.deepEqual(n.registro.slice(-2).map((x) => x.cosa), ['da un altro dispositivo', 'piano']);
});

test('percorsi: una linea per arruolato, gli stessi drop-out del diagramma, e l’ordine solo a sequenza visibile', () => {
    const s = studioEsempio(), p = percorsi(s), f = flusso(s);
    assert.deepEqual(p.bracci.map((_, k) => p.linee.filter((l) => l.k === k).length), f.bracci.map((b) => b.assegnati));
    assert.deepEqual(p.bracci.map((_, k) => p.linee.filter((l) => l.k === k && l.esito === 'uscito').length), f.bracci.map((b) => b.persi));
    const aperto = percorsi({ ...s, target: '9999' });
    assert.equal(aperto.ordine, false); assert.deepEqual(aperto.linee.map((l) => l.k), [...aperto.linee.map((l) => l.k)].sort());
    assert.equal(percorsi({ ...s, tempi: s.tempi.slice(0, 1) }), null);
});
test('dati anonimi solo senza elenco codici-nomi e senza collegamenti all’archivio; seme citato nei metodi; numerosità per correlazione', () => {
    const s = studioPiccolo(), testo = (x) => JSON.stringify(metodi(x)), via = { ...s, consenso: 'non_serve', controlli: {} };
    assert.match(testo(s), /forma pseudonimizzata/); assert.match(testo(via), /registrati in forma anonima.*raccolta è avvenuta in forma anonima/);
    for (const x of [{ ...via, controlli: { chiave: true } }, { ...via, soggetti: via.soggetti.map((p, i) => (i ? p : { ...p, paziente: 'p1' })) }]) { assert.match(testo(x), /forma pseudonimizzata/); assert.match(testo(x), /consenso informato non è stato richiesto/); assert.doesNotMatch(testo(x), /anonima/); }
    assert.match(testo({ ...s, random: { metodo: 'blocchi', seme: 'abc', posti: {} } }), /seme del generatore/);
    assert.equal(numerosita({ modello: 'corr', r: 0.3, alfa: 0.05, potenza: 0.8, perdita: 0 }).base, 85); // Hulley, Designing Clinical Research, tabella 6C
});
