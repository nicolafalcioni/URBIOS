// L'identità di un piano sul telefono: si ricava da paziente + visita (o scheda), così ristampando si aggiorna invece di raddoppiare.
// Serve anche al ritorno: ogni pasto del diario porta questo codice, e da qui si risale alla dieta a cui si riferisce.
import { hkdfSha256 } from '../crypto/kdf.js';
import { b64u, utf8 } from '../crypto/bytes.js';

export const PARTI = 39; // oltre alla prima
const sigla = (testo) => 'c1.' + b64u.enc(hkdfSha256(utf8(testo), { purpose: 'offline/docid', length: 16 }));
// `parte` 0 = il piano; da 1 in poi i pezzi di un piano troppo lungo per un messaggio solo
export const idDocumento = (pazienteId, kind, id, parte = 0) => sigla(`${pazienteId}|${kind}|${id}${parte ? `|${parte}` : ''}`);
