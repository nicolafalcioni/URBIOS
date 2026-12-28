// Le due licenze dei movimenti in 3D, da mostrare nelle app: il testo va riportato intero
import corpo from './licenze/esercizi3d-MIT.txt?raw';
import attrezzi from './licenze/gym3d-MIT.txt?raw';
// le righe spezzate del file si ricompongono in paragrafi
const testo = (t) => t.trim().replace(/([^\n])\n(?=[^\n])/g, '$1 ');
export const LICENZE = [['Corpi e movimenti in 3D', testo(corpo)], ['Attrezzi in 3D', testo(attrezzi)]];
