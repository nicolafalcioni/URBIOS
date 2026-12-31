// Testi pronti per i campi liberi: si toccano e poi si cambiano. Dipendono dal disegno, dalle misure e dai piani dello studio.
import { disegnoDi } from './catalogo.js';
import { variabile } from './studio.js';

const minuscola = (t) => (/^[A-ZÀ-Ý][a-zà-ÿ]/.test(t || '') ? t[0].toLowerCase() + t.slice(1) : t || '');
const maiuscola = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '');
const senzaPunto = (t) => String(t || '').trim().replace(/[.?!]+$/, '');

const POPOLAZIONE = ['Adulti con sovrappeso o obesità', 'Adulti sani, 18-35 anni', 'Studenti universitari', 'Donne con ciclo regolare', 'Donne in menopausa', 'Atleti di resistenza', 'Atleti di forza', 'Calciatori dilettanti', 'Adulti con diabete di tipo 2', 'Adulti con ipertensione', 'Persone oltre i 65 anni', 'Adolescenti, 14-18 anni', 'Persone vegetariane o vegane'];
const INTERVENTI = {
    dieta: ['Dieta mediterranea', 'Dieta ipocalorica, meno 500 kcal al giorno', 'Dieta iperproteica, 1,6 g/kg al giorno', 'Dieta chetogenica', 'Alimentazione a tempo limitato, 16:8', 'Dieta a basso contenuto di FODMAP', 'Dieta a base vegetale', 'Educazione alimentare, un incontro a settimana'],
    forza: ['Allenamento con i pesi, 3 volte a settimana', 'Allenamento a corpo libero, 3 volte a settimana', 'Allenamento a intervalli ad alta intensità', 'Allenamento aerobico, 150 minuti a settimana', 'Allenamento combinato di forza e resistenza'],
    integra: ['Creatina, 5 g al giorno', 'Caffeina, 3 mg/kg un’ora prima del test', 'Proteine del siero, 25 g dopo l’allenamento', 'Omega 3, 2 g al giorno', 'Vitamina D, 2000 UI al giorno', 'Succo di barbabietola, 500 mL'],
    osserva: ['Aderenza alla dieta mediterranea', 'Attività fisica settimanale', 'Durata del sonno', 'Fase del ciclo mestruale', 'Consumo di cibi ultraprocessati', 'Assunzione di proteine'],
};
const CONFRONTI = { dieta: ['Consigli alimentari generali', 'Dieta abituale', 'Dieta con le stesse calorie', 'Lista d’attesa'], forza: ['Nessun allenamento', 'Allenamento abituale', 'Solo stretching'], integra: ['Placebo', 'Nessun integratore'], osserva: ['Persone con valori bassi', 'Persone sane di pari età e sesso'] };
const CRITERI = {
    inclusione: ['Età tra 18 e 65 anni', 'BMI tra 25 e 35', 'BMI tra 18,5 e 24,9', 'Peso stabile negli ultimi 3 mesi', 'Ciclo mestruale regolare, 21-35 giorni', 'Almeno 2 allenamenti a settimana da 6 mesi', 'Idoneità sportiva valida', 'Consenso informato firmato'],
    esclusione: ['Gravidanza o allattamento', 'Diabete', 'Malattie renali o epatiche', 'Malattie cardiovascolari', 'Malattie della tiroide non compensate', 'Disturbi del comportamento alimentare', 'Farmaci che cambiano il peso', 'Contraccettivi ormonali', 'Allergie agli alimenti dello studio', 'Integratori nelle ultime 4 settimane', 'Infortuni negli ultimi 3 mesi', 'Pacemaker o dispositivi elettronici impiantati', 'Partecipazione ad altri studi'],
};
const tema = (studio) => {
    const d = disegnoDi(studio);
    if (d.tipo === 'Osservazionale') return ['osserva'];
    if (d.id === 'crossover') return ['integra', 'dieta', 'forza'];
    return (studio.piani || []).includes('allenamento') && !(studio.piani || []).includes('dieta') ? ['forza', 'dieta', 'integra'] : ['dieta', 'forza', 'integra'];
};
// il primo outcome, con la durata dello studio se c'è
const esito = (studio) => { const v = variabile(studio, studio.primario), s = studio.tempi[studio.tempi.length - 1].settimana; return v ? [`${v.label}${studio.tempi.length > 1 && Number(s) > 0 ? ` dopo ${s} settimane` : ''}`] : []; };
const domande = (studio) => {
    const d = disegnoDi(studio), { p, i, c, o } = Object.fromEntries(['p', 'i', 'c', 'o'].map((k) => [k, minuscola(senzaPunto(studio.pico?.[k]))])), oo = o || minuscola(esito(studio)[0]);
    if (!p || !oo) return [];
    if (d.id === 'gruppi') return [`${maiuscola(oo)}: c’è differenza tra ${p}${c ? ` e ${c}` : ' e controlli'}?`];
    if (d.tipo === 'Osservazionale') return i ? [`In ${p}, ${i} è associata a ${oo}?`, `Quanto ${oo} dipende da ${i} in ${p}?`] : [`Com’è ${oo} in ${p}?`];
    if (!i) return [];
    return c && studio.gruppi.length ? [`In ${p}, ${i} ha un effetto diverso da ${c} su ${oo}?`, `${maiuscola(i)} è più efficace di ${c} su ${oo} in ${p}?`] : [`In ${p}, ${i} cambia ${oo}?`];
};
const ipotesi = (studio) => {
    const d = disegnoDi(studio), { i, c, o } = Object.fromEntries(['i', 'c', 'o'].map((k) => [k, minuscola(senzaPunto(studio.pico?.[k]))])), oo = o || minuscola(esito(studio)[0]);
    if (!oo) return [];
    if (d.id === 'gruppi') return [`I due gruppi hanno valori diversi di ${oo}.`];
    if (!i) return [];
    if (d.tipo === 'Osservazionale') return [`C’è un’associazione tra ${i} e ${oo}.`, `Non c’è associazione tra ${i} e ${oo}.`];
    return c && studio.gruppi.length ? [`${maiuscola(i)} migliora ${oo} più di ${c}.`, `${maiuscola(i)} non è inferiore a ${c} per ${oo}.`, `Non c’è differenza tra ${i} e ${c} per ${oo}.`] : [`${maiuscola(i)} migliora ${oo}.`];
};
export const spunti = (studio, campo) => {
    const t = tema(studio), di = (x) => t.flatMap((k) => x[k] || []);
    const femmine = studio.moduli.includes('ciclo');
    switch (campo) {
        case 'domanda': return domande(studio);
        case 'ipotesi': return ipotesi(studio);
        case 'p': return femmine ? ['Donne con ciclo regolare', 'Atlete con ciclo regolare', ...POPOLAZIONE.filter((x) => !/ciclo/.test(x))] : POPOLAZIONE;
        case 'i': return di(INTERVENTI);
        case 'c': return [...new Set(di(CONFRONTI))];
        case 'o': return esito(studio);
        case 'braccio': return [studio.pico?.i, studio.pico?.c, ...di(INTERVENTI), ...di(CONFRONTI)].filter((x, i, l) => x && l.indexOf(x) === i);
        default: return CRITERI[campo] || [];
    }
};

// Scrivere il PICO scrive anche domanda, ipotesi e bracci, finché nessuno li ha cambiati a mano
export const scriviPico = (studio, k, v) => {
    const out = { ...studio, pico: { ...studio.pico, [k]: v } };
    const segue = (campo) => { const prima = spunti(studio, campo); if (!studio[campo]?.trim() || prima.includes(studio[campo])) out[campo] = spunti(out, campo)[0] || ''; };
    segue('domanda'); segue('ipotesi');
    if (disegnoDi(studio).id === 'prepost_gruppi') out.gruppi = studio.gruppi.map((g, i) => { const c = ['i', 'c'][i]; return c === k && (!g.cosa?.trim() || g.cosa === studio.pico?.[k]) ? { ...g, cosa: v } : g; });
    return out;
};
