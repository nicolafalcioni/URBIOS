import re,os
from paz import *
S0=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pro-sorgente.html')).read()
B=re.search(r'<main>\n(.*)\n</main>',S0,re.S).group(1)
Z={re.search(r'id="([\w-]+)"',x).group(1) if 'id="' in x[:90] else re.search(r'<h[12]>([^<]*)',x).group(1):x for x in re.findall(r'<section.*?</section>',B,re.S)}
NOTA=re.search(r'<p class="pag nota".*?</p>',B).group(0); JS=re.search(r"<script>\n\(function\(\)\{var b=.*?</script>\n",S0,re.S).group(0)
PRO='<a class="tasto" href="professionista/">Apri il programma</a>'
def poi(t,h,n): return fondo(t,PRO+dopo(h,n))
def fogli(nome,*l): return f'<a class="fogli vista" href="pdf/{nome}.pdf" target="_blank" rel="noopener">'+''.join(img(f'stampa/{nome}-{n+1}.webp',a) for n,a in enumerate(l))+'</a>'
def dentro(k): return re.search(r'</div>(<(?:div|a) class="(?:biva|fogli).*)</section>',Z[k],re.S).group(1)
P=lambda f,t,d,c,q,js='': pagina(f,'URBIOS, '+t,d,c,False,q,js)

pagina('professionisti.html','URBIOS per i professionisti','Visite, piani alimentari, schede di allenamento, stampa, agenda e fatture in un programma gratuito, senza account.',
 apre('Tutto lo studio, qui.','Dalla visita al piano, fino al telefono del paziente.',mc('storico','Lo storico di un paziente nel programma: peso, visite e piani',None),PRO+dopo('installa.html','Installalo'))
 +sez('La visita, un passo alla volta.','Anamnesi, misure, pliche, BIVA ed esami.',mc('misure','Le misure di una visita, con i valori della volta prima'),'pro-visita.html','La visita')
 +sez('La dieta si fa i conti da sola.','Calorie e nutrienti si aggiornano mentre scrivi.',mc('dieta','Il menù di una dieta, con calorie e nutrienti di ogni pasto','menu'),'pro-dieta.html','La dieta')
 +sez('Gli esercizi si muovono.','In 3D, con i muscoli accesi e gli errori da evitare.',mc('movimento','La panca piana in 3D nel programma, con i muscoli che lavorano accesi'),'pro-esercizi.html','Gli esercizi in 3D')
 +sez('Hai mai pensato di lavorare solo dall’iPhone?','Ora puoi. Tutto lo studio nel palmo della mano.',tf('agenda','L’agenda della giornata sul telefono'),'pro-telefono.html','Solo dal telefono')
 +sez('Su carta è un’altra cosa.','Piani, documenti e fatture, con la tua firma.',fogli('energia','La copertina di un piano stampato','Il report di una visita stampato'),'pro-stampa.html','Stampa e documenti')
 +Z['prova']+Z['Domande.'].replace('class="sez pag"','class="sez pag" id="domande"'),False,fondo('Il primo paziente ti aspetta.',PRO+dopo('tutorial.html','Impara a usarlo')))

P('pro-visita.html','la visita','Anamnesi, misure, pliche, BIVA ed esami: la visita passo per passo.',
 apre('Una visita, sette passi.','Te li metto davanti uno alla volta.',mc('visita','Il primo passo della visita: l’anamnesi'))
 +sez('Accanto, il numero di prima.','Scrivi la misura nuova e vedi subito quella vecchia.',mc('misure','Le misure del corpo, con i valori della visita precedente'))
 +sez('La BIVA, anche in 3D.','Il punto del paziente dentro le ellissi, o in cima alla campana.',dentro('visite'))
 +sez('Gli esami, già divisi.','Fegato, reni, tiroide, vitamine: apri solo quello che ti serve.',mc('esami','Gli esami del sangue divisi per gruppo'))
 +sez('Il referto è un PDF?','Lo leggo io. Tu controlli i valori e scegli quali inserire.',mc('referto','I valori letti da un referto in PDF, da controllare prima di inserirli'))
 +sez('Alla fine, una pagina sola.','Peso, pressione ed esami, ognuno con il suo intervallo.',tf('riepilogo','Il riepilogo di una visita, con gli esami del sangue'))
 +righe('Meno errori.',[('Il referto resta da te','Il PDF si legge sul tuo computer, e da lì non esce. Se è una scansione, i valori si scrivono a mano.'),('È il paziente giusto?','Se nel referto non trovo il cognome, te lo dico.'),('Il codice fiscale','Se c’è un errore, o non torna con nome e data di nascita, lo vedi appena lo scrivi.')])
 +oltre([('pro-biva.html','La bioimpedenza','Acqua, cellule, muscolo e grasso'),('pro-analisi.html','L’analisi clinica','Il corpo prende la forma delle misure'),('pro-progressi.html','I progressi','Da visita a visita')]),poi('E adesso il piano.','pro-dieta.html','La dieta'))

P('pro-biva.html','la bioimpedenza','Acqua, massa cellulare, muscolo e grasso stimati dalla bioimpedenza, con il vettore dentro le ellissi.',
 apre('Due numeri, e il corpo si racconta.','Da resistenza e reattanza stimo acqua, cellule, muscolo e grasso.',mc('biva','Le stime della bioimpedenza: acqua, massa cellulare, muscolo e angolo di fase'))
 +righe('Cosa ci leggi.',[('Acqua','Quanta ce n’è, dentro e fuori dalle cellule.'),('Cellule','La massa cellulare, e quanto conta nella massa magra.'),('Muscolo','I chili di tutto il corpo, e quelli di braccia e gambe.'),('Grasso','I chili e la percentuale.'),('Angolo di fase','Accanto alla mediana di chi ha la stessa età.')])
 +sez('Il vettore, anche in 3D.','Il punto del paziente dentro le ellissi, o in cima alla campana.',dentro('visite'))
 +righe('Prima di fidarti.',[('Sono stime','Accanto alle principali c’è scritto di quanto possono sbagliare.'),('Chi si allena molto','Ha formule e riferimenti suoi. Basta una spunta.'),('Quando non valgono','In gravidanza e con gli edemi. Sotto i 12 anni non te le mostro.'),('Come va misurata','Mano-piede, a 50 kHz.')]),poi('E il resto del corpo?','pro-analisi.html','L’analisi clinica'))

P('pro-analisi.html','l’analisi clinica','Composizione corporea, rischi e somatotipo, con il corpo che prende la forma delle misure.',
 apre('Dai numeri al corpo.','Il modello prende la forma delle misure.',mc('analisi','L’analisi clinica avanzata: il corpo con le circonferenze e gli indici'))
 +righe('Cosa ci leggi.',[('Composizione','Quanta massa grassa, quanta magra, e dove cade sulla scala.'),('Rischio','Vita, fianchi e altezza messi in rapporto tra loro.'),('Somatotipo','Un punto sulla somatocarta, da confrontare con la visita dopo.'),('Stampa','I grafici si stampano, da soli o con il referto.')])
 +sez('L’acqua e le cellule.','Con la bioimpedenza vedi idratazione e massa cellulare.',mc('biva','Le stime della bioimpedenza: acqua, massa cellulare, muscolo e angolo di fase'),'pro-biva.html','La bioimpedenza'),poi('E nel tempo?','pro-progressi.html','I progressi'))

P('pro-progressi.html','i progressi','Peso, misure e piani di ogni paziente nel tempo, anche da mostrare in studio.',
 apre('Da visita a visita.','Peso, misure e piani, in ordine di tempo.',mc('storico','Lo storico di un paziente: il peso e le visite'))
 +sez('Lo capisce anche chi hai davanti.','Giri lo schermo e mostri una misura alla volta.',mc('mostra','La schermata da mostrare al paziente: il peso è sceso di 9,9 kg'))
 +sez('E tra una visita e l’altra?','Il paziente ti manda pesi, pasti e serie fatte, quando vuole.',vivo('Profilo|Messaggi|Manda','manda','La schermata con cui il paziente manda il suo diario'),'per-i-pazienti.html','L’app del paziente')
 +righe('Quando ti arriva.',[('Va al suo posto','Allenamenti, pasti, peso e note entrano nella cartella del paziente con un tasto.'),('Lo ritrovi mentre lavori','Le sue note compaiono accanto alla dieta e alla scheda che stai scrivendo.')]),poi('Si riparte dal piano.','pro-dieta.html','La dieta'))

P('pro-dieta.html','la dieta','Il piano alimentare con calorie e nutrienti calcolati mentre scrivi, e la consegna al paziente.',
 apre('La dieta si fa i conti da sola.','Calorie e nutrienti si aggiornano mentre scrivi.',mc('dieta','Il menù di una dieta, con calorie e nutrienti di ogni pasto','menu'))
 +sez('Il giorno non torna?','«Sistema i grammi» tiene gli stessi alimenti e propone altre quantità, spostandole il meno possibile.',mc('grammi','Sistema i grammi: come cambia il giorno e quali alimenti aumentano o diminuiscono'))
 +sez('Quanto è buona, questa dieta?','Glicemia, dieta mediterranea, infiammazione: dieci indici, ognuno con il suo disegno.',mc('indici','Dieci indici sulla qualità della dieta'),'pro-indici.html','L’analisi della dieta')
 +sez('Le mele non piacciono?','Ogni alimento può avere i suoi sostituti, con i grammi già rifatti.',palco('mela tazza ciotola','Una mela, una tazza, una ciotola'))
 +sez('Pronta da consegnare.','Obiettivo, nutrienti e pasti in un foglio solo.',tf('dieta','Il piano finito, con la ripartizione dei nutrienti'))
 +sez('Poi va in tasca.','Con un QR o con un messaggio, il paziente la apre così.',vivo('Pasti|Dieta','dieta','La dieta del giorno nell’app del paziente'),'per-i-pazienti.html','L’app del paziente')
 +oltre([('pro-ricette.html','Le ricette','Il tuo ricettario, già pesato'),('pro-ai.html','URBIOS AI','Le domande giuste, il testo già pronto')]),poi('E poi ci si allena.','pro-scheda.html','La scheda di allenamento'))

P('pro-indici.html','l’analisi della dieta','Dieci indici sulla qualità della dieta, con vitamine e minerali confrontati con il fabbisogno.',
 apre('La dieta, letta fino in fondo.','Dieci indici in una schermata, un disegno per ognuno.',mc('indici','Dieci indici sulla qualità della dieta'))
 +sez('Ne tocchi uno, e si spiega.','Cosa vuol dire, quali alimenti pesano di più, da quale studio arriva.',mc('indice','L’indice mediterraneo aperto, con gli alimenti che lo abbassano'))
 +sez('Vitamine e minerali, tutti insieme.','La linea è il fabbisogno del giorno. Vedi subito cosa sistemare, e con quali alimenti.',mc('nutrienti','Macro, vitamine e minerali della dieta, con quello che c’è da sistemare'))
 +righe('I dieci indici.',[('Glicemia','Indice e carico glicemico, pasto per pasto.'),('Nutrienti','Quanti ne copre il piano, in proporzione alle calorie.'),('Mediterranea','Quanto il piano somiglia alla dieta mediterranea.'),('Infiammazione','Cosa la spegne e cosa la accende.'),('Grassi e arterie','Una lancetta tra l’olio d’oliva e il burro.'),('Colesterolo e saturi','Un cuore che si riempie, con il limite segnato.'),('Omega 6 e 3','Due gocce, e il rapporto tra loro.'),('Nutraceutica','Dodici famiglie di alimenti: quali ci sono e quali mancano.'),('Acidi e basi','Il carico acido per i reni, su una bilancia.'),('Antiossidanti','Gli alimenti che ne portano di più.')])
 +righe('Prima di fidarti.',[('Manca un dato?','Lo vedi scritto. Non lo faccio passare per una carenza.'),('Da dove vengono','Vitamine e minerali si confrontano con i riferimenti europei EFSA. Ogni indice riporta la sua fonte.'),('Sono stime','Aiutano a leggere il piano. A decidere sei tu.')]),poi('E poi ci si allena.','pro-scheda.html','La scheda di allenamento'))

P('pro-scheda.html','la scheda di allenamento','Esercizi, serie, carichi e i muscoli che lavorano, settimana per settimana.',
 apre('La scheda, senza foglio di calcolo.','Esercizi, serie, carichi e fatica.',mc('scheda','Una scheda di allenamento nel programma','esercizio'))
 +sez('Gli esercizi si muovono.','Ne trovi 682, e li guardi in 3D prima di sceglierli.',mc('movimento','La panca piana in 3D nel programma, con i muscoli che lavorano accesi'),'pro-esercizi.html','Gli esercizi in 3D')
 +sez('Vedi chi lavora.','Più un muscolo è scuro, più lo stai allenando.',img('pro-muscoli.webp','Il corpo davanti e dietro: più un muscolo lavora nella scheda, più è scuro',cl='figura'))
 +sez('La scrivi anche a bordo sala.','Dal telefono, mentre guardi come si muove.',tf('scheda','La scheda di allenamento sul telefono'))
 +sez('E in palestra si apre così.','Una serie alla volta, con il recupero che parte da solo.',vivo(VIVO,'vivo','L’allenamento dal vivo nell’app del paziente',True),'paz-vivo.html','La seduta dal vivo',cl=' buio'),poi('E in cucina?','pro-ricette.html','Le ricette'))

P('pro-esercizi.html','gli esercizi in 3D','682 esercizi da cercare e filtrare, in 3D, con i muscoli che lavorano e gli errori comuni.',
 apre('Gli esercizi, in 3D.','Li giri, li rallenti, li fermi dove vuoi.',mc('movimento','La panca piana in 3D nel programma, con i muscoli che lavorano accesi'))
 +sez('Anche quelli fatti male.','Gli errori comuni si vedono sul corpo, con il punto che ne risente.',mc('errore','La panca piana con i gomiti troppo larghi: spalle e gomiti si accendono di rosso'))
 +sez('Lo trovi subito.','682 esercizi, da filtrare per muscolo, tipo e attrezzo.',mc('catalogo','Il catalogo degli esercizi, filtrato sul petto'))
 +sez('La macchina è occupata?','Tocchi «Cambia»: i più simili sono in cima, serie e ripetizioni restano.',mc('cambia','Gli esercizi più simili alla panca piana'))
 +sez('Quali muscoli lavorano?','Te lo segno per ogni esercizio. Nella panca piana, per esempio, lavorano il petto medio e quello basso, mentre quello alto aiuta.',mc('muscoli','Le parti del corpo che lavorano nella panca piana'))
 +sez('E il paziente?','Tocca l’esercizio nella sua scheda, e lo vede muoversi.',vivo(TRED,'tre','Lo squat bulgaro in 3D nell’app del paziente'),'paz-esercizi.html','Gli esercizi nell’app')
 +righe('Buono a sapersi.',[('Non trascuri niente','L’analisi conta le serie della settimana per ogni parte del muscolo. Se il petto alto resta indietro, lo vedi.'),('Un esercizio tutto tuo','Indichi i muscoli con un tocco, e vale nei conti, nei filtri e nell’app del paziente.'),('Le tue foto','Se le hai caricate, nel programma restano quelle.'),('Ne manca uno','L’ab wheel. Tutti gli altri si muovono.'),('Come sono fatti','I movimenti sono calcolati al computer. Mostrano il gesto, non sostituiscono chi lo insegna.')])+GRAZIE,poi('Pronto a scriverla?','pro-scheda.html','La scheda di allenamento'))

P('pro-ricette.html','le ricette','Le tue ricette con calorie e nutrienti per porzione, il ricettario e i menù da stampare.',
 apre('Le tue ricette, già pesate.','Calorie e nutrienti per porzione, senza conti.',mc('chef','Il ricettario nel programma'))
 +sez('Cosa pesa davvero.','Vedi quale ingrediente porta più calorie, e lo cambi.',mc('ricetta','Una ricetta con gli ingredienti e le calorie'))
 +sez('Un passo alla volta.','In cucina leggi solo quello che stai facendo.',mc('cucina','La ricetta un passo alla volta, a tutto schermo'))
 +sez('Diventano un libro.','Il ricettario si stampa con la tua firma.',dentro('ricettario'))
 +sez('Oppure un menù.','Per una cena o un matrimonio, con le calorie di ogni piatto e le versioni senza glutine.',dentro('menu')),poi('Ti serve una mano?','pro-ai.html','URBIOS AI'))

P('pro-ai.html','URBIOS AI','URBIOS AI prepara il testo per l’assistente che preferisci, senza inviare niente.',
 apre('La visita, raccontata.','Ti faccio le domande e preparo il testo per l’assistente che preferisci.',mc('ai','URBIOS AI spiega i passi prima di cominciare'))
 +passi('Come funziona.',[('Rispondi','Una domanda per volta, come se la visita la raccontassi a un collega.'),('Copi e incolli','Il testo lo porti tu dal tuo assistente. Prima di incollarlo, leggi cosa c’è scritto.'),('Controlli','La risposta torna qui campo per campo. Si salva solo quello che approvi.')])
 +sez('Anche per una ricetta.','Dici cosa vuoi cucinare, e i valori escono già calcolati.',mc('ai-ricetta','URBIOS AI per creare una ricetta'))
 +'<section class="sez pag"><h2>Domande.</h2>'+domande([('URBIOS AI invia i dati a qualcuno?','No, URBIOS AI prepara solo il testo.'),('Quale assistente posso usare?','Quello che vuoi, basta che accetti un testo incollato.'),('Posso portarci i dati vecchi?','Sì: misure, visite, menù, schede e ricette. I passi sono sempre questi tre.'),('E se non lo voglio usare?','Non cambia niente: visita, dieta e scheda si scrivono anche a mano.')])+'</section>\n',poi('E il resto della giornata?','pro-studio.html','Lo studio'))

P('pro-studio.html','lo studio','Agenda, contabilità e fatture nello stesso programma delle visite.',
 apre('La giornata, in ordine.','Appuntamenti in studio e in palestra.',mc('agenda','L’agenda del giorno'))
 +sez('O tutta la settimana.','Giorno, settimana e mese, con un colore per ogni sede.',mc('settimana','L’agenda della settimana'))
 +sez('Chi deve ancora pagare?','Entrate, spese e sospesi, senza cercare tra i fogli.',mc('conti','La contabilità dello studio'))
 +sez('La fattura nasce dalla visita.','La stampi subito. Non è una fattura elettronica.',mc('fatture','L’elenco delle fatture'))
 +oltre([('pro-telefono.html','Solo dal telefono','Lo studio nel palmo della mano'),('pro-stampa.html','Stampa e documenti','Dieci stili, consensi e fatture')]),poi('E se bastasse il telefono?','pro-telefono.html','Solo dal telefono'))

pp=lambda k:Z[k].replace('class="sez pag due gira"','class="sez pag due app gira"').replace('class="sez pag due"','class="sez pag due app"')
P('pro-telefono.html','solo dal telefono','Tutto lo studio nel palmo della mano, su iPhone e Android.',
 apre('Hai mai pensato di lavorare solo dall’iPhone?','Ora puoi. Tutto lo studio nel palmo della mano, sempre con te, ovunque.',tf('home','L’elenco dei pazienti sul telefono'))
 +sez('In visita.','Le misure si scrivono con il pollice, accanto a quelle della volta prima.',tf('misure','Le misure di una visita sul telefono'))
 +sez('Tra una visita e l’altra.','La giornata in tasca, con sedi e orari.',tf('agenda','L’agenda della giornata sul telefono'))
 +sez('Funziona anche su Android.','E il computer puoi dimenticarlo.',tf('storico','La storia di un paziente sul telefono'))
 +Z['stretto']+pp('iphone').replace(' gira','')+pp('senza-rete').replace(' app"',' app gira"')+NOTA,poi('E quando serve la carta?','pro-stampa.html','Stampa e documenti'))

P('pro-stampa.html','stampa e documenti','Dieci stili di stampa, documenti e fatture con la tua firma.',
 Z['stampa'].replace('class="sez pag due"','class="pag due app apre"').replace('<h2>Dieci modi di stamparla.</h2>','<h1>Su carta è un’altra cosa.</h1><p>Scegli uno dei dieci stili.</p>')
 +pp('documenti')+pp('fattura')
 +sez('Anche dal telefono.','Il foglio esce pulito, senza l’indirizzo del sito e la data in fondo.',tel('pro-tel-stampa.webp','Il centro stampa sul telefono'))
 +oltre([('pro-ricette.html','Il ricettario e i menù','Le tue ricette, da regalare'),('pro-studio.html','Agenda e contabilità','Il resto della giornata')]),poi('Pronto a provarlo?','installa.html','Mettilo sul computer'),JS)

import uni
pagina('index.html','URBIOS','Diete, allenamenti e visite in un posto solo: l’app per chi segue un piano e il programma per chi lo prepara.',f'''<section class="ingresso">
<div class="pag due"><div class="testo"><h1>Ciao,<br>sono URBIOS.</h1><p>Da una parte c’è il professionista, dall’altra chi segue il piano. In mezzo ci sono io.</p></div>{palco('lei')}</div>
<div class="porte"><a class="porta" href="per-i-pazienti.html">Sono un paziente{FRE}</a><a class="porta" href="professionisti.html">Sono un professionista{FRE}</a></div>
</section>
'''+(LATO.__setitem__(0,0) or '')
 +sez('Il piano nasce qui.','Il professionista fa la visita e scrive la dieta. I conti li tengo io.',mc('dieta','Il menù di una dieta nel programma, con calorie e nutrienti',None),'professionisti.html','Il programma')
 +sez('E arriva qui.','Un QR o un messaggio, e il pasto di oggi è già sul telefono.',vivo('Pasti','pasti','La colazione nell’app del paziente'),'per-i-pazienti.html','L’app')
 +sez('A colazione divento una tazza.','A pranzo una ciotola, a cena una luna.',palco('tazza mela ciotola luna','Le figure dei pasti: una tazza, una mela, una ciotola, una luna'))
 +isole('h2','Ogni allenamento è un’isola.','Una al giorno, settimana dopo settimana.',dopo('paz-allenamento.html','Allenamento'))
 +sez('E se non sai come si fa?','Lo guardi. Ogni esercizio si muove in 3D.',vivo(TRED,'tre','Lo squat bulgaro in 3D nell’app'),'paz-esercizi.html','Gli esercizi in 3D')
 +sez('Lo apre solo chi ti segue.','Quando vuoi mandi com’è andata, con un messaggio cifrato.',palco('aereo','Un aeroplanino di carta che vola'),'sicurezza.html','Come sono protetti i dati')
 +uni.invito()
 +sez('Vengo dall’Università di Urbino.','Gratis, senza account e senza abbonamenti.',palco('uovo','Un uovo che si schiude'),'chi-siamo.html','Chi c’è dietro'),None,None,'',uni.STILE)

import grazie; grazie.fai()
mete=re.search(r'<ul><li><a href="per-i-pazienti.*?</ul>\n<ul>.*?</ul>',fondo(),re.S).group(0)
for f,a in [('sicurezza.html',False),('chi-siamo.html',None),('installa.html',False),('tutorial.html',False),('aspetti.html',False)]:
    s=open(S+f).read().replace('paz-tutorial.html#home','paz-home.html'); n=re.sub(r'<header class="testa">.*?</header>',lambda m:testa(f,a),s,1,re.S); n=re.sub(r'<ul>\s*<li><a href="per-i-pazienti.html">Pazienti</a></li>(?:(?!</footer>).)*?</ul>\s*<ul>.*?</ul>',lambda m:mete,n,1,re.S); open(S+f,'w').write(n)

# l'anteprima che compare quando si manda il link (WhatsApp, Messaggi…): vuole indirizzi interi
import glob,html
RETE='https://nicolafalcioni.github.io/URBIOS/'
for p in glob.glob(S+'*.html'):
    s=open(p).read(); d=re.search(r'<meta name="description" content="(.*?)">\n',s)
    if not d: continue
    f=os.path.basename(p); t=re.search(r'<title>(.*?)</title>',s).group(1)
    s=re.sub(r'<meta (?:property="og:|name="twitter:)[^>]*>\n','',s)
    og=''.join(f'<meta property="og:{k}" content="{v}">\n' for k,v in [('type','website'),('locale','it_IT'),('site_name','URBIOS'),('title',t),('description',d.group(1)),('url',RETE+('' if f=='index.html' else f)),('image',RETE+'img/anteprima.jpg'),('image:width','1200'),('image:height','630')])+'<meta name="twitter:card" content="summary_large_image">\n'
    open(p,'w').write(s.replace(d.group(0),d.group(0)+og,1))
