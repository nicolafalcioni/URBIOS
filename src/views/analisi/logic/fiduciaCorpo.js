import { buildBodyModel } from './bodyModel.js';

// Fino a dove la figura 3D è credibile. Fuori di qui non si disegna: si mostrano le misure in tabella.
// Intervallo scelto guardando il corpo disegnato (M e F, BMI 17-55 e misure singole fuori scala):
//  - altezza 135-210 cm (la mesh è di un adulto), BMI 15-60 (le taglie grandi sono attenuate in humanBody.js, quindi restano proporzionate);
//  - ogni giro tra 0,7 volte e il massimo `max` volte quello di riferimento (BMI 22, in proporzione all'altezza);
//  - ogni giro coerente con il resto del corpo (tra -28% e +35% dell'atteso): una sola misura enorme
//    faceva il «disco volante», un valore in mm scritto per cm pure.

const RIF = {
    M: { altezza: 175, collo: 37, torace: 95, vita: 80, fianchi: 95, braccio: 30, coscia: 54, polpaccio: 37 },
    F: { altezza: 165, collo: 32, torace: 86, vita: 68, fianchi: 95, braccio: 27, coscia: 56, polpaccio: 35 },
};
// per: crescita relativa del giro per ogni punto di BMI; max: rapporto massimo sul riferimento
export const GIRI = {
    collo: { nome: 'Collo', per: 0.018, max: 1.75 },
    torace: { nome: 'Torace', per: 0.021, max: 2 },
    vita: { nome: 'Vita', per: 0.031, max: 2.4 },
    fianchi: { nome: 'Fianchi', per: 0.02, max: 2 },
    braccio: { nome: 'Braccio', per: 0.03, max: 2.3 },
    coscia: { nome: 'Coscia', per: 0.022, max: 2 },
    polpaccio: { nome: 'Polpaccio', per: 0.018, max: 1.9 },
};
export const FIDUCIA = { altezza: [135, 210], bmi: [15, 60], min: 0.7, coerenza: [0.72, 1.35] };

const dentro = (v, [a, b]) => v >= a && v <= b;

// model come da buildBodyModel; le misure a zero o assenti non contano (la figura le stima da sé)
export const figuraAffidabile = (model = {}) => {
    const motivi = [];
    const rif = RIF[model.sesso === 'F' ? 'F' : 'M'];
    if (model.altezza && !dentro(model.altezza, FIDUCIA.altezza)) motivi.push('altezza');
    const H = model.altezza || rif.altezza;
    const bmi = model.peso ? model.peso / (H / 100) ** 2 : 0;
    if (model.peso && !dentro(bmi, FIDUCIA.bmi)) motivi.push('bmi');
    const q = Object.keys(GIRI).filter((k) => model[k]).map((k) => [k, model[k] / ((rif[k] * H) / rif.altezza)]);
    // senza peso il livello del corpo è la mediana di quello che dicono i giri
    const livelli = q.map(([k, v]) => (v - 1) / GIRI[k].per).sort((a, b) => a - b);
    const n = livelli.length;
    const livello = bmi ? bmi - 22 : n ? (livelli[(n - 1) >> 1] + livelli[n >> 1]) / 2 : 0;
    q.forEach(([k, v]) => {
        const atteso = Math.max(0.75, 1 + GIRI[k].per * livello);
        if (!dentro(v, [FIDUCIA.min, GIRI[k].max]) || !dentro(v / atteso, FIDUCIA.coerenza)) motivi.push(k);
    });
    return { ok: !motivi.length, motivi };
};

// la forma da disegnare quando quella vera non è affidabile: il corpo di base
export const formaDaDisegnare = (model) => (figuraAffidabile(model).ok ? model : { sesso: model.sesso });

// modello dell'ultima visita prima di `date`, o null
export const modelloPrecedente = (patient, date, sesso) => {
    const oggi = new Date(date || new Date().toISOString().slice(0, 10));
    const v = (patient?.visite || []).filter((x) => new Date(x.data) < oggi).sort((a, b) => new Date(b.data) - new Date(a.data))[0];
    return v ? buildBodyModel({ ...v.dettagli, peso: v.peso ?? v.dettagli?.peso }, null, sesso) : null;
};

const scrivi = (v) => (Math.round(v * 10) / 10).toLocaleString('it-IT');
const riga = (nome, v, unita, p) => {
    const d = p ? Math.round((v - p) * 10) / 10 : null;
    return { nome, valore: scrivi(v), unita, variazione: d === null ? '' : `${d > 0 ? '+' : d < 0 ? '-' : ''}${scrivi(Math.abs(d))}` };
};

// righe della tabella: solo le misure presenti
export const righeMisure = (model, prima, pliche = []) => [
    ...[['altezza', 'Altezza', 'cm'], ['peso', 'Peso', 'kg']].filter(([k]) => model[k]).map(([k, n, u]) => riga(n, model[k], u, prima?.[k])),
    ...Object.entries(GIRI).filter(([k]) => model[k]).map(([k, g]) => riga(g.nome, model[k], 'cm', prima?.[k])),
    ...pliche.filter((p) => model.pl?.[p.key]).map((p) => riga(`Plica ${p.label.toLowerCase()}`, model.pl[p.key], 'mm', prima?.pl?.[p.key])),
];
