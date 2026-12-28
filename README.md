<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/brand/urbios_logo_chiaro.svg">
    <img src="src/brand/urbios_logo_definitivo.svg" alt="URBIOS" width="96">
  </picture>
</p>

<h1 align="center">URBIOS</h1>

<p align="center">
  Software gestionale per nutrizionisti e personal trainer, con applicazione dedicata al paziente.
</p>

<p align="center">
  <a href="https://nicolafalcioni.github.io/URBIOS/">Sito</a> ·
  <a href="https://nicolafalcioni.github.io/URBIOS/professionista/">Programma</a> ·
  <a href="https://nicolafalcioni.github.io/URBIOS/paziente/">App paziente</a>
</p>

---

## Panoramica

URBIOS copre il lavoro di uno studio di nutrizione e allenamento: raccolta dei dati in visita, analisi della composizione corporea, elaborazione di diete e schede, consegna del piano al paziente e gestione amministrativa.

Il progetto comprende due applicazioni web:

- **Programma del professionista**: gestisce l'archivio dei pazienti e produce piani e documenti.
- **App paziente**: riceve il piano, guida pasti e allenamenti e registra il diario.

Entrambe funzionano nel browser, senza account e senza un server applicativo. Dopo il primo caricamento sono utilizzabili anche offline.

## Funzionalità

### Programma del professionista

| Area | Contenuto |
|---|---|
| Visita | Anamnesi, antropometria, plicometria, bioimpedenza, esami ematochimici |
| Composizione corporea | Jackson-Pollock (3 e 7 pliche), Durnin-Womersley (Durnin-Rahaman per i ragazzi), BIVA, somatotipo Heath-Carter |
| Dieta | Fabbisogno con Mifflin-St Jeor, Harris-Benedict o Katch-McArdle; 900 alimenti; calcolo di energia, macro e micronutrienti; sostituzioni |
| Allenamento | Schede settimanali, gruppi muscolari, 680 movimenti in 3D |
| Studio | Agenda, documenti, fatture, report e grafici in formato A4 |

### App paziente

| Area | Contenuto |
|---|---|
| Alimentazione | Pasti del giorno, quantità, sostituzioni previste, lista della spesa |
| Allenamento | Esecuzione guidata, tempi di recupero, registrazione dei carichi, movimenti in 3D |
| Diario | Pasti, allenamenti, peso e note, inviati al professionista su iniziativa del paziente |

## Architettura

### Visione d'insieme

URBIOS è composto da due applicazioni statiche e indipendenti, pubblicate sullo stesso sito. Tutta l'elaborazione avviene nel browser: il server web distribuisce soltanto i file.

```mermaid
flowchart TB
  subgraph S["Dispositivo del professionista"]
    F[("File di archivio")] <--> P["Programma"]
    P <--> W[("Copia di lavoro<br/>IndexedDB")]
  end
  subgraph T["Telefono del paziente"]
    A["App paziente"] <--> D[("Stato cifrato<br/>IndexedDB")]
  end
  P -- "Piano: QR o messaggio" --> A
  A -- "Diario: messaggio cifrato" --> P
```

Le applicazioni non comunicano in rete tra loro. Lo scambio avviene con QR stampati sul piano o con messaggi che professionista e paziente inviano dai propri canali.

### Moduli

| Livello | Percorso | Responsabilità |
|---|---|---|
| Interfaccia del programma | `src/views`, `src/components` | Schermate, moduli della scheda paziente, grafici, stampa |
| Interfaccia dell'app | `src/patient/ui` | Schermate dell'app paziente |
| Calcolo | `src/logic` e cartelle `logic` dei moduli | Funzioni pure, senza dipendenze dall'interfaccia |
| Archivio | `src/storage` | Formato del file, cifratura, copia di lavoro, unione tra dispositivi |
| Scambio | `src/connect` | Documenti, QR e messaggi, primitive crittografiche, validazione |
| Esecuzione dell'app | `src/patient/runtime.js` | Stato dell'app paziente, separato dall'interfaccia e verificabile in Node.js |
| Contenuti 3D | `src/esercizi3d` | Dati dei movimenti e visualizzatore Three.js condiviso |

L'accesso alle primitive crittografiche per lo scambio è concentrato in `src/connect/crypto`; la cifratura dell'archivio in `src/storage/cryptoVault.js`.

### Flusso dei dati

```mermaid
sequenceDiagram
  participant P as Programma
  participant A as App paziente
  P->>P: Selezione dei dati del piano e compressione
  P->>A: Piano, chiave pubblica e segreto del paziente (QR o messaggio)
  A->>A: Validazione e salvataggio cifrato
  A->>A: Registrazione di pasti, allenamenti e peso
  A->>P: Diario cifrato per il professionista
  P->>P: Decifratura, validazione e assegnazione al paziente
```

1. **Preparazione.** Il programma estrae dalla scheda i soli dati necessari al piano, li comprime e li divide in uno o più QR, oppure in un messaggio di testo. Insieme al piano viaggiano la chiave pubblica del professionista e un segreto specifico del paziente.
2. **Ricezione.** L'app verifica struttura e dimensioni prima di accettare i dati. Dall'esterno è possibile solo aggiungere o aggiornare un piano, non rimuoverlo.
3. **Risposta.** Il diario viene compresso, portato a multipli di 256 byte e cifrato con AES-256-GCM. La chiave deriva, tramite HKDF, dallo scambio X-Wing e dal segreto del paziente.
4. **Acquisizione.** Il programma decifra il messaggio, conserva solo i campi previsti e li aggiunge ai dati del paziente corrispondente.

### Persistenza

| | Programma | App paziente |
|---|---|---|
| Fonte principale | File JSON gestito dal professionista | IndexedDB del telefono |
| Copia secondaria | IndexedDB, rimossa all'uscita | File di backup creato dall'utente |
| Cifratura | Sempre attiva, con password e codice di recupero | Sempre attiva, con chiave casuale conservata sul telefono |
| Salvataggio | Sovrascrittura del file con Chrome ed Edge su computer; download di una copia sugli altri browser | Automatico |

L'archivio può essere usato su Mac, iPhone e iPad tramite una cartella di iCloud Drive. Il Mac esegue un'unione a tre vie rispetto all'ultima versione comune e conserva le versioni precedenti in uno storico. Da iPhone e iPad l'invio e la ricezione del file sono manuali.

### Funzionamento offline

Ogni applicazione registra un service worker che al primo caricamento salva i propri file. La versione della cache deriva dall'impronta SHA-256 della build: una nuova versione viene utilizzata dalle aperture successive. I service worker non salvano dati clinici.

I movimenti in 3D sono esclusi dalla cache iniziale. L'app scarica solo quelli presenti nella scheda del paziente e rimuove gli altri. In loro assenza vengono mostrate figure statiche.

### Build e pubblicazione

| Applicazione | Configurazione | Risultato |
|---|---|---|
| Programma | `vite.config.js` | Un unico file HTML con codice, stili e immagini, più il service worker |
| App paziente | `vite.patient.config.js` | Pagina con moduli separati, icone, dati 3D e service worker |
| Sito | nessuna build | Pagine HTML statiche |

A ogni aggiornamento di `main`, GitHub Actions esegue i test e, se passano, compila le due applicazioni, le unisce al sito e pubblica il risultato su GitHub Pages. L'app paziente applica una Content Security Policy che limita script e stili alla propria origine e le connessioni a Open Food Facts.

**Tecnologie principali:** React 18, Vite, Three.js, Chart.js, Plotly, Tailwind CSS, Noble Cryptography.

## Dettagli tecnici

### Archivio cifrato

L'archivio è un documento JSON cifrato, con intestazione versionata. La password è obbligatoria: si sceglie alla creazione oppure, per gli archivi precedenti che ne erano privi, alla prima apertura. Il contenuto è protetto da una chiave master casuale di 256 bit, racchiusa separatamente con la password e con il codice di recupero (*key wrapping*).

```json
{
  "format": "URBIOS",
  "formatVersion": 1,
  "encrypted": true,
  "savedAt": "2026-12-28T10:00:00.000Z",
  "keys": {
    "kdf": { "name": "PBKDF2-SHA256", "iterations": 600000 },
    "pwd": { "salt": "…", "iv": "…", "wrapped": "…" },
    "rec": { "salt": "…", "iv": "…", "wrapped": "…" }
  },
  "payload": { "iv": "…", "ct": "…" }
}
```

- Ogni chiave di protezione è derivata con PBKDF2-SHA256, sale casuale di 16 byte e 600.000 iterazioni.
- Il codice di recupero è composto da 20 simboli in alfabeto Crockford Base32, pari a 100 bit di entropia.
- I parametri di derivazione letti dal file sono verificati prima dell'uso: valori fuori dai limiti ammessi vengono rifiutati.
- Un'impronta SHA-256 del blocco `keys` è conservata tra i dati cifrati: durante l'unione tra dispositivi, chiavi danneggiate o sostituite vengono riconosciute e scartate.
- Il cambio della password richiede di proteggere di nuovo la sola chiave master, senza cifrare di nuovo i dati.
- Le operazioni usano la Web Crypto API. La copia di lavoro in IndexedDB contiene solo testo cifrato.

### Trasporto del piano

Dieta e scheda sono serializzate come documenti versionati, compresse con DEFLATE e suddivise in frammenti di massimo 900 byte, dimensione che mantiene leggibile un QR stampato a 50 mm.

| Offset | Dimensione | Campo |
|---|---|---|
| 0 | 4 byte | Identificatore di formato `URB1` |
| 4 | 2 byte | Impronta del piano (FNV-1a troncata a 16 bit), per non mescolare fogli diversi |
| 6 | 1 byte | Indice del frammento |
| 7 | 1 byte | Numero totale di frammenti |
| 8 | fino a 900 byte | Dati compressi |

I frammenti possono essere acquisiti in qualsiasi ordine. In alternativa, lo stesso contenuto viaggia in un messaggio di testo delimitato da `URBIOS1:` e `#`.

In ricezione si applicano limiti fissi: 160 KiB compressi, 2 MiB dopo l'espansione e 44 documenti. La decompressione si interrompe al superamento della soglia, a protezione dalle *decompression bomb*. Ogni documento è confrontato con uno schema prima di essere salvato.

L'app conserva i documenti per identificativo e revisione. Una revisione superiore diventa quella corrente, una identica viene ignorata; due contenuti diversi con la stessa revisione sono registrati come conflitto, senza sovrascrittura.

### Protocollo di risposta

Il diario viene inviato con uno schema ibrido KEM/DEM. L'archivio conserva un solo seme casuale di 256 bit, da cui si ricavano la coppia di chiavi X-Wing del professionista e un segreto distinto per ogni paziente.

```text
psk       = HKDF-SHA256(seme, salt = idPaziente, info = "urbios/v1/scambio/psk")
pid       = HKDF-SHA256(idPaziente, info = "urbios/v1/scambio/pid", 9 byte)
testa     = versione (1 byte) || pid (9 byte)

(ct, ss)  = X-Wing.Encaps(chiavePubblica)
k         = HKDF-SHA256(ss || psk, salt = testa, info = "urbios/v1/scambio/rapporto")
corpo     = AES-256-GCM(k, nonce, pad256(DEFLATE(JSON)), aad = testa || ct)

messaggio = "URBIOSR:" || Base64(testa || ct || nonce || corpo) || "#"
```

| Proprietà | Realizzazione |
|---|---|
| Riservatezza ibrida | X-Wing combina X25519 e ML-KEM-768: la chiave resta protetta finché almeno uno dei due è sicuro |
| Integrità | Tag GCM di 128 bit; intestazione e testo cifrato del KEM sono autenticati come dati associati |
| Associazione al paziente | Il segreto `psk`, consegnato con il piano, entra nella derivazione della chiave |
| Riduzione dei metadati | Identificativo opaco di 9 byte e lunghezza arrotondata a multipli di 256 byte |
| Separazione delle chiavi | Ogni derivazione HKDF ha un contesto dedicato |

**Limiti:** la chiave del professionista è di lunga durata, quindi il protocollo non offre *forward secrecy* rispetto alla compromissione dell'archivio.

### Stato locale dell'app

Lo stato è serializzato e cifrato come un unico blocco AES-256-GCM, con una chiave derivata tramite HKDF dalla chiave casuale del dispositivo. Nome del blocco e contatore di generazione sono autenticati come dati associati.

A ogni salvataggio il contatore aumenta e viene registrato anche in un'àncora separata. Un blocco con generazione inferiore all'àncora segnala il ripristino di una copia precedente. Le scritture sono serializzate, prima il blocco e poi l'àncora, così un'interruzione non produce falsi allarmi.

La chiave risiede sullo stesso dispositivo dei dati: la protezione da chi ha accesso fisico dipende dal blocco del telefono.

### Unione tra dispositivi

L'archivio usa un'unione a tre vie, deterministica e senza richieste all'utente. Ogni file porta con sé la catena delle revisioni da cui discende, usata per individuare l'antenato comune.

| Situazione | Risultato |
|---|---|
| Modifica o aggiunta su un solo dispositivo | Viene accettata |
| Eliminazione da un lato, dato invariato dall'altro | Il dato viene eliminato e conservato nello storico |
| Eliminazione da un lato, modifica dall'altro | Il dato modificato viene mantenuto |
| Modifiche diverse a testi lunghi o elenchi semplici | I contenuti vengono uniti |
| Modifiche diverse a un altro valore | Prevale il dispositivo che esegue l'unione; l'altra versione resta nello storico |
| Pazienti diversi creati con lo stesso codice | Restano entrambi, con codici distinti; appuntamenti e menù seguono la persona giusta |
| Paziente eliminato da un lato, dati o appuntamenti aggiunti dall'altro | Il paziente viene mantenuto con i suoi appuntamenti |
| Antenato comune assente | Nessuna eliminazione; un valore scritto prevale su uno vuoto |
| File privo della chiave o del codice dell'archivio | Non viene unito e resta dov'è |
| Scomparsa simultanea di almeno 3 pazienti e di oltre metà dell'archivio | Eliminazioni sospese |

### Composizione corporea

In assenza di un risultato salvato, la densità corporea è stimata dalle pliche e convertita in massa grassa con l'equazione di Siri. Nei report l'età è calcolata alla data della visita. Per l'uomo, con sette pliche di somma $S$ in millimetri ed età $a$:

```math
D = 1.112 - 0.00043499\,S + 0.00000055\,S^2 - 0.00028826\,a \qquad FM\% = \frac{495}{D} - 450
```

Per la bioimpedenza, resistenza $R$ e reattanza $X_c$ sono normalizzate per la statura e confrontate con la popolazione di riferimento. Con $z_R$ e $z_X$ scarti standardizzati e $\rho$ la loro correlazione:

```math
d^2 = \frac{(z_R + z_X)^2}{2(1+\rho)} + \frac{(z_X - z_R)^2}{2(1-\rho)} \qquad \varphi = \arctan\frac{X_c}{R}
```

Le ellissi di tolleranza al 50, 75 e 95% corrispondono ai quantili della distribuzione $\chi^2$ a due gradi di libertà: 1.386, 2.773 e 5.991.

| Grandezza | Equazione di riferimento |
|---|---|
| Acqua totale e massa magra | Sun 2003; Matias 2016 e 2021 per gli sportivi |
| Acqua extracellulare | Lukaski e Bolonchuk 1988; Matias 2016 per gli sportivi |
| Muscolo scheletrico | Janssen 2000 |
| Massa muscolare appendicolare | Kyle 2003; Sergi 2015 dai 60 anni |
| Massa cellulare | Wang 2004 |

### Ottimizzazione delle quantità

L'adattamento delle grammature agli obiettivi nutrizionali è formulato come problema di programmazione lineare. Detta $g_i$ la quantità iniziale dell'alimento $i$, $x_i$ quella cercata, $T_k$ l'obiettivo per energia e macronutrienti e $\delta_k$ lo scostamento oltre la tolleranza:

```math
\min \; \sum_k \frac{w_k}{T_k}\,\delta_k \; + \; \frac{4}{n}\sum_{i=1}^{n} \frac{|x_i - g_i|}{g_i} \; + \; \max_i \frac{|x_i - g_i|}{g_i}
```

- I pesi $w_k$ valgono 100 per l'energia, 60 per ciascun macronutriente e 8 per l'energia dei singoli pasti. Per i pasti lo scostamento è rapportato all'energia dell'intera giornata.
- La tolleranza è del 3% sugli obiettivi giornalieri e del 15% sui pasti.
- Ogni alimento resta tra il 40% e il 250% della quantità iniziale, con un massimo di 500 g salvo quantità iniziali superiori.
- I valori assoluti sono linearizzati con variabili ausiliarie.

Il risultato è arrotondato a multipli di 5 g e rifinito con una ricerca locale di al massimo 60 passi, che corregge l'errore introdotto dall'arrotondamento. Gli obiettivi non raggiungibili vengono segnalati.

### Movimenti in 3D

I movimenti sono file binari `TTF1`: identificatore, posizione dei dati, intestazione JSON con la mappa delle sezioni e blocco numerico letto direttamente come *typed array*. Scheletri e attrezzi sono condivisi tra più movimenti e caricati una sola volta.

Alle articolazioni le rotazioni sono combinate con interpolazione sferica di quaternioni (*slerp*) attorno al centro del giunto, per evitare la riduzione di volume tipica dell'interpolazione lineare tra matrici. Il rendering usa Three.js su WebGL e le risorse grafiche vengono rilasciate alla chiusura.

### Lettura dei referti

I referti in PDF sono elaborati interamente nel browser. Il testo viene ricostruito riga per riga e associato agli esami in base al nome e all'unità di misura. I valori sono proposti al professionista, che deve confermarli. I documenti scansionati, privi di testo, non sono supportati.

## Verifiche

I calcoli, l'unione dei dati e la resistenza alle interruzioni sono coperti da test automatici, eseguiti a ogni pubblicazione. Le prove di carico e di chiusura forzata sono state svolte su Mac con Node.js e Chrome.

### Conservazione dei dati

Siano $C$ i dati già salvati ed $E$ la modifica in corso. Se il salvataggio si interrompe in un punto qualsiasi, l'archivio riaperto $D$ deve soddisfare:

```math
D \in \{\, C,\; C \oplus E \,\} \qquad\qquad D = C \oplus E \;\;\text{se è disponibile la copia di lavoro}
```

Il test interrompe ogni singola scrittura $w$ in tre istanti (prima, a metà, subito dopo) e riapre l'archivio in due modi (dalla cartella e dalla copia di lavoro). Il numero di casi è:

```math
N = 3 \cdot 2 \cdot \sum_{o} w_o = 6\,(3 + 9 + 7) = 114
```

| Operazione interrotta | Scritture | Casi | Dati persi |
|---|---|---|---|
| Salvataggio | 3 | 18 | 0 |
| Unione con un file dell'iPhone | 9 | 54 | 0 |
| Attivazione della password | 7 | 42 | 0 |

La stessa proprietà è stata verificata sul programma reale: 35 chiusure forzate di Chrome (`SIGKILL`) in istanti casuali dopo una modifica, con un archivio di 29 MB. Dopo ogni chiusura l'archivio e la copia di riserva erano leggibili e nessuna modifica confermata è andata persa.

### Proprietà dell'unione

Per ogni campo $f$, con valore $b$ nell'antenato comune e valori $x$ e $y$ sui due dispositivi, il risultato $u$ deve rispettare:

```math
u(f) =
\begin{cases}
b & x = b,\; y = b \\
x & x \neq b,\; y = b \\
y & x = b,\; y \neq b
\end{cases}
```

Se entrambi i valori sono cambiati in modo diverso, il conflitto deve essere registrato. Si richiede inoltre che ogni appuntamento $a$ appartenga a un paziente esistente e che ripetere l'unione $M$ non cambi il risultato $R$ ($t$ è l'archivio del secondo dispositivo):

```math
\forall a \in A : \; \mathrm{pid}(a) \in \mathrm{ID}(P) \qquad\qquad M(t, R, t) = R
```

Le proprietà sono verificate su modifiche casuali ai dati dimostrativi: 10.000 coppie con semi da 1 a 4, nessuna violazione. Con $n$ prove indipendenti senza errori, il limite superiore al 95% di confidenza della probabilità di errore, riferito alle sole modifiche prodotte da questo generatore, è:

```math
p \le 1 - 0.05^{1/n} \approx \frac{3}{n} = 0.03\%
```

```bash
GIRI=2500 SEME=1 node --test src/storage/sync/test/stessoPaziente.test.js
```

Con tre dispositivi, il test di riferimento produce lo stesso archivio in tutti i $3! = 6$ ordini di unione.

### Cartella condivisa con iCloud Drive

iCloud Drive trasporta i file, mentre l'unione dei dati è svolta da URBIOS. Il test simula due Mac e un iPad, ciascuno con la propria copia della cartella: periodi senza rete, file trasferiti singolarmente e in ordine sparso, conflitti sullo stesso file e un archivio che arriva mentre un altro viene salvato.

Detti $E_j$ i dati salvati dal dispositivo $j$ e $D_0$ l'archivio iniziale, al ritorno della rete ogni Mac $i$ deve contenere tutto, una sola volta:

```math
D_i = D_0 \cup \bigcup_{j} E_j \qquad \forall i
```

| Esito del conflitto in iCloud | Storie simulate | Dati persi o duplicati |
|---|---|---|
| Resta una seconda copia del file | 2.000 | 0 |
| Una delle due versioni scompare | 2.000 | 0 |

Nel secondo caso i dati vengono recuperati dalla cartella Storico, in cui ogni versione è scritta con un nome proprio prima di aggiornare l'archivio.

### Conservazione dello Storico

A ogni salvataggio la cartella Storico conserva un insieme $K$ di versioni:

```math
K = L_{150} \cup G_{60} \cup U
```

$L_{150}$ sono le 150 versioni più recenti, $G_{60}$ l'ultima versione di ciascuno degli ultimi 60 giorni di lavoro e $U$ le versioni di altri dispositivi non ancora unite, che la pulizia automatica non elimina. Ogni versione è compressa e cifrata con AES-256-GCM: se è danneggiata viene riconosciuta e ignorata.

L'archivio ricorda la catena $H$ delle ultime 2.000 revisioni e di tutte quelle ancora presenti nello Storico. Una versione $k$ è quindi considerata non unita solo se manca dalla catena:

```math
k \in U \iff k \notin H
```

| Scenario | Risultato |
|---|---|
| 40 giorni di lavoro e 8.000 revisioni dopo l'eliminazione di un paziente | Il paziente resta eliminato, le versioni precedenti restano leggibili |
| Versione di un altro Mac arrivata dopo 170 salvataggi | Conservata e unita |
| 480 storie iCloud con serie di 170 salvataggi consecutivi | Nessun dato perso o duplicato |

### Codici dei pazienti

I codici hanno 12 cifre e sono generati con il generatore crittografico del browser, su $M = 9 \cdot 10^{11}$ valori. La probabilità che $n$ codici creati senza comunicare tra loro contengano almeno un duplicato è:

```math
P(n) \approx 1 - e^{-\frac{n(n-1)}{2M}} \qquad P(1000) \approx 5.6 \cdot 10^{-7} \qquad P(10\,000) \approx 5.6 \cdot 10^{-5}
```

Nello stesso archivio i duplicati sono esclusi alla creazione. Tra archivi diversi vengono riconosciuti durante l'unione, che assegna un nuovo codice e aggiorna i riferimenti.

### Dimensioni e capacità

I dati cifrati sono codificati in Base64, quindi il file occupa circa $\frac{4}{3}$ dei dati originali. Il peso di un paziente nell'archivio, in KB, è stimato dai dati dimostrativi in funzione delle visite $v$, dei giorni di dieta per visita $g$ e delle schede di allenamento $s$:

```math
K(v, g, s) \approx 4.6 + v\,(3.1 + 4.1\,g) + 20.8\,s \qquad\qquad n_{\max} \approx \frac{B}{K}
```

| Visite | Dieta per visita | Schede | $K$ | Pazienti con $B$ = 289 MB |
|---|---|---|---|---|
| 5 | 1 giorno | 0 | 41 KB | circa 7.300 |
| 5 | 7 giorni | 1 | 184 KB | circa 1.600 |
| 10 | 7 giorni | 2 | 364 KB | circa 800 |
| 30 | 7 giorni | 5 | 1.063 KB | circa 280 |

289 MB è l'archivio più grande aperto nel browser durante le prove, non un limite del programma.

### Prove di carico

Il paziente di prova ha tutte le sezioni principali compilate e occupa da solo 29 MB:

| Contenuto | Quantità |
|---|---|
| Visite | 120 |
| Misure ed esami | 21.360 (178 per visita) |
| Diete | 120 settimanali: 40.320 alimenti e 80.640 alternative |
| Allenamento | 20 schede da 12 settimane: 9.600 esercizi e 38.400 serie |
| Dati dall'app paziente | 1.200 allenamenti, 4.000 pasti, 2.000 extra, 1.000 pesi, 800 note |
| Studio | 120 fatture e 240 appuntamenti |

Tempi in Node.js per archivi con più pazienti di questo tipo:

| Pazienti | File | Cifratura | Apertura | Unione |
|---|---|---|---|---|
| 1 | 29 MB | 0,18 s | 0,17 s | 0,09 s |
| 5 | 144 MB | 0,89 s | 0,68 s | 0,42 s |
| 10 | 289 MB | 1,75 s | 1,31 s | 0,83 s |
| 13 | 375 MB | 2,20 s | 1,42 s | 1,09 s |

Il tempo di cifratura cresce in modo lineare con la dimensione $B$ del file, e in ogni prova i dati riaperti sono identici a quelli di partenza:

```math
t(B) \approx 6\ \tfrac{\text{ms}}{\text{MB}} \cdot B \qquad\qquad \mathrm{Dec}_k(\mathrm{Enc}_k(D)) = D
```

Nel programma, dall'inserimento della password alla schermata dei pazienti, servono circa 4 s con 29 MB e 8 s con 289 MB.

### Compatibilità e coerenza

| Verifica | Risultato |
|---|---|
| Archivi scritti con il codice di 24 versioni precedenti, da ottobre 2026 | Tutti riaperti con password e con codice di recupero, dati identici |
| Archivio troncato o alterato | Rilevato; si apre la copia di riserva |
| Cartella Storico non scrivibile | L'archivio viene salvato; la versione precedente resta nella copia di riserva |
| Cifratura dello Storico interrotta | Ripresa alla riapertura; ogni originale viene rimosso solo dopo la rilettura della copia cifrata |
| Versione del formato più recente, parametri di derivazione fuori dai limiti, sale o contenuto modificati | Rifiutati prima dell'importazione |
| Spazio del browser esaurito | Errore segnalato, ultima copia salvata intatta |
| Totali giornalieri nel piano e nell'app paziente, sui piani dimostrativi | Scarto massimo di 1 kcal e 3 g per macronutriente, dovuto agli arrotondamenti |

## Sicurezza e privacy

| Dato | Protezione |
|---|---|
| Archivio del professionista | File locale, sempre cifrato con AES-256-GCM. Chiave protetta da PBKDF2-SHA256 a 600.000 iterazioni e codice di recupero |
| Dati nell'app paziente | Cifrati sul dispositivo con AES-256-GCM |
| Diario inviato al professionista | Cifrato con X-Wing (X25519 e ML-KEM-768) e AES-256-GCM |

L'app paziente contatta un solo servizio esterno, Open Food Facts, quando si cerca un prodotto dal codice a barre. Viene trasmesso soltanto il codice.

## Sviluppo

**Requisiti:** Node.js 22 o successivo.

```bash
git clone https://github.com/nicolafalcioni/URBIOS.git
cd URBIOS
npm ci
npm run dev
```

La voce «Guardo la demo» nella schermata iniziale carica un archivio con dati fittizi.

| Comando | Descrizione |
|---|---|
| `npm run dev` | Server di sviluppo del programma |
| `npm run dev:patient` | Server di sviluppo dell'app paziente |
| `npm run build` | Build del programma in un unico file HTML |
| `npm run build:patient` | Build dell'app paziente |
| `npm run test:conti` | Test dei calcoli |
| `npm run test:connect` | Test di crittografia, scambio dei piani e app paziente |
| `npm run test:sync` | Test di cifratura e sincronizzazione dell'archivio |

La pubblicazione è automatica: ogni commit su `main` avvia la build e il rilascio su GitHub Pages.

### Struttura del repository

| Percorso | Contenuto |
|---|---|
| [`src/`](src) | Programma del professionista |
| [`src/patient/`](src/patient) | App paziente |
| [`src/connect/`](src/connect) | Crittografia e scambio dei piani |
| [`src/storage/`](src/storage) | Archivio, cifratura e sincronizzazione |
| [`src/esercizi3d/`](src/esercizi3d) | Movimenti in 3D |
| [`site/`](site) | Sito web |
| [`docs/licenze/`](docs/licenze) | Licenze dei materiali di terzi |

## Stato del progetto

Versione 1.0.10, in sviluppo attivo.

## Avvertenza

URBIOS è uno strumento di calcolo e organizzazione dei dati destinato a professionisti. I risultati delle formule sono stime e non sostituiscono la valutazione professionale, che resta responsabilità di chi utilizza il software.

## Licenza e materiali di terzi

Il codice è consultabile ma non è distribuito con una licenza open source: riproduzione, modifica e ridistribuzione richiedono l'autorizzazione degli autori.

- Movimenti in 3D e figura dei muscoli: licenza MIT, testi in [`docs/licenze`](docs/licenze).
- Valori nutrizionali degli alimenti: tabelle di composizione CREA.

## Autori

Progetto nato all'Università degli Studi di Urbino Carlo Bo, fondato da Nicola Falcioni. Il gruppo di lavoro è presentato nella pagina [Chi siamo](https://nicolafalcioni.github.io/URBIOS/chi-siamo.html).
