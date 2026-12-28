import { COMMIT } from './commit.js';
// Nell'indice, per ogni corpo, ci sono solo lo scheletro e gli attrezzi: i percorsi veri si ricavano qui (l'indice entra anche nel programma del professionista, deve pesare poco).
export const fileDiUno = (id, file, s) => {
    const corpo = s === 'f' ? 'female' : 'male', [rig, ...pezzi] = file[s];
    return [`clips/${id}-${corpo}.bin`, `skins/${corpo}.jpg`, ...['rigs/' + rig, ...pezzi.map((n) => 'equipment/' + n)].flatMap((n) => [n + '.json', n + '.bin'])];
};
// le due figure (inizio e fine) dei movimenti fuori dal catalogo principale: le scrive `fotografa.mjs`
export const CARTELLA = 'esercizi3d/' + COMMIT.slice(0, 8) + '/';   // il commit è nell'indirizzo: una copia vecchia non può restare in mezzo
export const FIGURE = ['inizio', 'fine'];
export const fotoDi = (id) => FIGURE.map((n) => `${CARTELLA}foto/${id}-${n}.webp`);
// dove restano sul telefono del paziente: `runtime.js` la cancella con tutto il resto
export const CACHE_3D = 'urbios-esercizi3d';
