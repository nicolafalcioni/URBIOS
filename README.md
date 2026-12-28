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
| Composizione corporea | Jackson-Pollock (3 e 7 pliche), Durnin-Womersley, BIVA, somatotipo Heath-Carter |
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
| Cifratura | Facoltativa, con password e codice di recupero | Sempre attiva, con chiave casuale conservata sul telefono |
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

A ogni aggiornamento di `main`, GitHub Actions compila le due applicazioni, le unisce al sito e pubblica il risultato su GitHub Pages. L'app paziente applica una Content Security Policy che limita script e stili alla propria origine e le connessioni a Open Food Facts.

**Tecnologie principali:** React 18, Vite, Three.js, Chart.js, Plotly, Tailwind CSS, Noble Cryptography.

## Sicurezza e privacy

| Dato | Protezione |
|---|---|
| Archivio del professionista | File locale. Cifratura facoltativa AES-256-GCM, con chiave protetta da PBKDF2-SHA256 a 600.000 iterazioni e codice di recupero |
| Dati nell'app paziente | Cifrati sul dispositivo con AES-256-GCM |
| Diario inviato al professionista | Cifrato con X-Wing (X25519 e ML-KEM-768) e AES-256-GCM |
| Piano consegnato al paziente | **Non cifrato**: chi possiede il foglio o il messaggio può leggerlo. Non include anagrafica, misure, diagnosi o referti |
| Backup creato dal paziente | **Non cifrato** |

L'app paziente contatta un solo servizio esterno, Open Food Facts, quando si cerca un prodotto dal codice a barre. Viene trasmesso soltanto il codice.

Il software non è stato sottoposto a una verifica di sicurezza indipendente.

## Sviluppo

**Requisiti:** Node.js 20 o successivo.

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
| `npm run test:sync` | Test di sincronizzazione dell'archivio |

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

Versione 1.0.0, in sviluppo attivo.

## Avvertenza

URBIOS è uno strumento di calcolo e organizzazione dei dati destinato a professionisti. I risultati delle formule sono stime e non sostituiscono la valutazione professionale, che resta responsabilità di chi utilizza il software.

## Licenza e materiali di terzi

Il codice è consultabile ma non è distribuito con una licenza open source: riproduzione, modifica e ridistribuzione richiedono l'autorizzazione degli autori.

- Movimenti in 3D e figura dei muscoli: licenza MIT, testi in [`docs/licenze`](docs/licenze).
- Valori nutrizionali degli alimenti: tabelle di composizione CREA.

## Autori

Progetto nato all'Università degli Studi di Urbino Carlo Bo, fondato da Nicola Falcioni. Il gruppo di lavoro è presentato nella pagina [Chi siamo](https://nicolafalcioni.github.io/URBIOS/chi-siamo.html).
