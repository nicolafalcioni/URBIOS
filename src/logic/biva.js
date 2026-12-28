// Stime dalla bioimpedenza (mano-piede, 50 kHz) e lettura del vettore. Puro (niente React). Test: src/logic/test/biva.test.js
// Equazioni lette nelle fonti, non a memoria:
//  acqua totale, massa magra  Sun 2003 (12-94 anni)            doi 10.1093/ajcn/77.2.331
//  acqua extracellulare       Lukaski e Bolonchuk 1988 (20-73 anni), trascritta in Coratella 2021   doi 10.1111/sms.14033
//  sportivi                   Matias 2016 (acqua) e 2021 (massa magra), trascritte in Campa 2024 doi 10.1186/s12967-024-05272-x
//  muscolo scheletrico        Janssen 2000 (18-86 anni)         doi 10.1152/jappl.2000.89.2.465
//  muscolo di braccia e gambe Kyle 2003 (22-94 anni) doi 10.1016/s0261-5614(03)00048-7; dai 60 anni Sergi 2015 (italiani, 60-85 anni)   doi 10.1016/j.clnu.2014.07.010
//  massa cellulare            acqua intracellulare / 0,70 (Wang 2004)   doi 10.1152/ajpendo.00227.2003
// Sergi 1994 per l'acqua extracellulare è scartata: le fonti ne riportano due versioni diverse.
import { POPULATIONS } from './db_defaults.js';

const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
};

// angolo di fase mediano: adulti italiani per decennio (Campa 2023, doi 10.1016/j.clnu.2023.07.025, riportata in PMC13341315); sportivi (doi 10.3390/biology11020264)
const PHA_MEDIANA = { M: [7.1, 7.3, 7.4, 7.2, 6.9, 6.2], F: [6.2, 6.2, 6.3, 6.2, 5.9, 5.8] };
export const phaAtteso = (sesso, eta, sport) => {
    if (sport) return sesso === 'F' ? 6.8 : 7.6;
    if (!(eta >= 18 && eta <= 65)) return 0;
    return PHA_MEDIANA[sesso][Math.min(5, Math.max(0, Math.floor(eta / 10) - 1))];
};

// la popolazione di confronto giusta per il grafico (id in POPULATIONS)
export const popolazioneDi = (sesso, eta, sport) => {
    const donna = sesso === 'F';
    return sport ? (donna ? 7 : 5) : eta >= 65 ? (donna ? 8 : 6) : donna ? 2 : 1;
};

// Posizione del vettore nelle ellissi: lungo l'asse maggiore si leggono i liquidi, sul minore le cellule
export const leggiVettore = (rH, xcH, pop) => {
    const zx = (rH - pop.mx) / pop.sx;
    const zy = (xcH - pop.my) / pop.sy;
    const lungo = (zx + zy) / Math.sqrt(2 * (1 + pop.corr));
    const lato = (zy - zx) / Math.sqrt(2 * (1 - pop.corr));
    const d2 = lungo ** 2 + lato ** 2;
    const fascia = d2 <= 1.386 ? 50 : d2 <= 2.773 ? 75 : d2 <= 5.991 ? 95 : 100;
    const dentro = fascia === 50;
    return {
        fascia,
        posizione: fascia === 100 ? 'fuori dall’ellisse del 95%' : `nell’ellisse del ${fascia}%`,
        liquidi: dentro || Math.abs(lungo) < 1 ? 'nella media' : lungo < 0 ? 'più della media' : 'meno della media',
        cellule: dentro || Math.abs(lato) < 1 ? 'nella media' : lato > 0 ? 'più della media' : 'meno della media',
    };
};

// anni delle persone su cui è stata costruita ogni equazione. Fuori da lì il numero resta, ma si dice.
const etaStudiate = (atleta, eta) => ({
    ...(atleta ? {} : { tbw: [12, 94], ffm: [12, 94], ecw: [20, 73] }), // per gli sportivi le fonti danno solo l'età media
    smm: [18, 86],
    asmm: eta >= 60 ? [60, 85] : [22, 94],
});
export const fuoriEta = (eta, atleta = false) => Object.fromEntries(Object.entries(etaStudiate(atleta, eta)).filter(([, [da, a]]) => eta < da || eta > a).map(([k, [da, a]]) => [k, `${da}-${a}`]));

// null se mancano Rz e Xc. `stime` è null (con `manca` che dice perché) se i dati non bastano per le equazioni.
export const stimaBiva = (d = {}, { sesso, eta } = {}) => {
    const R = num(d.biva_rz);
    const Xc = num(d.biva_xc);
    if (!(R > 0 && Xc > 0)) return null;
    const W = num(d.peso);
    const H = num(d.altezza);
    const s = String(sesso || '').trim().toUpperCase().charAt(0);
    const sport = d.biva_sport === '1';
    const m = H > 0 ? H / 100 : 0;
    const pha = (Math.atan2(Xc, R) * 180) / Math.PI;
    const base = { rz: R, xc: Xc, pha, sport, rzH: m ? R / m : 0, xcH: m ? Xc / m : 0, atteso: 0, vettore: null, stime: null, manca: '' };
    if (s !== 'M' && s !== 'F') return { ...base, manca: 'Indica il sesso del paziente per avere le stime.' };
    if (Xc >= R) return { ...base, manca: 'La reattanza è sempre molto più bassa della resistenza: controlla di non averle scambiate.' };
    base.atteso = phaAtteso(s, eta, sport);
    base.pop = popolazioneDi(s, eta, sport);
    if (m && eta >= 16) base.vettore = leggiVettore(base.rzH, base.xcH, POPULATIONS.find((p) => p.id === base.pop));
    if (!(W > 0 && H > 0)) return { ...base, manca: 'Per le stime servono peso e altezza, nel passo Misure.' };
    if (!(eta >= 12)) return { ...base, manca: eta > 0 ? 'Sotto i 12 anni queste equazioni non valgono: restano i valori misurati.' : 'Per le stime serve la data di nascita.' };

    const M = s === 'M' ? 1 : 0;
    const adulto = eta >= 18;
    const atleta = sport && adulto;
    const RI = (H * H) / R;
    const XI = (H * H) / Xc;
    const tbw = atleta ? 0.286 + 0.195 * RI + 0.385 * W + 5.086 * M : M ? 1.2 + 0.45 * RI + 0.18 * W : 3.75 + 0.45 * RI + 0.11 * W;
    const ffm = atleta ? -2.261 + 0.327 * RI + 0.525 * W + 5.462 * M : M ? -10.68 + 0.65 * RI + 0.26 * W + 0.02 * R : -9.53 + 0.69 * RI + 0.17 * W + 0.02 * R;
    const fm = W - ffm;
    const st = { tbw, tbwPct: (tbw / W) * 100, ffm, ffmi: ffm / m ** 2, fm, fmPct: (fm / W) * 100, fmi: fm / m ** 2, bmr: 370 + 21.6 * ffm };
    if (adulto) {
        st.ecw = atleta ? 1.579 + 0.055 * RI + 0.127 * W + 0.006 * XI + 0.932 * M : 1.03 + 0.189 * RI + 0.052 * W - 0.0002 * XI;
        st.ecwPct = (st.ecw / tbw) * 100;
        st.icw = tbw - st.ecw;
        st.icwPct = 100 - st.ecwPct;
        st.bcm = st.icw / 0.7;
        st.bcmPct = (st.bcm / ffm) * 100;
        st.bcmi = st.bcm / m ** 2;
        st.ecm = ffm - st.bcm;
        st.ecmBcm = st.ecm / st.bcm;
        st.smm = 0.401 * RI + 3.825 * M - 0.071 * eta + 5.102;
        st.asmm = eta >= 60 ? -3.964 + 0.227 * RI + 0.095 * W + 1.384 * M + 0.064 * Xc : -4.211 + 0.267 * RI + 0.095 * W + 1.909 * M - 0.012 * eta + 0.058 * Xc;
        st.asmi = st.asmm / m ** 2;
    }
    // misure sbagliate o corpi fuori dalle equazioni: meglio nessun numero che uno impossibile
    if (st.fmPct < 2 || st.fmPct > 70 || tbw >= ffm || (adulto && (st.icw <= 0 || st.bcm >= ffm || st.ecw <= 0)))
        return { ...base, manca: 'I valori non tornano tra loro: ricontrolla Rz, Xc, peso e altezza.' };
    const see = atleta ? { tbw: 2.4, ecw: 1.3, ffm: 2.6 } : M ? { tbw: 3.8, ecw: 1, ffm: 3.9 } : { tbw: 2.6, ecw: 1, ffm: 2.9 };
    return { ...base, stime: st, errore: { ...see, smm: 2.7, asmm: 1.1 }, fuori: fuoriEta(eta, atleta), fonte: atleta ? 'equazioni per sportivi (Matias 2016 e 2021)' : 'equazioni per la popolazione generale (Sun 2003, Lukaski 1988)' };
};

const it = (v, dec = 1) => v.toLocaleString('it-IT', { minimumFractionDigits: dec === 2 ? 2 : 0, maximumFractionDigits: dec });

// Le stesse righe per visita, storico, Analisi e report: { titolo, righe: [{ k, l, v, u, nota }] }
export const gruppiBiva = (b) => {
    if (!b) return [];
    const s = b.stime;
    const r = (k, l, v, u, nota = '', dec = 1) => (Number.isFinite(v) ? { k, l, v: it(v, dec), u, nota } : null);
    const fuori = (k) => (b.fuori?.[k] ? `studiata a ${b.fuori[k]} anni` : ''); // l'età del paziente è fuori da quella dello studio
    const piu = (k) => fuori(k) || (b.errore?.[k] ? `± ${it(b.errore[k])}` : '');
    const con = (nota, k) => [nota, fuori(k)].filter(Boolean).join(' · ');
    const gruppi = [];
    if (s)
        gruppi.push(
            { titolo: 'Acqua', righe: [r('tbw', 'Acqua totale', s.tbw, 'L', `${it(s.tbwPct, 0)}% del peso · ${piu('tbw')}`), r('ecw', 'Fuori dalle cellule', s.ecw, 'L', `${it(s.ecwPct || 0, 0)}% dell’acqua · ${piu('ecw')}`), r('icw', 'Dentro le cellule', s.icw, 'L', con(`${it(s.icwPct || 0, 0)}% dell’acqua`, 'ecw'))] },
            { titolo: 'Cellule', righe: [r('bcm', 'Massa cellulare', s.bcm, 'kg', con(`${it(s.bcmPct || 0, 0)}% della massa magra`, 'ecw')), r('bcmi', 'Indice di massa cellulare', s.bcmi, 'kg/m²'), r('ecm', 'Massa extracellulare', s.ecm, 'kg'), r('ecmBcm', 'Extracellulare / cellulare', s.ecmBcm, '', '', 2)] },
            { titolo: 'Muscolo', righe: [r('smm', 'Muscolo scheletrico', s.smm, 'kg', piu('smm')), r('asmm', 'Muscolo di braccia e gambe', s.asmm, 'kg', piu('asmm')), r('asmi', 'Indice muscolare', s.asmi, 'kg/m²')] },
            { titolo: 'Magra e grassa', righe: [r('ffm', 'Massa magra', s.ffm, 'kg', piu('ffm')), r('fm', 'Massa grassa', s.fm, 'kg', con(`${it(s.fmPct)}% del peso`, 'ffm')), r('ffmi', 'Indice di massa magra', s.ffmi, 'kg/m²'), r('fmi', 'Indice di massa grassa', s.fmi, 'kg/m²'), r('bmr', 'Metabolismo a riposo', s.bmr, 'kcal', '', 0)] }
        );
    const v = b.vettore;
    gruppi.push({
        titolo: 'Vettore',
        righe: [
            r('pha', 'Angolo di fase', b.pha, '°', b.atteso ? `mediana ${b.sport ? 'degli sportivi' : 'per età'} ${it(b.atteso)}°` : ''),
            v && { k: 'pos', l: 'Posizione', v: v.posizione, u: '', nota: `confronto con ${POPULATIONS.find((p) => p.id === b.pop).nome}` },
            v && { k: 'liq', l: 'Liquidi', v: v.liquidi, u: '', nota: '' },
            v && { k: 'cel', l: 'Cellule', v: v.cellule, u: '', nota: '' },
        ],
    });
    return gruppi.map((g) => ({ ...g, righe: g.righe.filter(Boolean) })).filter((g) => g.righe.length);
};
export const notaBiva = (b) => (b?.stime ? `Stime da resistenza e reattanza a 50 kHz, ${b.fonte}. Non valgono in gravidanza o con edemi: conta l’andamento tra una visita e l’altra, misurando sempre allo stesso modo.${Object.keys(b.fuori || {}).length ? ' Dove è scritto «studiata a», l’età del paziente è fuori da quella delle persone dello studio: il valore è solo indicativo.' : ''}` : '');
