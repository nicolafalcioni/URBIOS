// Il percorso di uno studio: Protocollo (una domanda per schermata), Raccolta, Analisi. Dice che cosa è fatto e che cosa viene dopo.
import { campi, codiciDoppi, conCluster, dubbi, inPeriodi, incluso, moduliDi, nomeCluster, outcomeDi, pienoVisita, statoDi, uscito, variabile, visiteFuoriOrdine } from './studio.js';
import { CONTROLLI, disegnoDi } from './catalogo.js';
import { arruolamentoChiuso, clusterDi, conCaso, mancaTecnica, pronti, TECNICHE, impostazioni } from './caso.js';
import { risultato } from './dati.js';
import { testDichiarato, testPossibili } from './piano.js';

const pieno = (x) => String(x ?? '').trim() !== '';
const righe = (t) => String(t || '').split('\n').filter((x) => x.trim()).length;
const CIECO = { '': 'In aperto (open-label)', singolo: 'Singolo cieco', doppio: 'Doppio cieco' };

// titolo = la domanda della schermata · breve = come si legge nel riepilogo · se = quando serve
const PASSI = [
    { id: 'quesito', nome: 'Quesito', titolo: (s) => `Quesito di ricerca (${disegnoDi(s).tipo === 'Osservazionale' ? 'PECO' : 'PICO'})`, info: 'pico', fatto: (s) => pieno(s.domanda) || (pieno(s.pico?.p) && pieno(s.pico?.o)), breve: (s) => s.domanda?.trim() || s.pico?.p || '' },
    { id: 'disegno', nome: 'Disegno', titolo: 'Disegno dello studio', fatto: () => true, breve: (s) => disegnoDi(s).label },
    { id: 'bracci', nome: 'Bracci', titolo: (s) => (disegnoDi(s).id === 'crossover' ? 'Sequenze di trattamento' : disegnoDi(s).caso ? 'Bracci di trattamento' : 'Gruppi a confronto'), se: (s) => s.gruppi.length > 0, fatto: (s) => s.gruppi.every((g) => pieno(g.nome) && (!disegnoDi(s).caso || pieno(g.cosa))), breve: (s) => s.gruppi.map((g) => g.nome).join(', ') },
    { id: 'assegnazione', nome: 'Assegnazione', titolo: 'Tecniche di assegnazione', info: 'concealment', se: conCaso, fatto: (s) => !mancaTecnica(s), breve: (s) => { const t = TECNICHE.find(([id]) => id === impostazioni(s).metodo)[1]; return mancaTecnica(s) ? `${t}, manca ${mancaTecnica(s)}` : t; } },
    { id: 'cieco', nome: 'Cieco', titolo: 'Mascheramento (blinding)', info: 'blinding', se: conCaso, fatto: () => true, breve: (s) => CIECO[s.cieco || ''] },
    { id: 'visite', nome: (s) => (inPeriodi(s) ? 'Periodi' : 'Visite'), titolo: (s) => (inPeriodi(s) ? 'Periodi e washout' : 'Visite e follow-up'), fatto: (s) => (inPeriodi(s) ? pieno(s.washout) : s.tempi.slice(1).every((t) => pieno(t.settimana)) && !visiteFuoriOrdine(s).length), breve: (s) => (inPeriodi(s) ? `${s.tempi.map((t) => t.nome).join(', ')}, washout ${pieno(s.washout) ? `${s.washout} ${s.washoutUnita || 'giorni'}` : 'da definire'}` : s.tempi.map((t, i) => (i && pieno(t.settimana) ? `${t.nome} (sett. ${t.settimana})` : t.nome)).join(', ')) },
    { id: 'misure', nome: 'Misure', titolo: 'Misure raccolte', fatto: (s) => campi(s).length > 0 || s.moduli.includes('diario'), breve: (s) => moduliDi(s).map((m) => m.label).join(', ') },
    { id: 'outcome', nome: 'Outcome primario', titolo: 'Outcome primario', info: 'primario', fatto: (s) => outcomeDi(s).some((v) => v.key === s.primario), breve: (s) => variabile(s, s.primario)?.label || '' },
    { id: 'test', nome: 'Analisi statistica', titolo: 'Test per l’outcome primario', info: 'sap', se: (s) => testPossibili(s).length > 0, fatto: (s) => !!testDichiarato(s), breve: testDichiarato },
    { id: 'campione', nome: 'Numerosità', titolo: 'Numerosità campionaria', info: 'numerosita', fatto: (s) => Number(s.target) > 0, breve: (s) => (Number(s.target) > 0 ? `${s.target} partecipanti` : '') },
    { id: 'criteri', nome: 'Criteri', titolo: 'Criteri di eleggibilità', info: 'eleggibilita', fatto: (s) => pieno(s.criteri?.inclusione), breve: (s) => (righe(s.criteri?.inclusione) + righe(s.criteri?.esclusione) ? `${righe(s.criteri?.inclusione)} di inclusione, ${righe(s.criteri?.esclusione)} di esclusione` : '') },
    { id: 'etica', nome: 'Etica', titolo: 'Etica e consenso informato', fatto: (s) => CONTROLLI.every(([id]) => s.controlli?.[id]), breve: (s) => { const n = CONTROLLI.filter(([id]) => s.controlli?.[id]).length; return n ? `${n} di ${CONTROLLI.length}` : ''; } },
];
export const passi = (studio) => PASSI.filter((p) => !p.se || p.se(studio)).map((p) => ({ id: p.id, nome: typeof p.nome === 'function' ? p.nome(studio) : p.nome, info: p.info, titolo: typeof p.titolo === 'function' ? p.titolo(studio) : p.titolo, fatto: !!p.fatto(studio), breve: p.breve(studio) }));

export const FASI = [['protocollo', 'Protocollo', 'ph-compass-tool'], ['raccolta', 'Raccolta', 'ph-users-three'], ['analisi', 'Analisi', 'ph-chart-bar']];
// chi è in studio; ad arruolamento chiuso chi non è stato randomizzato resta fuori, e il numero previsto non si aspetta più
const inStudio = (studio) => studio.soggetti.filter((s) => !s.escluso && !s.ritirato && (s.gruppo || !arruolamentoChiuso(studio)));
export const percorso = (studio) => {
    const vivi = inStudio(studio), n = vivi.length, target = Number(studio.target) || 0, elenco = passi(studio), esito = studio.primario ? risultato(studio, studio.primario) : null;
    const usciti = studio.soggetti.filter(uscito).length; // chi è uscito dopo l'assegnazione era già contato nella numerosità
    const completi = vivi.filter((s) => statoDi(studio, s) === 'completo').length;
    const quota = {
        protocollo: elenco.filter((x) => x.fatto).length / elenco.length,
        raccolta: n ? vivi.reduce((a, s) => { const p = studio.tempi.map((t) => pienoVisita(studio, s, t.id)), tot = p.reduce((x, y) => x + y.totali, 0); return a + (tot ? p.reduce((x, y) => x + y.fatti, 0) / tot : 0); }, 0) / (arruolamentoChiuso(studio) ? n : Math.max(n, target - usciti)) : 0,
        analisi: studio.esportata ? 1 : vivi.filter((s) => incluso(studio, s)).length > 1 && esito && !esito.manca ? 0.5 : 0,
    };
    const fasi = FASI.map(([id, nome, icon]) => ({ id, nome, icon, parte: quota[id], fatta: quota[id] > 0.999 }));
    return { fasi, passi: elenco, manca: elenco.find((x) => !x.fatto), n, target, completi };
};

// Nella raccolta si dice una cosa sola, la prima da fare. `che` lo legge ui/Partecipanti.jsx
export const adesso = (studio, vero = studio) => {
    const vivi = inStudio(studio), quanti = (n, uno, piu) => (n === 1 ? uno : `${n} ${piu}`), doppi = codiciDoppi(studio);
    if (doppi.length) return { che: 'doppio', testo: `Codice duplicato: ${doppi[0]}`, fai: 'Apri', id: studio.soggetti.filter((s) => s.codice === doppi[0])[1].id };
    const senza = studio.consenso === 'firmato' ? vivi.filter((s) => !s.consenso) : [];
    if (senza.length) return { che: 'consenso', testo: quanti(senza.length, `${senza[0].codice} è senza consenso informato`, 'senza consenso informato'), fai: 'Registra consenso', ids: senza.map((s) => s.id) };
    const liberi = conCaso(vero) ? vivi.filter((s) => !s.gruppo) : [], manca = liberi.length ? mancaTecnica(vero) : '', soli = conCluster(vero) ? liberi.filter((s) => !nomeCluster(s)) : [];
    if (manca) return { che: 'tecnica', testo: `Assegnazione: manca ${manca}`, fai: 'Completa' };
    if (soli.length) return { che: 'cluster', testo: quanti(soli.length, `${soli[0].codice} è senza cluster`, 'senza cluster'), fai: 'Apri', id: soli[0].id };
    const { si } = liberi.length ? pronti(vero) : { si: [] };
    if (si.length) return { che: 'caso', testo: conCluster(vero) ? `${clusterDi(si).length} cluster da randomizzare` : quanti(si.length, 'Un partecipante da randomizzare', 'partecipanti da randomizzare'), fai: 'Randomizza' };
    const strani = vivi.filter((s) => dubbi(studio, s).length);
    if (strani.length) return { che: 'dubbio', testo: `${strani[0].codice}: ${dubbi(studio, strani[0])[0]}`, fai: 'Controlla', id: strani[0].id };
    return null;
};
