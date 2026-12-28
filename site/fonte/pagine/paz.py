from pagine import *
apri='<a class="tasto" href="paziente/patient.html">Apri l’app</a>'
FR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>'
def poi(t,h,n): return fondo(t,f'{apri}<a class="dopo" href="{h}">{n}</a>')
# l'iPhone con l'app vera dentro: `tocca` = i tasti da toccare per arrivarci, `f` = la figura che copre l'attesa
def vivo(tocca,f,alt,notte=False,pigra=True,giro=0):
    return f'<div class="tel"><div class="scocca"><i></i><i></i><i></i><i></i><div class="vetro{" notte" if notte else ""}" data-app="{tocca}" data-nome="{alt}"{f" data-giro={giro}" if giro else ""}>{img("pz-"+f+".webp",alt,pigra)}<b aria-hidden="true">9:41</b>{STATO}</div></div></div>'
def foto(f,alt,pigra=True): return tel('pz-'+f+'.webp',alt,pigra)
LATO=[0]
# la schermata ferma del programma, dentro al Mac o al telefono
def ferma(n,alt): return f'<iframe src="schermate/{n}.html" title="{alt}" loading="lazy" tabindex="-1" inert></iframe>'
# sul telefono il Mac sarebbe illeggibile: al suo posto c'è la stessa schermata nella versione da telefono (`t`; None = resta il Mac)
def mc(n,alt,t=''): return f'<div class="mac{"" if t is None else " solo-pc"}" role="img" aria-label="{alt}"><div class="coperchio"><div class="lastra" data-ferma="1440">{ferma(n,alt)}</div></div><div class="piede"></div></div>'+('' if t is None else tf(t or n,alt).replace('class="tel"','class="tel solo-tel"',1))
def tf(n,alt): return f'<div class="tel" role="img" aria-label="{alt}"><div class="scocca"><i></i><i></i><i></i><i></i><div class="vetro" data-ferma="402">{ferma("t-"+n,alt)}<b aria-hidden="true">9:41</b>{STATO}</div></div></div>'
def sez(t,p,r,h='',n='',i='',cl=''):
    LATO[0]^=1; g=' gira' if LATO[0] else ''
    if re.search('class="(mac|biva)[ "]',r): g+=' comp'
    return f'<section class="sez pag due app{g}{cl}"{f" id={i}" if i else ""}><div class="testo"><h2>{t}</h2><p>{p}</p>'+(f'<div class="fai"><a class="dopo" href="{h}">{n}</a></div>' if h else '')+f'</div>{r}</section>\n'
def apre(t,p,r,fai=''):
    LATO[0]=0; g=' comp' if 'class="mac' in r else ''
    return f'<section class="pag due app apre{g}"><div class="testo"><h1>{t}</h1><p>{p}</p>'+(f'<div class="fai">{fai}</div>' if fai else '')+f'</div>{r}</section>\n'
def oltre(l): return '<section class="sez pag"><div class="oltre">'+''.join(f'<a href="{h}"><b>{t}</b><span>{p}</span>{FR}</a>' for h,t,p in l)+'</div></section>\n'
def righe(t,l,p=''): return f'<section class="sez pag"><div class="testo"><h2>{t}</h2>{f"<p>{p}</p>" if p else ""}</div><dl class="righe">'+''.join(f'<div><dt><h3>{a}</h3></dt><dd>{b}</dd></div>' for a,b in l)+'</dl></section>\n'
def passi(t,l,i='',p=''): return f'<section class="sez pag"{f" id={i}" if i else ""}><div class="testo"><h2>{t}</h2>{f"<p>{p}</p>" if p else ""}</div><ol class="passi" style="margin-top:clamp(36px,4.5vw,76px)">'+''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a,b in l)+'</ol></section>\n'
def isole(h,t,p,fai=''):
    LATO[0]=0
    return f'<section class="cielo sez"><div class="pag due largo"><div class="testo"><{h}>{t}</{h}><p>{p}</p>{f"<div class=fai>{fai}</div>" if fai else ""}</div><div class="isole3d" data-isole role="img" aria-label="Cinque isole sospese nel cielo, una per ogni giorno di allenamento, con URBIOS su quella di oggi">{img("isole-s.webp","")}</div></div></section>\n'
VIVO='Palestra|Inizia|Inizia allenamento'
GRAZIE='<div class="pag nota"><p>Corpi e movimenti sono di Mustafa Cihat Aykaş, le macchine di devteamdrew: li hanno messi a disposizione di tutti. <a class="dopo" href="grazie.html">Grazie a loro, e agli altri</a>.</p></div>\n'
FOGLIO='Palestra|Inizia|1Squat'; TRED=FOGLIO+'|Guarda Squat bulgaro bilanciere in 3D'
dopo=lambda h,n:f'<a class="dopo" href="{h}">{n}</a>'

LATO[0]=0
pagina('per-i-pazienti.html','URBIOS, l’app per chi segue un piano','Pasti, spesa e allenamento preparati dal tuo professionista, sul tuo telefono. Gratis e senza account.',
 apre('Il tuo piano, sempre con te.','Pasti, spesa e allenamento, come li ha pensati chi ti segue.',palco('lei'),apri+dopo('paz-prova.html','Prima la provo'))
 +sez('Un pasto alla volta.','Cosa mangiare, quanto, e con cosa cambiarlo.',vivo('Pasti','pasti','La colazione nell’app, con i grammi e il tasto Segna'),'paz-alimentazione.html','Alimentazione')
 +isole('h2','Ogni allenamento è un’isola.','Tocchi quello di oggi e cominci.',dopo('paz-allenamento.html','Allenamento'))
 +sez('Non sai come si fa?','Lo guardi. Ogni esercizio si muove in 3D.',vivo(TRED,'tre','Lo squat bulgaro in 3D nell’app'),'paz-esercizi.html','Gli esercizi in 3D')
 +sez('Chi ti segue è a un messaggio.','Mandi com’è andata quando vuoi tu. Lo apre solo il tuo professionista.',vivo('Profilo|Messaggi|Manda','manda','La schermata per mandare il diario al professionista'),'paz-messaggi.html','Come funziona')
 +sez('Bastano due passi.','La metti sulla Home e ricevi il piano.',vivo('Profilo|Messaggi','messaggi','La schermata Messaggi, con i tasti Incolla e Inquadra un QR'),'paz-tutorial.html','Ecco come'),
 True,fondo('Tutto pronto?',f'{apri}{dopo("paz-aiuto.html","Ho una domanda")}'))

pagina('paz-alimentazione.html','URBIOS, alimentazione','I pasti del tuo piano: cosa mangiare, quanto, e cosa hai già fatto.',
 apre('Mangiare, senza pensarci.','Apri l’app e il prossimo pasto è già lì.',vivo('Pasti','pasti','La colazione nell’app, con i grammi e il tasto Segna',pigra=False))
 +sez('Cambio forma con te.','Una tazza a colazione, una ciotola a pranzo, una luna a cena.',palco('tazza ciotola mela luna','Le figure dei pasti: una tazza, una ciotola, una mela, una luna'))
 +sez('Tutta la giornata.','Ogni pasto, ogni grammo, e un’icona per riconoscere al volo ogni alimento.',vivo('Pasti|Dieta','dieta','La dieta del giorno, pasto per pasto'))
 +sez('Fatto? Segnalo.','Un tocco su «Segna» e il pasto finisce nel diario.',vivo('Pasti|Segna','pasto','Il pasto aperto, con i grammi e il tasto Conferma'))
 +oltre([('paz-spesa.html','La spesa','La lista si scrive da sola'),('paz-cambi.html','Quando cambi programma','Sostituti, fuori piano e note'),('paz-qualita.html','Leggere un’etichetta','Tre voti e gli allergeni')]),
 True,poi('E poi ci si allena.','paz-allenamento.html','Allenamento'))

pagina('paz-spesa.html','URBIOS, la spesa','La lista della spesa calcolata dalla tua dieta, per i giorni e le persone che vuoi.',
 apre('La spesa si scrive da sola.','Prendo la tua dieta, sommo tutto e ti do la lista.',vivo('Pasti|Spesa','spesa','La lista della spesa con le quantità',pigra=False))
 +sez('Quanti giorni? Quante persone?','Lo scegli tu, e le quantità cambiano subito.',vivo('Pasti|Spesa|7 giorni','spesa-giorni','La lista con la scelta di giorni e persone'))
 +sez('Mettici tutto il resto.','Il detersivo, il pane, la pizza del sabato. La spesa non arriva al professionista: rimane tra te e URBIOS ;)',vivo('Pasti|Spesa|=Pizza del sabato|Aggiungi|=Pane|Aggiungi|=Detersivo|Aggiungi','spesa-altro','La lista della spesa con detersivo, pane e pizza aggiunti a mano'))
 +passi('Al supermercato.',[('Prendi e spunta','Un tocco sull’alimento e sparisce da quelli che mancano.'),('Oppure scansiona','Inquadri il codice a barre: leggi cosa c’è dentro e la voce si spunta da sola.'),('Niente campo?','La lista funziona lo stesso. Solo la scansione ha bisogno della rete.')])
 +sez('Vuoi lo scontrino?','Ogni spesa resta nello storico, e ognuna ha il suo scontrino firmato URBIOS. Non serve a niente, però è bello ;-P',vivo('Pasti|Spesa|Storico|Scontrino','spesa-scontrino','Lo scontrino di URBIOS con la spesa del giorno'))
 +sez('Vuoi vedere quanto hai speso nell’ultimo periodo?','Scansiona i prodotti, scrivi il prezzo e dove li hai presi. Riconosco cosa è per te e cosa per il resto della famiglia, confronto i negozi e ti dico dove conviene.<a class="ast" id="ast-prezzi" href="#nota-prezzi" aria-label="Leggi la nota">*</a>',vivo('Pasti|Spesa|Storico|Statistiche','spesa-conti','Quanto hai speso in 30 giorni e in quale negozio conviene'))
 +sez('Il resto della settimana è già pensato.','La lista segue i tuoi pasti: se il piano cambia, cambia anche lei.',palco('ciotola mela','Una ciotola e una mela fatte di sferette'))
 +'<div class="pag nota"><p id="nota-prezzi">* Mi baso sui dati che inserisci tu, quindi attenzione a riportarli bene. Più ne metti, più sono preciso e più il consiglio è buono.&nbsp;<a href="#ast-prezzi" aria-label="Torna al testo">↑</a></p></div>\n',
 True,poi('Cosa c’è in quel barattolo?','paz-qualita.html','Leggere un’etichetta'))

pagina('paz-cambi.html','URBIOS, quando cambi programma','Sostituire un alimento, segnare un fuori piano e lasciare una nota.',
 apre('Cambiare si può.','Manca un ingrediente, esci a cena. Succede.',vivo('Pasti|Segna|Sostituisci|=yogurt','sostituisci','La ricerca di un alimento al posto di un altro',pigra=False))
 +sez('Fuori piano, senza drammi.','Scrivi cosa hai mangiato e vai avanti. Nessuno ti sgrida.',vivo('Pasti|Fuori piano','fuori','La schermata per segnare un fuori piano'))
 +sez('Ne hai preso di più, o di meno?','Tocchi i grammi e li correggi.',vivo('Pasti|Segna','pasto','Il pasto aperto, con i grammi da correggere'))
 +righe('Buono a sapersi.',[('I sostituti di chi ti segue','Se il professionista ne ha previsti, li trovi già pronti quando tocchi «Sostituisci».'),('Allenamento o riposo','Se la dieta cambia tra un giorno e l’altro, scegli quale segui oggi.'),('Una nota sul pasto','La scrivi lì accanto e parte insieme al diario, quando lo mandi.')]),
 True,poi('E la spesa?','paz-spesa.html','La lista è già pronta'))

pagina('paz-qualita.html','URBIOS, leggere un’etichetta','Nutri-Score, NOVA e Green-Score spiegati, e come leggerli inquadrando un prodotto.',
 apre('Leggere un’etichetta.','Inquadri il codice a barre e vedi cosa c’è dentro.',foto('prodotto','La scheda di uno yogurt, con i tre voti, gli allergeni e i valori per 100 grammi',False))
 +righe('Tre voti, in parole semplici.',[('Nutri-Score','Da A a E. Guarda i valori nutrizionali: fibre e proteine lo alzano, zuccheri, sale e grassi saturi lo abbassano.'),('NOVA','Da 1 a 4. Dice quanto è lavorato un prodotto: 1 è quasi com’era in natura, 4 è molto trasformato.'),('Green-Score','Da A+ a F. Stima quanto pesa sull’ambiente, dal campo alla confezione.')],'Servono a confrontare due prodotti simili.')
 +sez('Da dove arrivano.','Da Open Food Facts, un catalogo aperto a tutti.',palco('mela','Una mela fatta di sferette'))
 +righe('Prima di fidarti.',[('Gli allergeni','Il catalogo può essere incompleto. Se hai un’allergia vale sempre l’etichetta che hai in mano.'),('Il prodotto non c’è','Capita. Leggi la confezione, o prova con un altro codice.'),('Serve la rete','Senza internet il prodotto non si può cercare.')]),
 True,poi('Tutto nel carrello?','paz-spesa.html','La spesa'))

pagina('paz-allenamento.html','URBIOS, allenamento','Gli allenamenti come isole nel cielo, la scheda del giorno e l’universo di tutte le settimane.',
 isole('h1','Ogni allenamento è un’isola.','Toccale: sono quelle dell’app.')
 +sez('Sull’isola c’è la scheda.','Esercizi, serie e ripetizioni di oggi. Poi un tasto solo.',vivo('Palestra|Inizia','scheda','La scheda del giorno con quattro esercizi'))
 +sez('Non sai come si fa?','Tocchi l’esercizio e lo vedi muoversi.',vivo(FOGLIO,'foglio','Lo squat bulgaro che si muove nella scheda'),'paz-esercizi.html','Gli esercizi in 3D')
 +sez('Tutto l’universo.','Ogni settimana ha il suo mondo. In fondo ti aspetta il traguardo.',vivo('Palestra|Universo','universo','Tutte le settimane di allenamento come gruppi di isole'))
 +sez('Ti alleni con me.','Non conta quanto sollevi. Conta che ci sei.',palco('atleta','URBIOS diventa un atleta'))
 +oltre([('paz-esercizi.html','Gli esercizi in 3D','Come si fanno, e come no'),('paz-vivo.html','La seduta dal vivo','Ripetizioni, chili, ritmo e riposo'),('paz-progressi.html','I progressi','Giorni, chili, muscoli e peso')]),
 True,poi('Pronto a cominciare?','paz-tutorial.html','Ecco come si fa'))

pagina('paz-esercizi.html','URBIOS, gli esercizi in 3D','Ogni esercizio della scheda in 3D, da girare e rallentare, con i muscoli che lavorano e gli errori comuni.',
 apre('Come si fa?<br>Così.','Ogni esercizio si muove in 3D.',vivo(TRED,'tre','Lo squat bulgaro in 3D, con i muscoli che lavorano accesi',pigra=False))
 +sez('È già nella tua scheda.','Tocchi l’esercizio e parte da solo. Tocchi la figura e si apre a tutto schermo.',vivo(FOGLIO,'foglio','Lo squat bulgaro che si muove nella scheda'))
 +sez('Meglio non fare così.','Gli errori comuni te li faccio vedere, uno alla volta.',vivo(TRED+'|Errori comuni','errore','Un errore comune nello squat bulgaro, con il punto che ne risente acceso'))
 +righe('Ci puoi giocare.',[('Giralo','Con un dito, da ogni lato. Con due lo avvicini.'),('Rallentalo','Fino a un quarto della velocità.'),('Fermalo','Trascini la barra e resta nel punto che vuoi.'),('Guarda chi lavora','I muscoli si accendono sul corpo, da uomo o da donna.'),('Senza internet','I movimenti della tua scheda si scaricano una volta e restano sul telefono.'),('Hai un dubbio?','I movimenti sono calcolati al computer. Se qualcosa non ti torna, o senti dolore, chiedi a chi ti segue.')])+GRAZIE,
 True,poi('Ti senti pronto?','paz-vivo.html','La seduta dal vivo'))

pagina('paz-vivo.html','URBIOS, la seduta dal vivo','L’app durante l’allenamento: ripetizioni, chili, ritmo e recupero contato.',
 '<div class="buio">'+apre('Allenati con URBIOS.','Una serie alla volta, il resto lo tengo a mente io.',vivo(VIVO,'vivo','La serie in corso: 10 ripetizioni con 70 chili',True,False))
 +sez('Il riposo lo conto io.','Un cerchio che si svuota. Se te ne serve di più, aggiungi 15 secondi.',vivo(VIVO+'|Fatta','recupero','Il riposo che scorre, con i secondi al centro',True,giro=28))
 +sez('Il ritmo si vede.','La pallina scende e sale come il peso. La segui e non conti.',vivo(VIVO+'|Cosa vogliono dire questi numeri','numeri','La spiegazione del ritmo: scende, fermo, sale',True))
 +sez('La panca è occupata?','Da «Altro» passi a un altro esercizio e torni dopo.',vivo(VIVO+'|Altro','altro','L’elenco degli esercizi della seduta',True))+'</div>'
 +righe('Mentre ti alleni.',[('Lo schermo resta acceso','Non devi sbloccare il telefono tra una serie e l’altra.'),('L’ultima volta','Vedi quanto avevi fatto, così sai da dove ripartire.'),('Ti fermi a metà?','Riprendi dalla serie in cui eri.'),('Superserie e drop set','Ti dico io cosa viene dopo, e il riposo parte a fine giro.'),('Senza internet','In palestra non prende quasi mai. Non serve.')]),
 True,poi('E quando hai finito?','paz-progressi.html','I progressi'))

pagina('paz-progressi.html','URBIOS, i progressi','Giorni in palestra, chili sollevati, muscoli allenati e andamento del peso.',
 apre('I progressi si vedono.','Peso, carichi e muscoli, settimana dopo settimana.',vivo('Palestra|Analisi','giorni','Il calendario dei giorni in palestra',pigra=False))
 +sez('Quanto hai sollevato.','I chili di ogni settimana, sommati per te.',vivo('Palestra|Analisi|Serie|Kg','kg','I chili sollevati settimana per settimana'))
 +sez('Cosa hai allenato.','Più è acceso, più ci hai lavorato.',vivo('Palestra|Analisi|Muscoli','muscoli','I muscoli allenati, disegnati sul corpo'))
 +sez('Dove stai crescendo.','Esercizio per esercizio, da quando hai cominciato a oggi.',vivo('Palestra|Analisi|Forza','forza','L’andamento dei chili in un esercizio'))
 +sez('Il peso, senza ansia.','Giri la ghiera, confermi, fatto.',vivo('Peso','peso','La schermata del peso, con la ghiera')),
 True,poi('Vuoi farli vedere?','paz-messaggi.html','Mandali a chi ti segue'))

pagina('paz-tutorial.html','URBIOS, come si inizia','Il primo giorno con l’app, dall’icona sul telefono al primo messaggio.',
 apre('Il primo giorno.','Cinque cose, dieci minuti, poi va da sola.',palco('uovo','Un uovo che si schiude'),apri)
 +sez('1. Mettila sulla Home.','Così si apre come tutte le altre app, anche senza internet.',palco('lei'),'paz-home.html','iPhone e Android, passo per passo')
 +sez('2. Ricevi il piano.','Da «Profilo» apri «Messaggi», poi inquadra il QR sul foglio o incolla il messaggio.',vivo('Profilo|Messaggi','messaggi','La schermata Messaggi, con i tasti Incolla e Inquadra un QR'))
 +sez('3. Segna il primo pasto.','Apri «Pasti», tocca «Segna», conferma.',vivo('Pasti|Segna','pasto','Il pasto aperto, con il tasto Conferma'))
 +sez('4. Vai sulla prima isola.','Apri «Palestra» e tocca «Inizia».',vivo('Palestra','palestra','Le isole della prima settimana'))
 +sez('5. Racconta com’è andata.','Quando vuoi, da «Messaggi» tocchi «Manda».',vivo('Profilo|Messaggi|Manda','manda','La schermata per mandare il diario'),'paz-messaggi.html','Cosa parte, e chi lo legge'),
 True,poi('Qualcosa non torna?','paz-aiuto.html','Aiuto'))

pagina('paz-home.html','URBIOS, mettila sulla Home','Come installare l’app sulla schermata Home di iPhone e Android.',
 apre('Mettila sulla Home.','Un minuto adesso, e poi la apri con un tocco.',vivo('Oggi','casa','La Home dell’app',pigra=False),apri)
 +passi('Su iPhone.',[('Aprila con Safari','Se arrivi da WhatsApp o Instagram, scegli prima «Apri in Safari» dal menù.'),('Tocca il menù accanto all’indirizzo','Poi «Condividi», «Visualizza altro» e «Aggiungi alla schermata Home».'),('Aprila dalla sua icona','Da lì in poi sempre: quella dentro al browser resta separata, con un diario suo.')],'iphone')
 +passi('Su Android.',[('Aprila con Chrome','Se arrivi da un’altra app, scegli prima «Apri in Chrome».'),('Tocca il menù','Poi «Installa app», o «Aggiungi a schermata Home».'),('Trovi l’icona tra le altre app','Da lì si apre a tutto schermo.')],'android')
 +righe('Perché ne vale la pena.',[('Si apre anche senza rete','In palestra, in cantina, in aereo.'),('Tutto lo schermo è suo','Niente barra degli indirizzi in mezzo.'),('Non passa dagli store','Nessuna registrazione, e si aggiorna da sola.')]),
 True,poi('Fatto?','paz-messaggi.html','Ora ricevi il piano'))

pagina('paz-messaggi.html','URBIOS, scriversi col professionista','Come arriva il piano e come mandare il diario a chi ti segue.',
 apre('Tu, chi ti segue, e nessun altro.','Il piano arriva dallo studio, il diario parte da te.',palco('lei'))
 +sez('Il piano arriva.','Su un foglio col QR, o in un messaggio. Tu inquadri, o incolli.',vivo('Profilo|Messaggi','messaggi','La schermata Messaggi, con i tasti Incolla e Inquadra un QR'))
 +sez('Il diario parte.','Tocchi «Manda» e scegli la chat. Solo quando vuoi tu.',vivo('Profilo|Messaggi|Manda','manda','La schermata per mandare il diario al professionista'))
 +righe('Cosa c’è nel messaggio.',[('Allenamenti','Quelli fatti, con chili e fatica.'),('Pasti e peso','Solo quello che hai segnato.'),('Note','Quelle che hai scritto accanto a pasti ed esercizi.'),('Il tuo nome no','Al suo posto c’è un codice.')],'È cifrato: chi lo intercetta vede solo lettere a caso.')
 +oltre([('sicurezza.html','Come sono protetti i dati','Cosa esce dal telefono e cosa no')]),
 True,poi('Ti serve una mano?','paz-aiuto.html','Aiuto'))

pagina('paz-telefono.html','URBIOS, cambiare telefono','Come portare piani e diario su un telefono nuovo, con un backup.',
 apre('Telefono nuovo, stesso diario.','Un file, e ti porti dietro tutto.',vivo('Profilo|Backup','backup','La schermata del backup, con il tasto Salva',pigra=False))
 +passi('Dal vecchio al nuovo.',[('Sul vecchio, salva','Da «Profilo» apri «Backup» e tocca «Salva», poi «Salva su File».'),('Mandati il file','Con AirDrop, iCloud Drive o come preferisci.'),('Sul nuovo, carica','Metti l’app sulla Home, aprila dalla sua icona e scegli «Carica un backup».')])
 +righe('Tre cose da sapere.',[('Il file non è cifrato','Chi lo apre può leggerlo. Tienilo in un posto tuo.'),('Senza backup il diario si perde','Vive solo nel telefono. Per questo ogni due settimane te lo ricordo.'),('Il piano invece torna','Chi ti segue può rimandartelo quando vuole.')])
 +sez('Dove lo trovi.','Tutto quello che riguarda te sta in «Profilo».',vivo('Profilo','profilo','Il profilo, con le voci Messaggi, Backup e Privacy')),
 True,poi('Tutto a posto?','paz-aiuto.html','Aiuto'))

D=[('Quanto costa?','Niente. Non ci sono abbonamenti e non serve un account.','costo'),
('Serve un professionista?','Sì, il piano lo prepara chi ti segue. Se vuoi solo dare un’occhiata, <a class="dopo" href="paz-prova.html">provala qui</a>.','serve'),
('Quanto è privata?','I dati restano cifrati sul tuo telefono, e niente esce finché non lo mandi tu. L’app non chiede una password: a proteggerla è il blocco del telefono, quindi tienilo attivo.','privata'),
('Il mio professionista vede quello che segno?','Solo se tocchi «Manda». Parte un messaggio cifrato che può aprire soltanto chi ti segue. <a class="dopo" href="paz-messaggi.html">Come funziona</a>','manda'),
('E se cambio telefono?','Salvi un backup e lo riapri su quello nuovo. <a class="dopo" href="paz-telefono.html">Passo per passo</a>','telefono'),
('Funziona senza internet?','Sì, dopo la prima apertura. La rete serve per leggere le etichette e per scaricare, una volta sola, i movimenti in 3D della tua scheda.','rete'),
('Ho due diari diversi, perché?','Hai usato l’app sia nel browser sia dall’icona: sono separate. Tieni quella sulla Home.','due'),
('Il QR non si legge.','Avvicinati piano, con più luce e il foglio disteso. Se i codici sono più di uno, inquadrali tutti. In alternativa fatti mandare il messaggio e incollalo.','qr')]
pagina('paz-aiuto.html','URBIOS, aiuto per chi segue un piano','Costi, privacy, cambio telefono e uso senza internet.',
 apre('Una mano?','Le risposte brevi sono qui sotto.',palco('lei'))
 +'<section class="sez pag" style="padding-top:0"><div class="domande">'+''.join(f'<details id="{i}"><summary>{a}</summary><p>{b}</p></details>' for a,b,i in D)+'</div></section>\n'
 +oltre([('paz-tutorial.html','Il primo giorno','Cinque cose per cominciare'),('paz-home.html','Mettila sulla Home','iPhone e Android'),('paz-telefono.html','Cambiare telefono','Portati dietro il diario')]),
 True,poi('Tutto chiaro?','paz-tutorial.html','Come si inizia'))

pagina('paz-prova.html','URBIOS, prova l’app','La demo dell’app per i pazienti, con dati finti, dentro il sito.',f"""<section class="pag due simula"><div class="testo"><h1>Provala qui.</h1><p>Tocca tutto quello che vuoi: i dati sono finti e non si salva niente.</p><div class="fai"><a class="tasto" href="paziente/patient.html">Usa l’app vera</a><a class="dopo" href="paz-tutorial.html">Come si inizia</a></div></div><div class="tel"><div class="scocca"><i></i><i></i><i></i><i></i><div class="vetro"><iframe src="paziente/demo.html" title="Demo dell’app per i pazienti" allow="camera; clipboard-read; clipboard-write; screen-wake-lock"></iframe></div></div></div></section>""",True,None,"""<script>
// l’app gira alla misura di un iPhone vero e si rimpicciolisce insieme alla cornice
new ResizeObserver(function(e){e[0].target.style.setProperty('--scala',e[0].contentRect.width/402)}).observe(document.querySelector('.simula .vetro'));
</script>
""")
