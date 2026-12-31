// Studio di prova con 24 partecipanti inventati, sempre uguali: due bracci, due visite. Lo studio di esempio del programma sta in logic/esempio.js.
import { MEDAS } from '../logic/medas.js';
import { creaStudio, nuovoSoggetto } from '../logic/studio.js';

export const studioPiccolo = () => {
    let seme = 7;
    const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
    const gauss = (m, ds) => m + ds * Math.sqrt(-2 * Math.log(caso())) * Math.cos(2 * Math.PI * caso());
    const studio = { ...creaStudio({
        titolo: 'Educazione alimentare e peso', domanda: 'Otto settimane di educazione alimentare cambiano peso e aderenza alla dieta mediterranea?', ipotesi: 'Il braccio di intervento perde più peso del controllo.',
        pico: { p: 'Adulti con sovrappeso', i: 'Educazione alimentare, 8 settimane', c: 'Consigli scritti', o: 'Peso e punteggio MEDAS' }, disegno: 'prepost_gruppi', target: '24',
        campione: { modello: 'gruppi', delta: '2.5', ds: '2', alfa: '5', potenza: '80', perdita: '5' }, moduli: ['antropometria', 'medas', 'forza'], campi: { forza: ['hg_dx', 'hg_sx'] }, piani: ['dieta'], primario: 'peso', test: 'parametric', secondari: ['medas', 'cm_vita_min'],
        criteri: { inclusione: 'Età tra 18 e 65 anni\nBMI tra 25 e 35', esclusione: 'Gravidanza\nFarmaci che cambiano il peso' }, controlli: { protocollo: true, etica: true, informativa: true, chiave: true },
    }), esempio: true };
    studio.tempi[0].settimana = '0'; studio.tempi[1].settimana = '8';
    studio.gruppi[0].cosa = 'Otto incontri settimanali di educazione alimentare'; studio.gruppi[1].cosa = 'Un opuscolo con consigli generali';
    const risposta = (v, p) => { const punto = caso() < p ? 1 : 0; return v.opzioni[v.tipo === 'min' ? punto : 1 - punto]; };
    const bmi = () => { const b = gauss(29.5, 2.2); return b < 25.2 ? 50.4 - b : b; };
    for (let i = 0; i < 24; i++) {
        const intervento = i % 2 === 0, sesso = i % 3 === 0 ? 'M' : 'F';
        const altezza = gauss(sesso === 'M' ? 176 : 163, 6), peso = bmi() * (altezza / 100) ** 2, vita = peso * 1.12 + gauss(4, 4), presa = gauss(sesso === 'M' ? 46 : 29, 4);
        const calo = intervento ? gauss(3.4, 1.6) : gauss(0.6, 1.5);
        const tre = (m) => [0, 1, 2].map(() => gauss(m, 1).toFixed(0)).join(';');
        const giro = (p, v, medas) => ({ peso: p.toFixed(1), altezza: altezza.toFixed(0), cm_vita_min: v.toFixed(0), cm_fianchi_max: (v + 13).toFixed(0), hg_dx: tre(presa), hg_sx: tre(presa - 2), ...Object.fromEntries(MEDAS.map((m) => [m.key, risposta(m, medas)])) });
        studio.soggetti.push({ ...nuovoSoggetto(studio), sesso, eta: String(Math.max(19, Math.round(gauss(38, 9)))), gruppo: studio.gruppi[intervento ? 0 : 1].id, consenso: '2026-09-15', date: { t0: '2026-09-21', t1: '2026-11-16' }, valori: { t0: giro(peso, vita, 0.45), t1: giro(peso - calo, vita - calo * 0.9, intervento ? 0.68 : 0.48) } });
    }
    const strato = {};
    studio.random = { metodo: 'blocchi', blocchi: [2, 3], strati: [{ key: 'sesso' }], rapporto: {}, seme: '240915' };
    studio.soggetti.forEach((s) => { strato[s.sesso] = (strato[s.sesso] || 0) + 1; s.rnd = { strato: s.sesso, n: strato[s.sesso], data: '2026-09-18' }; });
    return studio;
};
