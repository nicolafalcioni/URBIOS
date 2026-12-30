// L'unico elenco degli esercizi di URBIOS: quelli del professionista più tutto il catalogo.
// Chiunque cerchi, elenchi o mandi all'AI degli esercizi parte da qui: nessuno legge il catalogo o l'archivio per conto suo.
import { TUTTI } from '../data/catalogo.js';
import { normName } from './muscoli.js';

const nomiCatalogo = new Set(TUTTI.map((e) => normName(e.name)));
export const delCatalogo = (nome) => nomiCatalogo.has(normName(nome));

// aggiunge ciò che manca del catalogo, senza toccare le voci del professionista
export const mergeCatalogIntoDb = (exerciseDB) => {
    const have = new Set((exerciseDB || []).map((x) => normName(x.name)));
    const added = TUTTI.filter((e) => !have.has(normName(e.name))).map(({ name, group, type }) => ({ name, group, type }));
    return { list: added.length ? [...(exerciseDB || []), ...added] : exerciseDB, added: added.length };
};
export const conCatalogo = (exerciseDB) => mergeCatalogIntoDb(exerciseDB).list;

const VUOTO = [];
const pronti = new WeakMap(); // stesso archivio, stesso elenco: non si ricalcola a ogni disegno
export const archivioEsercizi = (db) => {
    const suoi = Array.isArray(db?.training_exercise_db) && db.training_exercise_db.length ? db.training_exercise_db : VUOTO;
    if (!pronti.has(suoi)) pronti.set(suoi, conCatalogo(suoi));
    return pronti.get(suoi);
};
