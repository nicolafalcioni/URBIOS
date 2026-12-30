// Le schede di cui il paziente ha mandato qualcosa, dalla più recente: [{ k, scheda (null se non c'è più), sedute, note (sugli esercizi), generali, dal, al }]. PURO.
import { allenamenti, tutteLeNote } from '../../../connect/scambio/letture.js';
import { getSchede, isBlankPlan } from '../training/logic/trainingModel.js';
import { docDi, inVigore, perData, riconosci } from './attribuzione.js';
import { chiave } from './datiPaziente.js';
import { dataScheda, schedaConsegnata } from './noteDelPiano.js';

export const schedeSeguite = (patient) => {
    const d = patient?.dallApp, sedute = allenamenti(d), schede = getSchede(patient).filter((s) => s.weeks?.length && !isBlankPlan(s.weeks));
    // una nota scritta su una serie porta la sigla nella sua seduta, quella accanto all'esercizio in `piano`
    const note = tutteLeNote(d).filter((n) => n.tipo !== 'pasto' && n.testo).map((n) => ({ ...n, doc: n.serie ? docDi(n) : n.tipo === 'esercizio' ? n.piano : '' }));
    const trovate = riconosci(new Set([...sedute.map(docDi), ...note.map((n) => n.doc)].filter(Boolean)), patient?.id, 'training', schede);
    const gruppi = new Map();
    const gruppo = (k, scheda) => gruppi.get(k) || gruppi.set(k, { k, scheda, date: new Set(), sedute: [], note: [], generali: [] }).get(k);
    const di = (doc) => { const s = trovate.get(doc); return s ? gruppo(`s${s.id}`, s) : gruppo(doc, null); };
    for (const a of sedute) { const g = di(docDi(a)); g.sedute.push(a); g.date.add(a.data); }
    const conSedute = new Set(gruppi.values());
    for (const n of note) if (n.doc && !conSedute.has(di(n.doc))) di(n.doc).date.add(n.data);
    const lista = [...gruppi.values()];
    const quale = perData(lista, (data) => { const s = inVigore(schede, data, dataScheda, schedaConsegnata); return s && gruppo(`s${s.id}`, s); });
    for (const { doc, ...n } of note) {
        const suEsercizio = n.tipo === 'esercizio';
        const con = suEsercizio && !doc ? lista.filter((g) => g.sedute.some((a) => (a.esercizi || []).some((e) => chiave(e.n) === chiave(n.su)))) : [];
        const g = doc ? di(doc) : quale(n.data, con.length ? con : lista) || di('');
        (suEsercizio ? g.note : g.generali).push(n);
    }
    return [...gruppi.values()].map(({ date, ...g }) => {
        const s = (date.size ? [...date] : [...g.note, ...g.generali].map((x) => x.data)).sort();
        return { ...g, dal: s[0] || null, al: s.at(-1) || null };
    }).sort((a, b) => String(b.al || '').localeCompare(String(a.al || '')));
};
