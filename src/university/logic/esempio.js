// Studio di esempio: un trial randomizzato intero, con dati inventati e sempre uguali. Serve a vedere ogni parte del programma prima di avere dati propri.
// È costruito come uno studio vero: screening, arruolamento a ondate, assegnazione con `randomizza`, quattro visite, drop-out e correzioni nel registro.
// Il titolo dice che è un esempio perché finisce in testa a ogni pagina del documento.
import { toNum } from '../../dataExchange/util.js';
import { calcolo } from './campione.js';
import { randomizza, registraUscita } from './caso.js';
import { annotaCorrezioni } from './correzioni.js';
import { MEDAS } from './medas.js';
import { creaStudio, modificaSoggetto, nuovoSoggetto, variabile } from './studio.js';

const SETTIMANE = [0, 12, 26, 52], INIZIO = Date.UTC(2025, 0, 13), GIORNO = 864e5, ONDATE = 8;
const iso = (t) => new Date(t).toISOString().slice(0, 10), alle = (t, h) => new Date(t + h * 36e5).toISOString();
// per visita: calo di peso in %, quota di risposte giuste al MEDAS, forza in kg, sistolica in mmHg, insulina (fattore), sedute svolte in quota
const EFFETTO = [
    { peso: [0, 4.4, 7.1, 6.5], medas: [0.44, 0.66, 0.71, 0.68], forza: [0, 1.4, 2.6, 2.8], pa: [0, -4, -6.5, -6], insulina: [1, 0.88, 0.78, 0.8], sedute: [0, 0.88, 0.82, 0.76] },
    { peso: [0, 1.5, 2.2, 1.6], medas: [0.44, 0.49, 0.5, 0.48], forza: [0, 0.2, 0.3, 0.1], pa: [0, -1.5, -2, -1.2], insulina: [1, 0.98, 0.95, 0.97], sedute: [0, 0.84, 0.76, 0.68] },
];
const USCITE = ['Perso al follow-up', 'Ritiro del consenso', 'Perso al follow-up', 'Evento avverso', 'Non aderenza al protocollo', 'Perso al follow-up'];
const NO = ['Non soddisfa i criteri', 'Rifiuto del consenso', 'Non soddisfa i criteri', 'Farmaci che modificano il peso corporeo', 'Non soddisfa i criteri', 'Diabete in terapia insulinica'];

// dieta e scheda della demo, senza nome, date alla visita del partecipante
const prestito = (caso, s) => {
    const v = caso.visite?.find((x) => x.dettagli?.diet_plan_data), a = caso.allenamento, data = s.date.t0;
    return { visite: v ? [{ id: v.id, data, peso: Number(s.valori.t0.peso), dietStatus: v.dietStatus, note: '', dettagli: Object.fromEntries(Object.entries(v.dettagli).filter(([k]) => k.startsWith('diet_') && k !== 'diet_notes')) }] : [], ...(a?.schede?.length ? { allenamento: { attiva: a.schede[0].id, schede: [{ ...a.schede[0], cliente: s.codice, data }] } } : {}) };
};
// caso_ = il paziente finto della demo (mai uno vero): presta dieta e scheda a un partecipante, così si vedono anche quelle
export const studioEsempio = (caso_ = null) => {
    let seme = 7;
    const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; }, gauss = (m = 0, ds = 1) => m + ds * Math.sqrt(-2 * Math.log(caso())) * Math.cos(2 * Math.PI * caso());
    const fra = (x, a, b) => Math.min(b, Math.max(a, x)), n1 = (x) => x.toFixed(1), n0 = (x) => x.toFixed(0);
    let studio = { ...creaStudio({
        titolo: 'Dieta mediterranea e allenamento nell’obesità (esempio, dati simulati)',
        domanda: 'Negli adulti con sovrappeso o obesità, dodici mesi di dieta mediterranea ipocalorica con allenamento di forza riducono il peso corporeo più dei consigli dietetici generali?',
        ipotesi: 'A 52 settimane il braccio di intervento pesa meno del braccio di controllo, a parità di peso basale.',
        pico: { p: 'Adulti di 25-65 anni con BMI tra 27 e 40 kg/m²', i: 'Dieta mediterranea ipocalorica e allenamento di forza, due sedute a settimana', c: 'Consigli dietetici generali e sedute di mobilità, stessa frequenza', o: 'Peso corporeo a 52 settimane' },
        disegno: 'prepost_gruppi', tempi: ['Basale', '12 settimane', '26 settimane', '52 settimane'], cieco: 'singolo',
        campione: { modello: 'gruppi', delta: '4', ds: '14', rho: '0,9', alfa: '5', potenza: '90', perdita: '15' },
        moduli: ['basale', 'antropometria', 'bia', 'medas', 'compliance', 'forza', 'benessere', 'vitali', 'esami'], campi: { forza: ['hg_dx', 'hg_sx'], benessere: ['ore_sonno', 'nrs_sonno', 'nrs_stress'] },
        calendario: { compliance: ['t1', 't2', 't3'], esami: ['t0', 't2', 't3'], bia: ['t0', 't2', 't3'] }, piani: ['dieta', 'allenamento'],
        primario: 'peso', test: 'mmrm', secondari: ['cm_vita_min', 'medas', 'hg_max', 'pa_max', 'homa'],
        random: { metodo: 'stratificata', blocchi: [2, 3], strati: [{ key: 'sesso' }, { key: 'eta', taglio: '50' }], seme: '5f1c09ae72d3486b90e4a1c7d25b83f6' },
        criteri: { inclusione: 'Età tra 25 e 65 anni\nBMI tra 27 e 40 kg/m²\nPeso stabile negli ultimi tre mesi (± 3 kg)\nConsenso informato firmato', esclusione: 'Gravidanza o allattamento\nDiabete in terapia insulinica\nFarmaci che modificano il peso corporeo\nPregressa chirurgia bariatrica\nControindicazioni all’esercizio di forza' },
        controlli: { protocollo: true, etica: true, informativa: true, chiave: true },
    }), creato: '2024-11-18', esempio: true };
    SETTIMANE.forEach((x, i) => { studio.tempi[i].settimana = String(x); });
    studio.gruppi = studio.gruppi.map((g, i) => ({ ...g, cosa: ['Dieta mediterranea con deficit di 500 kcal/die e allenamento di forza supervisionato, due sedute a settimana per 52 settimane', 'Consigli dietetici generali e sedute di mobilità, due a settimana per 52 settimane'][i] }));
    studio.target = String(calcolo(studio).r.totale);

    // i tratti di ognuno: da qui vengono tutte le misure, così le variabili sono legate tra loro come nella realtà
    const persone = Array.from({ length: Number(studio.target) }, (_, i) => {
        const uomo = caso() < 0.42, eta = Math.round(fra(gauss(47, 9.5), 25, 65)), altezza = gauss(uomo ? 175.5 : 162.5, 6), bmi = fra(gauss(32.4, 2.9), 27.2, 39.8), peso = bmi * (altezza / 100) ** 2, grasso = fra((uomo ? 31 : 41) + (bmi - 32.4) * 0.9 + gauss(0, 2.6), 20, 52);
        return { i, uomo, eta, altezza, bmi, peso, grasso, risposta: gauss(), stile: gauss(), vita: (uomo ? 106 : 98) + (bmi - 32.4) * 2.3 + gauss(0, 4), forza: gauss(uomo ? 45 : 28, 4.5) - (eta - 47) * 0.12, pa: 131 + (eta - 47) * 0.35 + (bmi - 32.4) * 0.8 + gauss(0, 9), insulina: Math.exp(gauss(Math.log(13.5) + (bmi - 32.4) * 0.05, 0.3)), glicemia: 98 + (bmi - 32.4) * 0.8 + gauss(0, 7), hdl: gauss(uomo ? 45 : 55, 8), trig: Math.exp(gauss(Math.log(128), 0.32)), ldl: gauss(131, 24), sonno: gauss(6.6, 0.8), voci: MEDAS.map(() => gauss()) };
    });
    const probit = (p) => (p ** 0.135 - (1 - p) ** 0.135) / 0.1975;
    const visita = (p, braccio, k) => {
        const e = EFFETTO[braccio], calo = k ? e.peso[k] + p.risposta * [0, 2.2, 3.3, 3.9][k] + gauss(0, 0.8) : 0, peso = p.peso * (1 - calo / 100), perso = p.peso - peso, vita = p.vita - perso * 0.92 + gauss(0, 1.3), uomo = p.uomo;
        const magra = p.peso * (1 - p.grasso / 100) - perso * (braccio ? 0.3 : 0.16) + gauss(0, 0.5), xc = fra(gauss(uomo ? 54 : 51, 1.5) + p.stile * 3, 35, 75), rz = (0.518 * p.altezza ** 2) / (magra + 4.104 - 0.231 * peso - 0.13 * xc - (uomo ? 4.229 : 0)); // Kyle 2001 al contrario: dalla massa magra alla resistenza
        const forza = p.forza + e.forza[k] + gauss(0, 1), tre = (m) => [0, 1, 2].map(() => n0(fra(gauss(m, 1), 8, 85))).join(';'), trig = p.trig * (1 - perso * 0.011) * Math.exp(gauss(0, 0.08)), hdl = p.hdl + perso * 0.16 + gauss(0, 2), ldl = p.ldl - perso * 0.9 + gauss(0, 7), pa = p.pa + e.pa[k] - perso * 0.15 + gauss(0, 5), glicemia = p.glicemia - perso * 0.45 + gauss(0, 3.5);
        const previste = [0, 24, 28, 52][k], sonno = p.sonno + perso * 0.03 + gauss(0, 0.3);
        return {
            ...(k ? {} : { fumo: caso() < 0.17 ? 'Attuale' : caso() < 0.3 ? 'Ex' : 'Mai', attivita_liv: caso() < 0.52 ? 'Sedentaria' : caso() < 0.75 ? 'Leggera' : 'Moderata', patologie: caso() < 0.34 ? 'Sì' : 'No', farmaci: caso() < 0.3 ? 'Sì' : 'No' }),
            peso: n1(peso), altezza: n0(p.altezza), cm_vita_min: n1(vita), cm_fianchi_max: n1(vita * 0.42 + (uomo ? 64 : 73) + gauss(0, 1.5)),
            ...(k === 1 ? {} : { biva_rz: n0(fra(rz, 300, 850)), biva_xc: n1(xc), bg_glicemia: n0(glicemia), bg_insulina: n1(p.insulina * e.insulina[k] * Math.exp(gauss(0, 0.12))), bl_hdl: n0(hdl), bl_trig: n0(trig), bl_ldl: n0(ldl), bl_col_tot: n0(ldl + hdl + trig / 5) }),
            ...Object.fromEntries(MEDAS.map((m, j) => { const punto = p.voci[j] * 0.75 + p.stile * 0.3 + gauss(0, 0.59) < probit(e.medas[k]); return [m.key, m.opzioni[(m.tipo === 'min') === punto ? 1 : 0]]; })),
            ...(k ? { adh_prev: String(previste), adh_fatte: n0(fra(previste * (e.sedute[k] + p.risposta * 0.07 + gauss(0, 0.05)), 2, previste)) } : {}),
            hg_dx: tre(forza), hg_sx: tre(forza * 0.94), ore_sonno: n1(fra(sonno, 4, 9.5)), nrs_sonno: n0(fra(sonno * 0.95 + gauss(0, 0.9), 0, 10)), nrs_stress: n0(fra(gauss(5.4, 1.4) - (braccio ? 0.1 : 0.3) * k, 0, 10)),
            pa_max: n0(pa), pa_min: n0(pa * 0.47 + 21 + gauss(0, 4)), hr: n0(fra(gauss(72, 6) - perso * 0.25, 48, 100)),
        };
    };

    // screening e arruolamento a ondate di tre settimane: chi non entra resta nel diagramma di flusso con il motivo
    const eventi = [], quota = Math.ceil(persone.length / ONDATE), giornoDi = (o) => INIZIO + o * 21 * GIORNO, basale = {};
    let fuori = 0;
    for (let o = 0; o < ONDATE; o += 1) {
        const nuovi = persone.slice(o * quota, (o + 1) * quota), oggi = giornoDi(o);
        nuovi.forEach((p, j) => {
            if (j % 6 === 4) { const uomo = caso() < 0.42; studio = { ...studio, soggetti: [...studio.soggetti, { ...nuovoSoggetto(studio), sesso: uomo ? 'M' : 'F', eta: String(Math.round(fra(gauss(48, 11), 22, 74))), escluso: NO[fuori % NO.length] }] }; fuori += 1; }
            const s = { ...nuovoSoggetto(studio), sesso: p.uomo ? 'M' : 'F', eta: String(p.eta), consenso: iso(oggi - (3 + (j % 5)) * GIORNO) };
            p.id = s.id; basale[p.id] = oggi + (2 + (j % 8)) * GIORNO; studio = { ...studio, soggetti: [...studio.soggetti, s] };
        });
        const prima = studio.registro.length; studio = randomizza(studio, iso(oggi)); studio.registro.slice(prima).forEach(() => eventi.push(alle(oggi, 9.6 + o * 0.21)));
    }
    // visite: chi esce lascia i dati raccolti fino a quel momento, e l'analisi principale li usa
    const escono = new Map(persone.filter((p) => caso() < 0.13 - p.risposta * 0.05).map((p, j) => [p.id, { k: 1 + Math.floor(caso() * 3), motivo: USCITE[j % USCITE.length] }]));
    persone.forEach((p) => {
        const braccio = studio.gruppi.findIndex((g) => g.id === studio.soggetti.find((s) => s.id === p.id).gruppo), fine = escono.get(p.id)?.k ?? 4, date = {}, valori = {};
        studio.tempi.forEach((t, k) => { if (k >= fine) return; date[t.id] = iso(basale[p.id] + (SETTIMANE[k] * 7 + (k ? Math.round(gauss(0, 3)) : 0)) * GIORNO); valori[t.id] = visita(p, braccio, k); });
        studio = modificaSoggetto(studio, p.id, (s) => ({ ...s, date, valori }));
    });
    const scrivi = (quando, fn) => { studio = fn(studio); eventi.push(quando); };
    escono.forEach(({ k, motivo }, id) => scrivi(alle(basale[id] + (SETTIMANE[k] * 7 + 9) * GIORNO, 11.3), (s) => registraUscita(s, id, motivo)));
    // tre correzioni di trascrizione, con il motivo
    [['peso', 't1', 10], ['pa_max', 't2', -20], ['cm_vita_min', 't0', 9]].forEach(([key, t, errore], j) => {
        const s = studio.soggetti.filter((x) => x.valori[t]?.[key])[17 + j * 23], ora = s.valori[t][key], prima = String(Math.round((toNum(ora) + errore) * 10) / 10), campo = variabile(studio, key);
        scrivi(alle(Date.parse(s.date[t]) + 2 * GIORNO, 15.2 + j * 0.7), (x) => annotaCorrezioni(x, s.codice, [{ variabile: `${campo.label} (${campo.unit})`, visita: studio.tempi.find((y) => y.id === t).nome, prima, dopo: ora }], 'Errore di trascrizione dalla CRF cartacea'));
    });
    studio.registro = studio.registro.map((x, i) => ({ ...x, quando: eventi[i] })).sort((a, b) => a.quando.localeCompare(b.quando));

    const primo = studio.soggetti.find((s) => s.gruppo === studio.gruppi[0].id && s.sesso === 'M' && !s.ritirato);
    if (caso_) studio = modificaSoggetto(studio, primo.id, (s) => ({ ...s, cartella: prestito(caso_, s) }));
    return studio;
};
