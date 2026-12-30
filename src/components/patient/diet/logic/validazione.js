// I dati del capitolo «Verifica del codice di calcolo» del libro delle formule. Non si scrivono a mano:
// test/validazione.test.js rifà gli esperimenti (test/esperimenti.js) e fallisce se questi numeri non sono quelli ottenuti, o se una prova citata non esiste più.
export const RISULTATI = {
    equazioni: { casi: 73920 },
    vincoli: { casi: 20000, schermo: 0, riletti: 0 },
    grammature: { casi: 500, entro3: 499, entro8: 500, entro8prima: 52, limiti: 0, medianaPrima: 19, mediana: 2.9, p95Prima: 36.4, p95: 3 },
    totali: { casi: 479, centrati: 479, mediana: 0.03, p95: 0.5 },
    inversa: { casi: 4938, grammi: 0.5 },
    banca: { alimenti: 900, scarto: 0.6, amidi: 245, amidiEsatti: 238, nutrienti: 25, scarsi: ['Acido pantotenico (B5)', 'Vitamina B6', 'Biotina (B7)', 'Folati (B9)', 'Vitamina B12', 'Vitamina D', 'Vitamina E', 'Vitamina K', 'Manganese', 'Selenio', 'Iodio'] },
    incertezza: { casi: 20000, menu: 500, atteso: 3.7, tipico: 3.9, p95: 7.7, entro8: 95.7, fattori: 0.9, fattori95: 9.2 },
};
// [proprietà, casi generati a ogni esecuzione (0 = esempi scelti), file, titolo della prova]
export const PROVE = [
    ['Le equazioni del metabolismo basale coincidono con una seconda trascrizione indipendente, per ogni formula, sesso, massa, altezza ed età', 2000, 'formule', 'metabolismo: i coefficienti scritti danno lo stesso numero del calcolo, per ogni formula'],
    ['I coefficienti di Harris-Benedict e FAO/OMS/UNU sono quelli pubblicati, per entrambi i sessi', 0, 'clinicalFormulas', 'Harris-Benedict 1984 e FAO/OMS/UNU 1985: tutti i coefficienti'],
    ['Senza il sesso, quando l’equazione lo richiede, non viene restituito alcun valore', 0, 'clinicalFormulas', 'metabolismo: senza sesso, o con un valore non riconosciuto, nessun risultato'],
    ['Dopo ogni modifica di una sequenza casuale valgono tutti i vincoli di somma e nessuna grandezza è negativa', 3000, 'obiettiviPasti', 'sequenze di modifiche a caso: dopo ognuna tutte le regole valgono ancora'],
    ['Il valore assegnato si rilegge identico, e riassegnarlo non modifica nulla (idempotenza)', 3000, 'obiettiviPasti', 'il numero intero scritto si rilegge identico sullo schermo, e riscriverlo non sposta niente'],
    ['Obiettivi e Menù riportano gli stessi valori, e modificare una giornata lascia invariate le altre', 3000, 'obiettiviPasti', 'Menù e Obiettivi leggono sempre gli stessi numeri, e cambiare una giornata non tocca le altre'],
    ['Dati salvati incompleti o alterati non producono errori né valori impossibili', 3000, 'obiettiviPasti', 'dati salvati rovinati: mai un errore, mai un numero impossibile'],
    ['Il ricalcolo delle grammature rispetta i limiti e non peggiora lo scarto iniziale oltre l’effetto dell’arrotondamento', 300, 'grammi', 'menù a caso dalla banca dati: limiti rispettati e mai peggio di prima'],
    ['Con quantità iniziali nulle, minime o superiori a 500 g il ricalcolo non esce mai dai limiti', 1000, 'proprieta', 'ricalcolo: quantità iniziali nulle, piccolissime o enormi non escono mai dai limiti'],
    ['Se gli alimenti non consentono di raggiungere l’obiettivo, il sistema lo segnala', 0, 'grammi', 'se gli alimenti non bastano lo dice'],
    ['Conservazione: moltiplicando tutte le quantità per una costante, energia e macronutrienti si moltiplicano per la stessa costante; l’ordine degli alimenti non conta', 2000, 'proprieta', 'omogeneità e conservazione: i totali seguono le quantità, in ogni ordine e raggruppamento'],
    ['Monotonia: aumentando una quantità o il livello di attività, energia e macronutrienti non diminuiscono', 2000, 'proprieta', 'monotonia: di più in ingresso non dà mai di meno in uscita'],
    ['Divisioni per zero, valori assenti e testi al posto dei numeri non producono risultati non numerici', 2000, 'proprieta', 'stabilità: zeri, vuoti e testo non danno mai NaN o infinito'],
    ['Le sensibilità del fabbisogno coincidono con le derivate calcolate analiticamente', 2000, 'proprieta', 'sensibilità: la tabella del formulario è la derivata dell’equazione'],
    ['Le applicazioni numeriche riportate in questo formulario, ricalcolate dal testo, restituiscono il risultato indicato', 1500, 'formule', 'esempi con i numeri del giorno: rifacendo il conto torna'],
];
