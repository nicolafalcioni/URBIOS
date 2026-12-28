// Controlla il codice fiscale scritto a mano: 16 caratteri, carattere di controllo e accordo con nome, data di nascita e sesso.
// Ritorna la frase da mostrare sotto il campo, o null se va bene. Solo avvisi: non blocca mai.
import { calculateFirstNameCode, calculateLastNameCode, isValidFiscalCode, normalizeOmocodia } from 'codice-fiscale-ts';

const MESI = 'ABCDEHLMPRST';
const parte = (fn, testo) => { try { return fn(testo); } catch { return ''; } };

export const avvisoCf = (valore, persona = {}) => {
    const cf = String(valore ?? '').toUpperCase().replace(/\s/g, '');
    if (!cf) return null;
    if (/^\d{11}$/.test(cf)) return null; // codice provvisorio, di sole cifre
    if (cf.length !== 16) return `Ha ${cf.length} caratteri: devono essere 16.`;
    if (!isValidFiscalCode(cf)) return 'Non torna: c’è un errore di battitura.';
    const base = normalizeOmocodia(cf);
    const diversi = [];
    if (persona.cognome?.trim() && parte(calculateLastNameCode, persona.cognome) !== base.slice(0, 3)) diversi.push('il cognome');
    if (persona.nome?.trim() && parte(calculateFirstNameCode, persona.nome) !== base.slice(3, 6)) diversi.push('il nome');
    const giorno = Number(base.slice(9, 11));
    const [a, m, g] = String(persona.dataNascita || '').slice(0, 10).split('-').map(Number);
    if (a && m && g && (a % 100 !== Number(base.slice(6, 8)) || MESI[m - 1] !== base[8] || g !== giorno % 40)) diversi.push('la data di nascita');
    if (/^[MF]$/i.test(persona.sesso || '') && (giorno > 40) !== (persona.sesso.toUpperCase() === 'F')) diversi.push('il sesso');
    if (!diversi.length) return null;
    const elenco = diversi.length > 1 ? `${diversi.slice(0, -1).join(', ')} e ${diversi.at(-1)}` : diversi[0];
    return `Non corrisponde a questi dati: ${elenco}.`;
};
