// Autori, team e testi di «Chi siamo»: l'unico posto dove cambiarli.
// Li leggono il programma (Impostazioni: Info, Come citarci), le didascalie delle figure di University, l'app paziente (Profilo) e il sito.
// Il sito è fatto di pagine ferme: dopo una modifica si riscrive con `node site/fonte/pagine/chi-siamo.mjs` (un test avvisa se ci si dimentica).
const SCIENCE = 'Science Team';

// nell'ordine della pagina; il primo è il fondatore
export const TEAM = [
    { titolo: 'Dott.', nome: 'Nicola', cognome: 'Falcioni', ruolo: 'Founder & Chief Executive Officer' },
    { titolo: 'Dott.', nome: 'Alessandro', cognome: 'Mazza', ruolo: SCIENCE },
    { titolo: 'Dott.ssa', nome: 'Ilaria', cognome: 'Berardi', ruolo: SCIENCE },
    { titolo: 'Dott.ssa', nome: 'Nicole', cognome: 'Bellanova', ruolo: SCIENCE },
    { titolo: 'Dott.', nome: 'Lorenzo', cognome: 'Frattini', ruolo: SCIENCE },
    { titolo: 'Dott.', nome: 'Riccardo', cognome: 'Giardini', ruolo: SCIENCE },
    { titolo: 'Dott.ssa', nome: 'Silvia', cognome: 'Planchenstainer', ruolo: SCIENCE },
];
export const conTitolo = (p) => `${p.titolo} ${p.nome} ${p.cognome}`;

// Ordine degli autori nella citazione, diverso da quello della pagina: in ambito biomedico contano di più il primo e l'ultimo
const ORDINE = ['Falcioni', 'Bellanova', 'Mazza', 'Planchenstainer', 'Frattini', 'Giardini', 'Berardi'];
export const AUTORI = ORDINE.map((c) => TEAM.find((p) => p.cognome === c));

// È un software, non un articolo: autori, anno, titolo, versione, [Computer software] e indirizzo da cui si scarica (forma APA 7, la stessa che genera GitHub)
const ANNO = 2027, VERSIONE = '1.0.30', INDIRIZZO = 'https://github.com/nicolafalcioni/URBIOS';
const OPERA = "URBIOS: Software per la gestione clinico-nutrizionale e la prescrizione dell'esercizio fisico";
const elenco = AUTORI.map((p) => `${p.cognome}, ${p.nome[0]}.`);
export const CITAZIONE = {
    // il titolo dell'opera va in corsivo: per questo l'APA è in tre pezzi
    apa: [`${elenco.slice(0, -1).join(', ')}, & ${elenco.at(-1)} (${ANNO}). `, OPERA, ` (Versione ${VERSIONE}) [Computer software]. ${INDIRIZZO}`],
    nelTesto: `(${AUTORI[0].cognome} et al., ${ANNO})`, // APA 7: da tre autori in su
    bibtex: `@software{urbios${ANNO},
  author  = {${AUTORI.map((p) => `${p.cognome}, ${p.nome}`).join(' and ')}},
  title   = {${OPERA}},
  year    = {${ANNO}},
  version = {${VERSIONE}},
  url     = {${INDIRIZZO}},
  note    = {Computer software}
}`,
};

const QUANTI = ['', 'Una', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci', 'Undici', 'Dodici'][TEAM.length] || String(TEAM.length);
export const TESTI = {
    descrizione: `${QUANTI} persone e un progetto che viene dall’Università di Urbino, gratuito e senza abbonamenti.`,
    titolo: `${QUANTI} persone, un’idea.`,
    sotto: 'URBIOS viene dall’Università di Urbino.',
    premio: {
        titolo: 'Miglior progetto a Impresa in Aula.',
        testo: 'Università degli Studi di Urbino «Carlo Bo». Un grazie speciale a Impresa in Aula, all’Università e alla professoressa Chiarantini.',
        link: 'https://www.impresainaula.it/impresa-in-aula-uniurb-il-progetto-urbios-vincitore-della-fase-interna-del-secondo-semestre/',
        tasto: 'Leggi la notizia',
    },
    nome: {
        titolo: 'Un nome, quattro parole.',
        // [parola, il nome a pezzi (dispari = in evidenza), cosa vuol dire]
        voci: [
            ['US', ['', 'U', 'RBIO', 'S'], 'US, noi. È di chi decide di usarlo.'],
            ['URB', ['', 'URB', 'IOS'], 'Urbino, dove tutto è cominciato.'],
            ['BIOS', ['UR', 'BIOS'], 'Bios, la vita.'],
            ['OS', ['URBI', 'OS'], 'Operating System, un ambiente di lavoro vero.'],
        ],
    },
    gratis: {
        titolo: 'Perché è gratis.',
        testi: [
            'Studiando ci siamo scontrati tante volte con lo stesso ostacolo: gli strumenti giusti costavano troppo.',
            'La conoscenza è un bene comune. Nessuno dovrebbe vedere frenato il proprio talento da un abbonamento.',
        ],
    },
};
