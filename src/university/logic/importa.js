// Importa un file Excel o CSV (anche le risposte di Google Moduli) dentro uno studio. Qui solo conti: la finestra è ui/Importa.jsx.
import { parseCsv } from '../../dataExchange/csv.js';
import { toNum } from '../../dataExchange/util.js';
import { readXlsx, unzip } from '../../dataExchange/xlsx.js';
import { campi, codiceValido, conCluster, normCodice, nuovoId, nuovoSoggetto, riportaAltezza } from './studio.js';
import { puntoMedas, MEDAS } from './medas.js';
import { aMano, arruolamentoChiuso } from './caso.js';
import { annotaCorrezioni, correzioni } from './correzioni.js';
import { disegnoDi } from './catalogo.js';

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const vuoto = (v) => String(v ?? '').trim() === '';

// Colonne che direbbero chi è la persona: non entrano mai, nemmeno scegliendole a mano
const IDENTIFICA = /\b(nome|cognome|nomi|cognomi|nominativo|nominativi|name|surname|e ?mail|mail|posta elettronica|pec|telefono|telefonico|tel|phone|whatsapp|telegram|instagram|facebook|contatto telefonico|recapito|recapiti|indirizzo|address|residenza|residente|domicilio|codice fiscale|cod fiscale|fiscale|cf|c f|nascita|nato|nata|birthdate|date of birth|dob|username|account|firma|iniziali|initials|matricola|tessera|documento|passaporto|patente|carta d identita|iban|targa|cartella clinica|numero cartella|nosologico|ip|indirizzo ip)\b/;
// parole che da sole dicono chi o dove, ma dentro una frase possono essere una misura («via di somministrazione», «diagnosi del medico»)
const IDENTIFICA_SOLA = /^((n |num |numero )?(di )?(cellulare|cell)( .*)?|paziente|pazienti|patient|partecipante|participant|soggetto|persona|utente|medico|medico curante|medico di base|mmg|dottore|operatore|intervistatore|genitore|madre|padre|tutore|coniuge|parente|cap|citta|comune|paese|localita|provincia|via|via e numero|numero civico|civico|datore di lavoro|azienda|note|osservazioni|commenti)$/;
const CODICE = /^(codice|cod|code|id|n|numero)( identificativo)?( (del |della )?(soggetto|partecipante|paziente|subject|participant|patient))?$|^(subject|soggetto|partecipante|participant|paziente|patient)( (id|code|codice|n|numero))?$/;
// i valori stessi che direbbero chi è: email, codice fiscale, numero di telefono
const PERSONALE = /^\S+@\S+\.\S+$|^[a-z]{6}\d{2}[a-z]\d{2}[a-z]\d{3}[a-z]$|^(\+|00)?\d{2,4}[ ./-]?\d{6,8}$/i;
const INUTILE = /^(informazioni cronologiche|timestamp|cronologia|punteggio)$/;
const pieni = (rows, h) => (rows || []).map((r) => String(r[h] ?? '').trim()).filter(Boolean), quota = (l, f) => (l.length ? l.filter(f).length / l.length : 0);
export const identifica = (h, rows) => {
    const n = norm(h), v = pieni(rows, h);
    if (CODICE.test(n)) return IDENTIFICA_SOLA.test(n) && quota(v, codiceValido) < 0.5; // «Paziente» passa solo se contiene codici
    return IDENTIFICA.test(n) || IDENTIFICA_SOLA.test(n) || quota(v, (x) => PERSONALE.test(x)) >= 0.3;
};

export const leggiFile = async (file) => {
    if (/\.xlsx$/i.test(file.name)) {
        const righe = await readXlsx(file);
        const testa = (righe[0] || []).map((h, i) => String(h).trim() || `Colonna ${i + 1}`).map((h, i, a) => (a.indexOf(h) < i ? `${h} (${i + 1})` : h));
        return { headers: testa, rows: righe.slice(1).map((r) => Object.fromEntries(testa.map((h, i) => [h, r[i] ?? '']))).filter((r) => Object.values(r).some((v) => !vuoto(v))) };
    }
    if (/\.zip$/i.test(file.name)) { // Google Moduli scarica il CSV dentro uno zip
        const z = await unzip(await file.arrayBuffer());
        const csv = z.nomi.find((n) => /\.csv$/i.test(n));
        if (!csv) throw new Error('Nello zip non c’è un file CSV.');
        return parseCsv(await z.text(csv));
    }
    if (/\.xls$/i.test(file.name)) throw new Error('È il vecchio formato .xls: aprilo e salvalo come .xlsx o CSV.');
    return parseCsv(await file.text());
};

// numerica, a scelta, oppure testo libero (che non si importa: può contenere nomi e fatti riconoscibili)
export const tipoColonna = (rows, h) => {
    const v = rows.map((r) => r[h]).filter((x) => !vuoto(x));
    if (!v.length) return 'vuota';
    if (v.filter((x) => Number.isFinite(toNum(x))).length >= 0.8 * v.length) return 'num';
    const diversi = new Set(v.map(String)).size;
    return diversi <= 15 && (diversi < v.length || v.length <= 3) ? 'cat' : 'testo';
};

// nei disegni a caso il braccio lo decide la sequenza, non un file
const bracci = (studio) => !disegnoDi(studio).caso || (aMano(studio) && !studio.soggetti.some((s) => s.rnd));
export const destinazioni = (studio) => [['ignora', 'Non importare'], ['codice', 'Codice del partecipante'], ['sesso', 'Sesso'], ['eta', 'Età'], ...(bracci(studio) ? [['gruppo', 'Gruppo']] : []), ...(conCluster(studio) ? [['cluster', 'Cluster']] : []), ...campi(studio).filter((c) => c.type !== 'data').map((c) => [c.key, c.label]), ['nuova', 'Nuova variabile']];

export const proponi = (studio, { headers, rows }) => {
    const usate = new Set();
    const voci = campi(studio).filter((c) => c.type !== 'data').flatMap((c) => [c.key, c.label, c.domanda, c.unit && `${c.label} (${c.unit})`].filter(Boolean).map((n) => [norm(n), c.key]));
    const trova = (h) => {
        const n = norm(h);
        if (identifica(h, rows) || INUTILE.test(n)) return 'ignora';
        if (CODICE.test(n)) return 'codice';
        if (/^(sesso|genere|sex|gender)$/.test(n)) return 'sesso';
        if (/^(eta|eta anni|age)$/.test(n)) return 'eta';
        if (/^(gruppo|group|braccio)$/.test(n)) return bracci(studio) ? 'gruppo' : 'ignora';
        if (/^(cluster|scuola|reparto|ambulatorio|centro|classe)$/.test(n) && conCluster(studio)) return 'cluster';
        const nota = voci.find(([x]) => x === n);
        return nota ? nota[1] : 'ignora'; // una colonna non riconosciuta entra solo se la si sceglie: potrebbe dire chi è la persona
    };
    return Object.fromEntries(headers.map((h) => { let d = trova(h); if (d !== 'nuova' && d !== 'ignora') { if (usate.has(d)) d = 'ignora'; usate.add(d); } return [h, d]; }));
};

const sessoDa = (v) => { const n = norm(v); return /^(m|maschio|maschile|uomo|male)$/.test(n) ? 'M' : /^(f|femmina|femminile|donna|female)$/.test(n) ? 'F' : ''; };

// → { studio, rapporto }. Le celle vuote non cancellano ciò che c'è già.
export const applica = (studio, { headers, rows }, { mappa, tempo, crea }) => {
    const attive = headers.filter((h) => mappa[h] && mappa[h] !== 'ignora' && !identifica(h, rows) && (mappa[h] !== 'gruppo' || bracci(studio)));
    const colCodice = attive.find((h) => mappa[h] === 'codice');
    const nuove = attive.filter((h) => mappa[h] === 'nuova' && ['num', 'cat'].includes(tipoColonna(rows, h)));
    const chiavi = new Set(campi(studio).map((c) => c.key));
    const variabili = nuove.map((h) => {
        const base = `x_${norm(h).replace(/ /g, '_').slice(0, 24) || 'variabile'}`;
        let key = base;
        for (let i = 2; chiavi.has(key); i++) key = `${base}_${i}`;
        chiavi.add(key);
        const type = tipoColonna(rows, h);
        return { h, v: { id: nuovoId('va'), key, label: h, unit: '', type, ...(type === 'cat' ? { options: [...new Set(rows.map((r) => String(r[h] ?? '').trim()).filter(Boolean))].sort() } : {}) } };
    });
    const out = { ...studio, gruppi: [...studio.gruppi], variabili: [...studio.variabili, ...variabili.map((x) => x.v)], soggetti: [...studio.soggetti] };
    const rapporto = { nuovi: 0, aggiornati: 0, sconosciuti: [], doppi: [], senzaCodice: 0, codiciNo: 0, nonCapite: 0 };
    const visti = new Set();
    rows.forEach((r) => {
        const codice = colCodice ? normCodice(r[colCodice]) : '';
        if (colCodice && !codice) { rapporto.senzaCodice++; return; }
        let i = codice ? out.soggetti.findIndex((s) => normCodice(s.codice) === codice) : -1;
        if (i < 0) {
            if (codice && !codiceValido(codice)) { rapporto.codiciNo++; return; } // un nome al posto del codice non entra e non si ripete nel rapporto
            if (!crea || arruolamentoChiuso(studio)) { rapporto.sconosciuti.push(codice || '(senza codice)'); return; }
            out.soggetti.push(nuovoSoggetto(out, codice));
            i = out.soggetti.length - 1;
            rapporto.nuovi++;
        } else if (visti.has(codice)) rapporto.doppi.push(codice);
        else rapporto.aggiornati++;
        visti.add(codice);
        const s = { ...out.soggetti[i] };
        const valori = { ...s.valori?.[tempo] };
        attive.forEach((h) => {
            const v = String(r[h] ?? '').trim(), dove = mappa[h];
            if (!v || dove === 'codice') return;
            if (dove === 'sesso') s.sesso = sessoDa(v) || s.sesso;
            else if (dove === 'eta') s.eta = v;
            else if (dove === 'gruppo') {
                let g = out.gruppi.find((x) => norm(x.nome) === norm(v));
                if (!g) { g = { id: nuovoId('g'), nome: v }; out.gruppi.push(g); }
                s.gruppo = g.id;
            } else if (dove === 'cluster') { if (!s.rnd) s.cluster = v; }
            else if (dove === 'nuova') { const n = variabili.find((x) => x.h === h); if (n) valori[n.v.key] = v; }
            else {
                const voce = MEDAS.find((m) => m.key === dove);
                if (!voce) { valori[dove] = v; return; }
                const punto = puntoMedas(voce, v);
                // nella scheda si scelgono le stesse risposte del modulo: un numero scritto a mano diventa quella giusta
                if (punto === null) rapporto.nonCapite++;
                else valori[dove] = voce.opzioni[voce.tipo === 'min' ? punto : 1 - punto];
            }
        });
        out.soggetti[i] = riportaAltezza(studio, { ...s, valori: { ...s.valori, [tempo]: valori } });
    });
    // i valori sostituiti non si perdono: finiscono nell'audit trail
    rapporto.sostituiti = 0;
    const finito = studio.soggetti.reduce((s, prima) => { const l = correzioni(out, prima, prima, out.soggetti.find((x) => x.id === prima.id)); rapporto.sostituiti += l.length; return annotaCorrezioni(s, prima.codice, l, 'importazione da file', true); }, out);
    return { studio: finito, rapporto };
};
