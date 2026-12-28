// Collegamento tra il NOME di un esercizio e le sue figure (catalogo incluso + foto caricate dall'utente).
// Il confronto è per nome ESATTO (o alias noto, senza accenti/maiuscole): meglio nessuna figura che una figura sbagliata sulla scheda di un cliente.
import { TUTTI } from '../data/catalogo';
import { EXERCISE_IMAGES } from '../data/exerciseImages';
import { ELENCO } from '../../../../esercizi3d/elenco';
import { fotoDi } from '../../../../esercizi3d/percorsi';
import { findCatalogEntry, findDbEntry, normName } from './muscoli';

export { normName, findCatalogEntry, findDbEntry };

// foto scattate dal professionista (nuove: photos[]; vecchie: img singola)
export const getOwnPhotos = (name, exerciseDB) => {
    const x = findDbEntry(name, exerciseDB);
    return x ? [...(x.photos || []), ...(x.img ? [x.img] : [])].filter(Boolean) : [];
};

// Le figure dei movimenti della raccolta sono file accanto all'app paziente, come i dati del 3D: `app` è la sua cartella vista da qui
let app = '../paziente/';
export const figureDa = (cartella) => { app = cartella; };
export const getCatalogImages = (name) => {
    const id = getMovimento3D(name);
    if (!id || EXERCISE_IMAGES[id]) return EXERCISE_IMAGES[id] || [];
    return window.location.protocol === 'file:' ? [] : fotoDi(id).map((f) => new URL(app + f, document.baseURI).href);
};

// l'esercizio in 3D (src/esercizi3d): stesso abbinamento esatto delle figure, per l'app paziente e per il programma
// Alcuni sinonimi hanno i muscoli giusti ma si fanno in un altro modo: per loro il movimento è questo (null = non c'è)
const ALTRO_GESTO = { 'split squat': 'dumbbell-goblet-split-squat', 'lat machine presa inversa': null, 'alzate a 90': 'dumbbell-rear-delt-fly', 'rear delt': 'dumbbell-rear-delt-fly', 'reverse fly': 'dumbbell-rear-delt-fly', 'leg raise': 'lying-straight-leg-raise' };
export const getMovimento3D = (name) => {
    const k = normName(name), entry = findCatalogEntry(name);
    return Object.hasOwn(ALTRO_GESTO, k) ? ALTRO_GESTO[k] : entry?.id || ELENCO[entry?.name] || null;
};

// immagini da mostrare: le foto del professionista hanno la precedenza; quelle del catalogo si aggiungono solo se richiesto (useCatalog)
export const getExerciseImages = (name, exerciseDB) => {
    const own = getOwnPhotos(name, exerciseDB);
    const cat = getCatalogImages(name);
    if (own.length) {
        const x = findDbEntry(name, exerciseDB);
        return x && x.useCatalog && cat.length ? [...own, ...cat] : own;
    }
    return cat;
};

// l'archivio del professionista più tutto quello che c'è in catalogo: è l'elenco in cui si cerca
export const conCatalogo = (exerciseDB) => mergeCatalogIntoDb(exerciseDB).list;
// aggiunge al database dell'utente gli esercizi del catalogo che mancano (senza toccare i suoi)
export const mergeCatalogIntoDb = (exerciseDB) => {
    const have = new Set((exerciseDB || []).map((x) => normName(x.name)));
    const added = TUTTI.filter((e) => !have.has(normName(e.name))).map(({ name, group, type }) => ({ name, group, type }));
    return { list: [...(exerciseDB || []), ...added], added: added.length };
};

// ridimensiona una foto caricata dall'utente (max 480 px, JPEG) per non appesantire l'archivio
export const resizeImageFile = (file, max = 480, quality = 0.72) =>
    new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, max / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * scale);
            c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            resolve(c.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('Immagine non valida'));
        };
        img.src = url;
    });
