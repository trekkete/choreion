# TODO e registro decisioni

Il lavoro è tracciato anche su GitHub: milestone in https://github.com/trekkete/choreion/milestones, bacheca in https://github.com/users/trekkete/projects/2

Legenda: `[ ]` da fare · `[~]` in corso · `[x]` fatto · 🔒 bloccato da una questione aperta
(numero `Qn` in `OPEN_QUESTIONS.md`).

## Decisioni prese

| # | Data | Decisione | Motivazione |
|---|---|---|---|
| D1 | 2026-12-12 | Riscrittura completa; il vecchio codice resta solo come riferimento e verrà rimosso | Dominio e requisiti cambiati radicalmente |
| D2 | 2026-12-12 | Backend Java 21 + Spring Boot 3 + Spring Security (JWT) + JPA + Flyway | Richiesto Java; stack già noto dal prototipo |
| D3 | 2026-12-12 | PostgreSQL: tabelle relazionali + spostamenti in JSONB | Gerarchia e permessi sono relazionali; gli spostamenti sono array letti/scritti interi e coincidono col formato file |
| D4 | 2026-12-12 | Frontend React + TypeScript + Vite + react-konva + Zustand | Canvas con hit-testing ed eventi per disegno fluido; tipi condivisi col formato file; undo/redo semplice su store immutabile |
| D5 | 2026-12-12 | nginx serve la SPA e fa reverse proxy di `/api` | Stessa origine, niente CORS in produzione, un solo punto esposto |
| D6 | 2026-12-12 | Formato file `.choreion` = ZIP con `manifest.json` + `project.json`, schema versionato | Come un .docx: estendibile (es. audio dei brani in futuro), leggibile, migrabile |
| D7 | 2026-12-12 | Coordinate in metri, riferimento campo con giuria sul fronte; griglia = aiuto di snap | Il regolamento ragiona in metri (≥ 1 m per spostamento); indipendente dalla risoluzione |
| D8 | 2026-12-12 | Spostamento di N passi = N+1 posizioni; partenza = fine della coreografia precedente | Continuità naturale delle figurazioni |
| D9 | 2026-12-12 | Admin bootstrap creato all'avvio da variabili d'ambiente, solo se non esiste alcun admin | Requisito; idempotente |
| D10 | 2026-12-12 | Nessuna registrazione pubblica: gli utenti li crea l'admin | Coerente con i ruoli richiesti |
| D11 | 2026-12-12 | Il regolamento di riferimento è la Rev. 34/2026; testo barrato in rosso = abrogato | Il PDF è in errata corrige |
| D12 | 2026-12-12 | Versione unica per backend e frontend (SemVer) nel file `VERSION`, tag `vX.Y.Z` su `master` | Release coordinate |
| D13 | 2026-12-12 | Colori di categoria configurabili per progetto (admin/editor). Default: giallo sbandieratori, arancione fiati, verde tamburi | Q1 |
| D14 | 2026-12-12 | Linea dei 6 m (pre-gara) e asse verticale centrale sempre disegnati; griglia a "parcheggi" (~2,5 m) opzionale; snap dei punti a passo minimo configurabile | Q2 |
| D15 | 2026-12-12 | `(10 - 4 - 20)` = coreografia da 10 passi, 4 passi fermi, coreografia da 20; il playback del brano rispetta anche le pause | Q3 (modello pause: Q21) |
| D16 | 2026-12-12 | Andatura configurabile dall'editor: tamburi sempre veloci, chiarine di norma lente se suonano, veloci nei brani di sole percussioni | Q4 (dettaglio: Q20) |
| D17 | 2026-12-12 | Continuità automatica delle posizioni tra coreografie e tra brani; schieramento iniziale nella prima coreografia | Q5 |
| D18 | 2026-12-12 | Iniziale: max 2 caratteri, unica all'interno della categoria (sbandieratori/fiati/tamburi) | Q6 |
| D19 | 2026-12-12 | Categoria brano = classe di merito (E–A) calcolata dalla durata e sovrascrivibile; sezione fiati/percussioni/entrambi; durata unica (dal 2026-12-13 calcolata dai passi lenti, D69) | Q7 |
| D20 | 2026-12-12 | Sbandieratori: concorrono solo in alcuni brani (figurazioni d'insieme) | Q8 (visualizzazione: Q22) |
| D21 | 2026-12-12 | Orientamento = direzione di marcia, ultimo orientamento da fermo, orientamento manuale per passo (marcia all'indietro, rotazione di 90° all'ultimo passo) | Q9 |
| D22 | 2026-12-12 | Niente uso offline; il file `.choreion` contiene solo il contenuto (niente utenti, assegnazioni o mapping); import come nuovo progetto (admin) o sostituzione di uno assegnato (admin/editor, con conferma) | Q10 |
| D23 | 2026-12-12 | Salvataggio automatico in cloud + versioni con nome salvate esplicitamente e ripristinabili | Q11 |
| D24 | 2026-12-12 | Un solo editor per volta: lock di modifica al primo accesso, gli altri in sola lettura | Q12 (scadenza: Q24) |
| D25 | 2026-12-12 | Tutti gli strumenti di disegno proposti entrano in v1 | Q13 |
| D26 | 2026-12-12 | UI italiana con i18n predisposta (it/en) | Q14 |
| D27 | 2026-12-12 | Login con email + password; recupero password via email; SMTP configurato dall'admin da interfaccia (password SMTP cifrata a riposo con chiave da env) | Q15 |
| D28 | 2026-12-12 | Branch principale resta `master` | Q16 |
| D29 | 2026-12-12 | GitHub Actions: CI su develop/master/PR; al tag `vX.Y.Z` immagini su GHCR + GitHub Release | Q17 |
| D30 | 2026-12-12 | Il compose espone solo nginx; HTTPS a carico di un proxy esterno | Q18 |
| D31 | 2026-12-12 | Vecchio codice eliminato, nessuna migrazione dati | Q19 |
| D32 | 2026-12-12 | Spring Boot **4.2** (non 3.x, la 3.5 è a fine supporto) con Java 21; PostgreSQL 18 | Release correnti a dicembre 2026 |
| D33 | 2026-12-12 | Frontend: lint con oxlint (default del template Vite), Prettier, Vitest + Testing Library | Toolchain del template corrente, veloce |
| D34 | 2026-12-12 | I PDF non si committano mai (`*.pdf` in `.gitignore`) | Richiesta esplicita |
| D35 | 2026-12-12 | I passi delle coreografie si contano in **passi lenti**; N lenti = 2N − 1 veloci (chi marcia veloce fa 2N − 1 passi). Internamente la timeline del brano è in passi veloci (interi) | Q20 (allineamento da confermare: Q25) |
| D36 | 2026-12-12 | Ogni coreografia ha un **passo lento di partenza** nel brano + durata in passi lenti. I vuoti tra coreografie sono pause (nessuno si muove), anche a inizio brano. Due coreografie possono sovrapporsi nel tempo solo se non muovono gli stessi atleti; il progressivo segue l'ordine di partenza. Sostituisce il campo "passi di blocco" | Q21 |
| D37 | 2026-12-12 | Nei brani in cui gli sbandieratori non concorrono, non vengono mostrati (né disegnati) | Q22 |
| D38 | 2026-12-12 | Campo di default 28 m (larghezza, lato giuria) × 22 m (profondità), configurabile; snap a 0,5 m; linea dei 6 m a 6 m dal fondo piazza (lato opposto alla giuria) | Q23 |
| D39 | 2026-12-12 | Il lock si rilascia uscendo dalla modalità editor (passaggio a playback) o chiudendo la sessione (logout, o scadenza dell'heartbeat se il browser viene chiuso); l'admin può forzarne il rilascio | Q24 |
| D40 | 2026-12-12 | Il passo lento k cade sul passo veloce 2k − 1; BPM riferiti al passo veloce (passo lento = 2 battiti) | Q25, Q26 |
| D41 | 2026-12-12 | Stile **Material**: menù e componenti UI con MUI (Material UI) + icone Material; il campo di gara resta su canvas (react-konva) | Richiesta esplicita |
| D42 | 2026-12-12 | Coordinate: origine al centro del lato giuria, x verso destra vista dalla giuria, y verso il fondo; linea dei 6 m a y = profondità − 6 | Serve un riferimento unico per backend, frontend e file |
| D43 | 2026-12-12 | Lock: scade dopo 2 minuti senza heartbeat (`CHOREION_LOCK_TTL`) | Rilascio anche con browser chiuso (D39) |
| D44 | 2026-12-12 | Andatura di default degli sbandieratori: veloce (modificabile per coreografia) | Non specificato; da rivedere se serve |
| D45 | 2026-12-12 | Le posizioni non sono vincolate ai confini del campo (solo valori numerici validi) | Cambiare le dimensioni del campo non deve invalidare gli spostamenti; avvisi nel frontend |
| D46 | 2026-12-12 | JWT HS256 con Spring Security OAuth2 Resource Server; l'utente viene riletto dal DB a ogni richiesta | Disabilitazioni e cambi di ruolo hanno effetto subito |
| D47 | 2026-12-12 | Il progressivo della coreografia non è salvato: è la posizione nell'ordine per passo di partenza | Coerente con D36, nessun dato da tenere allineato |
| D48 | 2026-12-12 | Cambiando durata o andatura di una coreografia gli spostamenti vengono ricampionati (stessi estremi, passi equidistanti) | Evita di perdere il lavoro disegnato |
| D49 | 2026-12-12 | Errori API come problem details (RFC 9457) con `code` stabile, tradotto dal frontend | i18n degli errori |
| D50 | 2026-12-12 | Jackson 3: i campi primitivi mancanti nelle richieste valgono il default (false/0) | Richieste più tolleranti |
| D51 | 2026-12-12 | Frontend: TanStack Query per lo stato del server, Zustand per lo stato UI (selezione, modalità, notifiche), react-router 8 | Cache e invalidazione automatiche; stato UI condiviso con il canvas della fase 3 |
| D52 | 2026-12-12 | In fase 2 ogni operazione CRUD si salva subito sul server; undo/redo arriva con il disegno degli spostamenti (fase 3) | L'annullamento serve soprattutto sul disegno |
| D53 | 2026-12-12 | Modalità di default all'apertura di un progetto: riproduzione; si entra in modifica col selettore (acquisisce il lock) | Il lock si prende solo quando serve |
| D54 | 2026-12-12 | Esportazione con File System Access API (scelta del percorso, come un'app desktop), fallback a download | Requisito "salva come un documento" |
| D55 | 2026-12-12 | Nel brano il tempo è in battiti (passi veloci): una coreografia tiene la posizione di partenza al battito 2S − 2 e dura 2N − 1 battiti; la posizione lenta k cade al battito 2k − 1 | Un'unica linea temporale per andature diverse (D35, D40) |
| D56 | 2026-12-12 | Continuità: la partenza di uno spostamento è bloccata all'arrivo del precedente; cambiando un arrivo, il primo punto dello spostamento successivo dello stesso atleta viene riallineato (stesso comando annullabile) | Le figure di arrivo restano intatte, nessun salto |
| D57 | 2026-12-12 | Schieramento iniziale = partenza del primo spostamento di ogni atleta; un atleta mai posizionato si piazza col primo clic (o "resta fermo") | Non serve un'entità in più (D17) |
| D58 | 2026-12-12 | Editor: modifiche locali sovrapposte al documento, salvate in automatico dopo 700 ms; undo/redo per sessione (200 comandi, non persistito); salvataggio forzato prima di uscire dalla modifica | Disegno fluido senza attese del server (D23, D52) |
| D59 | 2026-12-12 | Modifica di gruppo: la forma dell'atleta principale si applica a ciascuno traslata sulla sua partenza; nelle formazioni gli atleti sono assegnati ai posti con l'algoritmo ungherese (minima somma dei quadrati delle distanze, evita incroci) | Simmetrie e blocchi in un gesto |
| D60 | 2026-12-12 | Soglie degli avvisi: spostamento ≥ 1 m, coreografia ≥ 4 passi lenti, distanza minima tra atleti 0,6 m, max 2 atleti fermi per sezione; la sezione ferma mentre l'altra si muove è ammessa (figura parziale) | Regolamento 8.2.1, avvisi non bloccanti |
| D61 | 2026-12-12 | Orientamento: 0° = verso la giuria, senso orario visto dall'alto; l'orientamento esplicito di un passo prevale sulla direzione di marcia e resta finché non cambia | D21 |
| D62 | 2026-12-12 | Canvas Konva in metri, giuria in basso: pan trascinando lo sfondo (strumento Seleziona), col tasto centrale/destro o con Spazio; zoom con rotella o pinch; doppio clic per riadattare | Interazione fluida desktop e touch |
| D63 | 2026-12-12 | Vista di default in riproduzione: utente base con atleta collegato → vista atleta su di lui; admin/editor (o utente senza atleta) → vista giuria; in modifica sempre vista giuria | Requisito sulle viste |
| D64 | 2026-12-12 | Vista atleta: centrata sull'atleta (un po' sotto il centro, per vedere davanti), ruotata in modo che guardi verso l'alto, rotazione ammorbidita col movimento fluido; circa 16 m visibili, zoom sì, pan no | "Orientato come nella vita reale" (D21) |
| D65 | 2026-12-12 | Vista libera: pan e zoom, rotazione a scatti di 15°, centratura sull'atleta scelto (lista, frecce o clic nella lista atleti) | Requisito "navigazione libera tra gli atleti ruotando la visuale" |
| D66 | 2026-12-12 | Riproduzione del brano intero o della sola coreografia; durata del brano = massimo tra durata musicale e fine dell'ultima coreografia; velocità 0,5×–2×; fluido/a scatti ricordato nel browser; percorsi mostrabili a richiesta; Spazio e frecce da tastiera | Requisiti playback (play/pausa, stop, progressivo dei passi) |
| D67 | 2026-12-12 | Movimento "a scatti": l'atleta salta al passo successivo quando ne raggiunge il battito | Corrisponde al conteggio dei passi |
| D68 | 2026-12-13 | ~~Lunghezza del brano = durata × BPM / 120~~ (superata da D69); nuova coreografia/modifica con opzione "fino a fine brano" che calcola la durata dal passo di partenza (valore salvato, non legato: cambiando poi la durata del brano la coreografia non si allunga da sola) | Richiesta 2026-12-13: non inserire i passi a mano |
| D69 | 2026-12-13 | Il brano si definisce con **numero di passi lenti** e BPM; la **durata in secondi è calcolata** (passi × 120 / BPM, un passo lento = 2 battiti) e da essa la classe di merito. Migrazione `V2` (brani e versioni salvate: passi = round(durata × BPM / 120)), formato file schema 2 con conversione dei file schema 1 | Richiesta 2026-12-13: "la durata calcolata in base ai passi lenti e ai BPM" |
| D70 | 2026-12-13 | Audio (da fare): il passo 1 della linea temporale è il primo passo dopo lo stacco, che resta fuori dalla linea temporale (nell'audio occupa la prima battuta); metro sempre 4/4; i cambi di tempo vanno gestiti tramite la mappa dei tempi del MIDI | Q27–Q29 |
| D71 | 2026-12-13 | Esportazione video/GIF nel browser con rendering deterministico fotogramma per fotogramma (non registrazione in tempo reale) su canvas 2D dedicato: MP4 (H.264) e WebM (VP9) via WebCodecs/`mediabunny` se il browser li codifica, GIF via `gifenc` (palette unica, ritardi arrotondati in modo cumulativo); vista e opzioni di riproduzione correnti; dimensioni HD, Full HD, piccola, verticale; 30 fps video, 12 fps GIF; sovrimpressione con titolo e contatore; disponibile anche agli utenti base | Richiesta 2026-12-12 |
| D72 | 2026-12-13 | Mappa dei tempi nel brano: `tempoChanges` = `[{battito, BPM}]` sulla linea temporale, il BPM del brano vale dall'inizio (stacco compreso) al primo cambio; tutte le conversioni battiti↔secondi (durata e classe, riproduzione, contatore, esportazione) passano dalla mappa. Importazione dal MIDI di MuseScore: prima battuta = stacco, battito = movimento MIDI − 3, BPM iniziale = BPM del brano, ultima nota = ultimo passo lento. Formato file schema 3 | #14, Q27–Q29, brano di riferimento Sepol |
| D73 | 2026-12-13 | Audio del brano nel database (tabella `piece_audio`, max 20 MB, mp3/ogg/wav/flac/m4a/aac/webm) con scostamento fine in ms nel brano; tempo audio del battito = mappa dei tempi + 3 movimenti di stacco + scostamento; in riproduzione l'audio è l'orologio di riferimento, segue play/pausa/velocità (intonazione mantenuta) e, dall'inizio del brano, fa sentire lo stacco con gli atleti fermi; nel file `.choreion` come voce `audio/…`; le versioni con nome conservano l'audio dei brani esistenti | #13, brano di riferimento Sepol (scostamento misurato ~50 ms) |
| D74 | 2026-12-13 | Distribuzione del movimento: dialogo "Distribuzione del movimento" (sostituisce "Pausa all'inizio o alla fine") che ridistribuisce il percorso esistente lungo la stessa forma, concentrandolo tra due passi lenti della coreografia (convertiti per andatura: lento = passo, veloce = battito 2k − 1) o in automatico ("Deciso": passi necessari a un passo naturale di 0,65 m veloce / 1 m lento, centrati); prima e dopo fermo o con piccoli spostamenti (velocità relativa 0–30%); arrivo rivolto alla giuria. Interruttore "Arrivo rivolto alla giuria" (attivo di default): i percorsi nuovi degli strumenti di disegno hanno orientamento 0 nelle posizioni di arrivo, salvo orientamento impostato a mano | #37, richiesta 2026-12-13 |
| D75 | 2026-12-13 | Guida utente: testi Markdown nel repository (`frontend/src/help/content/<lingua>/`, italiano e inglese, un file per argomento, gruppi per tipo di utente), mostrati nella rotta pubblica `/guida/:argomento` dell'app (caricata su richiesta) e pubblicabili come sito statico autonomo dagli stessi file (`npm run build:guide`, rotte hash, es. docs.choreion.com); pulsanti "?" accanto alle funzioni principali aprono l'argomento in una nuova scheda; screenshot rimandati alla prova end-to-end (#15) | #40, richiesta 2026-12-13 |
| D76 | 2026-12-13 | **Provvisoria** (branch `feature/licensing`, non unito): licenze in tabella `licenses` con piano TRIAL/SILVER/GOLD (la prova vale come Silver, Q32), origine MANUAL/PAYMENT, limite di progetti facoltativo (default del piano: Silver = `silver-max-projects`, Gold illimitato), periodo, revoca; stato calcolato; gestione admin manuale; nessun limite fatto valere finché non ci sono proprietà e ruoli per progetto. Progetto a fasi in `docs/licensing.md` | #42, Q30–Q39 |
| D77 | 2026-12-13 | **Provvisoria** (licenze, non unito): piano scelto all'attivazione, prova facoltativa che vale Silver fino al primo pagamento; prezzi solo nel fornitore; licenza scaduta → progetti bloccati, mai cancellati, export non consentito; niente import/export in prova; ruoli per progetto; admin con licenza perpetua ma accesso ai progetti altrui solo su richiesta approvata dal proprietario; inviti monouso per atleta (14 giorni); una prova per account e carta; licenze manuali gratuite. Aspetti legali in `docs/legal-production.md` | Q31–Q39 |
| D78 | 2026-12-13 | Guida utente in un repository a parte, privato (`trekkete/choreion-docs`, cartella sorella): solo la guida utente (i documenti tecnici restano qui); sito statico con rotte `#/<lingua>/<argomento>`; l'app apre il sito con un link (menu, accesso, "?") costruito da `guideUrl` di `/api/system/info` (`CHOREION_GUIDE_URL`), niente più `/guida` nell'app; stessa gestione GitHub dell'app, versione = versione dell'app documentata, pubblicazione dopo l'app; ogni funzionalità visibile ha la sua pagina in una PR collegata | #49, richiesta 2026-12-13 |
| D79 | 2026-12-13 | Prove end-to-end con Playwright (`e2e/`) contro uno stack `docker compose` usa e getta costruito dal commit; dati **inventati** (`fixtures/show.json` generato da `generate.py`, niente audio, nessuna figura reale perché il repository è pubblico) ricaricati a ogni esecuzione; job CI `e2e` (sostituisce `images`) bloccante; screenshot della guida (italiano e inglese, desktop e mobile) dallo stesso pacchetto, mai salvati nei repository: li genera la pubblicazione di choreion-docs. Lingua dell'interfaccia scelta dall'utente (serve anche per gli screenshot in inglese) | #15, richiesta 2026-12-13 |
| D80 | 2026-12-13 | Configurazione dall'app: tabella `app_settings` (una riga, valori facoltativi) modificata in Amministrazione → Configurazione e valida subito (cache in memoria, un solo backend): indirizzo pubblico, indirizzo della guida, durata della sessione, scadenza del lock, validità del link di recupero, limiti di accesso e recupero, dimensione massima dell'audio (≤ 45 MB, il server ne accetta 50). Valore = salvato, altrimenti variabile d'ambiente (ora solo valore iniziale), altrimenti predefinito. Nel `.env` restano solo database, segreti, admin iniziale, porta. Migrazione V5: le licenze (#45) passeranno a V7 (V6 è l'introduzione, D81) e le loro impostazioni (durata della prova, progetti Silver) in questa pagina | #51, richiesta 2026-12-13 |
| D81 | 2026-12-13 | Introduzione al primo accesso: schede (carousel) in un dialogo, diverse per ruolo (atleta: consultazione, riproduzione, vista atleta, telefono, video; editor: progetto, brani e tempi, modifica e blocco, strumenti, distribuzione, avvisi, versioni, squadra; admin anche amministrazione), con il link alla guida nell'ultima. Si apre da sola una volta: "vista" salvata sul server (`users.onboarding_seen_at`, V6) anche se saltata, così non riappare su altri dispositivi; si rivede dal menu utente. Gli utenti esistenti la vedono al primo accesso dopo l'aggiornamento | #55, richiesta 2026-12-13 |
| D82 | 2026-12-13 | Logo: "Choreion" in Poppins SemiBold con la sillaba «io» disegnata come strumenti (i = chiarina a pistone singolo con la campana per puntino; o = tamburo visto dall'alto, cerchio sottile, tiranti a cupola con foro, bacchette incrociate dietro); monocromatico blu scuro #1F2A44, bianco sul blu dell'app; marchio «io» per favicon e icone. File con le lettere in tracciati generati da `design/logo/build_logo.py` | #59, scelto con l'utente su una tavola di progetto |
| D83 | 2026-12-13 | PWA: app installabile (manifest, icone, `display: standalone`, colori dell'app) con `vite-plugin-pwa`; il service worker mette in cache solo i file dell'interfaccia e non risponde mai a `/api`, quindi resta valido "nessun uso offline" dei dati; aggiornamento automatico (`autoUpdate`) a ogni rilascio. L'installazione richiede HTTPS (o localhost) | #60, richiesta 2026-12-13 |
| D84 | 2026-12-13 | Test end-to-end in CI solo quando servono: il job `e2e` gira se la PR o il push cambia codice (`backend/`, `frontend/`, `e2e/`, `deploy/`, `docker-compose.yml`, workflow), non per sola documentazione, VERSION o CHANGELOG, e mai sulla PR develop → master né sul push su master (lo stesso codice è già stato provato nella PR della funzionalità e sul push su develop). Saltato con `if`, conta come superato per il controllo obbligatorio. Le immagini del rilascio restano costruite da `release.yml`. Prima ogni rilascio rifaceva gli stessi test fino a sei volte | #66, richiesta 2026-12-13 |
| D85 | 2026-12-14 | Nuovo logo (sostituisce D82, illeggibile da piccolo): la C di "Choreion" è una chiarina piegata (bocchino, pistone sul fianco, campana) con le bacchette da rullante incrociate dietro, che escono sopra e sotto la scritta; la C prende il posto esatto della C di Poppins. Usato solo nella pagina di accesso, come favicon e come icona dell'app (la sola C, centrata sull'ingombro reale); nella barra e nel menu "Choreion" con C normale. Niente riferimenti a FISB nell'accesso e a MuseScore nell'import ("Importa da MIDI") | #82, #83, scelto con l'utente su una tavola di progetto |
| D86 | 2026-12-14 | Griglia a parcheggi: le righe partono dalla linea dei 6 metri (sempre una riga della griglia), le colonne dall'asse centrale; i bordi del campo possono cadere a metà quadrato. Lo scatto di disegno resta riferito ad asse e lato giuria (con le misure di default coincide comunque) | #87 |
| D87 | 2026-12-15 | Licenze, prima i piani senza pagamenti (fornitore rimandato, Q30 aperta): progetto **bloccato** (licenza del proprietario scaduta, revocata o oltre il limite) = **invisibile agli atleti**, solo il proprietario lo vede in sola lettura, mai cancellato, niente esportazione; la **prova** la avvia da sé un utente registrato con **email verificata**, una per account, vale come Silver; finita la prova (o senza licenza) Silver e Gold si ottengono dall'admin come licenze manuali, finché non arrivano i pagamenti. Durata della prova e progetti Silver nella pagina Configurazione (D80, migrazione V7), non più variabili d'ambiente | #42, Q33, Q37 |
| D88 | 2026-12-15 | Licenze: passando a un piano con meno progetti (Gold → Silver, o un limite più basso) **il proprietario sceglie** quali progetti restano attivi; gli altri sono bloccati come per una licenza scaduta | #42, #92 |
| D89 | 2026-12-15 | Ruoli per progetto (#91): proprietario (`projects.owner_id`) / editor / atleta (`project_members.role`); ruolo globale solo ADMIN o USER (gli EDITOR diventano USER, editor dei progetti assegnati). Il proprietario aggiunge account esistenti per email (fino agli inviti, #93), cambia ruoli, toglie persone, elimina il progetto; gli editor vedono le persone e collegano gli atleti. Un utente proprietario di progetti non si può eliminare (`user_owns_projects`). Admin di piattaforma senza accesso ai progetti altrui: li vede in Amministrazione → Tutti i progetti (solo nome, proprietario, numero di persone), chiede l'accesso con un motivo (email al proprietario se c'è SMTP), il proprietario approva/rifiuta/revoca; l'accesso approvato dura `adminAccessDays` (Configurazione, 7) e dà i poteri di un editor (non di proprietario); storico di richieste, decisioni e aperture (al più una all'ora) visibile al proprietario. Migrazione V8: progetti esistenti al primo admin, licenza Gold perpetua manuale a ogni admin | #91 |
| D90 | 2026-12-15 | Limiti delle licenze (#92): crea (o importa) progetti chi ha una licenza attiva ed è entro il limite (Prova/Silver N, Gold illimitato; non più solo l'admin); il primo admin riceve una Gold perpetua all'avvio. Progetto **bloccato** se il proprietario non ha licenza (`NO_LICENSE`), se lo ha archiviato (`projects.parked`, `PARKED`) o se ha più progetti attivi (non archiviati) del limite (`OVER_LIMIT`: tutti bloccati finché non sceglie, D88). Bloccato = sola lettura per il proprietario (e per un admin con accesso), invisibile a editor e atleti (404), niente lock né export; mai cancellato. Riattivare un progetto archiviato richiede posto nel piano. In prova niente import né export di file `.choreion` (`not_in_trial`, conta il piano del proprietario). Il controllo è in `ProjectAccess` tramite `ProjectPlans`; `/api/projects/plan` dice piano, uso e cosa si può fare | #92 |
| D91 | 2026-12-15 | Inviti (#93, Q36): link `<indirizzo pubblico>/invite/<codice>`, codice casuale di cui si salva solo lo SHA-256 (il link si vede una volta sola, alla creazione; per rivederlo se ne crea uno nuovo). Link **per atleta** (proprietario ed editor; solo per atleti non ancora collegati; un nuovo link annulla il precedente) o **per editor** (solo proprietario). Monouso, scadenza in Configurazione (`inviteDays`, 14), annullabile. Anteprima pubblica (progetto, proprietario, ruolo, atleta, stato); accettare richiede l'accesso: aggiunge la persona (un link da editor promuove un atleta già presente, uno da atleta non declassa un editor) e la collega all'atleta. Non valido se l'atleta è già collegato o il progetto è bloccato. Senza account, per ora va chiesto a chi invita (la registrazione arriva con #94) | #93 |
| D92 | 2026-12-15 | Registrazione pubblica (#94, supera D10): **chiusa di base**, la apre l'admin in Configurazione (`registrationEnabled`); serve l'SMTP. Form con nome, email, password, accettazione di termini e informativa (versione `Terms.VERSION`, salvata con la data nell'account) e dichiarazione di almeno **14 anni**. L'account funziona solo dopo la conferma dell'email (link valido 2 giorni, monouso; anche un recupero password la conferma); gli account creati dall'admin sono già confermati. La risposta non rivela se l'email è registrata (al titolare arriva un'email "hai già un account"). Limite di 20 registrazioni all'ora per indirizzo IP (una squadra può registrarsi dalla stessa rete). Dalla pagina di un invito si va alla registrazione e il link di conferma riporta all'invito. **Prova**: la avvia l'utente da "Attiva la prova" (licenza TRIAL di origine SELF), una per account e solo senza licenza attiva. **Eliminazione dell'account** dal Profilo con la password, dopo aver eliminato i propri progetti. Testi di termini e privacy **provvisori** finché non ci sono quelli definitivi (Q39) | #94, Q37, Q39 |
| D93 | 2026-12-15 | Accesso perso mentre il progetto è aperto: il backend risponde `project_unavailable` (404, uguale per progetto inesistente o non visibile, così gli id non trapelano); il client emette un evento con l'id del progetto e la pagina mostra "Non hai più accesso a questo progetto" e torna all'elenco, senza il messaggio generico. La pagina ricontrolla il progetto ogni 15 s e al ritorno sulla finestra (polling, non push: niente WebSocket/SSE da configurare dietro nginx). Perso solo il permesso di modifica: avviso e ritorno alla riproduzione. Le licenze di origine SELF (prove attivate dall'utente) sono gestibili dall'admin come quelle manuali | — |
| D94 | 2026-12-17 | Formazioni personalizzate (#101): nelle impostazioni del progetto (`customFormations`: id, nome, posti relativi al baricentro, max 50 × 200 posti), quindi anche nel file `.choreion`; si creano disegnando i posti sul campo o salvando l'arrivo del gruppo selezionato; si piazzano con lo strumento Formazione (clic sul centro), con rotazione e specchiatura; se ci sono più posti che atleti si usano quelli che minimizzano lo spostamento. Suggeritore di percorsi (#102, `domain/pathPlanner`): porta in TypeScript il pianificatore dei dati di prova (curve quadratiche con deviazioni, parte decisa in momenti diversi con passi sul posto prima/dopo, ordini di assegnazione diversi), confronta gli atleti a ogni mezzo battito (andature diverse), tiene almeno 0,8 m anche dagli atleti non pianificati, segnala spostamenti < 1 m, passi troppo lunghi (> 1,35 m lento, > 0,85 m veloce) e contatti inevitabili; deterministico e con tempo massimo (~0,7 s). Lo usa lo strumento Formazione (interruttore "A norma", acceso di base) e il pulsante "Percorsi a norma", che rifà i percorsi del gruppo dalla partenza all'arrivo attuali | #101, #102 |
| D95 | 2026-12-18 | Bozze (#108): `draft` e `published_at` su brani e coreografie (V12); si creano in bozza (casella nei dialoghi) o si mettono/tolgono dalla bozza col pulsante nel pannello dei brani (serve il lock); pubblicare registra il momento. Chi può modificare (proprietario, editor, admin con accesso) vede tutto, con l'etichetta Bozza; per gli atleti un brano in bozza o con una coreografia in bozza è "in lavorazione": nel documento arriva senza coreografie ma con `carry` (dove sono tutti alla sua fine, posizioni reali), elenchi e spostamenti relativi non sono accessibili (404). Gli atleti che lo scelgono vedono un avviso (disattivabile per la sessione) e passano al primo brano pubblicato successivo (o precedente se non ce ne sono). Novità: all'apertura del progetto un avviso elenca ciò che è stato pubblicato dall'ultima visita su quel dispositivo. Le bozze non entrano in file `.choreion` (né il loro audio), versioni con nome (ripristinare una versione toglie quindi le bozze attuali) né esportazione video/GIF (pulsante disattivato sui brani con bozze) | #108 |
| D96 | 2026-12-18 | Piazzando una formazione (#116) di base sceglie l'editor chi va dove: dopo il clic sul centro i posti compaiono sul campo e l'app chiede un atleta alla volta, nell'ordine di selezione (attivo e poi gruppo), di cliccarne il posto; si può annullare l'ultima scelta, far sistemare dal programma i restanti (minimo spostamento tra i posti liberi, `completeAssignment`) o annullare (anche Esc). L'interruttore "Posti automatici" torna all'assegnazione automatica di prima | #116 |
| D97 | 2026-12-18 | Pannello di modifica (#117): riga principale fissa (strumenti in tre gruppi Disegno/Copia/Gruppo, annulla/ripeti, menu **Movimento** con le azioni sul movimento della selezione, stato) e riga di opzioni che mostra solo quelle dello strumento scelto (griglia e arrivo verso la giuria per gli strumenti che disegnano e per Ruota/Formazione, angolo per Ruota, tipo/formazione/rotazione/posti automatici/a norma per Formazione, orientamento del passo per Seleziona); i suggerimenti degli strumenti compaiono sopra i pulsanti per non coprire le opzioni; la scelta dei posti è un riquadro sopra il campo, così il campo non cambia dimensione | #117 |

## Fase 0 — Fondamenta

- [x] Analisi regolamento (Rev. 34/2026, solo testo vigente) ed esempio `Coreo_2026.pdf`
- [x] Nuovo `CLAUDE.md`, questo TODO, `OPEN_QUESTIONS.md`
- [x] Risposte alle questioni aperte Q1–Q26
- [x] Rimossi `choreion-backend/`, `choreion-frontend/`, `.idea/`; nuovo `.gitignore` (versiona `CLAUDE.md`, esclude `*.pdf` e `.env`)
- [x] Scaffolding `backend/` (Maven wrapper, Spring Boot 4.2, Flyway, Actuator, Testcontainers, `GET /api/system/info`)
- [x] Scaffolding `frontend/` (Vite + React 19 + TS, oxlint, Prettier, Vitest, i18n it/en, splash con versioni)
- [x] `docker-compose.yml` (postgres 18, backend, frontend/nginx con proxy `/api`), `.env.example`, healthcheck
- [x] Versione unica nel file `VERSION` (Maven `-Drevision`, Vite `__APP_VERSION__`)
- [x] CI GitHub Actions (`ci.yml`) e release su tag (`release.yml`: verifica tag = VERSION e commit su master, push su GHCR)
- [x] README con avvio rapido
- [x] Prima esecuzione reale della CI su GitHub (dopo il push)

## Fase 1 — Backend

- [x] Schema DB v1 (Flyway `V1__initial_schema.sql`): utenti, token di reset, SMTP, progetti, membri,
      atleti, mapping, brani, coreografie, spostamenti (JSONB), versioni, lock
- [x] Auth JWT: login con email, utente corrente, cambio password, logout (rilascia i lock); BCrypt
- [x] Recupero password via email (token monouso con hash SHA-256, scadenza 1 h, nessuna enumerazione delle email)
- [x] Configurazione SMTP da API admin (password cifrata AES-GCM a riposo), invio email di prova
- [x] Bootstrap admin da env (idempotente)
- [x] Autorizzazione per progetto (`ProjectAccess`: ADMIN ovunque; EDITOR/USER solo sui progetti assegnati; 404 per i non membri)
- [x] API admin: CRUD utenti (protezione dell'ultimo admin), CRUD progetti, assegnazione utenti a progetti
- [x] API progetto: CRUD atleti, brani (con riordino), coreografie, spostamenti (singoli e multipli)
- [x] API mapping utente↔atleta (admin + editor del progetto, solo utenti assegnati, un atleta per utente)
- [x] Endpoint "documento completo" (`GET /projects/{id}/document`)
- [x] Import/export `.choreion` lato server (D22) + specifica `docs/file-format.md`
- [x] Lock di modifica (acquisizione/heartbeat, rilascio, scadenza, forzatura admin) (D39, D43)
- [x] Versioni con nome (snapshot) e ripristino (D23)
- [x] Validazioni: iniziali (D18), andatura e numero di posizioni (D35/D40), sovrapposizioni (D36), sbandieratori (D37)
- [x] Test: 46 (unitari + integrazione con Testcontainers PostgreSQL), smoke test dello stack Docker
- [x] Panoramica API in `docs/api.md`
- [x] Limite ai tentativi: login (5 errori per email / 20 per indirizzo in 15 min → 429) e richieste di reset (3 per email all'ora); in memoria, istanza singola
- [x] Pulizia giornaliera dei token di reset scaduti o usati

## Fase 2 — Frontend: base

- [x] Tema MUI (Material) con palette Choreion, layout app (app bar, drawer di navigazione, menù utente) (D41)
- [x] Login, gestione token, logout, route protette, sessione scaduta → login
- [x] Recupero password (richiesta e reimpostazione da link), profilo con cambio password
- [x] Lista progetti per ruolo; admin: crea, importa `.choreion`, elimina
- [x] Admin: utenti (crea, modifica, disattiva, imposta password, elimina), configurazione SMTP con email di prova
- [x] Shell del progetto: brani → coreografie numerate, atleti per categoria con colori, info brano (sezione, classe, BPM, durata)
- [x] Linea temporale del brano: coreografie per passo di partenza e pause nei vuoti (D36)
- [x] CRUD di brani (con riordino), coreografie (andature di default per sezione), atleti
- [x] Modalità riproduzione/modifica con lock: acquisizione, heartbeat, rilascio, banner "in modifica da X", sblocco forzato admin (D24/D39)
- [x] Solo riproduzione su mobile e per gli utenti base
- [x] Impostazioni progetto: campo, snap, griglia, colori di categoria (D13, D38)
- [x] Utenti e atleti del progetto: assegnazione (admin) e mapping utente↔atleta (admin/editor)
- [x] Versioni con nome: salva, ripristina, elimina (D23)
- [x] Esporta su file (File System Access API + fallback) e sostituisci da file (D22, D54)
- [x] Anteprima statica del campo (asse centrale, linea dei 6 m, griglia, giuria) in attesa del canvas
- [x] Test: 16 (regole di dominio, client API, login, progetti, pagina progetto con lock e mobile)
- [x] Verifica visiva su browser reale (desktop e mobile): Chromium headless e prova dell'utente

## Fase 3 — Campo di gara e disegno

- [x] Rendering campo su canvas (Konva): dimensioni reali (D38), linea dei 6 m dal fondo e asse centrale, griglia a parcheggi opzionale, giuria
- [x] Atleti come cerchi con iniziale e colore di categoria (D13), indicatore di orientamento (D61); sbandieratori nascosti se non concorrono (D37)
- [x] Pan/zoom fluido (rotella, pinch, trascinamento), snap a passo minimo attivabile (D62)
- [x] Selezione atleta attivo (lista o clic), gruppo con Maiusc/Ctrl+clic
- [x] Strumento **passo per passo** (Invio termina restando fermo, Backspace, Esc)
- [x] Strumento **mano libera** → ricampionamento in N passi equidistanti
- [x] Strumento **clona** (traslato sulla partenza dell'atleta, o sul punto cliccato se non è ancora posizionato)
- [x] Modifica puntuale: trascinamento di un singolo passo; orientamento manuale del passo
- [x] Ghost: percorsi degli altri atleti in trasparenza, partenza bloccata evidenziata
- [x] Cursore dei passi (battiti veloci con passo lento corrispondente), frecce ←/→
- [x] Continuità automatica tra spostamenti (D56) e schieramento iniziale (D57)
- [x] Undo/redo e salvataggio automatico con indicatore (D58)
- [x] Test: unitari di geometria, linea temporale, orientamento, formazioni, avvisi, store e operazioni; prova end-to-end in Chromium headless (tutti gli strumenti, salvataggio, lock, mobile)
- [x] Prova end-to-end automatizzata nel repository e in CI → #15 (D79)

### Strumenti aggiuntivi (tutti in v1, D25)

- [x] **Linea retta** e **curva** (punto di arrivo + punto di controllo)
- [x] **Specchiatura** rispetto all'asse centrale
- [x] **Selezione multipla / gruppi**: la stessa forma per tutti, traslata sulla partenza di ciascuno (D59)
- [x] **Rotazione attorno a un perno** (angolo configurabile) per atleta o gruppo
- [x] **Pausa/blocco**: fermo 1, 2 o 4 passi all'inizio o alla fine
- [x] **Resta fermo** per tutta la coreografia
- [x] **Forme predefinite** per la figura d'arrivo: linea, blocco, arco, cerchio, V, con assegnazione ottima dei posti (D59)
- [x] **Copia figura** finale da un'altra coreografia del brano
- [x] **Avvisi regolamento** (non bloccanti, cliccabili): spostamento < 1 m, sezione che non si muove, coreografia corta, collisioni, uscita dal campo, discontinuità (D60)
- [x] Scorciatoie da tastiera (1–9 strumenti, ←/→ passo, Ctrl+Z/Ctrl+Shift+Z, Canc, Esc, Invio, Backspace)

## Fase 4 — Playback e viste

- [x] Motore di animazione (requestAnimationFrame) con tempo derivato da BPM e andatura (D35, D40)
- [x] Play/pausa, stop/reset, contatore (passo lento, battito, tempo, coreografia in corso o pausa), velocità 0,5×–2× (D66)
- [x] Movimento fluido (interpolato) e a scatti, preferenza ricordata (D67)
- [x] Riproduzione dell'intero brano (coreografie e pause) o della sola coreografia selezionata
- [x] Indicatore della posizione corrente sulla linea temporale del brano
- [x] Vista **giuria** (default admin/editor) (D63)
- [x] Vista **atleta**: centrata sull'atleta collegato e ruotata secondo il suo orientamento (D21, D64)
- [x] Vista **libera**: pan/zoom/rotazione, passaggio da un atleta all'altro (D65)
- [x] Layout mobile in sola lettura: campo in alto con altezza propria, controlli sotto, pinch-zoom
- [x] Test: orologio di riproduzione, trasformazioni di vista (rotazione, orientamento → alto), barra di riproduzione, viste di default; prova end-to-end in Chromium (tempi reali, viste, mobile)

## Fase 5 — File di progetto

- [x] Specifica `docs/file-format.md` (manifest, schema JSON, versioning, migrazioni)
- [x] ~~Serializzazione/deserializzazione nel frontend~~: non serve, import/export sono lato server (round-trip testato nel backend)
- [x] Esporta su file locale (File System Access API + fallback download)
- [x] UI di importazione: nuovo progetto (admin) o sostituzione di un progetto assegnato (admin/editor) (D22)

## Fase 6 — Rilascio

- [x] Immagini Docker multi-stage, utente non root (backend `choreion`, nginx unprivileged), healthcheck
- [x] Procedura di rilascio documentata (`docs/RELEASE.md`), `CHANGELOG.md`
- [x] Backup/restore del DB documentato (`docs/OPERATIONS.md`)
- [x] `v1.0.0`
- [x] Prova end-to-end automatizzata nel repository e in CI → #15 (D79)

## Dopo la v1

- [x] **Esportazione delle coreografie come video o GIF** (#12, PR #11, v1.2.0; richiesta 2026-12-12, D71): coreografia o
      brano intero, nella vista corrente, alla velocità reale dei BPM; MP4/WebM/GIF, quattro
      dimensioni (anche verticale per telefono), sovrimpressione con titolo e contatore.
      Da valutare in seguito: audio del brano nel video esportato.
- [x] **Audio del brano** (#13, con mappa dei tempi #14, v1.3.0; richiesta 2026-12-13; D72, D73): caricare l'audio esportato da MuseScore e
      riprodurlo sincronizzato con la coreografia (play/pausa/stop, velocità, scorrimento).
      Contesto: ogni brano inizia con lo **stacco** ("cia cia bum", regolamento 8.2) e la musica
      effettiva, con il passo, parte al **3° passo lento** (seconda battuta in 4/4).
      Ipotesi tecnica: due file esportati dalla stessa partitura MuseScore — l'audio (MP3/OGG) per
      l'ascolto e il **MIDI** (o MusicXML) per la mappa dei tempi: metro, BPM ed eventuali cambi di
      tempo danno l'istante esatto di ogni battito, così coreografia e audio restano allineati anche
      con accelerando/rallentando (oggi il modello assume BPM costante). Dal MIDI si potrebbero anche
      ricavare BPM e passi lenti del brano. Risposte Q27–Q29 → D70.

- [ ] **Licenze a pagamento** (#42, Backlog; richiesta 2026-12-13; ristrutturazione non banale, da suddividere in
      più issue; domande aperte Q30–Q39):
  - auto-registrazione degli utenti (supera D10), con verifica dell'email;
  - inviti via link per unirsi a un progetto come utente base, con il collegamento all'atleta incluso nel link;
  - free trial della versione pro per creare un proprio progetto, di una settimana (periodo configurabile);
  - **Silver** a pagamento, al massimo N progetti (default 1); **Gold**, costo maggiore, progetti illimitati;
  - dati di pagamento chiesti all'attivazione della trial, addebito automatico se non c'è disdetta (rinnovo automatico);
  - pagina admin delle licenze attive, con attivazione e assegnazione manuale ad account esistenti;
  - impatto: proprietario del progetto e ruoli per progetto al posto dei ruoli globali EDITOR/USER (con migrazione),
    entità `License` e `Invitation`, fornitore di pagamento esterno con webhook (nessun dato di carta sul server),
    limiti verificati nel backend, licenza scaduta → progetti in sola lettura, privacy/termini (GDPR).
- [x] **Guida utente nel sito** (#40, D75; richiesta 2026-12-13): sezione `/guida` dell'app con la
      documentazione per argomento (primi passi, ruoli, riproduzione e viste, editor e strumenti, brani/tempi/
      audio, versioni e file, amministrazione, glossario), "?" accanto alle funzioni principali e sito
      autonomo dagli stessi testi. Poi spostata nel repository choreion-docs con gli screenshot (#49, D78).
- [x] **Spostamento concentrato in un intervallo** (#37, D74; richiesta 2026-12-13): nell'editor, scegliere
      in quali passi della coreografia l'atleta (o il gruppo) si muove, con la forma del percorso ricampionata solo
      lì e passi sul posto prima e dopo (si preferiscono spostamenti decisi a movimenti molto lenti); generalizza
      "Pausa all'inizio o alla fine". Insieme: i percorsi nuovi finiscono **girati verso la giuria** di default
      (salvo casi rari), anche nei passi fermi dopo l'arrivo.
- [ ] **Vista 3D delle coreografie** (#16, Backlog): sviluppo eventuale, quando la piattaforma sarà
      in produzione; da definire se solo vista in prospettiva in riproduzione o anche disegno.
- [ ] **Formazione d'arrivo personalizzata** (#101, Backlog; richiesta 2026-12-16): oltre alle figure
      predefinite dello strumento Formazione (linea, blocco, cerchio, arco, V), definire per il gruppo
      selezionato una formazione propria (posti messi a mano, salvabili con un nome e riusabili, spostabili,
      ruotabili e specchiabili); assegnazione dei posti con il minimo spostamento, senza incroci.
- [ ] **Suggeritore di percorsi** (#102, Backlog; richiesta 2026-12-16): dato il gruppo selezionato (anche
      un solo atleta), partenza e arrivo (anche una formazione personalizzata), costruisce percorsi a norma
      di regolamento (≥ 8 veloci / 4 lenti, ≥ 1 m salvo al più 2 per sezione che ruotano ≥ 90°, nessun
      contatto, passi realistici, arrivo verso la giuria) o spiega perché non è possibile. Base: il
      pianificatore dei dati di prova (`e2e/fixtures/generate.py`) portato in `domain/`.
- [ ] **Suggeritore di figure** (#103, Backlog; richiesta 2026-12-16): chiede tipo di figurazione (esterna,
      d'insieme, spettacolarità: sottogruppi, cancello, incrocio, rotazione, concentriche…) e zona del campo;
      propone formazioni d'arrivo e percorsi possibili, nel rispetto dei vincoli della tipologia e senza
      ripetere la figura precedente.
- [ ] **Dinamiche di gruppo** (#104, Backlog; richiesta 2026-12-16): percorsi disegnati in automatico secondo
      come si muove il gruppo, tutte confermate: in blocco e poi ognuno al suo posto; ognuno dritto al
      suo posto; a sottogruppi; in fila/a serpente; a onda (partenze sfalsate); rotazione su perno /
      cancello; a specchio; a ventaglio; incrocio di due file. Percorsi verificati dal suggeritore.
- [ ] **Movimento a L** (#115, Backlog; richiesta 2026-12-18): strumento di disegno con partenza e arrivo
      scelti con due clic e percorso in due tratti dritti ad angolo retto, paralleli ai lati del campo (prima
      in profondità poi di lato o viceversa, con anteprima), passi distribuiti sui due tratti; vale per il
      gruppo e con "A norma". Deciso: angolo sempre allineato al campo; sosta sull'angolo facoltativa
      (passi fermi, di base nessuno).
- [ ] **Coreografie in bozza** (#108, Backlog; richiesta 2026-12-16): una coreografia segnata come bozza la
      vedono e modificano solo proprietario ed editor; gli atleti non la vedono finché non è pubblicata
      (filtrata nel backend). Deciso (2026-12-17): anche un brano intero può essere in bozza; per gli
      atleti un brano con bozze è "in lavorazione" e viene saltato, con un avviso (non più mostrato nella
      sessione se lo chiedono) e la riproduzione che riparte dal primo brano pubblicato successivo; le
      bozze non entrano in esportazioni video/GIF, file `.choreion` e versioni; pulsante "Pubblica"
      (coreografia o brano) e avviso agli atleti alla pubblicazione.

## Idee per dopo (non in scope v1)

Tracciate come issue nel Backlog:

- [ ] Esportazione PDF in stile `Coreo_2026.pdf`, una pagina per brano (#109)
- [ ] Sbandieratori: movimenti/figure con le bandiere, sincronismi (#110)
- [ ] Calcolo indicativo del punteggio di Coreografia secondo il regolamento (#111)
- [ ] Uso offline per gli atleti (#112; escluso per ora, D22)
