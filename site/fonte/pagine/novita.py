# La pagina «Novità» (novita.html): una sezione per tema, una riga per cosa fatta. Per aggiungerne: una coppia (titolo, frase) in cima alla sua sezione.
# python3 site/fonte/pagine/novita.py, poi legami.py per i collegamenti.
from pagine import *
NOVITA=[
('university','URBIOS × University','Programma dedicato agli studi di ricerca, per computer.',[
('Protocollo','Quesito PICO, sei disegni di studio, eleggibilità, outcome, numerosità campionaria e piano di analisi.'),
('Randomizzazione','Semplice, a blocchi, stratificata, a cluster e minimizzazione. In aperto, in singolo o in doppio cieco.'),
('Raccolta dei dati','Oltre 400 parametri, questionari su carta o con Google Moduli, importazione da Excel e CSV.'),
('Analisi statistica','Dal t di Welch al modello misto per misure ripetute, con le analisi di sensibilità e le figure da pubblicazione.'),
('Risultati','Materiali e metodi, figure, tabelle e bibliografia in un documento Word o PDF.'),
('Audit trail','Registro di assegnazioni, drop-out e correzioni, con data e motivazione.')]),
('esercizi','Gli esercizi, in 3D.','Al posto delle fotografie, lo stesso corpo per ogni movimento.',[
('680 movimenti','Il catalogo passa da 86 a 682 esercizi. Tutti si vedono in 3D tranne uno, l’ab wheel.'),
('Una pagina tutta per il movimento','Parte da solo. Lo giri col dito, lo avvicini, lo rallenti fino a un quarto della velocità o lo fermi nel punto che vuoi.'),
('Muscoli ed errori comuni','I muscoli che lavorano si accendono sul corpo, e gli errori da evitare si vedono fare.'),
('Corpo da uomo o da donna','L’app usa quello indicato nella scheda.'),
('Il movimento già nella scheda','Il paziente tocca un esercizio e lo vede muoversi. Toccando la figura si apre a tutto schermo.'),
('Anche senza internet','Il telefono scarica solo i movimenti della scheda, poi li tiene.'),
('Gli stessi per chi scrive la scheda','Il professionista guarda in 3D ogni esercizio prima di sceglierlo.'),
('Una ricerca più precisa','Si cerca per nome o per muscolo, e si filtra per gruppo, tipo e attrezzo. Quando ne sostituisci uno, i più simili stanno in cima.'),
('Trentatré parti del corpo','I 15 gruppi muscolari sono divisi in parti, come petto alto e petto basso. Le serie si contano parte per parte.'),
('I muscoli dei tuoi esercizi','Per quelli che aggiungi tu li indichi con un tocco, e valgono nei conti, nei filtri e nell’app del paziente.')]),
('dieta','La dieta, più facile da leggere.','Nel programma e nell’app.',[
('Un’icona per ogni alimento','Sono più di 400 e coprono i 900 alimenti dell’archivio. Si riconoscono anche i nomi scritti a mano.'),
('Sistema i grammi','Se il giorno non torna, il programma propone le quantità che avvicinano calorie e macro ai tuoi obiettivi, cambiando il meno possibile. Decidi tu se usarle.'),
('Dieci indici sul piano','Glicemia, dieta mediterranea, infiammazione, omega, antiossidanti e altri, ognuno con il suo disegno e la sua spiegazione.'),
('Vitamine e minerali a colpo d’occhio','L’analisi mostra che cosa è coperto e che cosa sistemare.'),
('I totali sempre in vista','Mentre scorri il menù, i conti del giorno restano in alto.')]),
('app','L’app dei pazienti.','Un piano da seguire, non un foglio da decifrare.',[
('Un pasto alla volta','Grammi grandi, e sotto ogni alimento proteine, carboidrati e grassi. «Segna» conferma quantità e sostituzioni.'),
('La spesa','Lista, storico, uno scontrino per negozio e il confronto dei prezzi tra un negozio e l’altro.'),
('Leggere un’etichetta','Dal codice a barre arrivano Nutri-Score, NOVA, Green-Score, allergeni, valori e ingredienti.'),
('La palestra a isole','Una settimana per volta, e una panoramica di tutto il percorso.'),
('La seduta dal vivo','Pausa e tempo più chiari, ripetizioni e chili da correggere mentre ti alleni, superserie e drop set.'),
('Riscaldamento e defaticamento','Arrivano nell’app insieme alla scheda.'),
('I progressi','Chili sollevati ogni settimana, ripetizioni con lo stesso peso, muscoli allenati e andamento del peso.'),
('Messaggi','Ricevi e mandi da una sola schermata. Il piano arriva con un messaggio o inquadrando un QR stampato.'),
('Backup su file','Con un promemoria in Home. Se perdi il telefono, il professionista può ridarti piano e diario.'),
('Primo avvio rifatto','Ti accompagna passo per passo, anche ad aggiungere l’app alla Home.')]),
('programma','Il programma per i professionisti.','Meno cose da ricopiare.',[
('Gli esami del sangue da un PDF','Il programma legge il referto e riconosce 50 esami. Tu controlli i valori e scegli quali inserire. Il file resta sul tuo computer. I referti scansionati come immagine non si leggono.'),
('Il codice fiscale si controlla da solo','Avvisa se c’è un errore di battitura o se non corrisponde a nome e data di nascita.'),
('Gli aggiornamenti dei pazienti','Il paziente manda allenamenti, pasti, peso e note con un tasto. Il programma li mette al loro posto.'),
('Le note mentre lavori','Quello che scrive il paziente compare accanto alla dieta e alla scheda che stai modificando.'),
('Telefono e Mac insieme','Gli archivi si allineano tra i due.'),
('Importare con l’AI, un passo alla volta','Vecchie misure, visite, menù, schede e ricette seguono tutte lo stesso percorso.')]),
('telefono','Più comodo sul telefono.','Tante correzioni nate usandolo davvero.',[
('Niente più pagina che si ricarica','Chiudi un foglio trascinandolo in giù e resti dov’eri.'),
('Niente più zoom per sbaglio','Pizzico e doppio tocco non ingrandiscono più lo schermo.'),
('La tastiera non sposta la pagina','La schermata si stringe e segue la tastiera.'),
('Stampe pulite da iPhone e iPad','Il PDF lo prepara URBIOS, senza l’indirizzo del sito e la data sui fogli.'),
('Agenda e menù più svelti','I giorni scorrono senza scatti e la voce che tocchi si accende subito.')]),
('dati','I tuoi dati, e internet.','Restano dove li metti tu.',[
('Funziona senza rete','Dopo la prima apertura, programma e app dei pazienti si aprono anche offline.'),
('Messaggi cifrati','Quello che manda il paziente lo può leggere solo il suo professionista.'),
('L’app si aggiorna da sola','Quando esce una versione nuova la prende dal sito.')]),
]
def sezione(i,t,p,l): return f'<section class="sez pag" id="{i}"><div class="testo"><h2>{t}</h2><p>{p}</p></div><dl class="righe">'+''.join(f'<div><dt><h3>{a}</h3></dt><dd>{b}</dd></div>' for a,b in l)+'</dl></section>\n'
T,D='Le novità di URBIOS','Tutto quello che è cambiato in URBIOS a dicembre 2026, per i pazienti e per i professionisti.'
pagina('novita.html',T,D,f'<section class="ingresso"><div class="pag due"><div class="testo"><h1>Che cosa c’è di nuovo.</h1><p>Dicembre 2026, tema per tema.</p></div>{palco("lei")}</div></section>\n'+''.join(sezione(*x) for x in NOVITA))
# gli stessi dati per le anteprime dei collegamenti che hanno le altre pagine
B='https://nicolafalcioni.github.io/URBIOS/'; m=lambda k,v:f'<meta property="og:{k}" content="{v}">\n'
f=S+'novita.html'; s=open(f).read(); s=s.replace('<meta name="theme-color"',m('type','website')+m('locale','it_IT')+m('site_name','URBIOS')+m('title',T)+m('description',D)+m('url',B+'novita.html')+m('image',B+'img/anteprima.jpg')+m('image:width','1200')+m('image:height','630')+'<meta name="twitter:card" content="summary_large_image">\n<meta name="theme-color"',1); open(f,'w').write(s)
