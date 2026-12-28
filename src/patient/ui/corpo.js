// Che sottomuscolo è ogni pezzo del disegno del corpo (`bodyData.js`): lo stesso per l'omino piatto e per il corpo di biglie. PURO.
// Un pezzo è tutto di un sottomuscolo, oppure sfuma: ['y', dall'alto in basso] o ['x', da dentro in fuori].
import { gruppoDi } from '../../components/patient/training/logic/muscoli.js';
import { CHIAVI } from './muscles.js';
import DATA from './bodyData.js';

const PETTO = ['y', ['Petto alto', 'Petto medio', 'Petto basso']], TRAPEZIO = ['y', ['Trapezio alto', 'Trapezio medio e basso']];
const BICIPITE = ['x', ['Bicipite capo breve', 'Bicipite capo lungo']], DAVANTI = ['x', ['Spalle davanti', 'Spalle di lato']], DIETRO = ['x', ['Spalle dietro', 'Spalle di lato']];
const PRESA = 'Muscoli della presa', BR = 'Brachioradiale', GAST = 'Gastrocnemio';
// parte del disegno → un valore per tutti i pezzi, oppure l'elenco dei pezzi nell'ordine del disegno
const volte = (l, n) => Array.from({ length: n }, () => l).flat();
const TIB = 'Tibiale anteriore';   // e il collo: si colorano, ma non hanno un gruppo loro da toccare
const ZONE = {
    mf: {
        neck: 'Collo', tibialis: TIB,
        chest: PETTO, obliques: 'Obliqui', abs: [...volte(['Addome alto'], 3), 'Addome basso', ...volte(['Addome alto'], 3), 'Addome basso'],
        biceps: BICIPITE, triceps: 'Tricipite capo mediale', trapezius: 'Trapezio alto', deltoids: DAVANTI, adductors: 'Adduttori',
        quadriceps: volte(['Retto femorale', 'Vasto laterale', 'Vasto mediale'], 2), calves: volte(['Soleo', GAST], 2), forearm: volte([BR, PRESA, PRESA], 2),
    },
    mb: {
        neck: 'Collo',
        trapezius: TRAPEZIO, deltoids: DIETRO, 'upper-back': ['Schiena alta', 'Gran dorsale', 'Schiena alta', 'Schiena alta', 'Schiena alta', 'Gran dorsale'],
        triceps: volte(['Tricipite capo laterale', 'Tricipite capo lungo', 'Tricipite capo laterale'], 2), 'lower-back': ['Obliqui', 'Lombari', 'Lombari', 'Obliqui'],
        forearm: [PRESA, BR, PRESA, PRESA, BR, PRESA, PRESA, PRESA], gluteal: volte(['Gluteo medio', 'Grande gluteo'], 2), adductors: 'Adduttori',
        hamstring: ['Vasto laterale', 'Femorali interni', 'Bicipite femorale', 'Femorali interni', 'Bicipite femorale', 'Femorali interni', 'Femorali interni', 'Vasto laterale'],
        calves: [GAST, 'Soleo', GAST, 'Soleo', GAST, GAST, 'Soleo', 'Soleo'],
    },
    ff: {
        neck: 'Collo', tibialis: TIB,
        trapezius: 'Trapezio alto', deltoids: volte(['Spalle di lato', 'Spalle davanti'], 2), chest: PETTO, biceps: BICIPITE, triceps: 'Tricipite capo mediale', obliques: 'Obliqui',
        abs: ['Addome alto', 'Addome basso', ...volte(['Addome alto'], 4), 'Addome basso', 'Addome alto'], forearm: [PRESA, PRESA, BR, PRESA, PRESA, PRESA, PRESA, BR], adductors: 'Adduttori',
        quadriceps: volte(['Retto femorale', 'Vasto laterale', 'Vasto mediale'], 2), calves: volte([GAST, 'Soleo'], 2),
    },
    fb: {
        neck: 'Collo',
        trapezius: TRAPEZIO, deltoids: DIETRO, 'upper-back': volte(['Schiena alta', 'Gran dorsale'], 2), 'lower-back': ['Obliqui', 'Lombari', 'Lombari', 'Obliqui'],
        triceps: [...volte(['Tricipite capo laterale'], 2), ...volte(['Tricipite capo lungo'], 2), ...volte(['Tricipite capo laterale'], 2)],
        forearm: [PRESA, PRESA, BR, PRESA, BR, PRESA, PRESA, PRESA], gluteal: ['Gluteo medio', 'Grande gluteo', 'Grande gluteo', 'Gluteo medio'], adductors: 'Adduttori',
        hamstring: ['Vasto laterale', 'Bicipite femorale', 'Femorali interni', 'Bicipite femorale', 'Femorali interni', 'Vasto laterale'],
        calves: [GAST, 'Soleo', GAST, 'Soleo', GAST, 'Soleo', 'Soleo', GAST],
    },
};
const CENTRO = { mf: 364, mb: 1084, ff: 320, fb: 1142 };
const figura = new Map(Object.entries(DATA).map(([k, f]) => [f.parts, k]));

// la zona di un pezzo: { asse, voci (sottomuscoli, sempre da sinistra a destra o dall'alto in basso), k (la chiave del gruppo) } o null
export const zonaDi = (fig, parte, j) => {
    const k = figura.get(fig.parts), z = (ZONE[k] || {})[parte.slug];
    if (!z) return null;
    const v = Array.isArray(z) && !Array.isArray(z[1]) ? z[j] : z;
    if (typeof v === 'string') return { voci: [v], k: CHIAVI[gruppoDi[v]] };
    const [asse, voci] = v, sinistra = parseFloat(parte.d[j].slice(1)) < CENTRO[k];
    return { asse, voci: asse === 'x' && sinistra ? [...voci].reverse() : voci, k: CHIAVI[gruppoDi[voci[0]]] };
};
