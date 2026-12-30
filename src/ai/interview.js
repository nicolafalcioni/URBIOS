// URBIOS AI — l'intervista "alla Akinator": una domanda alla volta, a cui si risponde insieme al paziente.
// `when` rende l'intervista adattiva: le domande compaiono solo se hanno senso per quel paziente.
// Le risposte sono materiale grezzo: sarà l'AI a trasformarle nei campi strutturati.
import { situazione } from '../logic/womenStatus.js';

// la domanda sul ciclo segue la situazione scelta in anamnesi; se non c'è, resta quella generica
const CICLO = {
    ciclo: { q: 'Come va il ciclo mestruale?', chips: ['Regolare', 'Irregolare', 'Doloroso', 'Flusso abbondante', 'Sindrome premestruale'], placeholder: 'Disturbi, contraccettivi' },
    perimenopausa: { q: 'Come sta cambiando il ciclo? Che sintomi senti?', chips: ['Cicli irregolari', 'Vampate', 'Sonno disturbato', 'Aumento di peso'], placeholder: 'Da quando, terapie ormonali' },
    menopausa: { q: 'Come stai vivendo la menopausa?', chips: ['Nessun disturbo', 'Vampate', 'Sonno disturbato', 'Aumento di peso', 'Terapia ormonale'], placeholder: 'Da che età, densitometria, terapie' },
    amenorrea: { q: 'Da quando manca il ciclo? Sai il perché?', chips: ['Meno di 6 mesi', 'Più di 6 mesi', 'Calo di peso', 'Molto sport', 'Stress'], placeholder: 'Visite fatte, contraccettivi, farmaci' },
    gravidanza: { q: 'Come procede la gravidanza?', chips: ['Tutto regolare', 'Nausea', 'Glicemia alta', 'Pressione alta'], placeholder: 'Settimana, aumento di peso, controlli' },
    allattamento: { q: 'Come va l’allattamento?', chips: ['Esclusivo', 'Misto', 'Stanchezza', 'Ciclo tornato'], placeholder: 'Mesi dal parto' },
};

// Ogni cosa si chiede una volta sola: quando servono anche dieta o allenamento la domanda si allarga (`con`)
// invece di tornare più avanti con altre parole. `sections`: compare solo se una di quelle parti è stata scelta.
const CLINICA = ['anagrafica', 'visita', 'dieta'];

export const QUESTIONS = [
    {
        id: 'obiettivo',
        group: 'Obiettivo',
        q: 'Che cosa vuoi ottenere, ed entro quando?',
        chips: ['Dimagrimento', 'Aumento massa muscolare', 'Ricomposizione corporea', 'Performance sportiva', 'Salute / benessere', 'Gestione patologia'],
        placeholder: 'Es. arrivare a 70 kg entro giugno, per una gara',
    },
    {
        id: 'storia_peso',
        group: 'Obiettivo',
        sections: CLINICA,
        q: 'Com’è andato il peso negli ultimi anni? Hai già fatto diete?',
        chips: ['Stabile', 'In aumento', 'Altalenante (yo-yo)', 'In calo', 'Prima dieta'],
        placeholder: 'Peso massimo e minimo, cosa ha funzionato e cosa no',
    },
    {
        id: 'patologie',
        group: 'Salute',
        q: 'Hai patologie o disturbi diagnosticati?',
        chips: ['Nessuna', 'Diabete', 'Ipertensione', 'Dislipidemia', 'Tiroide', 'Intestino irritabile', 'Celiachia'],
        placeholder: 'Quali, da quanto tempo, se sotto controllo',
    },
    {
        id: 'farmaci',
        group: 'Salute',
        q: 'Prendi farmaci o integratori?',
        chips: ['Nessuno', 'Integratori', 'Farmaci cronici'],
        placeholder: 'Nome, dose e orario se li ricorda',
        con: { dieta: { q: 'Prendi farmaci o integratori? Se servissero, useresti integratori?', chips: ['Nessun farmaco', 'Farmaci cronici', 'Già usa integratori', 'Integratori solo se necessari', 'Niente integratori'] } },
    },
    {
        id: 'allergie',
        group: 'Salute',
        sections: CLINICA,
        q: 'Hai allergie o intolleranze alimentari?',
        chips: ['Nessuna', 'Lattosio', 'Glutine', 'Frutta secca', 'Uova', 'Pesce / crostacei'],
        placeholder: 'Specifica se è allergia o solo fastidio',
    },
    {
        id: 'familiarita',
        group: 'Salute',
        sections: ['anagrafica', 'visita'],
        q: 'In famiglia ci sono patologie importanti?',
        chips: ['Nessuna', 'Diabete', 'Ipertensione', 'Obesità', 'Cardiopatie', 'Tumori'],
        placeholder: 'Chi (genitori, nonni, fratelli) e quale patologia',
    },
    {
        id: 'ciclo',
        group: 'Salute',
        q: 'Come va il ciclo mestruale? Sei in gravidanza o allatti?',
        chips: ['Regolare', 'Irregolare', 'Assente / menopausa', 'In gravidanza', 'Allattamento'],
        placeholder: 'Eventuali disturbi, contraccettivi, terapie ormonali',
        when: (_a, p) => (p?.sesso || '').toUpperCase() === 'F',
        adapt: (p) => CICLO[situazione(p)],
    },
    {
        id: 'intestino',
        group: 'Salute',
        sections: CLINICA,
        q: 'Come vanno digestione e intestino?',
        chips: ['Regolare', 'Stitichezza', 'Diarrea', 'Gonfiore', 'Reflusso'],
        placeholder: 'Frequenza, disturbi dopo i pasti',
    },
    {
        id: 'sonno',
        group: 'Stile di vita',
        q: 'Come dormi di solito?',
        chips: ['4-5 ore', '6 ore', '7 ore', '8+ ore', 'Sonno disturbato'],
        placeholder: 'Ore, risvegli notturni, qualità del riposo',
    },
    {
        id: 'stress',
        group: 'Stile di vita',
        sections: ['anagrafica', 'visita', 'training'],
        q: 'Quanto stress hai nella vita di tutti i giorni?',
        chips: ['Basso', 'Medio', 'Alto'],
        placeholder: 'Famiglia, ansia, umore',
    },
    {
        id: 'lavoro',
        group: 'Stile di vita',
        q: 'Che lavoro fai e com’è la tua giornata?',
        chips: ['Scrivania', 'In piedi', 'Lavoro fisico', 'Turni', 'Viaggia molto'],
        placeholder: 'Orari e pause',
        con: { dieta: { q: 'Che lavoro fai, dove mangi di solito e quanto tempo hai per cucinare?', chips: ['Scrivania', 'In piedi', 'Lavoro fisico', 'Turni', 'Pranzo portato da casa', 'Mensa', 'Mangia fuori spesso', 'Cucina volentieri', 'Poco tempo per cucinare'], placeholder: 'Orari, pause, chi cucina in casa' } },
    },
    {
        id: 'attivita',
        group: 'Stile di vita',
        q: 'Che attività fisica fai, quante volte e a che ora?',
        chips: ['Sedentario', 'Cammina regolarmente', 'Palestra', 'Sport di squadra', 'Corsa / endurance'],
        placeholder: 'Che cosa, quante volte a settimana, a che ora, quanto dura',
        con: { training: { q: 'Che attività fisica fai adesso, e da quanto ti alleni con costanza?', chips: ['Sedentario', 'Cammina regolarmente', 'Palestra', 'Sport di squadra', 'Corsa / endurance', 'Mai allenato', 'Meno di 6 mesi', '6 mesi - 2 anni', 'Più di 2 anni', 'Ripreso dopo uno stop'], placeholder: 'Che cosa, con che risultati, quanto sa eseguire gli esercizi' } },
    },
    {
        id: 'alimentazione',
        group: 'Alimentazione',
        sections: CLINICA,
        q: 'Com’è un tuo giorno tipo a tavola? Cosa mangi e a che ora?',
        chips: ['Salta la colazione', 'Spuntini frequenti', 'Cena tardi', 'Poche verdure'],
        placeholder: 'Colazione, pranzo, cena, spuntini: cosa e a che ora',
        con: { dieta: { q: 'Com’è un tuo giorno tipo a tavola, e quanti pasti vorresti nel piano?', chips: ['3 pasti', '4 pasti', '5 pasti', '6 pasti', 'Digiuno intermittente', 'Salta la colazione', 'Cena tardi', 'Poche verdure'] } },
    },
    {
        id: 'preferenze',
        group: 'Alimentazione',
        sections: CLINICA,
        q: 'Ci sono cibi che ami o che non mangi?',
        chips: ['Mangia tutto', 'Vegetariano', 'Vegano', 'Niente pesce', 'Niente carne'],
        placeholder: 'Gusti, avversioni, scelte religiose',
        con: { dieta: { q: 'Quali cibi vuoi ritrovare nel piano e quali non vuoi proprio?', chips: ['Mangia tutto', 'Vegetariano', 'Vegano', 'Niente pesce', 'Niente carne', 'Spesa economica'], placeholder: 'Es. ama pasta e pesce, niente fegato e cavolfiori; budget per la spesa' } },
    },
    {
        id: 'd_sgarri',
        group: 'Alimentazione',
        sections: ['dieta'],
        q: 'Quanto spazio lasciamo a pizza, dolci e uscite?',
        chips: ['Piano rigido', 'Un pasto libero a settimana', '2 pasti liberi', 'Flessibile'],
        placeholder: 'Es. il sabato pizza o hamburger',
    },
    {
        id: 'sostanze',
        group: 'Alimentazione',
        sections: CLINICA,
        q: 'Che cosa bevi in una giornata? Fumi?',
        chips: ['Meno di 1 L d’acqua', '1-1,5 L', '1,5-2 L', 'Più di 2 L', 'Alcol occasionale', 'Alcol quotidiano', '3+ caffè al giorno', 'Fuma', 'Non fuma'],
        placeholder: 'Acqua, caffè, alcolici, bevande zuccherate, sigarette',
    },
    {
        id: 't_giorni',
        group: 'Allenamento',
        sections: ['training'],
        q: 'Quante volte a settimana puoi allenarti davvero, e per quanto tempo?',
        chips: ['2 volte', '3 volte', '4 volte', '5 volte', '30-45 minuti', '60 minuti', '90 minuti'],
        placeholder: 'Giorni e orari preferiti',
    },
    {
        id: 't_luogo',
        group: 'Allenamento',
        sections: ['training'],
        q: 'Dove ti alleni e che attrezzatura hai?',
        chips: ['Palestra attrezzata', 'Palestra piccola', 'A casa con manubri', 'Corpo libero', 'All’aperto'],
        placeholder: 'Bilancieri, macchinari, elastici, kettlebell, tapis roulant, bici…',
    },
    {
        id: 't_infortuni',
        group: 'Allenamento',
        sections: ['training'],
        q: 'Hai dolori, vecchi infortuni o movimenti che danno fastidio?',
        chips: ['Nessuno', 'Schiena', 'Spalla', 'Ginocchio', 'Anca', 'Polso / gomito', 'Cervicale'],
        placeholder: 'Quando, come è successo, cosa non riesci a fare',
    },
    {
        id: 't_preferenze',
        group: 'Allenamento',
        sections: ['training'],
        q: 'Cosa ti piace fare in allenamento e su cosa vuoi puntare?',
        chips: ['Pesi liberi', 'Macchine', 'Cardio', 'Niente cardio', 'Gambe e glutei', 'Petto e spalle', 'Schiena', 'Addome', 'Forza', 'Resistenza', 'Mobilità'],
        placeholder: 'Esercizi da mettere e da evitare, tipo di cardio, es. prima trazione alla sbarra',
    },
    {
        id: 't_massimali',
        group: 'Allenamento',
        sections: ['training'],
        q: 'Che carichi usi su panca, squat o stacco?',
        chips: ['Non li conosco'],
        placeholder: 'Esercizio, kg e ripetizioni (es. panca 60 kg per 8)',
    },
    {
        id: 'fame',
        group: 'Come ti senti',
        sections: CLINICA,
        q: 'Mangi per fame o anche per emozioni?',
        chips: ['Sereno', 'Fame emotiva', 'Abbuffate', 'Controllo rigido', 'Senso di colpa'],
        placeholder: 'Quando succede, cosa lo scatena',
    },
    {
        id: 'motivazione',
        group: 'Come ti senti',
        q: 'Quanto ti senti motivato? Che cosa potrebbe metterti in difficoltà?',
        chips: ['Molto motivato', 'Poco tempo', 'Incerto', 'Già provato più volte'],
        placeholder: 'Ostacoli previsti, aiuto in famiglia',
    },
    {
        id: 'esami',
        group: 'Esami',
        sections: ['anagrafica', 'visita', 'dieta'],
        q: 'Hai esami del sangue recenti?',
        forDoctor: true,
        chips: [],
        placeholder: 'Oppure incolla qui i valori così come sono: nome, valore, unità',
        optional: true,
        long: true,
    },
];

// Domande tolte perché doppie: la risposta data in passato confluisce nella domanda che le ha assorbite.
export const ASSORBITE = {
    peso_obiettivo: 'obiettivo', d_integratori: 'farmaci', d_cucina: 'lavoro', d_allenamento: 'attivita', t_esperienza: 'attivita',
    d_pasti: 'alimentazione', d_preferiti: 'preferenze', d_budget: 'preferenze', idratazione: 'sostanze', t_priorita: 't_preferenze', t_cardio: 't_preferenze',
};
export const accorpaRisposte = (answers = {}) => {
    const out = {};
    Object.entries(answers).forEach(([id, v]) => {
        const testo = String(v ?? '').trim();
        const dove = ASSORBITE[id] || id;
        if (testo && !(out[dove] || '').includes(testo)) out[dove] = out[dove] ? `${out[dove]}, ${testo}` : testo;
    });
    return out;
};

export const activeQuestions = (answers, patient, sections = ['anagrafica', 'visita']) =>
    QUESTIONS.filter((q) => (!q.sections || q.sections.some((x) => sections.includes(x))) && (!q.when || q.when(answers, patient)))
        .map(({ con, ...q }) => sections.reduce((acc, x) => ({ ...acc, ...con?.[x] }), { ...q, ...q.adapt?.(patient) }));
