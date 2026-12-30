// Lo Storico riga per riga: visita, piano alimentare e scheda di allenamento sono tre voci distinte, anche se sono dello stesso giorno.
import { isIndependent, planDateInfo } from '../../diet/guided/guidedLogic';

export const haAlimenti = (v) => (Array.isArray(v?.dettagli?.diet_plan_data) ? v.dettagli.diet_plan_data : []).some((d) => (d.meals || []).some((m) => (m.items || []).length > 0));
export const haEsercizi = (s) => (s?.weeks || []).some((w) => (w.days || []).some((d) => (d.exercises || []).some((e) => String(e.name || '').trim())));

const giorno = (d) => String(d || '').slice(0, 10);
const ORDINE = { visita: 0, piano: 1, scheda: 2, evento: 3 };
// un menù senza data prende quella in cui è nato (sta nel codice)
const natoIl = (m) => (/\d{10,}/.test(m.id) ? new Date(Number(String(m.id).match(/\d{10,}/)[0])).toISOString().slice(0, 10) : '1970-01-01');

// `filtro`: la data (o le parole) cercate; le visite arrivano già filtrate da chi chiama
export const righeStorico = ({ visite = [], schede = [], eventi = [], filtro = '' }) => {
    const righe = [];
    visite.forEach((v) => {
        const solo = isIndependent(v);
        if (!solo) righe.push({ tipo: 'visita', id: `v-${v.id}`, data: giorno(v.data), visita: v });
        // il piano ha la sua riga appena c'è qualcosa dentro; un contenitore vuoto non si mostra
        const impostato = haAlimenti(v) || !!v.dettagli?.diet_targets?.isConfigured;
        if (impostato || (solo && v.dietStatus !== 'todo')) righe.push({ tipo: 'piano', id: `p-${v.id}`, data: giorno((solo && planDateInfo(v).iso) || v.data), visita: v, solo });
    });
    schede.filter((s) => haEsercizi(s) && (!filtro || giorno(s.data).includes(filtro) || String(s.titolo || '').toLowerCase().includes(filtro.toLowerCase())))
        .forEach((s) => righe.push({ tipo: 'scheda', id: `s-${s.id}`, data: giorno(s.data || s.updatedAt), scheda: s }));
    if (!filtro) eventi.forEach((m) => righe.push({ tipo: 'evento', id: `e-${m.id}`, data: giorno(m.event?.date) || natoIl(m), evento: m }));
    righe.sort((a, b) => b.data.localeCompare(a.data) || ORDINE[a.tipo] - ORDINE[b.tipo]);
    // la data si scrive una volta sola per ogni giorno
    return righe.map((r, i) => ({ ...r, primaDelGiorno: i === 0 || righe[i - 1].data !== r.data }));
};
