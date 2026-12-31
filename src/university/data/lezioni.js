// Lezioni brevi per chi prepara una tesi sperimentale in nutrizione o dietistica.
export const LEZIONI = [
  {
    id: 'domanda', gruppo: 'La tesi', titolo: 'Dalla curiosità alla domanda di ricerca', minuti: 3,
    parti: [
      { t: 'Partire da un dubbio', p: [
        'Una tesi nasce spesso da una curiosità: «La dieta mediterranea aiuta gli sportivi?». Così è troppo ampia per essere studiata.',
        'Prima cerca cosa è già noto. Poi restringi: quali persone, quale intervento o esposizione, quale misura.'
      ] },
      { t: 'Lo schema PICO', p: ['PICO aiuta a scrivere una domanda precisa.'], elenco: [
        'P, popolazione: chi studi',
        'I, intervento o esposizione: che cosa fai o osservi',
        'C, confronto: rispetto a che cosa',
        'O, outcome: che cosa misuri, con quale strumento e quando'
      ] },
      { t: 'L’ipotesi', p: [
        'L’ipotesi è la risposta che ti aspetti, scritta prima di raccogliere i dati. Deve poter essere smentita.',
        'L’ipotesi nulla dice, di solito, che non c’è differenza o associazione. Scegli un outcome principale: gli altri sono secondari.'
      ] },
      { t: 'Esempio', p: [
        '«Negli studenti universitari che fanno colazione di rado (P), un intervento educativo di 8 settimane (I), rispetto a nessun intervento (C), aumenta i giorni a settimana con colazione (O)?»',
        'Controlla anche la fattibilità: hai abbastanza tempo, persone e strumenti?'
      ] }
    ],
    domande: [
      { q: 'In PICO, la lettera O indica:', opzioni: ['L’esito che misuri', 'L’obiettivo della tesi in generale', 'L’operatore che misura'], giusta: 0, perche: 'O sta per outcome: la variabile su cui cerchi la risposta.' },
      { q: 'Quando va scritta l’ipotesi principale?', opzioni: ['Dopo aver visto i risultati', 'Prima di raccogliere i dati', 'Durante la discussione'], giusta: 1, perche: 'Se la scegli dopo aver visto i dati, rischi di presentare un risultato casuale come previsto.' },
      { q: 'Quale domanda è meglio formulata?', opzioni: ['Le fibre fanno bene?', 'Cosa mangiano i giovani?', 'Negli adulti stitici, 4 settimane con più fibre, rispetto alla dieta abituale, aumentano le evacuazioni settimanali?'], giusta: 2, perche: 'Indica popolazione, intervento, confronto, outcome e tempo.' }
    ]
  },
  {
    id: 'disegni', gruppo: 'La tesi', titolo: 'I disegni di studio', minuti: 4,
    parti: [
      { t: 'Studi trasversali e caso-controllo', p: [
        'Lo studio trasversale fotografa un gruppo in un solo momento. Descrive frequenze e associazioni, ma di solito non dice che cosa è venuto prima.',
        'Il caso-controllo parte da chi ha una condizione e da chi non l’ha, poi ricostruisce le esposizioni passate. È utile per condizioni rare, ma il ricordo e la scelta dei controlli possono distorcere i risultati.'
      ] },
      { t: 'Studi di coorte', p: [
        'La coorte classifica le persone per esposizione e le segue nel tempo. Mostra che l’esposizione precede l’esito e permette di stimare il rischio.',
        'Resta osservazionale: altri fattori, detti confondenti, possono spiegare l’associazione.'
      ] },
      { t: 'Prima e dopo, e randomizzato', p: [
        'Nello studio prima e dopo senza controllo misuri le stesse persone due volte. Vedi un cambiamento, ma non puoi attribuirlo con sicurezza all’intervento: possono contare il tempo, la stagione, l’effetto di essere osservati o la regressione verso la media.',
        'Nel randomizzato controllato il caso assegna i gruppi. È il disegno più adatto a valutare una causa, se è condotto bene: perdite, scarsa aderenza e mancanza di cecità possono indebolirlo.'
      ] },
      { t: 'Esempio', p: [
        'Misuri oggi consumo di bibite zuccherate e peso in un gruppo di adolescenti. Se sono associati, non puoi dire che le bibite hanno causato il peso: correlazione non è causa.'
      ] }
    ],
    domande: [
      { q: 'Uno studio trasversale trova che chi salta la colazione ha un BMI più alto. Puoi concludere che:', opzioni: ['Saltare la colazione fa ingrassare', 'Le due cose sono associate in quel campione', 'Fare colazione fa dimagrire'], giusta: 1, perche: 'La direzione potrebbe essere inversa, oppure un terzo fattore potrebbe spiegare entrambe.' },
      { q: 'Quale disegno assegna l’intervento a caso?', opzioni: ['Coorte', 'Caso-controllo', 'Randomizzato controllato'], giusta: 2, perche: 'La randomizzazione tende a distribuire in modo equilibrato anche i fattori che non hai misurato, soprattutto con campioni ampi.' },
      { q: 'Il limite principale di un prima e dopo senza gruppo di controllo è:', opzioni: ['Non sai se il cambiamento dipende dall’intervento', 'Non puoi misurare due volte', 'Non puoi usare statistiche'], giusta: 0, perche: 'Senza confronto non vedi che cosa sarebbe successo senza intervento.' }
    ]
  },
  {
    id: 'campione', gruppo: 'La tesi', titolo: 'Campione, criteri e gruppi', minuti: 3,
    parti: [
      { t: 'Chi può entrare', p: [
        'I criteri di inclusione dicono chi può partecipare. I criteri di esclusione tolgono chi ha condizioni che confonderebbero i risultati o renderebbero rischiosa la partecipazione.',
        'Scrivili prima di iniziare e applicali a tutti allo stesso modo.'
      ] },
      { t: 'Quante persone', p: [
        'La numerosità si calcola prima, con il relatore o uno statistico. Servono la differenza minima che conta, la variabilità attesa, il livello di significatività e la potenza.',
        'Prevedi che qualcuno abbandoni. Se il campione è di convenienza, per esempio i tuoi compagni di corso, dichiaralo: i risultati si estendono ad altri con cautela.'
      ] },
      { t: 'Formare i gruppi', p: [
        'Assegnare a caso non vuol dire alternare o scegliere «a sensazione». Usa una sequenza generata dal computer, possibilmente tenuta nascosta a chi arruola.',
        'Il campionamento casuale decide chi entra nello studio. L’assegnazione casuale decide in quale gruppo va. Sono due cose diverse.'
      ] },
      { t: 'Esempio', p: [
        'Studi un intervento sul consumo di legumi in adulti da 18 a 65 anni. Escludi chi ha allergie ai legumi e chi segue già una dieta prescritta. Poi assegni i partecipanti a due gruppi con una lista casuale a blocchi.'
      ] }
    ],
    domande: [
      { q: 'L’assegnazione casuale serve a:', opzioni: ['Rendere il campione rappresentativo di tutta la popolazione', 'Rendere confrontabili i gruppi', 'Ridurre il numero di partecipanti'], giusta: 1, perche: 'La rappresentatività dipende da come recluti, non da come assegni.' },
      { q: 'I criteri di inclusione vanno definiti:', opzioni: ['Prima del reclutamento', 'Dopo l’analisi', 'Caso per caso'], giusta: 0, perche: 'Cambiarli in corso d’opera può introdurre distorsioni.' },
      { q: 'Quale di queste informazioni NON entra nel calcolo della numerosità?', opzioni: ['La differenza attesa e la variabilità', 'La significatività e la potenza', 'Quante persone hai a disposizione'], giusta: 2, perche: 'La disponibilità limita la fattibilità, ma non dice se il campione permette di rispondere alla domanda.' }
    ]
  },
  {
    id: 'etica', gruppo: 'La tesi', titolo: 'Consenso, comitato etico e privacy', minuti: 3,
    parti: [
      { t: 'Prima di tutto, i permessi', p: [
        'Chiedi al relatore se serve il parere del comitato etico o un’altra autorizzazione. Le regole precise le dà l’ateneo, e va fatto prima di raccogliere qualunque dato.'
      ] },
      { t: 'Il consenso informato', p: ['Chi partecipa deve capire che cosa accetta. L’informativa spiega in parole semplici:'], elenco: [
        'scopo e procedure dello studio',
        'possibili rischi o fastidi',
        'quali dati raccogli, chi li vede e per quanto tempo',
        'che si può rifiutare o ritirarsi senza conseguenze'
      ] },
      { t: 'Pseudonimo non vuol dire anonimo', p: [
        'Un codice come S01 è uno pseudonimo. Finché esiste una chiave che collega il codice alla persona, i dati restano personali e si applica il GDPR.',
        'Conserva la chiave separata dai dati, con accesso limitato. Anonimo vuol dire che la persona non è più identificabile con mezzi ragionevoli, anche combinando le informazioni.',
        'I dati sulla salute appartengono a categorie particolari e richiedono tutele rafforzate.'
      ] },
      { t: 'Esempio', p: [
        'Nel foglio dei dati scrivi S01, peso e altezza. In un file separato e protetto tieni nome e codice. Raccogli solo ciò che serve alla domanda.'
      ] }
    ],
    domande: [
      { q: 'Un file con codici S01, S02 e una chiave conservata a parte contiene dati:', opzioni: ['Anonimi', 'Pseudonimizzati, ancora personali', 'Fuori dal GDPR'], giusta: 1, perche: 'La chiave permette di risalire alla persona.' },
      { q: 'Quando va chiesto il consenso?', opzioni: ['Prima di raccogliere i dati', 'Alla fine dello studio', 'Solo se si pubblica'], giusta: 0, perche: 'La persona deve poter decidere prima di partecipare.' },
      { q: 'Un partecipante vuole ritirarsi a metà studio. Che cosa succede?', opzioni: ['Deve completare il protocollo', 'Deve pagare i costi', 'Può farlo senza conseguenze'], giusta: 2, perche: 'La partecipazione è volontaria. La gestione dei dati già raccolti va spiegata nell’informativa.' }
    ]
  },
  {
    id: 'misure', gruppo: 'Raccogliere i dati', titolo: 'Misurare bene', minuti: 4,
    parti: [
      { t: 'Stesso protocollo per tutti', p: [
        'Scrivi come misuri prima di iniziare: strumento, posizione, lato del corpo, orario, abbigliamento.',
        'Se possibile usa lo stesso operatore. Controlla la taratura degli strumenti e ripeti le misure.'
      ] },
      { t: 'Antropometria e pliche', p: ['Errori comuni:'], elenco: [
        'peso preso a orari o con vestiti diversi',
        'statura misurata con le scarpe o con la testa in posizione sbagliata',
        'metro troppo stretto o punto di repere cambiato',
        'plica presa nel punto sbagliato, includendo il muscolo o leggendo il calibro con tempi diversi'
      ] },
      { t: 'BIA', p: [
        'La BIA non misura direttamente il grasso: misura grandezze elettriche e stima la composizione con equazioni.',
        'Idratazione, pasto recente, attività fisica, alcol, temperatura, posizione ed elettrodi influenzano il risultato. Usa lo stesso apparecchio e la stessa equazione per tutti, scelta per la popolazione che studi.'
      ] },
      { t: 'Esempio', p: [
        'Misuri la circonferenza vita due volte, nello stesso punto e a fine espirazione normale. Se le due letture sono distanti oltre la soglia del tuo protocollo, ne fai una terza.'
      ] }
    ],
    domande: [
      { q: 'La BIA:', opzioni: ['Misura direttamente la massa grassa', 'Non risente dell’idratazione', 'Stima la composizione corporea da grandezze elettriche'], giusta: 2, perche: 'Il risultato dipende dall’equazione e dalle condizioni di misura.' },
      { q: 'Prima usi una formula per le pliche, al controllo un’altra. Il cambiamento osservato:', opzioni: ['Può dipendere dalla formula', 'È più preciso', 'È sicuramente reale'], giusta: 0, perche: 'Equazioni diverse danno stime diverse anche sulla stessa persona.' },
      { q: 'Per ridurre la variabilità delle misure conviene:', opzioni: ['Cambiare operatore ogni volta', 'Seguire un protocollo scritto con lo stesso operatore', 'Misurare quando capita'], giusta: 1, perche: 'Standardizzare riduce le differenze dovute al modo di misurare.' }
    ]
  },
  {
    id: 'alimentazione', gruppo: 'Raccogliere i dati', titolo: 'Diario, recall e FFQ', minuti: 3,
    parti: [
      { t: 'Diario di 3 giorni', p: [
        'La persona annota ciò che mangia mentre lo mangia, meglio includendo un giorno festivo o di fine settimana. Dipende meno dalla memoria.',
        'Richiede impegno: chi compila può cambiare le proprie abitudini o dimenticare spuntini e condimenti.'
      ] },
      { t: 'Recall delle 24 ore', p: [
        'Un intervistatore ricostruisce ciò che è stato consumato il giorno prima. È rapido e poco gravoso.',
        'Dipende dalla memoria e un solo giorno non descrive l’alimentazione abituale di una persona. Servono più giorni non consecutivi.'
      ] },
      { t: 'FFQ, il questionario di frequenza', p: [
        'Chiede quanto spesso si consumano certi alimenti in un periodo, per esempio nell’ultimo mese o anno. È adatto a studi numerosi e alle abitudini abituali.',
        'La lista è chiusa e le porzioni sono approssimate: è meglio per ordinare le persone per consumo che per stimare quantità esatte.'
      ] },
      { t: 'Esempio', p: [
        'Vuoi sapere quanto spesso gli studenti mangiano pesce: un FFQ validato è adatto. Vuoi stimare l’apporto proteico prima e dopo un intervento: puoi usare diari o recall ripetuti. Tutti i metodi soffrono di errori di riporto, per esempio la sottostima.'
      ] }
    ],
    domande: [
      { q: 'Un solo recall delle 24 ore descrive bene l’alimentazione abituale di una persona?', opzioni: ['Sì, sempre', 'No, la variabilità da un giorno all’altro è grande', 'Sì, se è lunedì'], giusta: 1, perche: 'Ciò che si mangia cambia molto tra i giorni.' },
      { q: 'Un limite tipico del diario alimentare è:', opzioni: ['Può modificare le abitudini di chi lo compila', 'Non registra gli alimenti', 'Si basa solo sul ricordo di un anno'], giusta: 0, perche: 'Dover scrivere tutto può portare a mangiare in modo diverso o più semplice.' },
      { q: 'Per studiare la frequenza abituale di consumo in molte persone è indicato:', opzioni: ['La plicometria', 'Un solo giorno di diario', 'Un FFQ validato'], giusta: 2, perche: 'È pensato per le abitudini su un periodo lungo ed è gestibile su grandi numeri.' }
    ]
  },
  {
    id: 'questionari', gruppo: 'Raccogliere i dati', titolo: 'Questionari validati e Google Moduli', minuti: 3,
    parti: [
      { t: 'Che cosa vuol dire validato', p: [
        'Un questionario validato è stato controllato per vedere se misura ciò che dichiara e se dà risposte affidabili, in una certa popolazione e lingua.',
        'Non cambiare domande, opzioni, ordine o punteggio: perderesti la validazione. Verifica la versione italiana e se serve il permesso per usarlo.'
      ] },
      { t: 'Con Google Moduli', p: ['Per proteggere i partecipanti:'], elenco: [
        'chiedi solo il codice, niente nomi o email',
        'disattiva la raccolta degli indirizzi email',
        'non richiedere l’accesso con un account',
        'controlla con il relatore che lo strumento e l’account siano ammessi dall’ateneo'
      ] },
      { t: 'Prima dell’invio', p: [
        'Compila il modulo tu e falle provare a poche persone: controlla che sia chiaro e che il punteggio si ricostruisca.',
        'Il codice da solo è uno pseudonimo se esiste la chiave. Anche età, sesso e corso, messi insieme, possono rendere riconoscibile qualcuno.'
      ] },
      { t: 'Esempio', p: [
        'Per valutare l’aderenza alla dieta mediterranea usi un questionario validato. Nel modulo la prima domanda è «Inserisci il codice ricevuto», poi le domande originali.'
      ] }
    ],
    domande: [
      { q: 'Una domanda di un questionario validato ti sembra poco chiara. Che cosa fai?', opzioni: ['La riscrivi', 'La lasci invariata e ne parli con il relatore', 'La elimini'], giusta: 1, perche: 'Modificarla cambia lo strumento e il significato del punteggio.' },
      { q: 'Nel modulo, per identificare le risposte usi:', opzioni: ['Il codice assegnato', 'Nome e cognome', 'L’indirizzo email'], giusta: 0, perche: 'Raccogli meno dati personali possibile.' },
      { q: 'Uno strumento validato in adulti in un’altra lingua è:', opzioni: ['Valido ovunque', 'Valido se lo traduci tu', 'Da verificare per la tua lingua e popolazione'], giusta: 2, perche: 'La validità vale per il contesto in cui è stata controllata.' }
    ]
  },
  {
    id: 'descrittive', gruppo: 'Statistica', titolo: 'Media, DS, mediana e quartili', minuti: 3,
    parti: [
      { t: 'Il centro', p: [
        'La media è la somma dei valori divisa per il loro numero. È sensibile ai valori estremi.',
        'La mediana è il valore centrale dei dati ordinati. Resiste meglio agli estremi.'
      ] },
      { t: 'La dispersione', p: [
        'La deviazione standard (DS) indica quanto i valori si allontanano dalla media.',
        'Il primo quartile lascia sotto di sé circa il 25% dei dati, il terzo circa il 75%. La loro distanza è lo scarto interquartile.'
      ] },
      { t: 'Quale riportare', p: [
        'Con dati circa simmetrici usa media e DS. Con dati molto asimmetrici o ordinali usa mediana e quartili.',
        'La DS descrive la variabilità tra le persone. L’errore standard descrive la precisione della media: non sono intercambiabili.'
      ] },
      { t: 'Esempio', p: [
        'Porzioni di frutta al giorno in cinque persone: 1, 1, 2, 2, 9. La media è 3, la mediana è 2. Il valore 9 sposta la media, non la mediana.'
      ] }
    ],
    domande: [
      { q: 'Nei dati 2, 3, 4, 5, 26 la mediana è:', opzioni: ['8', '26', '4'], giusta: 2, perche: 'È il valore centrale. La media è 8, spinta in alto da 26.' },
      { q: 'Con una distribuzione molto asimmetrica conviene riportare:', opzioni: ['Mediana e quartili', 'Solo la media', 'Solo il massimo'], giusta: 0, perche: 'Descrivono centro e dispersione senza farsi trascinare dagli estremi.' },
      { q: 'La deviazione standard descrive:', opzioni: ['La precisione della media', 'La variabilità dei valori intorno alla media', 'La differenza tra due gruppi'], giusta: 1, perche: 'La precisione della media è espressa dall’errore standard o dall’intervallo di confidenza.' }
    ]
  },
  {
    id: 'test', gruppo: 'Statistica', titolo: 'Quale test scegliere', minuti: 4,
    parti: [
      { t: 'Tre domande', p: [
        'Che tipo di variabile è: numerica, ordinale o categorica? Quanti gruppi o momenti confronti? Sono persone diverse o le stesse (dati appaiati)?',
        'Scegli il test nel piano di analisi, prima di vedere i risultati.'
      ] },
      { t: 'Confrontare gruppi indipendenti', p: ['Per valori numerici o ordinali:'], elenco: [
        'due gruppi, dati circa normali: t di Welch, che non richiede varianze uguali; il t di Student classico le assume',
        'due gruppi, dati ordinali o molto asimmetrici: Mann-Whitney',
        'tre o più gruppi, dati circa normali: ANOVA (con varianze diverse, ANOVA di Welch)',
        'tre o più gruppi, alternativa sui ranghi: Kruskal-Wallis'
      ] },
      { t: 'Dati appaiati, categorie, relazioni', p: ['Altri casi frequenti:'], elenco: [
        'stesse persone prima e dopo: t appaiato, se le differenze sono circa normali',
        'alternativa sui ranghi per dati appaiati: Wilcoxon dei ranghi con segno, se le differenze sono circa simmetriche',
        'due variabili categoriche in gruppi indipendenti: chi quadro; con frequenze attese piccole, Fisher',
        'categorie appaiate sì/no: McNemar',
        'due variabili numeriche: correlazione di Pearson se la relazione è lineare, di Spearman se è monotona o i dati sono ordinali'
      ] },
      { t: 'Esempio', p: [
        'Due gruppi seguono due programmi e confronti la variazione di peso: t di Welch. Un solo gruppo pesato prima e dopo: t appaiato. Per tre o più momenti sulle stesse persone servono altri metodi, come l’ANOVA a misure ripetute o i modelli misti.'
      ] }
    ],
    domande: [
      { q: 'Stesse 20 persone, glicemia prima e dopo, differenze circa normali:', opzioni: ['t di Welch', 't appaiato', 'Chi quadro'], giusta: 1, perche: 'Le due misure sono legate alla stessa persona.' },
      { q: 'Tre gruppi indipendenti, punteggio ordinale:', opzioni: ['Kruskal-Wallis', 'Wilcoxon dei ranghi con segno', 't appaiato'], giusta: 0, perche: 'È il confronto sui ranghi per tre o più gruppi indipendenti.' },
      { q: 'Tabella 2 per 2 con frequenze attese molto piccole:', opzioni: ['ANOVA', 'Correlazione di Pearson', 'Test di Fisher'], giusta: 2, perche: 'Il chi quadro si basa su un’approssimazione poco affidabile con attesi piccoli.' }
    ]
  },
  {
    id: 'pvalue', gruppo: 'Statistica', titolo: 'p, intervalli di confidenza ed effetto', minuti: 4,
    parti: [
      { t: 'Che cos’è p', p: [
        'p è la probabilità di ottenere un risultato almeno estremo come il tuo, se l’ipotesi nulla e le assunzioni del modello fossero vere.',
        'Non è la probabilità che l’ipotesi nulla sia vera. Non dice quanto è grande o importante l’effetto.',
        'p sopra 0,05 non dimostra che l’effetto non c’è: il campione può essere troppo piccolo.'
      ] },
      { t: 'Intervallo di confidenza', p: [
        'Mostra un insieme di valori dell’effetto compatibili con i dati. Se è ampio, la stima è incerta.',
        'Il 95% riguarda il metodo: ripetendo lo studio molte volte, circa 95 intervalli su 100 conterrebbero il valore vero, se le assunzioni valgono.'
      ] },
      { t: 'Grandezza dell’effetto e confronti multipli', p: [
        'Riporta la differenza nelle sue unità, per esempio kg, e se utile una misura standardizzata come la d di Cohen. Chiediti se conta nella pratica.',
        'Più test fai, più è facile trovare un p piccolo per caso. Dichiara l’outcome principale e correggi per confronti multipli quando serve, per esempio con Bonferroni o Holm.'
      ] },
      { t: 'Esempio', p: [
        'Differenza di peso tra due diete: 1,2 kg, intervallo al 95% da -0,3 a 2,7. I dati sono compatibili con nessuna differenza, ma anche con un vantaggio di oltre 2 kg. Non puoi concludere che le diete sono equivalenti.'
      ] }
    ],
    domande: [
      { q: 'p = 0,03 significa che:', opzioni: ['C’è il 3% di probabilità che l’ipotesi nulla sia vera', 'Se l’ipotesi nulla e le assunzioni fossero vere, un risultato così estremo o più capiterebbe nel 3% dei casi', 'L’effetto è grande'], giusta: 1, perche: 'p è calcolato assumendo vera l’ipotesi nulla, quindi non ne misura la probabilità.' },
      { q: 'p = 0,20. La conclusione corretta è:', opzioni: ['I dati non bastano per dire che c’è un effetto', 'È dimostrato che non c’è effetto', 'L’ipotesi nulla è vera all’80%'], giusta: 0, perche: 'L’assenza di prova non è prova di assenza. Guarda l’intervallo di confidenza.' },
      { q: 'Fai 20 test senza correzione. Che cosa aspettarti?', opzioni: ['Risultati più sicuri', 'Nessun cambiamento', 'Più rischio di almeno un falso positivo'], giusta: 2, perche: 'Ogni test aggiunge un’occasione di trovare una differenza per caso.' }
    ]
  },
  {
    id: 'metodi-risultati', gruppo: 'Scrivere', titolo: 'Metodi e risultati', minuti: 3,
    parti: [
      { t: 'Nei metodi', p: ['Scrivi come hai fatto, con abbastanza dettagli da poterlo ripetere:'], elenco: [
        'disegno, luogo e periodo',
        'criteri, reclutamento e numerosità',
        'intervento, strumenti, protocolli di misura',
        'aspetti etici e gestione dei dati',
        'analisi statistica, software e soglie'
      ] },
      { t: 'Nei risultati', p: [
        'Scrivi che cosa hai trovato, senza interpretare. Parti da quante persone sono state arruolate, escluse o perse, poi descrivi il campione.',
        'Riporta per ogni confronto i valori, l’effetto con l’intervallo di confidenza e il p esatto. Se è molto piccolo, scrivi p < 0,001.',
        'Includi anche i risultati non significativi.'
      ] },
      { t: 'Tabelle e figure', p: [
        'Indica sempre unità e numero di persone. Non ripetere nel testo tutti i numeri della tabella.'
      ] },
      { t: 'Esempio', p: [
        'Metodi: «Il peso è stato misurato al mattino, a digiuno, con la stessa bilancia». Risultati: «Hanno concluso lo studio 38 dei 44 arruolati». La spiegazione degli abbandoni va commentata nella discussione.'
      ] }
    ],
    domande: [
      { q: 'Dove descrivi il test statistico scelto?', opzioni: ['Nei metodi', 'Nella discussione', 'Nei ringraziamenti'], giusta: 0, perche: 'Fa parte di come è stato condotto lo studio.' },
      { q: 'La frase «questo probabilmente dipende dalla motivazione» va:', opzioni: ['Nei metodi', 'Nei risultati', 'Nella discussione'], giusta: 2, perche: 'È un’interpretazione.' },
      { q: 'Un outcome previsto non è significativo. Che cosa fai?', opzioni: ['Lo togli', 'Lo riporti come gli altri', 'Cambi test finché lo diventa'], giusta: 1, perche: 'Togliere o forzare risultati distorce ciò che lo studio mostra.' }
    ]
  },
  {
    id: 'discussione', gruppo: 'Scrivere', titolo: 'Discussione, limiti e bibliografia', minuti: 3,
    parti: [
      { t: 'La discussione', p: [
        'Apri rispondendo alla domanda di ricerca. Poi confronta con altri studi, spiega le possibili ragioni e le differenze.',
        'Chiudi dicendo che cosa cambia nella pratica e quale studio servirebbe dopo, senza andare oltre i dati.'
      ] },
      { t: 'I limiti', p: [
        'Dichiarali in modo concreto: campione piccolo o di convenienza, assenza di controllo, durata breve, dati riferiti dai partecipanti. Spiega in che direzione possono aver influito.'
      ] },
      { t: 'La bibliografia', p: [
        'Cita solo fonti che hai letto e controllato, di preferenza articoli originali, revisioni sistematiche e linee guida.',
        'Usa un solo stile, quello richiesto dal tuo corso, e un programma per gestire i riferimenti. Verifica ogni citazione generata da un assistente automatico: può essere inventata.'
      ] },
      { t: 'Errori da evitare', p: ['Controlla questi prima di consegnare:'], elenco: [
        'usare «causa» per una correlazione',
        'scrivere che non c’è effetto solo perché p è sopra 0,05',
        'presentare come previste analisi decise dopo',
        'copiare frasi senza citare la fonte'
      ] }
    ],
    domande: [
      { q: 'In uno studio osservazionale trovi un’associazione tra consumo di caffè e sonno. È corretto scrivere:', opzioni: ['Il caffè causa poco sonno', 'Il poco sonno causa consumo di caffè', 'Il consumo di caffè è associato a meno ore di sonno'], giusta: 2, perche: 'Il disegno non permette di stabilire la causa né la direzione.' },
      { q: 'Scrivere i limiti serve a:', opzioni: ['Far capire quanto fidarsi delle conclusioni', 'Sminuire la tesi', 'Allungare il testo'], giusta: 0, perche: 'Un limite dichiarato e discusso mostra che conosci il tuo studio.' },
      { q: 'Trovi una citazione in un riassunto ma non hai letto l’articolo. Che cosa fai?', opzioni: ['La copi', 'Recuperi e leggi la fonte prima di citarla', 'Ne cambi l’anno'], giusta: 1, perche: 'Il riassunto può riportarla in modo sbagliato.' }
    ]
  }
];
