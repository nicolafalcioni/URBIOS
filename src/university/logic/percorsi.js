// Il percorso di ogni partecipante, dall'arruolamento all'ultima visita rilevata: una linea a testa nella figura (PercorsiPartecipanti in research/ui/charts.jsx)
import { conCaso } from './caso.js';
import { sequenzaChiusa } from './sequenza.js';
import { arruolato, pienoVisita, uscito } from './studio.js';

// → { visite: [nome], bracci: [nome], linee: [{ k: braccio, ultima: indice della visita o -1, esito: 'finito' | 'uscito' | 'corso' }], ordine } o null con una visita sola.
// Le linee sono nell'ordine di arruolamento solo quando la sequenza si può vedere; prima sono raccolte per braccio, perché l'ordine rivelerebbe la sequenza
export const percorsi = (studio) => {
    if (studio.tempi.length < 2) return null;
    const aBracci = studio.gruppi.length > 0 && !studio.muto, indice = new Map(studio.gruppi.map((g, i) => [g.id, i])), fine = studio.tempi.length - 1;
    const linee = studio.soggetti.filter((s) => (s.rnd || arruolato(studio, s)) && (!studio.gruppi.length || (aBracci ? indice.has(s.gruppo) : s.assegnato))).map((s) => {
        const ultima = studio.tempi.reduce((a, t, i) => (pienoVisita(studio, s, t.id).fatti ? i : a), -1);
        return { k: aBracci ? indice.get(s.gruppo) : 0, ultima, esito: uscito(s) ? 'uscito' : ultima === fine ? 'finito' : 'corso' };
    });
    const ordine = !(conCaso(studio) && sequenzaChiusa(studio));
    return linee.length ? { visite: studio.tempi.map((t) => t.nome), bracci: aBracci ? studio.gruppi.map((g) => g.nome) : [''], linee: ordine ? linee : [...linee].sort((a, b) => a.k - b.k), ordine, cieco: !!studio.muto } : null;
};
