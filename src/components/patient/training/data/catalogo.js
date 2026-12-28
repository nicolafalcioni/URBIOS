// Tutti gli esercizi che si possono scegliere: il catalogo principale (con le figure già dentro l'app) e gli altri movimenti in 3D della raccolta.
import { EXERCISE_CATALOG } from './exerciseCatalog.js';
import { RACCOLTA } from './raccolta.js';

export const TUTTI = [...EXERCISE_CATALOG, ...RACCOLTA];
