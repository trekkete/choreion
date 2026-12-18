# Changelog

Formato basato su [Keep a Changelog](https://keepachangelog.com/it/1.1.0/), versioni secondo
[Semantic Versioning](https://semver.org/lang/it/).

## [Unreleased]

## [2.1.0] — 2026-12-18

### Cambiato
- **Pannello di modifica più ordinato** (#117): strumenti raggruppati, azioni sul movimento nel menu
  **Movimento**, e una riga che mostra solo le opzioni dello strumento scelto.

### Aggiunto
- **Bozze** (#108): un brano o una coreografia possono essere in **bozza**: li vedono proprietario ed
  editor (con l'etichetta _Bozza_), non gli atleti. Si crea direttamente in bozza o ci si mette dopo, e
  si **pubblica** con un pulsante nel pannello dei brani. Per gli atleti un brano con bozze è _in
  lavorazione_: se lo scelgono un avviso lo dice e si passa al primo brano pubblicato successivo, che
  parte dalle posizioni reali. All'apertura del progetto gli atleti vedono cosa è stato pubblicato
  dall'ultima visita. Le bozze non entrano in file di progetto, versioni con nome e video/GIF.
- **Formazioni personalizzate** (#101): nello strumento Formazione, tipo _Personalizzata_. Si disegna
  una formazione mettendo i posti sul campo, oppure si salva come formazione l'arrivo del gruppo
  selezionato; le formazioni restano nel progetto (anche nel file) e si piazzano con un clic,
  ruotate o specchiate.
- **Chi va dove nella formazione** (#116): piazzando una formazione, di base scegli tu il posto di ogni
  atleta, uno alla volta; puoi far sistemare gli altri al programma. Con **Posti automatici** acceso
  li sceglie tutti il programma, come prima.
- **Percorsi a norma** (#102): lo strumento Formazione porta il gruppo all'arrivo con percorsi che
  rispettano il regolamento (nessun contatto, almeno 1 m a testa, passi realistici) invece che in linea
  retta; il pulsante **Percorsi a norma** rifà i percorsi del gruppo selezionato (o di un solo atleta)
  tra la partenza e l'arrivo che hanno già. Se qualcosa non torna (contatti inevitabili, spostamenti
  troppo corti, passi troppo lunghi) un avviso dice chi e perché.

## [2.0.0] — 2026-12-16

### Cambiato
- **Ruoli per progetto** (#91): ogni progetto ha un **proprietario** (chi lo crea) che aggiunge le
  persone per email come **editor** o **atleti**, ne cambia il ruolo e le toglie. Il ruolo globale
  "Editor" non esiste più: gli editor esistenti diventano editor dei progetti a cui erano assegnati, gli
  utenti atleti, e i progetti esistenti passano al primo amministratore.
- **Gli amministratori non vedono più i progetti degli altri**: da **Amministrazione → Tutti i
  progetti** ne vedono nome e proprietario e possono chiedere l'accesso con un motivo. Il proprietario
  approva o rifiuta da **⋮ → Accessi dell'amministrazione**; l'accesso dura 7 giorni (impostabile in
  Configurazione), si può revocare e tutto resta nello storico.
- Un utente proprietario di progetti non si può eliminare finché i progetti esistono.
- Se mentre un progetto è aperto si perde l'accesso (accesso amministrativo revocato, rimossi dal
  progetto, progetto bloccato o eliminato), entro pochi secondi compare un messaggio che lo spiega e si
  torna all'elenco dei progetti, invece di un generico "elemento non trovato" alla prima azione. Se
  invece si perde solo il permesso di modifica, un avviso lo dice e si torna in riproduzione.
- Le prove attivate dagli utenti compaiono nelle Licenze come "Attivata dall'utente" e l'amministratore
  può modificarle o revocarle.

### Aggiunto
- **Licenze**: pagina **Amministrazione → Licenze** per assegnare a mano licenze di prova, Silver e
  Gold; durata della prova e progetti Silver in **Configurazione**.
- **Piani** (#92): crea progetti chiunque abbia una licenza attiva, entro il limite del piano (Prova e
  Silver un numero fissato, Gold illimitati); in prova non si importano né esportano file. Il piano e i
  progetti attivi sono scritti sopra l'elenco dei progetti.
- **Link di invito** (#93): in **Utenti e atleti** si crea un link per ogni atleta non ancora collegato
  (o, per il proprietario, un link per un editor). Chi lo apre vede di che progetto si tratta, accede e
  accetta: entra nel progetto già collegato al suo atleta. Il link vale una volta sola, scade dopo 14
  giorni (impostabile in Configurazione) e si può annullare.
- **Registrazione** (#94): se l'amministratore la apre in Configurazione, chiunque può creare un account
  dalla pagina di accesso (o da quella di un invito), confermando l'email e accettando termini d'uso e
  informativa sulla privacy (testi **provvisori** per ora). Chi non ha una licenza può **attivare la
  prova** dall'elenco dei progetti, una volta sola. Dal **Profilo** si può eliminare il proprio account.
- **Progetti bloccati**: senza licenza attiva, o con più progetti di quanti ne consenta il piano, i
  progetti del proprietario restano in sola lettura per lui e invisibili agli altri, senza essere
  cancellati. Con l'interruttore **Attivo** il proprietario sceglie quali tenere attivi.

## [1.9.0] — 2026-12-14

### Cambiato
- La **griglia a parcheggi** parte dalla linea dei 6 metri, che coincide sempre con una sua riga; il
  lato giuria e il fondo campo possono cadere a metà di un quadrato. Vale anche nei video esportati.

## [1.8.0] — 2026-12-14

### Cambiato
- **Nuovo logo**: la C di Choreion è una chiarina con le bacchette da tamburo incrociate dietro. Si
  vede nella pagina di accesso, come favicon e come icona dell'app installata; nella barra in alto e
  nel menu c'è la scritta "Choreion" semplice.
- La pagina di accesso non cita più la FISB; l'importazione del tempo dice "Importa da MIDI", senza
  riferimenti a un programma.

## [1.7.3] — 2026-12-13

### Corretto
- Da telefono la scritta "GIURIA" e le iniziali degli atleti sono centrate nei loro riquadri.

### Cambiato
- Da telefono l'avviso "solo riproduzione" si può chiudere e non ricompare su quel dispositivo.

## [1.7.2] — 2026-12-13

### Corretto
- Email: se l'invio non riesce, la pagina Email (SMTP) dice perché (server irraggiungibile o porta
  bloccata, nome sbagliato, utente o password rifiutati, connessione sicura non riuscita) e come
  rimediare; l'errore finisce anche nei log del server.
- Email con STARTTLS (porta 587): la connessione sicura ora si avvia sempre.
- Da telefono i comandi sotto il campo sono in righe ordinate e centrate; la scelta dell'atleta
  resta su una riga con le sue frecce.
- La build dell'immagine del backend usa il Maven già presente nell'immagine di base invece di
  scaricarlo: su alcune macchine della CI il download falliva sempre.

## [1.7.1] — 2026-12-13

### Corretto
- Il manifest dell'app installabile ora è servito con il tipo `application/manifest+json`.
- La build dell'immagine del backend riprova se il download di Maven fallisce per un momento.

### Cambiato
- CI: i test end-to-end girano solo quando cambia il codice, non sui passi di rilascio.

## [1.7.0] — 2026-12-13

### Aggiunto
- **Nuovo logo**: «io» di Choreion disegnato come una chiarina e un tamburo, nella barra dell'app, nella
  pagina di accesso, come favicon e come icona.
- **App installabile** (PWA): da telefono o computer si aggiunge alla schermata Home e si apre a tutto
  schermo come un'app. Si aggiorna da sola; i dati arrivano sempre dal server.

## [1.6.0] — 2026-12-13

### Aggiunto
- **Introduzione al primo accesso**: alcune schede spiegano le caratteristiche principali, diverse per
  atleti, editor e amministratori, con il link alla guida. Si può saltare e rivedere dal menu utente.

## [1.5.0] — 2026-12-13

### Aggiunto
- **Configurazione dall'app** (Amministrazione → Configurazione): indirizzo pubblico, indirizzo della
  guida, durata della sessione, scadenza del blocco di modifica, validità del link di recupero
  password, limiti dei tentativi di accesso, dimensione massima dell'audio. Valida subito, senza
  modificare `.env` o compose; nel `.env` restano solo database, segreti, admin iniziale e porta.
- **Lingua dell'interfaccia**: italiano o inglese dal menu utente, ricordata nel browser.
- **Prove end-to-end** (Playwright) in CI su tutto lo stack: accesso, riproduzione e viste, utente
  atleta, disegno passo per passo, distribuzione del movimento con annulla, salvataggio automatico,
  un solo editor alla volta, esportazione GIF, telefono. Dati di prova inventati.
- Screenshot della guida generati dall'app, in italiano e inglese, desktop e mobile.

### Cambiato
- La **guida utente** è un sito a parte (repository choreion-docs): il menu Guida, il link nella
  pagina di accesso e i "?" lo aprono nella lingua dell'app. Indirizzo nella pagina Configurazione
  (senza, i link non compaiono); la pagina `/guida` dell'app non c'è più.

### Corretto
- La scritta "GIURIA" sul campo e nei video ora è tradotta.
- Il menu del progetto aveva lo stesso nome ("Menu") di quello principale per i lettori di schermo.

## [1.4.0] — 2026-12-13

### Aggiunto
- **Distribuzione del movimento** nell'editor: si sceglie in quali passi della coreografia l'atleta (o
  il gruppo selezionato) si sposta, con la stessa forma del percorso: spostamento deciso automatico,
  tutta la coreografia, inizio, centro, fine o un intervallo a piacere; prima e dopo fermo o con
  piccoli spostamenti. Sostituisce "Pausa all'inizio o alla fine".
- **Guida utente** in italiano e inglese, all'indirizzo `/guida` (anche senza accesso, dal menu e
  dalla pagina di accesso), con un **?** accanto alle funzioni principali che apre la sezione
  relativa. La stessa guida si può pubblicare come sito separato (`npm run build:guide`).
- **Arrivo rivolto alla giuria**: i percorsi nuovi finiscono girati verso la giuria (interruttore
  nella barra dell'editor, attivo di default).

## [1.3.0] — 2026-12-12

### Aggiunto
- **Cambi di tempo nei brani**: elenco di cambi (dal passo lento X a Y BPM) nel dialogo del brano;
  durata, classe di merito, riproduzione, contatore ed esportazione video seguono la mappa dei tempi.
- **Importazione dal MIDI di MuseScore**: BPM, passi lenti e cambi di tempo ricavati dal file
  (la prima battuta è lo stacco), con avvisi se il metro non è 4/4.
- **Audio del brano**: caricamento del file esportato da MuseScore (mp3, ogg, wav, flac, m4a…),
  riproduzione sincronizzata con la coreografia (anche ai cambi di tempo), con lo stacco iniziale,
  velocità variabile senza cambiare l'intonazione e scostamento fine in millisecondi.
- Formato `.choreion` alla versione di schema 3, con l'audio dei brani nell'archivio (i file
  precedenti si importano ancora).

### Corretto
- Il contatore mostrava "battito 0" durante lo stacco iniziale.
- Riattivando l'audio in riproduzione si sovrapponevano più tracce sfasate.

## [1.2.0] — 2026-12-13

### Aggiunto
- Esportazione della riproduzione come **video (MP4, WebM) o GIF animata**: brano intero o singola
  coreografia, nella vista attuale (giuria, atleta, libera), alla velocità reale del brano, con
  titolo e contatore dei passi; dimensioni HD, Full HD, piccola e verticale per telefono.

## [1.1.0] — 2026-12-13

### Modificato
- **I brani si definiscono in passi lenti**: si inseriscono numero di passi lenti e BPM, la durata
  in secondi (e quindi la classe di merito) è calcolata come passi × 120 / BPM. I brani esistenti e
  le versioni salvate vengono convertiti in automatico all'aggiornamento.
- Formato `.choreion` alla versione di schema 2: i file della 1.0.0 si importano ancora (convertiti),
  ma i file nuovi non si aprono con la 1.0.0.

### Aggiunto
- Nuova coreografia (o modifica) "fino a fine brano": la durata in passi lenti si calcola dal passo
  di partenza fino all'ultimo passo del brano.

### Corretto
- Il campo "Classe" del brano mostrava vuoto quando la classe era automatica.
- Linea temporale e riproduzione usano la stessa lunghezza del brano in passi lenti (prima una
  arrotondava per eccesso e l'altra al più vicino).

## [1.0.0] — 2026-12-12

Prima versione della riscrittura di Choreion per la Grande Squadra FISB (Regolamento Tecnico
Rev. 34/2026).

### Aggiunto
- Utenti con ruoli admin, editor e utente base; login con email, recupero password via email con
  SMTP configurabile dall'interfaccia, admin iniziale da variabili d'ambiente.
- Progetti con assegnazione degli utenti e collegamento utente↔atleta; un solo editor alla volta
  (blocco di modifica).
- Brani (classe di merito calcolata dalla durata, BPM, sezione), coreografie sulla linea temporale
  dei passi lenti con pause, atleti per categoria con colori configurabili.
- Campo di gara interattivo (28×22 m, linea dei 6 m, asse, griglia a parcheggi) con strumenti di
  disegno: passo per passo, mano libera, linea, curva, clona, specchia, rotazione su perno,
  formazioni, pause, orientamento manuale, modifica di gruppo; continuità automatica,
  annulla/ripeti e salvataggio automatico.
- Avvisi non bloccanti basati sul regolamento.
- Riproduzione animata a tempo dei BPM (fluida o a scatti) con viste giuria, atleta e libera;
  sola lettura su mobile.
- Versioni con nome e ripristino; esportazione e importazione dei progetti in file `.choreion`.
- Stack Docker (PostgreSQL, backend Spring Boot, nginx), CI e rilascio delle immagini su GHCR.
- Protezione da tentativi ripetuti di login e di recupero password.
