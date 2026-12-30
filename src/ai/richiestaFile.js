// Una richiesta lunga (elenco degli alimenti e degli esercizi) può essere tagliata dalla chat senza che nessuno se ne accorga:
// oltre questa misura la si consegna come file di testo, con una frase breve da scrivere accanto.
export const LUNGA = 24000; // caratteri
export const eLunga = (testo) => String(testo || '').length > LUNGA;
export const FRASE_FILE = 'Apri il file allegato, leggilo tutto fino in fondo e segui le istruzioni che contiene. Rispondi solo con il blocco di codice richiesto.';

// nel nome del file niente che riguardi il paziente
export const nomeFile = (testo) => `urbios-richiesta${(String(testo || '').match(/"richiesta":\s*"(UAI-[A-Z0-9]+)"/) || [])[1]?.replace('UAI-', '-').toLowerCase() || ''}.txt`;

// sul telefono si apre «Condividi» (da lì va dritto nell'app dell'AI), altrove si scarica. true = consegnato
export const consegnaFile = async (testo, telefono) => {
    const file = new File([testo], nomeFile(testo), { type: 'text/plain' });
    if (telefono && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e?.name === 'AbortError') return false; }
    }
    const { downloadBlob } = await import('../storage/fileIO');
    downloadBlob(file, file.name);
    return true;
};
