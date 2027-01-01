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

### URBIOS × University

Programma per studi sperimentali e osservazionali, disponibile su computer.

| Area | Contenuto |
|---|---|
| Protocollo | Quesito PICO, disegno dello studio, criteri di eleggibilità, outcome, calendario delle rilevazioni, piano di analisi |
| Numerosità campionaria | Medie, proporzioni, misure ripetute, correlazione, prevalenza, randomizzazione a cluster |
| Randomizzazione | Semplice, a blocchi permutati, stratificata, a cluster, per minimizzazione. Il seme registrato permette di rigenerare la sequenza |
| Raccolta | Scheda raccolta dati, questionari su carta o con Google Moduli, importazione da Excel e CSV, audit trail |
| Analisi | Test t di Welch, ANOVA, ANCOVA, modello misto per misure ripetute, test per ranghi, χ² e Fisher, correlazione e regressione |
| Risultati | Materiali e metodi, risultati, tabelle e figure in Word e PDF; dataset in Excel e CSV |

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
4. **Acquisizione.** Il programma decifra il messaggio, conserva solo i campi previsti e li aggiunge ai dati del paziente corrispondente. Un messaggio o un ripristino con più di 1.500 allenamenti, 4.000 pasti, 2.000 extra, 1.500 pesi o 1.000 note viene rifiutato per intero, senza accorciarlo; l'app resta sotto questi limiti riducendo il periodo inviato, e lo segnala.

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

A ogni salvataggio il contatore aumenta e viene registrato anche in un'àncora separata. Un blocco con generazione inferiore all'àncora segnala il ripristino di una copia precedente. Le scritture sono serializzate, prima il blocco e poi l'àncora, così un'interruzione non produce falsi allarmi. Se resta solo l'àncora, i dati sono andati persi: l'app lo dice e riparte da vuoto solo su scelta del paziente.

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

### Movimenti in 3D

I movimenti sono file binari `TTF1`: identificatore, posizione dei dati, intestazione JSON con la mappa delle sezioni e blocco numerico letto direttamente come *typed array*. Scheletri e attrezzi sono condivisi tra più movimenti e caricati una sola volta.

Alle articolazioni le rotazioni sono combinate con interpolazione sferica di quaternioni (*slerp*) attorno al centro del giunto, per evitare la riduzione di volume tipica dell'interpolazione lineare tra matrici. Il rendering usa Three.js su WebGL e le risorse grafiche vengono rilasciate alla chiusura.

### Lettura dei referti

I referti in PDF sono elaborati interamente nel browser. Il testo viene ricostruito riga per riga e associato agli esami in base al nome e all'unità di misura. I valori sono proposti al professionista, che deve confermarli. I documenti scansionati, privi di testo, non sono supportati.

## Formule

Tutte le equazioni usate nei calcoli, con coefficienti, condizioni d'uso e fonte. Simboli: $P$ peso in kg, $H$ statura in cm, $h$ statura in m, $a$ età in anni alla data della visita, $S$ somma delle pliche in mm, $D$ densità corporea, $R$ e $X_c$ resistenza e reattanza in ohm a 50 kHz, $FM$ massa grassa e $FFM$ massa magra in kg, $s$ sesso ($1$ uomo, $0$ donna).

Un dato mancante non vale mai zero: se manca una misura richiesta, il risultato non viene mostrato. Senza data di nascita non si calcola nessuna formula che dipende dall'età. L'età è in anni compiuti: differenza tra gli anni, meno uno se alla data della visita il compleanno non è ancora passato.

- [Indici corporei](#indici-corporei)
- [Controlli sulle misure](#controlli-sulle-misure)
- [Densità corporea e massa grassa dalle pliche](#densità-corporea-e-massa-grassa-dalle-pliche)
- [Bioimpedenza](#bioimpedenza)
- [Somatotipo](#somatotipo)
- [Curve di crescita e percentili](#curve-di-crescita-e-percentili)
- [Metabolismo basale](#metabolismo-basale)
- [Fabbisogno e macronutrienti](#fabbisogno-e-macronutrienti)
- [Ricette, menù e cucina](#ricette-menù-e-cucina)
- [Sostituzioni degli alimenti](#sostituzioni-degli-alimenti)
- [Abbinamento degli alimenti](#abbinamento-degli-alimenti)
- [Ottimizzazione delle quantità](#ottimizzazione-delle-quantità)
- [Copertura dei nutrienti](#copertura-dei-nutrienti)
- [Indici della dieta](#indici-della-dieta)
- [Massimale e carichi](#massimale-e-carichi)
- [Volume e carico di allenamento](#volume-e-carico-di-allenamento)
- [Progressioni](#progressioni)
- [Frequenza cardiaca e VO₂max](#frequenza-cardiaca-e-vo2max)
- [Dispendio energetico](#dispendio-energetico)
- [Scenari](#scenari)
- [Conversioni degli esami](#conversioni-degli-esami)
- [Salute della donna](#salute-della-donna)
- [Statistica](#statistica)
- [App paziente](#app-paziente-1)
- [Fatture e contabilità](#fatture-e-contabilità)
- [Conversioni di unità](#conversioni-di-unità)
- [Formule personalizzate](#formule-personalizzate)
- [Scelte, fonti ed esempi](#scelte-fonti-ed-esempi)
- [Dove si trovano nel codice](#dove-si-trovano-nel-codice)

### Indici corporei

```math
BMI = \frac{P}{h^2} \qquad FMI = \frac{FM}{h^2} \qquad FFMI = \frac{FFM}{h^2} \qquad BMI = FMI + FFMI
```

```math
WHtR = \frac{\text{vita}}{H} \qquad WHR = \frac{\text{vita}}{\text{fianchi}} \qquad FM = P \cdot \frac{FM\%}{100} \qquad FFM = P - FM
```

Limiti superiori delle fasce mostrate nei grafici:

| Indice | Fasce |
|---|---|
| BMI (kg/m²) | sottopeso 18.5 · normopeso 25 · sovrappeso 30 · obesità oltre 30 |
| Massa grassa, uomo (%) | essenziale 5 · atletico 13 · fitness 17 · media 24 · eccesso oltre 24 |
| Massa grassa, donna (%) | essenziale 13 · atletico 20 · fitness 24 · media 31 · eccesso oltre 31 |
| FFMI, uomo (kg/m²) | basso 17 · nella media 20 · elevato 23 · molto elevato oltre 23 |
| FFMI, donna (kg/m²) | basso 14 · nella media 17 · elevato 20 · molto elevato oltre 20 |
| FMI, uomo (kg/m²) | basso 3 · normale 6 · eccesso 9 · obesità oltre 9 |
| FMI, donna (kg/m²) | basso 5 · normale 9 · eccesso 13 · obesità oltre 13 |
| Vita/statura | basso 0.4 · ottimale 0.5 · rischio 0.6 · alto rischio oltre 0.6 |
| Vita/fianchi, uomo | basso 0.9 · moderato 0.99 · alto oltre 0.99 |
| Vita/fianchi, donna | basso 0.8 · moderato 0.85 · alto oltre 0.85 |
| Angolo di fase, uomo (°) | basso 5 · ridotto 6 · buono 7.5 · ottimo oltre 7.5 |
| Angolo di fase, donna (°) | basso 4.5 · ridotto 5.5 · buono 7 · ottimo oltre 7 |

Nei calcoli rapidi compaiono anche i valori pubblicati per la circonferenza vita: 94 e 102 cm per l'uomo, 80 e 88 cm per la donna (OMS 2008).

Negli obiettivi della dieta il rapporto vita/fianchi è a rischio medio da 0.85 e alto da 0.9 per l'uomo, medio da 0.8 e alto da 0.85 per la donna; l'obesità è di grado I fino a BMI 35, di grado II-III da 35 in su.

**Indice di Grant**, con $p$ circonferenza o misura del polso in cm:

```math
Grant = \frac{H}{p}
```

| | Longilineo | Normolineo | Brevilineo |
|---|---:|---:|---:|
| Uomo | oltre 10.4 | oltre 9.6 | fino a 9.6 |
| Donna | oltre 10.9 | oltre 9.9 | fino a 9.9 |

Con le misure prese sui due lati, somatotipo e figura 3D usano il lato destro (il sinistro se manca il destro), i calcoli rapidi la media dei due. Nel grafico di Hattori ogni visita è un punto di coordinate FFMI e FMI: le rette $FMI = BMI - FFMI$ uniscono i punti con lo stesso BMI, le rette $FMI = FFMI \cdot \frac{p}{100 - p}$ quelli con la stessa percentuale di grasso $p$.

### Controlli sulle misure

Un valore fuori da questi limiti è segnalato come probabile errore di battitura. L'avviso non blocca il salvataggio e non è un giudizio clinico.

| Misura | Limiti |
|---|---|
| Peso | 2-300 kg |
| Statura | 45-230 cm |
| Collo | 15-70 cm |
| Altre circonferenze del tronco | 30-220 cm |
| Circonferenze degli arti | 7-120 cm |
| Pliche | 1-80 mm |
| Diametro di omero · femore · polso | 3-12 · 4-16 · 3-25 cm |
| Altri diametri | 10-65 cm |
| Pressione massima · minima | 60-260 · 30-160 mmHg |
| Frequenza cardiaca | 25-230 bpm |
| SpO₂ | 50-100% |
| Ore di sonno | 0-24 |
| Resistenza · reattanza | 100-1200 · 5-150 Ω |

Il peso è segnalato anche quando si scosta di oltre il 20% da quello dell'ultima visita. Rotta usa intervalli propri, in parte più larghi (peso 2-350 kg, pliche 1-120 mm), e confronta ogni misura $v$ con quella precedente $x$. L'avviso compare se:

```math
\frac{|v - x|}{x} > \begin{cases} 0.80 & \text{pliche} \\ 0.03 & \text{statura} \\ 0.25 & \text{peso e circonferenze} \end{cases}
```

**Verso atteso del peso.** Decide se un aumento o un calo va mostrato come favorevole. Vale la prima regola applicabile: con BMI sotto 18.5 è favorevole l'aumento; poi conta il segno della variazione $\Delta$ impostata nell'ultima dieta; poi l'obiettivo scritto in anagrafica. Se nessuna regola si applica, la variazione resta neutra.

### Densità corporea e massa grassa dalle pliche

La densità si converte in massa grassa con l'equazione di Siri (1961) o, a scelta, con quella di Brozek (1963):

```math
FM\%_{Siri} = \frac{495}{D} - 450 \qquad\qquad FM\%_{Brozek} = \frac{457}{D} - 414.2
```

**Jackson-Pollock** (uomo: Jackson e Pollock 1978; donna: Jackson, Pollock e Ward 1980)

```math
D = c_0 - c_1\,S + c_2\,S^2 - c_3\,a
```

| Metodo | Pliche | $c_0$ | $c_1$ | $c_2$ | $c_3$ |
|---|---|---:|---:|---:|---:|
| 7 pliche, uomo | pettorale, ascellare, tricipite, sottoscapolare, addominale, sovrailiaca, coscia | 1.112 | 0.00043499 | 0.00000055 | 0.00028826 |
| 7 pliche, donna | le stesse | 1.097 | 0.00046971 | 0.00000056 | 0.00012828 |
| 3 pliche, uomo | pettorale, addominale, coscia | 1.10938 | 0.0008267 | 0.0000016 | 0.0002574 |
| 3 pliche, donna | tricipite, sovrailiaca, coscia | 1.0994921 | 0.0009929 | 0.0000023 | 0.0001392 |

Campioni: uomini 18-61 anni, donne 18-55.

**Durnin-Womersley** (1974, tabella 5), quattro pliche: bicipite, tricipite, sottoscapolare, sovrailiaca. I più giovani usano Durnin e Rahaman (1967, tabella 5).

```math
D = c - m \log_{10} S
```

| Età, uomo | $c$ | $m$ | Età, donna | $c$ | $m$ |
|---|---:|---:|---|---:|---:|
| 13-16 | 1.1533 | 0.0643 | 13-15 | 1.1369 | 0.0598 |
| 17-19 | 1.1620 | 0.0630 | 16-19 | 1.1549 | 0.0678 |
| 20-29 | 1.1631 | 0.0632 | 20-29 | 1.1599 | 0.0717 |
| 30-39 | 1.1422 | 0.0544 | 30-39 | 1.1423 | 0.0632 |
| 40-49 | 1.1620 | 0.0700 | 40-49 | 1.1333 | 0.0612 |
| 50-72 | 1.1715 | 0.0779 | 50-68 | 1.1339 | 0.0645 |

Età in anni compiuti. Durnin e Rahaman hanno misurato ragazzi di 12.7-15.7 anni e ragazze di 13.2-16.4; a 16 anni, tra i due campioni maschili, valgono i coefficienti dei ragazzi.

Se la visita non ha un risultato salvato, la stima usa nell'ordine 7 pliche, 3 pliche e Durnin-Womersley, secondo le misure presenti e solo alle età del campione, e indica il metodo. Quando valgono i coefficienti dei più giovani, il metodo indicato è Durnin-Rahaman. Con la formula scelta nella visita, sotto l'età studiata non c'è risultato; sopra, il valore riporta accanto le età dello studio. Senza sesso o data di nascita non c'è stima. Le stime automatiche fuori dall'intervallo 2-70% non vengono mostrate.

<p align="center"><img src="docs/formule/pliche-eta.svg" alt="Massa grassa stimata dalla somma di quattro pliche a 15, 25 e 55 anni" width="440"><br><sub>A parità di pliche la massa grassa stimata cambia con età e sesso. Curve di Durnin-Rahaman (15 anni) e Durnin-Womersley (25 e 55) con Siri.</sub></p>

### Bioimpedenza

```math
RI = \frac{H^2}{R} \qquad XI = \frac{H^2}{X_c} \qquad \varphi = \arctan\frac{X_c}{R}\cdot\frac{180}{\pi}
```

| Grandezza | Popolazione | Equazione | Fonte (età studiata) |
|---|---|---|---|
| Acqua totale TBW (L) | uomo | 1.2 + 0.45·RI + 0.18·P | Sun 2003 (12-94) |
| | donna | 3.75 + 0.45·RI + 0.11·P | Sun 2003 (12-94) |
| | sportivi | 0.286 + 0.195·RI + 0.385·P + 5.086·s | Matias 2016 |
| Massa magra FFM (kg) | uomo | -10.68 + 0.65·RI + 0.26·P + 0.02·R | Sun 2003 (12-94) |
| | donna | -9.53 + 0.69·RI + 0.17·P + 0.02·R | Sun 2003 (12-94) |
| | sportivi | -2.261 + 0.327·RI + 0.525·P + 5.462·s | Matias 2021 |
| Acqua extracellulare ECW (L) | adulti | 1.03 + 0.189·RI + 0.052·P - 0.0002·XI | Lukaski e Bolonchuk 1988 (20-73) |
| | sportivi | 1.579 + 0.055·RI + 0.127·P + 0.006·XI + 0.932·s | Matias 2016 |
| Muscolo scheletrico SMM (kg) | adulti | 0.401·RI + 3.825·s - 0.071·a + 5.102 | Janssen 2000 (18-86) |
| Muscolo appendicolare ASMM (kg) | 18-59 anni | -4.211 + 0.267·RI + 0.095·P + 1.909·s - 0.012·a + 0.058·Xc | Kyle 2003 (22-94) |
| | da 60 anni | -3.964 + 0.227·RI + 0.095·P + 1.384·s + 0.064·Xc | Sergi 2015 (60-85) |

Grandezze derivate. La massa cellulare BCM usa la quota di acqua intracellulare di Wang (2004):

```math
ICW = TBW - ECW \qquad BCM = \frac{ICW}{0.70} \qquad ECM = FFM - BCM \qquad FM = P - FFM
```

```math
BCMI = \frac{BCM}{h^2} \qquad ASMI = \frac{ASMM}{h^2} \qquad BMR = 370 + 21.6\,FFM
```

Errore standard della stima, riportato accanto al valore:

| | TBW (L) | ECW (L) | FFM (kg) | SMM (kg) | ASMM (kg) |
|---|---:|---:|---:|---:|---:|
| Uomo | 3.8 | 1 | 3.9 | 2.7 | 1.1 |
| Donna | 2.6 | 1 | 2.9 | 2.7 | 1.1 |
| Sportivi | 2.4 | 1.3 | 2.6 | 2.7 | 1.1 |

Sotto i 12 anni restano i soli valori misurati. ECW, massa cellulare e muscolo si calcolano da 18 anni. Se l'età del paziente è fuori da quella dello studio, l'intervallo studiato compare accanto al valore. Le stime incoerenti (massa grassa fuori da 2-70%, acqua maggiore della massa magra, ICW o ECW non positive) vengono scartate con l'invito a ricontrollare le misure.

Sono mostrati anche i valori in percentuale: $TBW_{pct} = 100 \cdot TBW/P$, $ECW_{pct} = 100 \cdot ECW/TBW$, $ICW_{pct} = 100 - ECW_{pct}$, $BCM_{pct} = 100 \cdot BCM/FFM$ e il rapporto $ECM/BCM$.

**Vettore.** $R$ e $X_c$ divise per la statura in metri si confrontano con la popolazione di riferimento:

```math
z_R = \frac{R/h - \mu_R}{\sigma_R} \qquad z_X = \frac{X_c/h - \mu_X}{\sigma_X} \qquad d^2 = \frac{(z_R + z_X)^2}{2(1+\rho)} + \frac{(z_X - z_R)^2}{2(1-\rho)}
```

Le ellissi di tolleranza al 50, 75 e 95% corrispondono ai quantili della distribuzione $\chi^2$ a due gradi di libertà: 1.386, 2.773 e 5.991. Il primo termine legge i liquidi, il secondo la massa cellulare. Il vettore si legge da 16 anni. Le due letture sono «nella media» dentro l'ellisse del 50% oppure quando la rispettiva componente, cioè la radice del suo termine, è minore di 1.

Le ellissi hanno semiassi $\sqrt{\lambda_{1,2} \cdot \chi^2}$ e inclinazione $\theta$, dove $\lambda_{1,2}$ sono gli autovalori della matrice di covarianza con traccia $T = \sigma_R^2 + \sigma_X^2$ e determinante $K = \sigma_R^2 \sigma_X^2 (1 - \rho^2)$:

```math
\lambda_{1,2} = \frac{T}{2} \pm \sqrt{\frac{T^2}{4} - K} \qquad \theta = \frac{1}{2}\,\mathrm{atan2}\!\left(2\rho\,\sigma_R\sigma_X,\; \sigma_R^2 - \sigma_X^2\right)
```

La superficie del grafico in 3D è la densità normale bivariata senza il fattore di normalizzazione, quindi con massimo 1:

```math
Z = \exp\!\left(-\frac{z_R^2 + z_X^2 - 2\rho\,z_R z_X}{2(1 - \rho^2)}\right)
```

| Popolazione | $R/h$ | DS | $X_c/h$ | DS | $\rho$ | Quando si usa |
|---|---:|---:|---:|---:|---:|---:|
| Maschi Adulti (15-85 anni) - Piccoli 1995 | 298.6 | 43.2 | 30.8 | 7.2 | 0.47 | uomini fino a 64 anni |
| Femmine Adulte (15-85 anni) - Piccoli 1995 | 371.9 | 49 | 34.4 | 7.7 | 0.41 | donne fino a 64 anni |
| Maschi USA (20-69 anni) - NHANES III | 277.2 | 33.6 | 38.1 | 6.2 | 0.6 | confronto a scelta |
| Femmine USA (20-69 anni) - NHANES III | 372.9 | 44 | 46.9 | 7.1 | 0.61 | confronto a scelta |
| Sportivi Maschi - Campa 2019 | 251.6 | 32.5 | 33.9 | 4.8 | 0.7 | uomini sportivi |
| Sportive Femmine - Campa 2019 | 318.1 | 42.8 | 38.3 | 6.4 | 0.7 | donne sportive |
| Anziani Maschi (da 65 anni) - Campa 2025 | 280.2 | 47.9 | 26.8 | 4.1 | 0.6 | uomini da 65 anni |
| Anziane Femmine (da 65 anni) - Campa 2025 | 363.8 | 63.9 | 30.6 | 6.1 | 0.7 | donne da 65 anni |

La popolazione usata è scritta accanto alla posizione del vettore.

<p align="center"><img src="docs/formule/ellissi.svg" alt="Ellissi di tolleranza del 95% per adulti, sportivi e persone da 65 anni, uomini e donne" width="580"><br><sub>Ellissi del 95% ricalcolate dai valori pubblicati. Figure originali: sportivi, <a href="https://doi.org/10.3390/ijerph16245066">Campa 2019, figure 4 e 5</a>; da 65 anni, <a href="https://doi.org/10.3389/fnut.2025.1640407">Campa 2025, figura 1</a>.</sub></p>

**Angolo di fase mediano** per decennio (Campa 2023) e negli sportivi (Campa 2022, percentili 5, 50 e 95):

| | 18-19 | 20-29 | 30-39 | 40-49 | 50-59 | 60-65 | Sportivi |
|---|---:|---:|---:|---:|---:|---:|---:|
| Uomo (°) | 7.1 | 7.3 | 7.4 | 7.2 | 6.9 | 6.2 | 6.3 / 7.6 / 9.0 |
| Donna (°) | 6.2 | 6.2 | 6.3 | 6.2 | 5.9 | 5.8 | 5.4 / 6.8 / 8.2 |

<p align="center"><img src="docs/formule/angolo-di-fase.svg" alt="Angolo di fase mediano per età in uomini e donne e valore degli sportivi" width="420"><br><sub>Mediane di Campa 2023 per decennio; tratteggiate, quelle degli sportivi (Campa 2022).</sub></p>

Riferimenti: Sun 2003 [10.1093/ajcn/77.2.331](https://doi.org/10.1093/ajcn/77.2.331) · Lukaski 1988, da Coratella 2021 [10.1111/sms.14033](https://doi.org/10.1111/sms.14033) · Matias 2016 e 2021, da Campa 2024 [10.1186/s12967-024-05272-x](https://doi.org/10.1186/s12967-024-05272-x) · Janssen 2000 [10.1152/jappl.2000.89.2.465](https://doi.org/10.1152/jappl.2000.89.2.465) · Kyle 2003 [10.1016/s0261-5614(03)00048-7](https://doi.org/10.1016/s0261-5614%2803%2900048-7) · Sergi 2015 [10.1016/j.clnu.2014.07.010](https://doi.org/10.1016/j.clnu.2014.07.010) · Wang 2004 [10.1152/ajpendo.00227.2003](https://doi.org/10.1152/ajpendo.00227.2003) · Piccoli 1995 [10.1093/ajcn/61.2.269](https://doi.org/10.1093/ajcn/61.2.269) · Campa 2019 [10.3390/ijerph16245066](https://doi.org/10.3390/ijerph16245066) · Campa 2025 [10.3389/fnut.2025.1640407](https://doi.org/10.3389/fnut.2025.1640407) · Campa 2023 [10.1016/j.clnu.2023.07.025](https://doi.org/10.1016/j.clnu.2023.07.025) · Campa 2022 [10.3390/biology11020264](https://doi.org/10.3390/biology11020264)

### Somatotipo

**Heath-Carter.** Con $T$, $B$, $V$ e $K$ pliche di tricipite, sottoscapolare, sovrailiaca e polpaccio in mm, $o$ e $f$ diametri di omero e femore in cm, $C_b$ e $C_p$ circonferenze di braccio e polpaccio in cm:

```math
X = (T + B + V)\cdot\frac{170.18}{H} \qquad Endo = -0.7182 + 0.1451\,X - 0.00068\,X^2 + 0.0000014\,X^3
```

```math
Meso = 0.858\,o + 0.601\,f + 0.188\left(C_b - \frac{T}{10}\right) + 0.161\left(C_p - \frac{K}{10}\right) - 0.131\,H + 4.5
```

```math
HWR = \frac{H}{P^{0.3333}} \qquad Ecto = \begin{cases} 0.732\,HWR - 28.58 & HWR \ge 40.75 \\ 0.463\,HWR - 17.63 & 38.25 < HWR < 40.75 \\ 0.1 & HWR \le 38.25 \end{cases}
```

Il minimo di ogni componente è 0.1. Due componenti sono pari se differiscono al massimo di 0.5; il tipo è centrale se la differenza tra massimo e minimo non supera 1. Nella somatocarta $x = Ecto - Endo$ e $y = 2 Meso - (Endo + Ecto)$; nel disegno $y$ è divisa per $\sqrt{3}$, così i tre vertici formano un triangolo equilatero. Una misura mancante, nulla o negativa lascia vuote le componenti che la usano. I diametri di omero e femore scritti con un valore da 20 in su sono letti in millimetri e divisi per 10.

| Categoria | Condizione |
|---|---|
| Centrale | massimo - minimo fino a 1 |
| Mesomorfo-endomorfo · mesomorfo-ectomorfo · endomorfo-ectomorfo | le due componenti sono pari e la terza è minore di entrambe |
| Mesomorfo, endomorfo o ectomorfo bilanciato | una componente prevale e le altre due sono pari |
| Mesomorfo endomorfico o ectomorfico | prevale la mesomorfia; l'aggettivo indica la seconda componente |
| Endomorfo mesomorfico o ectomorfico | prevale l'endomorfia; l'aggettivo indica la seconda componente |
| Ectomorfo mesomorfico o endomorfico | prevale l'ectomorfia; l'aggettivo indica la seconda componente |

**Dalla bioimpedenza** (Bertuccioli e altri 2022, 18-65 anni, [10.3390/jfmk7040086](https://doi.org/10.3390/jfmk7040086)), con TBW% acqua totale in percentuale del peso. L'ectomorfia resta quella di Heath-Carter.

| | Endomorfia | Mesomorfia |
|---|---|---|
| Uomo | 10.44 - 0.0297·H - 0.0683·TBW% + 0.15·BMI | 11.81 - 0.0524·H - 0.00725·R + 0.23·BMI |
| Donna | 4.313 - 0.0572·TBW% + 0.145·BMI | 8.91 - 0.0589·H - 0.00395·R + 0.317·BMI |

$H$ in cm, BMI in kg/m², $R$ in Ω. Errore standard dichiarato: endomorfia 0.68 (uomini) e 0.74 (donne), mesomorfia 0.57 e 0.65. È una stima statistica, non sostituisce le misure antropometriche. Limiti:

- lo studio escludeva chi fa sport a livello professionistico o agonistico: per gli sportivi il valore è mostrato con questo avviso;
- la TBW% dello studio viene dal software dell'analizzatore (Bodygram Plus), qui dalle equazioni di Sun 2003 o Matias: l'endomorfia può spostarsi di 0.6-0.7 punti ogni 10 punti di TBW%;
- negli uomini l'endomorfia tende a risultare più alta del vero. Con i valori medi della tabella 1 dell'articolo si ottiene:

| | Endomorfia calcolata | Endomorfia misurata | Mesomorfia calcolata | Mesomorfia misurata |
|---|---:|---:|---:|---:|
| Uomo | 5.0 | 3.5 | 5.6 | 5.5 |
| Donna | 5.0 | 4.8 | 5.5 | 5.6 |

La TBW% media non è nell'articolo: è ricavata dalla massa magra media, con idratazione 73.2%. L'equazione è applicata come pubblicata, con un avviso accanto al risultato.

*Esempio Heath-Carter.* 84.6 kg, 180 cm, pliche 11, 14, 15 e 9 mm, diametri 7 e 9.4 cm, circonferenze 33.5 e 38 cm: endomorfia 3.9, mesomorfia 4.6, ectomorfia 1.4; mesomorfo endomorfico, $x = -2.4$, $y = 4.0$.

### Curve di crescita e percentili

Metodo LMS (Cole). Per un valore $v$ e i parametri $L$, $M$, $S$ interpolati linearmente tra le età in tabella:

```math
z = \begin{cases} \dfrac{(v/M)^L - 1}{L\,S} & L \ne 0 \\[2mm] \dfrac{\ln(v/M)}{S} & L = 0 \end{cases} \qquad percentile = 100\,\Phi(z) \qquad v(z) = M\,(1 + L\,S\,z)^{1/L}
```

- **0-19 anni:** standard OMS 2006 e riferimento OMS 2007 per statura e BMI; peso per età fino a 10 anni.
- **A 24 mesi** si passa dalla lunghezza da distesi alla statura in piedi, circa 0.7 cm in meno: la curva ha uno scalino, come nelle tabelle OMS. Il programma usa la misura così com'è scritta: se un bambino sotto i 2 anni è misurato in piedi si aggiungono 0.7 cm, se dopo i 2 anni è misurato da disteso si tolgono.
- **Da 19 anni a 82 non compiuti, BMI:** studio LEAD (Ofenheimer 2020, [10.1038/s41430-020-0596-5](https://doi.org/10.1038/s41430-020-0596-5)). Da media $m$ e deviazione standard $\sigma$ di ogni fascia si ricava una curva log-normale: $M = m/\sqrt{q}$, $S = \sqrt{\ln q}$, con $q = 1 + (\sigma/m)^2$. L'articolo pubblica media e deviazione standard, non i percentili del BMI: la curva è una ricostruzione del programma, da leggere come indicativa.

| Età centrale | 24 | 35 | 45 | 55 | 65 | 75 |
|---|---:|---:|---:|---:|---:|---:|
| BMI uomo, media (DS) | 24.2 (3.8) | 25.9 (4.0) | 27.0 (4.2) | 27.8 (4.1) | 28.2 (4.0) | 28.1 (3.7) |
| BMI donna, media (DS) | 22.6 (4.1) | 23.6 (4.6) | 25.0 (4.9) | 26.0 (5.1) | 27.3 (5.1) | 27.7 (4.9) |

L'area normale $\Phi$ usa due approssimazioni di Abramowitz e Stegun. Per i percentili la 26.2.17, con $t = 1/(1 + 0.2316419 \cdot z)$ e $z \ge 0$:

```math
\Phi(z) = 1 - \frac{e^{-z^2/2}}{\sqrt{2\pi}}\left(0.31938153\,t - 0.356563782\,t^2 + 1.781477937\,t^3 - 1.821255978\,t^4 + 1.330274429\,t^5\right)
```

Per l'indice infiammatorio la 7.1.26, con $x = z/\sqrt{2}$, $t = 1/(1 + 0.3275911 \cdot x)$ e $\Phi(z) = (1 + \mathrm{erf}(x))/2$:

```math
\mathrm{erf}(x) = 1 - \left(0.254829592\,t - 0.284496736\,t^2 + 1.421413741\,t^3 - 1.453152027\,t^4 + 1.061405429\,t^5\right)e^{-x^2}
```

In entrambi i casi $\Phi(-z) = 1 - \Phi(z)$. Per l'angolo di fase degli sportivi $\sigma = (p_{95} - p_5)/3.28971$. L'età in mesi è la differenza in giorni divisa per 30.4375.

Le curve disegnate sono il 3°, 15°, 50°, 85° e 97° percentile ($z$ = -1.88079, -1.03643, 0, 1.03643, 1.88079).

### Metabolismo basale

Valori in kcal al giorno, con peso in kg, statura in cm ed età in anni. Se il sesso non è indicato, le equazioni che ne dipendono non danno risultato.

Mifflin, Harris-Benedict e Cunningham stimano il dispendio a riposo (REE), FAO/OMS/UNU e Schofield il metabolismo basale (BMR), misurato in condizioni più rigide. Nel calcolo del fabbisogno hanno lo stesso ruolo, ma i valori non sono intercambiabili.

| Equazione | Età | Uomo | Donna |
|---|---|---|---|
| Mifflin-St Jeor 1990 | 19-78 | 10·P + 6.25·H - 5·a + 5 | 10·P + 6.25·H - 5·a - 161 |
| Harris-Benedict, revisione di Roza e Shizgal 1984 | adulti | 88.362 + 13.397·P + 4.799·H - 5.677·a | 447.593 + 9.247·P + 3.098·H - 4.33·a |
| Harris-Benedict 1919, coefficienti arrotondati, tra le formule di serie | adulti | 66.5 + 13.75·P + 5.003·H - 6.75·a | non inclusa |
| Katch-McArdle (Cunningham 1991) | adulti | 370 + 21.6·FFM | 370 + 21.6·FFM |

Nel piano la formula è scelta dal professionista: se l'età del paziente è fuori da quella dell'equazione compare un avviso, e il valore resta. Nei calcoli rapidi le equazioni degli adulti non si calcolano sotto i 18 anni.

**FAO/OMS/UNU 1985**, per fascia di età, sul peso:

| Età | Uomo | Donna |
|---|---|---|
| 0-2 | 60.9·P - 54 | 61·P - 51 |
| 3-9 | 22.7·P + 495 | 22.5·P + 499 |
| 10-17 | 17.5·P + 651 | 12.2·P + 746 |
| 18-29 | 15.3·P + 679 | 14.7·P + 496 |
| 30-59 | 11.6·P + 879 | 8.7·P + 829 |
| da 60 | 13.5·P + 487 | 10.5·P + 596 |

**Schofield 1985**, sul peso, da FAO/OMS/UNU 2004 (calcoli rapidi):

| Età | Uomo | Donna |
|---|---|---|
| 0-2 | 59.512·P - 30.4 | 58.317·P - 31.1 |
| 3-9 | 22.706·P + 504.3 | 20.315·P + 485.9 |
| 10-17 | 17.686·P + 658.2 | 13.384·P + 692.6 |
| 18-29 | 15.057·P + 692.2 | 14.818·P + 486.6 |
| 30-59 | 11.472·P + 873.1 | 8.126·P + 845.6 |
| da 60 | 11.711·P + 587.7 | 9.082·P + 658.5 |

**Schofield 1985 con peso e statura**, da Kruizenga 2016 ([10.1186/s12986-016-0145-3](https://doi.org/10.1186/s12986-016-0145-3)), convertite da MJ a kcal e disponibili da 18 a 59 anni:

| Età | Uomo | Donna |
|---|---|---|
| 18-29 | 15.057·P - 0.1004·H + 705.8 | 13.623·P + 2.83·H + 98.2 |
| 30-59 | 11.472·P - 0.0263·H + 877.2 | 8.126·P + 0.0143·H + 843.7 |

Per il primo anno di vita l'energia è 95 kcal/kg con latte artificiale e 85 kcal/kg con latte materno.

**Peso di riferimento.** Le equazioni sono state ricavate sul peso reale delle persone studiate. A scelta del professionista si può usare anche il peso ideale di Lorentz o quello aggiustato, un adattamento che gli studi originali non hanno validato:

```math
P_{id} = H - 100 - \frac{H - 150}{k} \quad (k = 4 \text{ uomo},\; 2 \text{ donna}) \qquad\qquad P_{agg} = P_{id} + 0.25\,(P - P_{id})
```

Katch-McArdle usa sempre la massa magra reale, cioè peso attuale e percentuale di grasso: con una percentuale assente o fuori da 2-75% non restituisce alcun valore. L'intervallo è un controllo del programma contro gli errori di battitura, non un limite dello studio.

Quando un valore di Schofield passa dai calcoli rapidi al piano, le kcal restano quelle calcolate e il piano registra l'equazione FAO/OMS/UNU della stessa fascia di età.

Riferimenti: Mifflin 1990 [10.1093/ajcn/51.2.241](https://doi.org/10.1093/ajcn/51.2.241) · Roza e Shizgal 1984 [10.1093/ajcn/40.1.168](https://doi.org/10.1093/ajcn/40.1.168) · Cunningham 1991 [10.1093/ajcn/54.6.963](https://doi.org/10.1093/ajcn/54.6.963)

Limiti: tra le età in tabella i parametri sono interpolati, non letti mese per mese. L'età non è corretta per i nati prematuri. A 19 anni si passa dal riferimento OMS agli adulti LEAD, due popolazioni diverse, quindi lo stesso BMI cambia percentile: a 22 kg/m² da 47 a 30 per l'uomo e da 57 a 48 per la donna. Tra 19 e 24 anni valgono i valori della fascia centrata a 24, oltre 75 quelli della fascia centrata a 75.

### Fabbisogno e macronutrienti

Con $LAF$ livello di attività fisica e $\Delta$ variazione percentuale scelta dal professionista:

```math
TDEE = BMR \cdot LAF \cdot \left(1 + \frac{\Delta}{100}\right) \qquad g_k = \frac{TDEE \cdot \%_k}{100\,e_k} \qquad e_{carb} = e_{prot} = 4,\; e_{grassi} = 9 \text{ kcal/g}
```

| Livello | Sedentario | Poco attivo | Moderato | Attivo | Molto attivo |
|---|---:|---:|---:|---:|---:|
| LAF | 1.2 | 1.375 | 1.55 | 1.725 | 1.9 |

I cinque livelli sono valori iniziali di uso comune, modificabili; non sono i PAL di riferimento EFSA, riportati più sotto.

Scelte rapide, tutte modificabili. Sono punti di partenza pratici, non valori raccomandati per tutti:

| Impostazione | Valori |
|---|---|
| Obiettivo | dimagrire -15% · mantenere 0 · mettere massa +10% |
| Carboidrati, proteine, grassi (%) | equilibrata 50/20/30 · più proteine 40/30/30 · meno carboidrati 30/30/40 · sportiva 55/20/25 |
| Energia per pasto (%) | 3 pasti 25/40/35 · 4 pasti 25/35/10/30 · 5 pasti 20/10/35/10/25 · 6 pasti 20/10/30/10/25/5 |

L'energia di un pasto è $TDEE \cdot q_{pasto} / 100$, con $q_{pasto}$ quota percentuale del pasto.

- **LAF ora per ora:** media delle attività pesata sulle ore, $LAF = \frac{1}{24}\sum_i PAL_i t_i$, calcolata solo se le ore sommano a 24. Valori iniziali modificabili: sonno 0.95, sedentario 1.2, leggera 2.5, moderata 3.5, intensa 6.
- **Giornate diverse:** riposo -0.15 e allenamento +0.2 rispetto al LAF del piano, entro 1.2-2.4. L'energia segue la proporzione $E_g = E_{piano}\cdot LAF_g / LAF_{piano}$, così deficit o surplus restano uguali.
- **Riferimenti PAL nei calcoli rapidi:** 1.4, 1.6, 1.8 e 2.0 (EFSA 2013).
- **Energia e peso:** $\Delta P = \dfrac{7 \cdot \text{settimane} \cdot \Delta kcal}{7700}$, costante convenzionale di Wishnofsky (1958). La stessa relazione dà le kcal al giorno per arrivare a un peso, $\Delta kcal = \dfrac{7700 \cdot \Delta P}{7 \cdot \text{settimane}}$, e la durata, $\text{settimane} = \dfrac{7700 \cdot \Delta P}{7 \cdot \Delta kcal}$.
- **Fabbisogno scomposto (calcoli rapidi):** $E = BMR + BMR \cdot (LAF - 1) + E_{allenamento} + \Delta kcal$, con l'allenamento in media giornaliera: kcal della seduta · sedute alla settimana / 7.
- **Macronutrienti in grammi o in g/kg:** $g_k = P \cdot r_k$, con $r_k$ grammi per kg, ed $E = 4 \cdot g_{carb} + 4 \cdot g_{prot} + 9 \cdot g_{grassi}$; il macronutriente lasciato vuoto prende l'energia che resta, $(E - E_{scritta})/e_k$, mai sotto zero.
- **Acqua totale di riferimento:** 2500 mL per l'uomo e 2000 mL per la donna, alimenti compresi (EFSA 2010).
- **Alimento equivalente:** $g_b = g_a \cdot x_a / x_b$, con $x$ energia o macronutriente per 100 g.

Limiti: ogni macronutriente è arrotondato al grammo, quindi l'energia ricalcolata dai grammi può scostarsi di qualche kcal: 2000 kcal al 50/20/30% danno 250, 100 e 67 g, cioè 2003 kcal. I fattori 4, 4 e 9 (regolamento UE 1169/2011) non distinguono fibre e polioli. Il fabbisogno non aggiunge da solo l'energia per la crescita, la gravidanza o l'allattamento, che va scritta dal professionista. La costante di 7700 kcal per kg è fissa, mentre nella realtà il dispendio cala insieme al peso: su molti mesi la variazione calcolata è maggiore di quella attesa.

**Energia scritta a mano.** La variazione percentuale si ricava dalle kcal, così il piano resta coerente con metabolismo e LAF: $\Delta = 100\left(\dfrac{kcal}{BMR \cdot LAF} - 1\right)$. Le percentuali dei macronutrienti ricavate dai grammi sono numeri interi con somma 100, assegnati con il metodo dei resti più grandi.

Valori nutrizionali di ogni piano, con $q_i$ grammi e $n_i$ contenuto per 100 g: $N = \sum_i n_i q_i / 100$. Le ricette sono scomposte negli ingredienti in proporzione alla porzione.

Nella banca dati gli aminoacidi sono espressi per 100 g di proteine e gli acidi grassi in percentuale dei grassi. In grammi per 100 g di alimento:

```math
aa = \frac{aa_{100\,g\,prot} \cdot proteine}{100} \qquad ag = \frac{ag_{\%} \cdot grassi}{100}
```

La quota di energia di un macronutriente è $100 \cdot g_k e_k / kcal$, le proteine per kg sono $g_{prot}/P$. Una giornata è in linea quando energia e ogni macronutriente distano al massimo l'8% dall'obiettivo.

**Adattare tutta la giornata.** Ogni alimento da almeno 5 g si moltiplica per $f = kcal_{obiettivo} / kcal_{giorno}$ e si arrotonda a 5 g. Sui piani proposti dall'AI la correzione si applica solo se $0.5 < f < 1.8$ e la differenza supera il 3%; la ripartizione dei pasti è riportata a somma 100 con il metodo dei resti più grandi.

### Ricette, menù e cucina

Con $g_i$ grammi e $n_i$ contenuto per 100 g di ogni ingrediente, $W$ peso finale dopo la cottura (o somma degli ingredienti, se non è scritto) e $m$ porzioni:

```math
N_{ricetta} = \sum_i \frac{n_i\,g_i}{100} \qquad N_{100\,g} = 100\,\frac{N_{ricetta}}{W} \qquad N_{porzione} = \frac{N_{ricetta}}{m} \qquad g_{porzione} = \frac{W}{m}
```

Le quantità per la cucina, con $c$ coperti e $x$ percentuale di scorta:

```math
g_{cucina} = g_{porzione,i} \cdot c \cdot \left(1 + \frac{x}{100}\right)
```

Il totale di un menù è la somma di una porzione per ogni piatto.

### Sostituzioni degli alimenti

I grammi dell'alternativa pareggiano, a scelta, energia, proteine, carboidrati o grassi dell'alimento di partenza. Con $x$ contenuto per 100 g della grandezza scelta:

```math
g_{alt} = 100 \cdot \frac{x_{orig} \cdot g_{orig}/100}{x_{alt}}
```

Le alternative proposte appartengono alla stessa categoria (a tutta la banca dati, se la categoria ne offre meno di 3) e sono ordinate per somiglianza. Con $s_k$ quota di energia di ogni macronutriente, $s_k = g_k e_k / \sum_j g_j e_j$:

```math
d = \sum_{k} \left| s_k^{alt} - s_k^{orig} \right| + correzioni
```

Le correzioni sono +0.4 se cambia lo stato di cottura, +0.3 per i prodotti conservati, aromatizzati, surgelati, dolci o ripieni e -0.35 per gli alimenti di uso comune. Sono proposte solo le quantità da 10 a 400 g.

### Abbinamento degli alimenti

I nomi scritti dall'AI o importati si confrontano con la banca dati per radici delle parole. Con $q$ parole cercate, $e$ parole dell'alimento e $\cap$ parole in comune:

```math
s = 0.55\,\frac{2\,|q \cap e|}{|q| + |e|} + 0.35\,\frac{|q \cap e|}{|q|} + 0.08\,\frac{\text{parole identiche}}{|q|} + correzioni
```

Le correzioni sono +0.06 se il nome comincia allo stesso modo, +0.05 se coincide la prima parola, +0.05 se l'alimento è crudo e la cottura non è richiesta (+0.02 se è richiesta), -0.05 se è cotto senza che sia richiesto, +0.05 se la cottura è richiesta e coincide anche l'alimento, +0.04 o +0.03 per le varietà comuni e -0.12 per ogni preparazione non richiesta (al massimo due). Il nome identico vale 1, gli altri al massimo 0.99. Un abbinamento è sicuro da 0.9 con distacco di almeno 0.1 dal secondo, o da 0.8 con distacco di almeno 0.2; da 0.5 è da controllare.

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

### Copertura dei nutrienti

L'apporto medio giornaliero è confrontato con i valori EFSA (AR, PRI, AI, UL) scelti per età, sesso, gravidanza, allattamento e menopausa.

```math
\%_{rif} = 100\,\frac{\text{apporto}}{T} \qquad T = \begin{cases} PRI & \text{se esiste} \\ AI & \text{altrimenti} \end{cases}
```

| Esito | Condizione |
|---|---|
| Sopra il limite | apporto maggiore di UL; per il sodio, oltre l'apporto sicuro e adeguato |
| Adeguato | apporto pari ad almeno il 95% di $T$ |
| Da migliorare | sotto il 95% di $T$ ma non sotto AR (con la sola AI: non sotto il 50%) |
| Insufficiente | sotto AR, oppure sotto il 50% di AI |
| Dato incompleto | il nutriente è riportato da meno del 25% degli alimenti del database o da meno del 50% del piano in peso |

I riferimenti per kg si moltiplicano per il peso, quelli per MJ per l'energia del piano (1 kcal = 4.184 kJ). Per vitamina A, niacina, folati e magnesio l'UL non viene applicato, perché riguarda integratori o forme specifiche.

Se manca il sesso valgono i riferimenti dell'uomo, se manca l'età quelli dei 30 anni; senza peso i riferimenti per kg restano vuoti. In ogni caso il dato mancante è indicato insieme alla tabella. Per lo zinco è usato il riferimento con 900 mg di fitati al giorno; la niacina è quella presente negli alimenti, senza la quota prodotta dal triptofano.

### Indici della dieta

Con $q$ quantità media al giorno. Sotto il 70% di dati disponibili l'indice non esprime un giudizio.

| Indice | Formula | Fonte |
|---|---|---|
| Qualità nutrizionale (INQ) | (apporto / riferimento) / (energia / fabbisogno), un valore per nutriente | Hansen 1979 |
| Adeguatezza mediterranea (MAI) | energia da alimenti mediterranei / energia dagli altri | Alberti-Fidanza 1999 |
| Carico glicemico (GL) | Σ carboidrati disponibili · GI / 100 | Atkinson 2008 |
| Indice glicemico (GI) | 100 · GL / Σ carboidrati con GI noto | Atkinson 2008 |
| Aterogenico (AI) | (C12:0 + 4·C14:0 + C16:0) / (MUFA + PUFA) | Ulbricht e Southgate 1991 |
| Trombogenico (TI) | (C14:0 + C16:0 + C18:0) / (0.5·MUFA + 0.5·n6 + 3·n3 + n3/n6), in % degli acidi grassi | Ulbricht e Southgate 1991 |
| Colesterolo e saturi (CSI) | 1.01·saturi (g) + 0.05·colesterolo (mg) | Connor 1986 |
| Carico acido (PRAL) | 0.49·proteine + 0.037·fosforo - 0.021·potassio - 0.026·magnesio - 0.013·calcio (g e mg) | Remer e Manz 1995 |
| Capacità antiossidante (ORAC) | Σ ORAC per 100 g · q, solo alimenti vegetali | USDA 2007, tabella ritirata nel 2012 |
| Omega-6 / omega-3 | (C18:2 + C20:4) / (C18:3 + EPA + DHA) | |

Limite di confronto del CSI: $1.01 \cdot \frac{0.1 kcal}{9} + 0.05 \cdot 300$, cioè saturi al 10% dell'energia e 300 mg di colesterolo.

**Indice infiammatorio** (Shivappa 2014, [10.1017/S1368980013002115](https://doi.org/10.1017/S1368980013002115)). Sono usati 15 dei 45 componenti; quelli senza dati sufficienti restano esclusi e il massimo teorico viene ricalcolato:

```math
DII = \sum_k e_k \left( 2\,\Phi\!\left(\frac{x_k - \mu_k}{\sigma_k}\right) - 1 \right)
```

| Componente | Effetto $e_k$ | Media $\mu_k$ | DS $\sigma_k$ |
|---|---:|---:|---:|
| Energia | 0.18 | 2056 | 338 |
| Proteine | 0.021 | 79.4 | 13.9 |
| Carboidrati | 0.097 | 272.2 | 40 |
| Fibre | -0.663 | 18.8 | 4.9 |
| Grassi totali | 0.298 | 71.4 | 19.4 |
| Colesterolo | 0.11 | 279.4 | 51.2 |
| Grassi saturi | 0.373 | 28.6 | 8 |
| Omega-3 | -0.436 | 1.06 | 1.06 |
| Omega-6 | -0.159 | 10.8 | 7.5 |
| Vitamina A | -0.401 | 983.9 | 518.6 |
| Vitamina C | -0.424 | 118.2 | 43.46 |
| Vitamina D | -0.446 | 6.26 | 2.21 |
| Vitamina E | -0.419 | 8.73 | 1.49 |
| Ferro | 0.032 | 13.35 | 3.71 |
| Niacina | -0.246 | 25.9 | 11.77 |

### Massimale e carichi

Stima del massimale (1RM) da un carico $w$ sollevato per $r$ ripetizioni. Il risultato è la media delle sette formule; oltre 10 ripetizioni è segnalato come meno affidabile, oltre 20 non viene calcolato.

| Formula | 1RM |
|---|---|
| Epley 1985 | w · (1 + r / 30) |
| Brzycki 1993 | 36·w / (37 - r) |
| Lander 1985 | 100·w / (101.3 - 2.67123·r) |
| Lombardi 1989 | w · r^0.1 |
| Mayhew 1992 | 100·w / (52.2 + 41.9·e^(-0.055·r)) |
| O'Conner 1989 | w · (1 + 0.025·r) |
| Wathan 1994 | 100·w / (48.8 + 53.8·e^(-0.075·r)) |

La percentuale del massimale per $r$ ripetizioni, $p(r)$, è la media delle stesse formule invertite; le ripetizioni possibili a una data percentuale si ottengono per bisezione. Con lo sforzo percepito (RPE) le ripetizioni di riserva sono $RIR = 10 - RPE$:

```math
\%1RM = 100 \cdot p(r + 10 - RPE) \qquad w = 1RM \cdot \frac{\%1RM}{100} \;\text{ arrotondato a } 2.5 \text{ kg}
```

Con una sola ripetizione il massimale è il carico stesso e $p(1) = 1$. $RIR$ non scende sotto zero; la bisezione cerca tra 1 e 20 ripetizioni.

**Riscaldamento**, in percentuale del carico di lavoro: 40% × 8, 60% × 5, 75% × 3, 88% × 1 fino a 5 ripetizioni; 40% × 10, 60% × 6, 80% × 3 oltre. I carichi sono arrotondati a 2.5 kg, partono dal bilanciere (20 kg) e restano sotto il carico di lavoro.

### Volume e carico di allenamento

| Grandezza | Calcolo |
|---|---|
| Tonnellaggio | Σ ripetizioni · carico, sulle serie di lavoro |
| Serie dirette per muscolo | Σ serie di lavoro in cui il muscolo è principale (peso da 0.75 in su nell'esercizio) |
| Serie ponderate per muscolo | Σ serie · 1 se principale, · 0.5 se secondario (peso 0.5) |
| Carico e percentuale di una serie | carico = % · 1RM / 100 se è scritta solo la percentuale; % = 100 · carico / 1RM se è scritto solo il carico |
| Durata della seduta | lavoro + recuperi + 45 s per ogni cambio di esercizio + 15 s nelle superserie + 10 min di riscaldamento e defaticamento; 4 s per ripetizione se manca il tempo di esecuzione |
| Densità | tonnellaggio / minuti di pesi |
| Carico interno (sRPE, Foster 2001) | RPE della seduta · minuti |
| Monotonia (Foster 1998) | media dei carichi dei 7 giorni / deviazione standard |
| Strain (Foster 1998) | carico settimanale · monotonia |
| Rapporto acuto:cronico (ACWR) | carico della settimana / media delle 4 precedenti |
| Variazione settimanale | 100 · (carico - precedente) / precedente |

Nelle superserie il recupero si conta una volta per giro. Se il recupero non è scritto vale la media dell'intervallo previsto per l'obiettivo, 90 s senza obiettivo. La deviazione standard della monotonia è quella dell'intera settimana (divisore 7). Le serie di riscaldamento e defaticamento contano nella durata ma non nel volume.

L'RPE della seduta è quello scritto; se manca è la media degli RPE delle serie; se mancano anche questi vale il valore dell'obiettivo: 7 per forza e ipertrofia, 6 per resistenza, potenza e dimagrimento, 5 per salute; 6 senza obiettivo e 5 per le sedute di sola aerobica.

Avvisi: monotonia oltre 2; rapporto acuto:cronico sotto 0.8, oltre 1.3 e oltre 1.5; aumento settimanale oltre 10% e 30%; più di 10 serie dirette per muscolo in una seduta; seduta oltre 120 minuti; spinta/trazione oltre 1.5, o nessuna trazione con almeno 6 serie di spinta; femorali sotto il 40% dei quadricipiti, quando questi hanno almeno 8 serie; aerobica sotto 150 minuti a settimana per salute e dimagrimento.

Il rapporto acuto:cronico descrive quanto cambia il carico e non prevede gli infortuni: il legame causale non è stato dimostrato (Impellizzeri 2020). Le soglie degli avvisi sono indicazioni di programmazione.

Fuori dalle settimane di scarico si controllano anche: serie dirette fuori dall'intervallo settimanale, se sono indicati obiettivo e livello; e, con il solo obiettivo, un muscolo con almeno 8 serie allenato una sola volta a settimana, per forza e ipertrofia; meno del 60% delle serie nell'intervallo di ripetizioni; recupero medio sotto il 70% del minimo o oltre il 150% del massimo previsto. Gli ultimi due richiedono almeno 6 serie. La spinta somma petto, spalle e tricipiti, la trazione dorso, bicipiti e trapezi.

Intervalli di programmazione (ACSM 2009 e 2011, Schoenfeld 2016-2017, Helms 2016, NSCA):

| Obiettivo | Ripetizioni | % 1RM | Recupero (s) | RPE | Serie/sett. principiante | intermedio | avanzato |
|---|---:|---:|---:|---:|---:|---:|---:|
| Forza | 1-5 | 80-95 | 180-300 | 7-9.5 | 4-10 | 6-14 | 8-16 |
| Ipertrofia | 6-12 | 65-80 | 60-150 | 7-9.5 | 6-12 | 10-16 | 12-22 |
| Resistenza muscolare | 12-25 | 40-65 | 30-60 | 6-8 | 6-12 | 8-16 | 10-20 |
| Potenza | 1-5 | 30-60 | 120-300 | 5-7 | 3-8 | 4-10 | 6-12 |
| Dimagrimento | 8-15 | 55-75 | 30-90 | 6-8 | 4-10 | 6-12 | 8-14 |
| Salute | 8-15 | 50-70 | 45-90 | 5-7 | 4-8 | 6-12 | 8-14 |

### Progressioni

Per la settimana $i$ ($i = 0$ è quella di partenza), con incremento $\delta$ in kg o in percentuale:

| Modello | Regola |
|---|---|
| Lineare | carico + δ·i, oppure carico · (1 + δ·i / 100) |
| Doppia progressione | con intervallo a-b e L = b - a + 1: ripetizioni a + (i mod L), carico aumentato ⌊i / L⌋ volte |
| Onda 5/3/1 | training max = 0.9 · 1RM; settimane 65-75-85%, 70-80-90%, 75-85-95%, scarico 40-50-60% |
| Per sforzo | RPE iniziale + 0.5·i, massimo 9 |
| Scarico | 60% delle serie, arrotondate per eccesso, 90% del carico, RPE - 1.5 (minimo 5) |

### Frequenza cardiaca e VO2max

| Frequenza massima | Formula |
|---|---|
| Tanaka 2001 (predefinita) | 208 - 0.7·a |
| Gellish 2007 | 207 - 0.7·a |
| Nes 2013 | 211 - 0.64·a |
| Fox 1971 | 220 - a |

Sono stime per adulti sani: sotto i 18 anni compare un avviso. L'errore standard dichiarato per la formula di Nes è 10.8 battiti al minuto. Una frequenza massima misurata sostituisce sempre la stima.

Zone da 1 a 5: 50-60, 60-70, 70-80, 80-90 e 90-100%. Con la frequenza a riposo si applica la riserva cardiaca (Karvonen 1957), altrimenti la percentuale della massima:

```math
FC = FC_{rip} + p\,(FC_{max} - FC_{rip})
```

**TRIMP** (Banister 1991), con $x$ frazione della riserva cardiaca e $t$ minuti:

```math
x = \frac{FC_{media} - FC_{rip}}{FC_{max} - FC_{rip}} \qquad TRIMP_{uomo} = t\,x\,0.64\,e^{1.92x} \qquad TRIMP_{donna} = t\,x\,0.86\,e^{1.67x}
```

**VO₂max** (mL/kg/min), test di Cooper 1968 con $d$ metri in 12 minuti e test di Rockport (Kline 1987) con $t$ minuti per un miglio:

```math
VO_2max = \frac{d - 504.9}{44.73}
```

```math
VO_2max = 132.853 - 0.0769\,(2.20462\,P) - 0.3877\,a + 6.315\,s - 3.2649\,t - 0.1565\,FC
```

$P$ in kg, $a$ età, $s = 1$ per l'uomo e 0 per la donna, $FC$ frequenza alla fine del test. Il test di Rockport è stato ricavato su 343 adulti sani di 30-69 anni: fuori da queste età il valore compare con un avviso. Un risultato non superiore a 3.5 mL/kg/min, il consumo a riposo, è rifiutato in entrambi i test. TRIMP e Rockport richiedono il sesso: se manca in anagrafica va indicato.

Lettura indicativa del VO₂max, che non tiene conto di età e sesso: molto basso sotto 25, basso sotto 35, medio sotto 45, buono sotto 55, ottimo da 55.

**Indice di Hooper** (1995): somma di sonno, stress, fatica e dolori, da 1 a 7. Fino a 12 buono, fino a 19 attenzione, oltre elevato.

### Dispendio energetico

```math
kcal = MET \cdot P \cdot \frac{t}{60} \qquad kcal_{nette} = (MET - 1)\cdot P \cdot \frac{t}{60} \qquad MET = \frac{VO_2}{3.5}
```

Per i pesi il MET dipende dallo sforzo medio: 3.5 fino a RPE 6, 6 da RPE 9, in mezzo $3.5 + 2.5 (RPE - 6)/3$. I due estremi sono i valori del Compendium per i sovraccarichi; il passaggio lineare in base all'RPE è una convenzione del programma. Se lo sforzo non è scritto vale quello dell'obiettivo, o 6 senza obiettivo. Il dispendio di una seduta somma la parte di pesi, con i minuti della seduta meno quelli di aerobica, e ogni esercizio aerobico con il proprio MET (6 se non è noto).

Equazioni ACSM, con $v$ velocità in m/min, $g$ pendenza in frazione e $W$ potenza in watt:

```math
VO_{2,cammino} = 0.1\,v + 1.8\,v\,g + 3.5 \qquad VO_{2,corsa} = 0.2\,v + 0.9\,v\,g + 3.5
```

```math
VO_{2,bici} = \frac{1.8 \cdot 6.12\,W}{P} + 7 \qquad kcal = \frac{VO_2 \cdot P}{1000}\cdot 5\,t
```

Le equazioni valgono per un'andatura costante. Fuori dai campi seguenti il risultato compare con un avviso:

| Attività | Campo |
|---|---|
| Cammino | 3-6 km/h (50-100 m/min) |
| Corsa | da 8 km/h (134 m/min) |
| Cicloergometro | 50-200 W |
| Pendenza | mai in discesa |

<details>
<summary>Valori MET (Compendium of Physical Activities, Ainsworth 2011)</summary>

| Attività | MET |
|---|---:|
| Allenamento con i sovraccarichi, sforzo leggero/moderato | 3.5 |
| Allenamento con i sovraccarichi, sforzo intenso | 6 |
| Circuit training, sforzo moderato | 4.3 |
| Circuit training, intenso | 8 |
| Callistenia, sforzo leggero/moderato | 3.8 |
| Callistenia, intenso | 8 |
| Camminata 3,2 km/h (2 mph) | 2.8 |
| Camminata 4,8 km/h (3 mph) | 3.5 |
| Camminata 5,6 km/h (3,5 mph) | 4.3 |
| Camminata veloce 6,4 km/h (4 mph) | 5 |
| Camminata molto veloce 7,2 km/h (4,5 mph) | 7 |
| Corsa 6,4 km/h (4 mph) | 6 |
| Corsa 8,0 km/h (5 mph) | 8.3 |
| Corsa 9,7 km/h (6 mph) | 9.8 |
| Corsa 11,3 km/h (7 mph) | 11 |
| Corsa 12,9 km/h (8 mph) | 11.8 |
| Corsa 14,5 km/h (9 mph) | 12.8 |
| Corsa 16,1 km/h (10 mph) | 14.5 |
| Bici su strada, ritmo turistico (sotto 16 km/h) | 4 |
| Bici su strada, ritmo moderato (19-22 km/h) | 8 |
| Bici su strada, sostenuta (22-25 km/h) | 10 |
| Bici su strada, molto veloce (26-30 km/h) | 12 |
| Cyclette leggera (50-89 W) | 4.8 |
| Cyclette moderata (90-100 W) | 6.8 |
| Cyclette intensa (101-160 W) | 8.8 |
| Cyclette molto intensa (161-200 W) | 11 |
| Vogatore leggero (50 W) | 4.8 |
| Vogatore moderato (100 W) | 7 |
| Vogatore intenso (150 W) | 8.5 |
| Vogatore molto intenso (200 W) | 12 |
| Ellittica, sforzo generale | 5 |
| Stair climber (scale), generale | 9 |
| Salto con la corda lento | 8.8 |
| Salto con la corda moderato | 11.8 |
| Salto con la corda veloce | 12.3 |
| Nuoto stile libero, leggero/moderato | 5.8 |
| Nuoto stile libero, intenso | 9.8 |
| Stretching / hatha yoga | 2.3 |
| Pilates | 3 |

</details>

### Scenari

Uno scenario parte da un valore e da una data scelti dal professionista e ne ricava l'aritmetica. Non è una previsione. Con $v_0$ ultimo valore, $v$ valore scelto e $w$ settimane che mancano alla data:

```math
\delta = \frac{v - v_0}{w} \qquad \Delta P = \begin{cases} v - v_0 & \text{peso o massa grassa in kg} \\[1mm] P\,\dfrac{1 - FM_0/100}{1 - FM/100} - P & \text{percentuale di massa grassa} \end{cases}
```

Sulla massa grassa il calcolo suppone invariata la massa magra. L'energia del nuovo piano parte da quella del piano in uso:

```math
kcal = kcal_{piano} + \frac{7700\,\Delta P}{7\,w}
```

- **Macronutrienti:** stesse percentuali del piano di partenza oppure proteine ferme in grammi, con l'energia restante divisa tra carboidrati e grassi nella proporzione di partenza.
- **Carichi:** per $n$ settimane, da 1 a 16, il carico della settimana $i$ è $v_0 + (v - v_0) \cdot i/n$, arrotondato a 2.5 kg.

### Conversioni degli esami

I valori dei referti sono riportati all'unità di partenza di URBIOS.

| Esame | Da | A | Fattore |
|---|---|---|---|
| Glicemia | mmol/L | mg/dL | × 18.016 |
| Emoglobina glicata | mmol/mol | % | × 0.09148 + 2.152 |
| Insulina | pmol/L | µU/mL | / 6 |
| Colesterolo totale, HDL, LDL | mmol/L | mg/dL | × 38.67 |
| Trigliceridi | mmol/L | mg/dL | × 88.57 |
| Creatinina | µmol/L | mg/dL | / 88.42 |
| Urea | mmol/L | mg/dL | × 6.006 |
| Acido urico | µmol/L | mg/dL | / 59.48 |
| Bilirubina | µmol/L | mg/dL | / 17.1 |
| Calcio | mmol/L · mEq/L | mg/dL | × 4.008 · × 2.004 |
| Magnesio | mmol/L · mEq/L | mg/dL | × 2.431 · × 1.215 |
| Fosforo | mmol/L | mg/dL | × 3.097 |
| Ferro | µmol/L | µg/dL | × 5.585 |
| Vitamina D 25-OH | nmol/L | ng/mL | / 2.496 |
| Vitamina B12 | pmol/L | pg/mL | × 1.355 |
| Folati | nmol/L | ng/mL | / 2.266 |
| FT3 | pmol/L | pg/mL | / 1.536 |
| FT4 | pmol/L | ng/dL | / 12.87 |
| Testosterone | nmol/L | ng/dL | × 28.84 |
| Estradiolo | pmol/L | pg/mL | / 3.671 |

Conversioni generali tra unità, valide per ogni esame:

| Da | A | Fattore |
|---|---|---|
| cellule/µL | migliaia/µL | / 1000 |
| cellule/µL | milioni/µL | / 1000000 |
| g/L | g/dL | × 0.1 |
| µg/L · µg/dL | ng/mL | × 1 · × 10 |
| µg/L | µg/dL | × 0.1 |
| ng/L | pg/mL | × 1 |
| ng/mL · pg/mL | ng/dL | × 100 · × 0.1 |
| mg/dL | mg/L | × 10 |
| g/L · mg/L | mg/dL | × 100 · × 0.1 |

### Salute della donna

| Dato | Soglia |
|---|---|
| Intervallo tra i cicli | normale da 24 a 38 giorni |
| Durata del flusso | prolungata oltre 8 giorni |
| Ultima mestruazione | da 90 giorni: possibile amenorrea |
| Intervallo più lungo in un anno | da 60 giorni: transizione avanzata |
| Menopausa | almeno 12 mesi senza ciclo; precoce prima dei 45 anni |
| T-score | fino a -2.5 osteoporosi; tra -2.5 e -1 osteopenia |

Le soglie seguono FIGO per il ciclo, STRAW+10 per la transizione e OMS per il T-score.

### Statistica

L'area Ricerca calcola le distribuzioni con le funzioni gamma e beta incomplete (Numerical Recipes). Il quantile della normale usa l'algoritmo di Acklam. Con $\bar{x}$ media, $s$ deviazione standard campionaria e $n$ numerosità:

```math
s^2 = \frac{\sum (x_i - \bar{x})^2}{n-1} \qquad IC_{95\%} = \bar{x} \pm t_{0.975,\,n-1}\,\frac{s}{\sqrt{n}} \qquad CV = 100\,\frac{s}{|\bar{x}|}
```

I quantili seguono il tipo 7 (R ed Excel); asimmetria e curtosi sono quelle campionarie.

| Analisi | Statistica | Dimensione dell'effetto |
|---|---|---|
| Shapiro-Wilk (Royston, AS R94) | W, da 3 a 5000 valori | |
| t di Welch | (x̄₁ - x̄₂) / √(s₁²/n₁ + s₂²/n₂), gradi di libertà di Welch-Satterthwaite | d di Cohen, g di Hedges = d·(1 - 3 / (4N - 9)) |
| t di Student | (x̄₁ - x̄₂) / √(sₚ²·(1/n₁ + 1/n₂)) | d di Cohen, g di Hedges |
| t per dati appaiati | d̄ / (s_d / √n) | dz = d̄ / s_d |
| t a un campione | (x̄ - μ₀) / (s / √n) | d = (x̄ - μ₀) / s |
| Mann-Whitney | U = R₁ - n₁(n₁ + 1)/2, approssimazione normale con correzione per continuità e pari merito | r = abs(z) / √N |
| Wilcoxon | somma dei ranghi positivi, media n(n + 1)/4, varianza n(n + 1)(2n + 1)/24 corretta per i pari merito | r = abs(z) / √n |
| ANOVA a una via | F = (SSB / (k - 1)) / (SSW / (N - k)) | η² = SSB / (SSB + SSW) |
| Levene (Brown-Forsythe) | ANOVA sugli scarti assoluti dalla mediana | |
| Kruskal-Wallis | H = 12 / (N(N + 1)) · Σ Rⱼ²/nⱼ - 3(N + 1), corretta per i pari merito | ε² = H·(N + 1) / (N² - 1) |
| Chi quadro | χ² = Σ (O - E)² / E | V di Cramér = √(χ² / (N·min(r - 1, c - 1))) |
| Fisher esatto, 2×2 | somma delle probabilità ipergeometriche non superiori a quella osservata | odds ratio = ad / bc |
| Pearson | r, t = r·√(n - 2) / √(1 - r²), intervallo con trasformazione di Fisher | r² |
| Spearman | Pearson sui ranghi medi | ρ |

Media e varianza sotto l'ipotesi nulla per i test sui ranghi, con $t$ numerosità di ogni gruppo di pari merito:

```math
\mu_U = \frac{n_1 n_2}{2} \qquad \sigma_U^2 = \frac{n_1 n_2}{12}\left(N + 1 - \frac{\sum (t^3 - t)}{N(N-1)}\right) \qquad \sigma_W^2 = \frac{n(n+1)(2n+1)}{24} - \frac{\sum (t^3 - t)}{48}
```

```math
z = \frac{|x - \mu| - 0.5}{\sigma} \qquad gl_{Welch} = \frac{\left(\frac{s_1^2}{n_1} + \frac{s_2^2}{n_2}\right)^2}{\frac{(s_1^2/n_1)^2}{n_1 - 1} + \frac{(s_2^2/n_2)^2}{n_2 - 1}} \qquad s_p^2 = \frac{(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2}{n_1 + n_2 - 2}
```

Asimmetria e curtosi, con $z_i = (x_i - \bar{x})/s$:

```math
G_1 = \frac{n}{(n-1)(n-2)}\sum z_i^3 \qquad G_2 = \frac{n(n+1)}{(n-1)(n-2)(n-3)}\sum z_i^4 - \frac{3(n-1)^2}{(n-2)(n-3)}
```

Lettura dell'effetto: sotto la prima soglia è trascurabile, poi piccolo, medio e grande.

| Misura | Piccolo da | Medio da | Grande da |
|---|---:|---:|---:|
| d, dz | 0.2 | 0.5 | 0.8 |
| r, V di Cramér | 0.1 | 0.3 | 0.5 |
| r² | 0.01 | 0.09 | 0.25 |
| η², ε² | 0.01 | 0.06 | 0.14 |
| R² | 0.02 | 0.13 | 0.26 |

**Regressione lineare** semplice e multipla ai minimi quadrati:

```math
\hat{\beta} = (X^T X)^{-1} X^T y \qquad R^2 = 1 - \frac{SS_{res}}{SS_{tot}} \qquad R^2_{corr} = 1 - (1 - R^2)\,\frac{n-1}{n-p} \qquad SE_j = \sqrt{\hat{\sigma}^2 \left[(X^T X)^{-1}\right]_{jj}}
```

### App paziente

| Grandezza | Calcolo |
|---|---|
| Energia di un alimento | kcal della voce · grammi mangiati / grammi previsti |
| Quota dei macronutrienti | 4·C, 4·P e 9·G sulla loro somma |
| Sostituzione a pari energia | 100 · kcal da sostituire / kcal per 100 g, arrotondata a 10 g, almeno 10 g; massimo il maggiore tra 200 g e il doppio di prima |
| Media settimanale | kcal registrate / giorni con almeno una registrazione |
| Variazione del peso | (ultimo peso - primo peso) / settimane trascorse |
| Peso da ricontrollare | distante oltre il 20% dai due pesi vicini, se questi differiscono tra loro al massimo del 12% |
| Durata dell'allenamento | per ogni serie 40 s (o il tempo scritto) + recupero; almeno 5 min |
| Recupero | quello scritto, tra 10 e 600 s; 60 s se manca. Un numero fino a 10 senza unità è letto in minuti |
| Carico proposto | nell'ordine: quello scritto per la serie, quello usato nella serie precedente, quello della scheda, quello della stessa serie nell'ultima seduta (mai in settimana di scarico) |
| Carico spostato | Σ peso · ripetizioni, serie in scalata comprese; esclusi gli esercizi a tempo |
| Serie per muscolo | Σ serie · peso del muscolo nell'esercizio |
| Forza e ripetizioni | valore massimo di ogni seduta, ultime 10 sedute |
| Fatica | serie degli ultimi 30 giorni: leggere fino a RPE 7, medie sotto 9, dure da 9; servono almeno 5 serie |
| Riempimento della sfera | 0.12 + 0.88 · pasti fatti / pasti previsti + 0.2 · serie fatte / serie previste, massimo 1; con la sola scheda 0.12 + 0.88 · serie fatte / serie previste |

**Lista della spesa.** Con $n$ giornate di dieta su $G$ giorni, la giornata $i$ (da 0) si ripete $\lfloor G/n \rfloor$ volte, più una se $i < G \bmod n$; se $n > G$ si usa la media $G/n$. La quantità, per il numero di persone, è arrotondata ai 10 g superiori.

**Spesa e prezzi.** Media per spesa: totale / numero di spese. Confronto con il periodo precedente: $100 \cdot (speso / precedente - 1)$. Prezzo al kg: $1000 \cdot prezzo / grammi$. Il negozio conveniente si trova confrontando l'ultimo prezzo di ogni prodotto in ogni negozio: è quello con il risparmio medio più alto, $1 - prezzo / media_{altri}$, su almeno due prodotti confrontabili negli ultimi 180 giorni.

**Codice a barre.** Partendo da destra, senza la cifra di controllo $c$, le cifre si moltiplicano alternando 3 e 1: $c = (10 - S \bmod 10) \bmod 10$.

### Fatture e contabilità

Con $q_i$ quantità e $u_i$ prezzo di ogni riga:

```math
imponibile = \sum_i q_i u_i \qquad rivalsa = imponibile \cdot \frac{r}{100} \qquad IVA = (imponibile + rivalsa) \cdot \frac{a}{100}
```

```math
totale = imponibile + rivalsa + IVA + bollo
```

Ogni riga, la rivalsa, l'IVA e il totale sono arrotondati al centesimo, così le voci stampate sommate danno il totale stampato. Le fatture emesse prima della versione 1.0.24 mantengono il calcolo originale, per ristamparsi identiche.

- **Bollo:** 2 euro, proposto sulle fatture senza IVA oltre 77.47 euro di imponibile più rivalsa. Il professionista può toglierlo o aggiungerlo; una volta salvata, la fattura mantiene la scelta.
- **Scadenza proposta:** 30 giorni dalla data della fattura.
- **Ricavi:** imponibile più rivalsa delle fatture incassate nell'anno, anche se emesse in quello precedente. Valgono per il margine e per la soglia del regime forfettario, 85000 euro.
- **Fatturato e fatture da incassare:** seguono invece l'anno della fattura. Le fatture annullate non contano.
- **Variazione tra due anni:** $100 \cdot (ora - prima)/prima$.
- **Scorporo dell'IVA:** $imponibile = totale / (1 + a/100)$.

*Esempio.* Prestazione da 80.13 euro, rivalsa 4% e IVA 22%: $80.13 + 3.21 = 83.34$, IVA $18.33$, totale $101.67$ euro.

La rivalsa è trattata come quella INPS, che fa parte dei ricavi. Il contributo integrativo delle casse professionali segue regole diverse e nei ricavi va considerato a parte.

### Conversioni di unità

| Da | A | Fattore |
|---|---|---|
| kg | libbre | × 2.20462262 |
| pollici | cm | × 2.54 |
| piedi | cm | × 30.48 |
| kcal | kJ | × 4.184 |
| once | g | × 28.349523 |
| miglia | km | × 1.609344 |

Ritmo di corsa: minuti / km; velocità: km / ore.

### Formule personalizzate

Il professionista può aggiungere le proprie equazioni. Il testo non viene eseguito come codice: un interprete dedicato (`src/logic/espressione.js`) ne riconosce la grammatica e ammette solo numeri, dati della visita, operatori, confronti, condizioni, variabili locali e un elenco chiuso di funzioni matematiche. Cicli, accesso a oggetti, rete o pagina non fanno parte del linguaggio. Una formula non valida viene segnalata al salvataggio e non produce alcun risultato.

I test confrontano le formule di serie e 3.000 espressioni generate casualmente con il risultato di riferimento.

### Scelte, fonti ed esempi

Criteri seguiti per scegliere le equazioni e per decidere quando mostrarne il risultato.

1. **Ogni equazione vale per le persone su cui è stata costruita.** Contano sesso, età e livello di allenamento del campione, non solo la correttezza dei coefficienti.
2. **Un dato mancante non viene sostituito.** Senza sesso, età o una misura necessaria il risultato non c'è, e dove possibile è indicato che cosa manca.
3. **Fuori dal campione si dichiara.** Il numero resta solo se l'estrapolazione ha un senso, con l'età studiata scritta accanto.
4. **Un risultato impossibile non viene mostrato.** Le parti devono tornare tra loro: acqua minore della massa magra, massa magra più massa grassa uguale al peso.
5. **Il metodo è sempre indicato**, perché due stime ottenute con equazioni diverse non sono confrontabili tra una visita e l'altra.

<p align="center"><img src="docs/formule/eta-studiate.svg" alt="Età studiate da ogni equazione ed età in cui il programma la usa" width="460"><br><sub>Età delle persone studiate ed età in cui l'equazione è disponibile. Nel tratto tratteggiato il valore riporta le età dello studio.</sub></p>

**Pliche**

| Scelta | Motivo |
|---|---|
| Ordine 7 pliche, 3 pliche, quattro pliche di Durnin | La stima automatica usa il metodo con più siti tra quelli misurati per intero e valido all'età del paziente |
| Coefficienti separati per uomo e donna | A parità di pliche la densità corporea è diversa: con il sesso sbagliato l'errore è di diversi punti percentuali |
| Coefficienti del 1967 fino a 16 anni (uomo) e 15 (donna) | Il campione del 1974 parte da 17 e 16 anni. Il nome mostrato è quello dello studio usato, Durnin-Rahaman |
| Nessun risultato sotto l'età studiata, valore con avviso sopra | Nella crescita la densità della massa magra cambia e l'equazione degli adulti non vale; oltre il limite superiore il valore resta come indicazione |
| Siri come conversione iniziale, Brozek a scelta | Le due equazioni danno valori vicini alle percentuali di grasso più comuni e si allontanano agli estremi |

*Esempio.* Uomo di 35 anni, pliche 5, 10, 12 e 13 mm, somma $S = 40$:

```math
D = 1.1422 - 0.0544 \log_{10} 40 = 1.0550 \qquad FM\% = \frac{495}{1.0550} - 450 = 19.2\%
```

Le stesse pliche danno 16.5% a 17 anni e 21.3% a 16 anni: il salto dipende dal cambio di campione, non dal paziente. Per questo nel seguito di un ragazzo conta la somma delle pliche oltre alla percentuale.

**Bioimpedenza**

| Scelta | Motivo |
|---|---|
| Sun 2003 per acqua totale e massa magra | Campione ampio per età (12-94 anni), con equazioni separate per sesso |
| Equazioni di Matias per gli sportivi, da 18 anni | Le equazioni della popolazione generale non sono state costruite su atleti |
| Kyle fino a 59 anni, Sergi da 60 | Lo studio di Kyle copre 22-94 anni, ma Sergi è costruito su italiani di 60-85 anni: da 60 anni è il campione più vicino |
| Equazione di Sergi 1994 per l'acqua extracellulare non usata | Le fonti ne riportano due versioni diverse |
| Somatotipo: ectomorfia sempre con Heath-Carter | Dipende solo da peso e statura, quindi non va stimata |
| Somatotipo da bioimpedenza: endomorfia maschile non corretta | L'equazione pubblicata dà circa 1.5 punti in più della media misurata; una correzione propria non sarebbe validata |
| Vettore letto senza equazioni | Usa solo $R$, $X_c$ e statura: non risente degli errori di stima della composizione corporea |
| Nessuna stima con $X_c \ge R$ o con peso o statura non positivi | A 50 kHz la reattanza è molto minore della resistenza: il caso opposto indica valori scambiati |

*Esempio.* Uomo di 35 anni, 75 kg, 178 cm, $R = 480$ Ω, $X_c = 55$ Ω:

```math
RI = \frac{178^2}{480} = 66.01 \qquad XI = \frac{178^2}{55} = 576.1 \qquad \varphi = 6.5^\circ
```

| Grandezza | Calcolo | Risultato |
|---|---|---:|
| Acqua totale | 1.2 + 0.45·66.01 + 0.18·75 | 44.4 L |
| Massa magra | -10.68 + 0.65·66.01 + 0.26·75 + 0.02·480 | 61.3 kg |
| Massa grassa | 75 - 61.3 | 13.7 kg (18.2%) |
| Acqua extracellulare | 1.03 + 0.189·66.01 + 0.052·75 - 0.0002·576.1 | 17.3 L |
| Massa cellulare | (44.4 - 17.3) / 0.70 | 38.7 kg |
| Muscolo scheletrico | 0.401·66.01 + 3.825 - 0.071·35 + 5.102 | 32.9 kg |
| Vettore | $R/h$ = 269.7, $X_c/h$ = 30.9, $z_R$ = -0.67, $z_X$ = 0.01, $d^2$ = 0.59 | nell'ellisse del 50% |

**Ellissi di riferimento.** Una popolazione di confronto è accettabile solo se il suo centro corrisponde a persone reali. Il controllo è l'angolo di fase al centro dell'ellisse, $\arctan(\mu_X / \mu_R)$:

| Popolazione | Uomini | Donne |
|---|---:|---:|
| Adulti, Piccoli 1995 | 5.9° | 5.3° |
| NHANES III | 7.8° | 7.2° |
| Sportivi, Campa 2019 | 7.7° | 6.9° |
| Da 65 anni, Campa 2025 | 5.5° | 4.8° |

Con questo controllo è stata sostituita, nella versione 1.0.20, la vecchia ellisse degli sportivi: il centro (230.5; 40.0) corrispondeva a 9.8°, oltre il 95° percentile degli atleti, e il valore medio di 1116 sportivi (251.6; 33.9) risultava con meno cellule della media. Nella stessa versione sono state aggiunte le ellissi per le donne sportive e per le donne da 65 anni, prima confrontate con le adulte, ed è stata sostituita quella degli uomini anziani, che non aveva una fonte documentata. La correlazione $\rho$ di Campa 2019 e 2025 è pubblicata con un solo decimale.

Lo studio del 2025 indica come superate le ellissi del 1995, che uniscono età molto diverse. Per gli adulti fino a 64 anni restano il riferimento iniziale; dal menu del grafico si può scegliere un'altra popolazione o scrivere i propri valori.

**Metabolismo basale**

| Scelta | Motivo |
|---|---|
| Più equazioni, scelte dal professionista | Usano dati diversi: peso, statura ed età, oppure la sola massa magra |
| Avviso se l'età non è quella dell'equazione | Usare a 50 anni l'equazione per 18-29 sposta il risultato: a 80 kg, uomo, 1903 kcal invece di 1807 |
| Katch-McArdle solo con una percentuale di grasso tra 2 e 75 | Dipende interamente dalla massa magra: senza una misura credibile il risultato sarebbe arbitrario |
| Katch-McArdle sempre sul peso attuale | Peso ideale e aggiustato non hanno una massa magra misurata |
| Schofield con peso e statura in kcal e centimetri | La fonte usa MJ e metri: i coefficienti sono convertiti con 1 kcal = 4.184 kJ |

*Esempio.* Lo stesso uomo, con la massa magra della bioimpedenza:

```math
\text{Mifflin} = 10 \cdot 75 + 6.25 \cdot 178 - 5 \cdot 35 + 5 = 1692.5 \qquad \text{Katch} = 370 + 21.6 \cdot 61.325 = 1694.6 \text{ kcal}
```

**Crescita, dieta e fatture**

| Scelta | Motivo |
|---|---|
| Parametri OMS interpolati tra le età in tabella | Tra 5 e 19 anni la mediana si scosta dai valori mensili pubblicati al massimo dello 0.07% |
| Peso per età solo fino a 10 anni | L'OMS non lo pubblica oltre: nella pubertà non distingue la statura dalla massa corporea |
| Nutrienti confrontati anche senza sesso o età, con avviso | Molti riferimenti sono uguali per tutti gli adulti; l'avviso indica quali dati completare |
| Indici della dieta senza giudizio sotto il 70% di dati | Un nutriente non riportato conterebbe come zero e migliorerebbe o peggiorerebbe l'indice senza motivo |
| Grammature con programmazione lineare | Trova la soluzione migliore e cambia il meno possibile il menù scritto |
| Ricavi alla data dell'incasso | Il regime forfettario segue il principio di cassa |

**Allenamento**

| Scelta | Motivo |
|---|---|
| Media di sette formule per il massimale | Fino a 10 ripetizioni danno valori vicini; nessuna è la migliore per ogni esercizio |
| Avviso oltre 10 ripetizioni | È il limite indicato per le equazioni lineari da Reynolds 2006 (70 persone, prove a 1, 5, 10 e 20 ripetizioni) |
| Nessuna stima oltre 20 ripetizioni | Oltre non ci sono prove in quello studio, e nelle formule di Brzycki e Lander il denominatore va verso zero |
| Serie secondarie contate 0.5 | Convenzione: serve a confrontare settimane diverse, non misura lo stimolo del muscolo |
| Tanaka come formula iniziale della frequenza massima | Metanalisi di 351 studi e 18712 persone, senza differenze tra uomini e donne |
| Nessun sesso predefinito in TRIMP e Rockport | Tra uomo e donna il test di Rockport cambia di 6.3 mL/kg/min a parità di prova |
| Progressioni a regole fisse | Sono schemi di programmazione da adattare alla risposta della persona, non previsioni |

*Esempio.* Massimale stimato da 100 kg, con la formula più bassa e la più alta:

| Ripetizioni | Media (kg) | Da - a (kg) |
|---:|---:|---:|
| 5 | 115.5 | 112.5 - 119.0 |
| 10 | 131.0 | 125.0 - 134.7 |
| 15 | 148.3 | 131.1 - 163.6 |
| 20 | 169.7 | 134.9 - 211.8 |
| 30 (non mostrato) | 264.6 | 140.5 - 514.3 |

*Esempio.* Test di Rockport, uomo di 40 anni, 70 kg, 14 minuti, 130 battiti al minuto alla fine:

```math
VO_2max = 132.853 - 0.0769 \cdot 154.3 - 0.3877 \cdot 40 + 6.315 - 3.2649 \cdot 14 - 0.1565 \cdot 130 = 45.7
```

**Origine dei coefficienti**

| Provenienza | Equazioni |
|---|---|
| Tabelle ufficiali, valori confrontati uno per uno | curve OMS 2006 e 2007 |
| Programma statistico R, risultati confrontati su 150 campioni casuali | test statistici e regressione |
| Articolo ad accesso libero, valori e figure confrontati con il codice | ellissi di Campa 2019 e 2025 |
| Riassunto dell'articolo originale | Tanaka 2001, Gellish 2007, Nes 2013, campione di Kline 1987 |
| Riportate da un articolo successivo | Lukaski 1988 (Coratella 2021), Matias 2016 e 2021 (Campa 2024), Schofield con statura (Kruizenga 2016) |
| Secondo controllo sulle tabelle originali da completare | Jackson-Pollock 1978 e 1980, Durnin 1967 e 1974, Janssen 2000, Kyle 2003, Sun 2003, Sergi 2015, le sette formule del massimale, Cooper 1968, Banister 1991, equazioni ACSM e loro campi |

I grafici di questa sezione sono ridisegnati dai valori pubblicati con le stesse funzioni usate dal programma.

### Dove si trovano nel codice

La colonna Test indica le prove automatiche dedicate a ogni gruppo di formule.

| Formule | Codice | Test |
|---|---|---|
| Equazioni di serie, metabolismo basale | `src/logic/db_defaults.js`, `src/components/patient/diet/logic/clinicalFormulas.js` | `espressione.test.js`, `clinicalFormulas.test.js` |
| Interprete delle formule | `src/logic/espressione.js` | `espressione.test.js` |
| Densità e massa grassa dalle pliche | `src/logic/pliche.js`, `src/views/analisi/logic/composition.js` | `pliche.test.js` |
| Bioimpedenza e vettore | `src/logic/biva.js`, `src/logic/calculations.js` | `biva.test.js` |
| Somatotipo | `src/views/analisi/logic/somatotype.js`, `src/logic/somatotipoBia.js` | `corpo.test.js`, `valori.test.js` |
| Curve di crescita e percentili | `src/logic/crescita.js`, `src/logic/oms.js` | `corpo.test.js` |
| Limiti delle misure | `src/logic/limiti.js` | `valori.test.js` |
| Verso atteso del peso | `src/logic/peso.js` | `src/logic/test/peso.test.js` |
| Fabbisogno, pasti e sostituzioni | `src/components/patient/diet/guided/guidedLogic.js`, `src/components/patient/diet/logic/macros.js` | `dietaCucina.test.js` |
| Ottimizzazione delle quantità | `src/components/patient/diet/logic/grammi.js` | `grammi.test.js` |
| Copertura dei nutrienti | `src/components/patient/diet/analysis/drvEngine.js` | `indices.test.js` |
| Indici della dieta | `src/components/patient/diet/analysis/indices.js` | `indices.test.js` |
| Ricette, menù e cucina | `src/components/patient/diet/guided/recipeLogic.js`, `src/chef/chefLogic.js` | `dietaCucina.test.js` |
| Abbinamento degli alimenti | `src/ai/foodMatcher.js` | `dietaCucina.test.js` |
| Massimale, frequenza cardiaca, dispendio | `src/components/patient/training/logic/science/` | `allenamento.test.js` |
| Volume, carico interno e avvisi | `src/components/patient/training/logic/analysis.js` | `allenamento.test.js` |
| Progressioni | `src/components/patient/training/logic/periodization.js` | `allenamento.test.js` |
| Calcoli rapidi, scenari, confronto tra visite | `src/rotta/logic/` | `src/rotta/test/rotta.test.jsx` |
| Conversioni degli esami | `src/logic/referto.js` | `referto.test.js` |
| Salute della donna | `src/logic/womenClinical.js` | `cicloFatture.test.js` |
| Statistica | `src/research/logic/stats/` | `selfcheck.mjs`, 29 valori calcolati con R |
| App paziente | `src/patient/ui/logic.js`, `src/patient/ui/muscles.js`, `src/patient/ui/spese.js` | `src/patient/test/` |
| Fatture e contabilità | `src/invoices/invoiceLogic.js`, `src/invoices/accountingLogic.js` | `cicloFatture.test.js` |

Le prove di Rotta e della statistica si lanciano a mano, con il comando scritto all'inizio dei rispettivi file; le altre fanno parte dei comandi di [Sviluppo](#sviluppo).

## Verifiche

Le prove automatiche su calcoli, unione dei dati e resistenza alle interruzioni sono eseguite a ogni pubblicazione; quali calcoli hanno una prova dedicata è indicato in [Dove si trovano nel codice](#dove-si-trovano-nel-codice). Le prove di carico e di chiusura forzata sono state svolte su Mac con Node.js e Chrome.

### Confronto con R

I calcoli statistici sono confrontati con R 4.6 su dati casuali, con `npm run test:r` e su GitHub a ogni modifica dei calcoli ([`confronto-r.yml`](.github/workflows/confronto-r.yml)).

| Calcolo | Casi | Riferimento in R |
|---|---|---|
| Test t, ANOVA, test per ranghi, χ², Fisher, correlazioni, regressione | 900 campioni | `t.test`, `oneway.test`, `wilcox.test`, `kruskal.test`, `chisq.test`, `fisher.test`, `cor.test`, `lm` |
| ANCOVA, due e tre bracci | 120 studi | `lm`, `anova` |
| Modello misto per misure ripetute (REML) | 120 studi, in parte con dati mancanti | `nlme::gls`; correzione di Kenward-Roger riscritta in R con le matrici intere |
| Crossover 2×2 | 150 studi | `lm` |
| Odds ratio, rischio relativo, intervallo di Wilson | 150 tabelle | `glm`, `prop.test` |
| Correzione di Holm | 150 serie di p | `p.adjust` |
| Numerosità campionaria | 300 disegni | Potenza esatta con t e F non centrali, `power.prop.test` |

La tolleranza relativa è 2 · 10⁻⁴ per i test di base (2 · 10⁻³ in più per Shapiro-Wilk), 10⁻³ per il modello misto, 10⁻⁵ o meno per gli altri calcoli. La numerosità usa formule approssimate: la potenza esatta ottenuta può scendere di meno di un punto percentuale sotto quella richiesta. Numerosità a cluster, per correlazione e per prevalenza sono verificate con valori di riferimento, non con questo confronto.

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

Prima di sostituire l'archivio, URBIOS rilegge la versione precedente nello Storico. Se manca o è danneggiata, il contenuto che sta per essere sostituito resta nel file di riserva.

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
| Stato dell'app paziente cancellato dal browser, con il contatore ancora presente | Perdita segnalata; nessuna scrittura prima della scelta del paziente |
| Codice HTML inserito nei testi di paziente, professionista e piani | Nei documenti da stampare resta testo, non viene interpretato |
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

In URBIOS × University ogni partecipante è identificato da un codice. Finché esiste un elenco che collega i codici alle persone, i dati sono pseudonimizzati e restano dati personali ai sensi del GDPR. I questionari con Google Moduli, se usati, raccolgono le risposte sui server di Google; quelli su carta no.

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
| `npm run test:university` | Test del programma University |
| `npm run test:r` | Confronto dei calcoli statistici con R (richiede R con `jsonlite` e `nlme`) |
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
| [`docs/formule/`](docs/formule) | Grafici delle formule |
| [`docs/licenze/`](docs/licenze) | Licenze dei materiali di terzi |

## Stato del progetto

Versione 1.0.30, in sviluppo attivo.

## Avvertenza

URBIOS è uno strumento di calcolo e organizzazione dei dati destinato a professionisti. I risultati delle formule sono stime e non sostituiscono la valutazione professionale, che resta responsabilità di chi utilizza il software.

## Licenza e materiali di terzi

Il codice è consultabile ma non è distribuito con una licenza open source: riproduzione, modifica e ridistribuzione richiedono l'autorizzazione degli autori.

- Movimenti in 3D e figura dei muscoli: licenza MIT, testi in [`docs/licenze`](docs/licenze).
- Valori nutrizionali degli alimenti: tabelle di composizione CREA.

## Autori

Progetto nato all'Università degli Studi di Urbino Carlo Bo, fondato da Nicola Falcioni. Il gruppo di lavoro è presentato nella pagina [Chi siamo](https://nicolafalcioni.github.io/URBIOS/chi-siamo.html).
