// Codice di un paziente nuovo: 12 cifre casuali, diverso da quelli già in `pazienti`.
// Lungo perché Mac e iPhone creano pazienti senza sentirsi: con 6 cifre due uguali prima o poi capitano.
export const nuovoIdPaziente = (pazienti = []) => {
    const usati = new Set(pazienti.map((p) => String(p.id)));
    let id;
    do {
        const [a, b] = crypto.getRandomValues(new Uint32Array(2));
        id = `${100000 + (a % 900000)}${String(b % 1000000).padStart(6, '0')}`;
    } while (usati.has(id));
    return id;
};
