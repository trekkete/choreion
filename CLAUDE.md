# CLAUDE.md

Guida per Claude Code (claude.ai/code) su questo repository.

> **Stato**: riscrittura completa in corso (il prototipo precedente è stato rimosso, resta nella
> storia git). Versione 1.0.0 rilasciata; prossimi lavori in `docs/TODO.md` ("Dopo la v1").
> Rilascio: `docs/RELEASE.md`. Installazione, aggiornamento e backup: `docs/OPERATIONS.md`.
> Lavoro da fare e **registro delle decisioni** (D1, D2, …): `docs/TODO.md`.
> Domande aperte e risposte dell'utente: `docs/OPEN_QUESTIONS.md`.
> Prima di prendere una decisione di design non banale, controlla se è già stata presa o se è aperta;
> quando ne prendi una, registrala in `docs/TODO.md`.

## Cos'è Choreion

Applicazione web per **progettare, consultare e provare le coreografie della Grande Squadra FISB**
(Federazione Italiana dei Giuochi e Sports della Bandiera — sbandieratori, chiarine e tamburi).

- Gli **admin/editor** disegnano da desktop, su un campo di gara a griglia, gli spostamenti degli
  atleti passo per passo e li riproducono in playback.
- Gli **utenti base** (atleti) consultano in sola lettura, anche da mobile, le coreografie dei progetti
  a cui sono assegnati, di default **centrate su sé stessi e orientate come nella realtà**.
- Un progetto si salva **in cloud** (backend) oppure **su file locale** (come un documento Word) e si
  riapre identico.

## Documentazione di dominio (`docs/`)

I PDF in `docs/` **non vanno mai committati** (`*.pdf` è in `.gitignore`).

- `docs/RegolamentoTecnico-rev-34-51-66.pdf` — estratto del Regolamento Tecnico FISB, Rev. 34/2026,
  sezione 8.2 Musici (pagg. 51–66).
  **Attenzione: è un documento in errata corrige.** Il testo **evidenziato in rosso e barrato è
  ABROGATO**; il testo **evidenziato in giallo è nuovo/modificato**. L'estrazione testuale
  (`pdftotext`) mescola vecchio e nuovo (es. "5 4 punti", "135 160"): verificare sempre sulla pagina
  renderizzata, mai fidarsi del solo testo estratto.
- `docs/Coreo_2026.pdf` — esempio reale di coreografie della stagione precedente: una pagina per brano
  (nome + sequenza di conteggi tra parentesi, es. `(10 - 4 - 20)`), più figurazioni per pagina, atleti
  indicati con iniziali colorate per categoria, giuria in basso, griglia di campo con asse centrale.
  Il regolamento è cambiato rispetto a quella stagione ma il concetto è lo stesso.

### Regole vigenti rilevanti per l'app (Rev. 34/2026, solo testo non abrogato)

- **Gruppo Musici** = sezione Fiati e/o sezione Percussioni. Una sezione conta per la Coreografia solo
  se ≥ 30% del Gruppo Musici.
- **Figurazione**: posizione leggibile rispetto alla giuria, a passo bloccato, ferma per almeno
  **8 marcature di passo veloce o 4 di passo lento** (8/4). Il blocco sullo stacco ("cia cia bum")
  rende comunque valida la figurazione.
- **Spostamento**: movimento verso una figurazione diversa; dura almeno **8 passi veloci / 4 lenti**;
  ogni atleta coinvolto deve spostarsi di **almeno 1 metro**; battere il passo sul posto non conta.
  Eccezione: al massimo **2 atleti per sezione** possono restare sul posto se ruotano di **≥ 90°**.
  Se un altro atleta non partecipa la figurazione è nulla.
- Non valutate: figurazioni identiche (il solo cambio di orientamento non crea una nuova figurazione),
  spettacolarità identiche, perpendicolare dello "spazio musico" attraversata da traiettorie di bandiera.
- **Tipologie di figurazione** (max conteggiati):
  - *Presentazione* (max 1): prima figurazione dell'esercizio, totalità dei Musici, interazione con gli
    Sbandieratori, con almeno una Spettacolarità di Squadra; valore base come esterna/d'insieme.
  - *Esterne* (max 25): esternamente e dietro la totalità degli Sbandieratori secondo la verticalità
    del campo; non valide tra giuria e Sbandieratori. Parziale (una sola sezione) 1 pt, Base 3 pt.
  - *D'Insieme* (max 6): in "zona di attivazione" — almeno uno Sbandieratore davanti e uno dietro ai
    Musici (verticalità del campo) e Musici interni alle forme degli Sbandieratori oppure in
    Separazione. Parziale 3 pt, Base 6 pt.
  - *Spettacolarità* (max 10): Musici (+20%: Suddivisione in ≥ 3 sottogruppi, Incrocio in ≥ 6 punti,
    Cancello ≥ 90° su perno, Ricercatezze in ≥ 3 tempi) e Di Squadra (+50%: Incrocio ≥ 6 punti con gli
    Sbandieratori, Rotazione ≥ 45° attorno a punti fissi, Geometrie concentriche); combinazione +30%.
  - *Momenti di Sincronismo* (max 16), *Portamento* (8). Massimo Coreografia: **160**.
  - **Abrogati** (non implementare): Figurazione di Congedo, Esterna Composta, Insieme Composta,
    requisito della zona pre-gara.
- **Classi di merito dei brani** (Fiati e Percussioni, per durata effettiva): E 6,00–8,99 s;
  D 9,00–11,99 s; C 12,00–15,49 s; B 15,50–21,49 s; A ≥ 21,50 s. **La classe AA è abrogata.**
  Brani < 6 s o ripetuti identici sono nulli. Max 2 brani di classe A (gli eccedenti scalano a B).

## Modello di dominio

Identificatori nel codice in inglese, UI in italiano (i18n predisposta).

| Concetto | Entità | Note |
|---|---|---|
| Progetto | `Project` | contenitore di tutto; ha impostazioni del campo (dimensioni, griglia, zone) |
| Brano | `Piece` | nome, sezione (`WINDS`, `PERCUSSION`, `BOTH`), BPM, **lunghezza in passi lenti**, **cambi di tempo** (`tempoChanges`, importabili dal MIDI di MuseScore), **audio** facoltativo con scostamento fine (`audioOffsetMs`), ordine, sbandieratori in coreografia sì/no; **durata (s) calcolata** con la mappa dei tempi (passi lenti × 120 / BPM a tempo costante), da cui la classe di merito E–A (sovrascrivibile) |
| Coreografia | `Choreography` | appartiene a un brano; nome, progressivo, passo lento di partenza nel brano, durata in passi lenti, andatura per sezione |
| Atleta | `Athlete` | nome, iniziale (max 2 caratteri, unica nella categoria), categoria |
| Categoria atleta | `AthleteCategory` | `FLAG_BEARER` (sbandieratori), `WIND` (fiati/chiarine), `PERCUSSION` (tamburi) |
| Spostamento | `Movement` | (coreografia, atleta) → lista di posizioni, una per passo; opzionale per atleta |
| Utente | `User` | email (login), password, nome, ruolo globale `ADMIN` / `EDITOR` / `USER` |
| Versione | `ProjectSnapshot` | versione con nome salvata esplicitamente, ripristinabile |
| Lock | `EditLock` | un solo editor per progetto alla volta |
| Assegnazione | `ProjectMember` | utente ↔ progetto |
| Mapping | `AthleteMapping` | utente ↔ atleta, per progetto |

Color coding categorie, **configurabile nelle impostazioni del progetto**. Default (come in
`Coreo_2026.pdf`): **giallo = sbandieratori, arancione = fiati/chiarine, verde = tamburi**.

Andatura: i tamburi marciano sempre a passo veloce; le chiarine di norma a passo lento quando suonano
e veloce nei brani di sole percussioni; l'editor può cambiarla.
**Tempo**: i passi delle coreografie si contano in **passi lenti**; N lenti = 2N − 1 veloci (il primo
lento coincide col primo veloce: il lento k cade sul veloce 2k − 1). I **BPM** si riferiscono al
passo veloce (un lento = 2 battiti). La timeline del brano internamente è in passi veloci interi.
Ogni coreografia ha un **passo lento di partenza** nel brano: i vuoti tra coreografie sono pause in
cui nessuno si muove (anche a inizio brano). Coreografie sovrapposte nel tempo non possono muovere
gli stessi atleti. Notazione dell'esempio `(10 - 4 - 20)` = coreografia da 10 passi dal passo 1,
4 passi fermi, coreografia da 20 dal passo 15.

Gli sbandieratori concorrono alla coreografia solo in alcuni brani (figurazioni d'insieme): negli
altri brani **non vengono mostrati**.

Coordinate: in **metri**, sistema di riferimento del campo con la **giuria sul lato "fronte"**
(in basso nella vista giuria). Campo da regolamento **28 m × 22 m** (default: 28 m lungo il lato
giuria, 22 m di profondità; configurabile). Sempre presenti per regolamento: **asse verticale
centrale** e **linea dei 6 metri** (linea pre-gara, a 6 m dal **fondo piazza**, lato opposto alla
giuria). La griglia a "parcheggi" (~2,5 m per quadrato) è opzionale. Snap dei punti a passo minimo
configurabile (default **0,5 m**): aiuto di disegno per le simmetrie, non vincolo del modello.

Orientamento dell'atleta: direzione di marcia; da fermo mantiene l'ultimo; impostabile a mano per
passo (si può scendere all'indietro senza girarsi, o girarsi di 90° all'ultimo passo).

Uno spostamento di N passi (della propria andatura) ha N+1 posizioni (posizione iniziale + una per passo). La posizione
iniziale di un atleta in una coreografia è la sua posizione finale nella coreografia precedente
(continuità tra coreografie e tra brani). Atleti senza spostamento restano fermi.

## Ruoli e permessi

Login con **email + password**; recupero password via email, SMTP configurato dall'admin da
interfaccia. **Registrazione pubblica** (#94, D92) solo se l'admin la apre in Configurazione: conferma
dell'email obbligatoria, accettazione di termini e privacy (pagine `/terms` e `/privacy`, testi in
i18n `legal.*`, **provvisori**; cambiandoli va cambiato `user/Terms.VERSION`) e dei 14 anni; l'utente
avvia da sé la prova ed elimina da sé l'account (Profilo).

Ruoli **per progetto** (#91, licenze fase 2; piano completo in `docs/licensing.md`). Il ruolo globale
è solo `ADMIN` (piattaforma) o `USER`.

- **Proprietario** (`projects.owner_id`, chi crea il progetto): tutto sul progetto; aggiunge persone
  (account esistenti per email, o con un **link di invito** per editor, #93) come editor o atleti, cambia il loro ruolo, le toglie, elimina il
  progetto, forza il rilascio del lock, approva gli accessi dell'amministrazione. Le licenze (piano e
  limiti) saranno sue.
- **Editor** (`project_members.role = EDITOR`): CRUD di brani, coreografie, atleti, spostamenti;
  mapping utente↔atleta; crea i link di invito per gli atleti (`/invite/<codice>`, monouso, D91); vede
  le persone del progetto ma non le gestisce.
- **Atleta** (`ATHLETE`): solo lettura e playback.
- **ADMIN** di piattaforma: utenti, licenze, configurazione, SMTP. **Non vede i progetti altrui**: da
  Amministrazione → Tutti i progetti ne vede solo nome e proprietario e chiede l'accesso con un motivo;
  se il proprietario approva, per `adminAccessDays` giorni (Configurazione, di base 7) ha i poteri di un
  editor (ruolo `ADMIN` nel progetto); il proprietario può revocare, e ogni passo e apertura è
  registrato (`project_access_requests`, `project_access_log`, D89).

**Licenze** (#92, D90): crea o importa progetti chi ha una licenza attiva ed è entro il limite del piano
(Prova e Silver N progetti attivi, Gold illimitati; in prova niente file `.choreion`); senza licenza,
con il progetto archiviato (`parked`) o oltre il limite, il progetto è **bloccato**: sola lettura per il
proprietario, invisibile agli altri, mai cancellato (`ProjectPlans`).

`ProjectAccess` (`requireView` / `requireEdit` / `requireOwner`, `roleOf`) è l'unico punto che decide.
L'autorizzazione è **sempre** verificata nel backend (per progetto), non solo nascosta nella UI.

## Esperienza utente

- **Stile**: menù, barre e componenti in stile **Material** (MUI); il campo di gara è un canvas.
- **Editor desktop (admin/editor)**: campo di gara grande al centro; barra/sidebar per navigare e
  fare CRUD di brani → coreografie e atleti; passaggio rapido a brano/coreografia precedente/successiva;
  selezione dell'atleta attivo. Strumenti di disegno:
  - click per passo (ogni click = posizione del passo successivo);
  - traiettoria a mano libera ricampionata in N passi equidistanti;
  - clona lo spostamento di un altro atleta scegliendo solo il punto di partenza (traslazione);
  - altri strumenti in `docs/TODO.md` (specchiatura, linea retta, gruppi, undo/redo, …).
- **Playback** (tutti): play/pause, stop (reset), contatore del passo corrente; movimento fluido
  (default, interpolato) o a scatti (configurabile); tempo del passo derivato dai BPM del brano.
- **Viste**: *giuria* (dal fronte; default admin/editor), *atleta* (centrata sull'atleta mappato e
  ruotata secondo la sua direzione di marcia; default utente base), *libera* (pan/zoom/rotazione,
  passaggio da un atleta all'altro).
- **Mobile** e utenti base: sola lettura, solo playback, nessuna creazione/modifica.
- **Salvataggio** automatico in cloud (debounced) + **versioni con nome** salvate esplicitamente e
  ripristinabili. **Un solo editor alla volta** per progetto (lock acquisito entrando in modalità editor, rilasciato
  passando al playback o chiudendo la sessione); gli altri lo vedono in sola lettura.
- Nessun uso offline.
- Il pannello di disegno deve restare fluido: rendering su canvas, nessun round-trip al server
  durante il disegno (salvataggi debounced/espliciti).

## Architettura (target)

```
VERSION             versione unica dell'app (SemVer) — unica fonte di verità
backend/            Java 21 · Spring Boot 4.2 · Spring Security (JWT) · JPA · Flyway · PostgreSQL 18
frontend/           TypeScript · React 19 · Vite · MUI (Material) · react-konva (canvas) · Zustand · i18next
deploy/nginx/       template di configurazione nginx (SPA + reverse proxy /api)
docker-compose.yml  db (postgres) + backend + frontend (nginx, unico servizio esposto)
.github/workflows/  ci.yml (build/test), release.yml (tag vX.Y.Z → immagini GHCR + release)
docs/               regolamento e esempi (PDF, non versionati), TODO, questioni aperte, formato file
e2e/                prove end-to-end (Playwright) e screenshot della guida
design/logo/        logo (#59): generatore dei file in frontend/public/brand e icons
../choreion-docs/   guida utente (repository a parte, privato): testi it/en e sito statico
```

Package backend: `it.trekkete.choreion`, organizzato per funzionalità (`system`, `auth`, `project`, …).
Spring Boot 4 usa **Jackson 3** (`tools.jackson.*`; le annotazioni restano `com.fasterxml.jackson.annotation`).
I campi JSONB sono mappati come `String` con `@JdbcTypeCode(SqlTypes.JSON)` e (de)serializzati con `JsonMapper`.
Spring Boot 4: starter modulari (`spring-boot-starter-webmvc`, `spring-boot-starter-flyway`, …),
test slice in `org.springframework.boot.<modulo>.test.autoconfigure` (es. `webmvc.test.autoconfigure.WebMvcTest`).

- **Database**: PostgreSQL. Entità relazionali (utenti, progetti, brani, coreografie, atleti,
  assegnazioni) + spostamenti come **JSONB** (array di punti per coppia coreografia/atleta): si
  leggono/scrivono sempre interi, e il JSON coincide con quello del file di progetto. Migrazioni Flyway.
- **API**: REST JSON sotto `/api`, JWT `Authorization: Bearer`; panoramica in `docs/api.md`.
  Errori come problem details con `code` stabile. Ogni operazione su un progetto passa da
  `ProjectAccess` (VIEW/EDIT); ogni scrittura di contenuto richiede il lock
  (`EditLockService.requireLock`). Niente concorrenza ottimistica: c'è il lock (D24).
- **Frontend**: SPA servita da nginx, che fa anche reverse proxy di `/api` verso il backend (stessa
  origine, niente CORS in produzione). Layout responsive; editor abilitato solo per admin/editor su
  viewport desktop. Struttura di `frontend/src`:
  - `api/` client `fetch` con token (`client.ts`, errori come `ApiError` con `code`), endpoint, tipi
    che rispecchiano `docs/api.md` e `docs/file-format.md`
  - `domain/` logica pura e testata: `rules.ts` (passi lenti/veloci, classi), `tempo.ts` (battiti ↔
    secondi con i cambi di tempo: **mai usare `60 / bpm` direttamente**), `midi.ts` (lettura del MIDI
    di MuseScore: stacco = prima battuta, battito = movimento MIDI − 3), `timeline.ts` (battiti,
    posizione e orientamento di un atleta in un istante, continuità tra coreografie e brani),
    `geometry.ts` (ricampionamento, linee, archi, specchiatura, snap), `formations.ts`, `warnings.ts`
  - `editor/` editor degli spostamenti: `editorStore` (modifiche locali sovrapposte al documento,
    undo/redo, strumento e passo correnti), `operations` (ogni azione → `Command` annullabile che
    mantiene la continuità), `autosave`, `FieldCanvas` (Konva), barra strumenti, cursore, avvisi.
    Il documento mostrato è sempre `effectiveDocument(serverDoc, pending)`
  - `domain/view.ts` trasformazione campo↔schermo (centro, scala, rotazione) usata da tutte le viste;
    `playback/` riproduzione: `clock.ts` (funzioni pure sul tempo), `playbackStore` (play, battito,
    velocità, vista, atleta seguito), `usePlaybackClock` (requestAnimationFrame), `PlaybackBar`.
    In riproduzione solo il canvas si iscrive al battito corrente (`PlaybackField`), non la pagina.
    Audio (D73): `usePieceAudio` scarica il file e lo tiene sincronizzato; mentre suona è l'orologio
    di riferimento (`usePlaybackClock`); `domain/audioSync.ts` converte battito ↔ tempo dell'audio
    (stacco = 3 movimenti prima del battito 0); con l'audio il brano parte dallo stacco (battiti negativi)
  - `export/` esportazione video/GIF (D71): `frameRenderer` disegna un fotogramma su canvas 2D con le
    stesse funzioni di `domain/` (va tenuto allineato a `FieldCanvas` quando cambia la grafica),
    `plan` (fotogrammi per battito), `encoders` (`mediabunny` per MP4/WebM, `gifenc` per GIF),
    `ExportDialog`. La codifica non gira in jsdom: si verifica in un browser vero
  - `help/` collegamenti alla **guida utente**, che è un sito a parte (repository privato
    `trekkete/choreion-docs`, cartella sorella `../choreion-docs`, D78): `HelpLink` (il "?" accanto
    alle funzioni) e la voce Guida aprono `<guideUrl>/#/<lingua>/<argomento>` in una nuova scheda;
    `guideUrl` viene da `/api/system/info` (pagina Configurazione; senza, nessun link). Gli id degli
    argomenti in `topics.ts` devono esistere in choreion-docs (titoli per i tooltip in `help.topics.*`)
  - `onboarding/` introduzione del primo accesso (#55, D81): schede per ruolo in `slides.ts` (testi in
    `onboarding.slides.<id>`), `OnboardingDialog` montato in `AppLayout`, si apre da sola se
    `user.onboardingSeen` è falso e si rivede dal menu utente. Quando nasce una funzionalità importante,
    valutare se aggiornare le schede (e gli screenshot `onboarding-*`)
  - logo e PWA (#82, #60, D85, D83): `components/Logo` (`full` = logo D2 nella pagina di accesso,
    `bar`/`menu` = "Choreion" con C normale; file in `public/brand/`, generati da
    `design/logo/build_logo.py`); favicon e icone = la C D2; app installabile con `vite-plugin-pwa` (manifest e icone in
    `vite.config.ts`): il service worker mette in cache solo l'interfaccia, **mai `/api`**
    (`navigateFallbackDenylist`), e si aggiorna da solo a ogni rilascio
  - lingua dell'interfaccia (italiano/inglese) dal menu utente, ricordata nel browser
    (`i18n/index.ts`, chiave `choreion.language`)
  - `auth/` sessione (Zustand); `app/` provider, tema MUI, router, guardie, `useApiMutation`
  - `pages/` login/recupero password/profilo, progetti, admin, `project/` (pagina progetto, pannelli,
    dialoghi, `projectUi` store della selezione, `useEditLock`)
  - stato del server con TanStack Query (chiavi `['document', id]`, `['project', id]`, …): dopo ogni
    modifica si invalida la query, non si aggiorna a mano la cache
  - testi solo via i18n (`i18n/it.json`, `en.json` con le stesse chiavi); errori API tradotti da
    `errors.<code>`
  - test con Vitest + Testing Library: `test/utils.tsx` (`renderApp`, `mockApi`), `test/media.ts`
    (`setDesktop`), `test/fixtures.ts` (documenti di esempio). Konva non gira in jsdom: nei test
    delle pagine `FieldCanvas` va sostituito con `vi.mock`; la logica del canvas sta in `domain/` ed
    `editor/operations`, testate a parte
- **Formato file di progetto**: `.choreion` = archivio ZIP (stile .docx) con `manifest.json`
  (formato, versione schema, versione app) e `project.json` (contenuto del progetto, ID UUID stabili;
  **niente** utenti, assegnazioni, mapping o password).
  Schema versionato con migrazioni in lettura. Specifica in `docs/file-format.md`.
  Esportazione locale via File System Access API (fallback download); l'import crea un nuovo progetto
  (admin) o sostituisce un progetto assegnato (admin/editor, con conferma).

## Comandi

Java di sistema può non essere il 21: impostare `JAVA_HOME` (es. `/usr/lib/jvm/java-21-openjdk`).
La versione si passa sempre dal file `VERSION`.

```bash
# Stack completo (richiede .env: cp .env.example .env e compilarlo)
docker compose up --build -d            # app su http://localhost:${CHOREION_HTTP_PORT:-8080}
docker compose down                      # (-v per cancellare anche il database)

# Backend (dalla cartella backend/) — i test usano Testcontainers, serve Docker
./mvnw -Drevision=$(cat ../VERSION) verify
./mvnw -Drevision=$(cat ../VERSION) spring-boot:run   # richiede un PostgreSQL su localhost:5432
./mvnw -Dtest=SystemInfoControllerTests test          # singolo test

# Frontend (dalla cartella frontend/) — `npm run dev` fa proxy di /api verso localhost:8080
npm install
npm run dev
npm run lint && npm run format:check && npm test && npm run build
npx vitest run src/App.test.tsx                       # singolo file di test

# Prove end-to-end e screenshot della guida (dalla cartella e2e/, #15, D79) — serve Docker
npm ci && npx playwright install chromium   # oppure CHROMIUM_PATH=/usr/bin/chromium
./stack.sh up                               # stack usa e getta "choreion-e2e" su :18190, costruito da qui
npm test                                    # desktop + mobile, dati inventati da fixtures/show.json
npm run screenshots                         # screenshots-out/<it|en>/<desktop|mobile>/<nome>.png
./stack.sh down                             # cancella anche il database
```

Prove end-to-end (`e2e/`, Playwright): `support/seed.ts` ricarica a ogni esecuzione il progetto
"Spettacolo di prova" da `fixtures/show.json` (atleti, brani e figure **inventati**, generati da
`fixtures/generate.py`: nessun contatto, spostamenti ≥ 1,2 m) e crea gli utenti di prova; i test
girano uno alla volta (condividono il lock). In CI (`e2e`) bloccano la PR, ma girano solo se
cambia il codice (`backend/`, `frontend/`, `e2e/`, `deploy/`, compose, workflow) e non sui passi di
rilascio develop → master, già provati su develop (D84). Gli screenshot per la
guida (`screenshots/guide.spec.ts`, testi presi da `frontend/src/i18n`) **non si salvano qui**: li
genera la pubblicazione di choreion-docs; i nomi citati dalla guida devono esistere in quello spec.

I test d'integrazione estendono `support/IntegrationTest` (MockMvc + PostgreSQL Testcontainers,
profilo `test`); il database è condiviso tra le classi di test, quindi ogni test crea dati con nomi
univoci (`unique(...)`).

Variabili d'ambiente del backend (vedi `.env.example`), **solo ciò che serve prima dell'avvio o è
segreto**: `CHOREION_DB_*`, `CHOREION_ADMIN_*`, `CHOREION_JWT_SECRET` (≥ 32 caratteri),
`CHOREION_ENCRYPTION_KEY` (32 byte Base64, cifra la password SMTP), `CHOREION_HTTP_PORT`.
Tutto il resto si configura da **Amministrazione → Configurazione** (#51, D80: tabella `app_settings`,
`settings/AppSettingsService`, valori validi subito; vuoto = predefinito, che può venire dalle vecchie
variabili facoltative `CHOREION_PUBLIC_URL`, `CHOREION_GUIDE_URL`, `CHOREION_JWT_TTL`, `CHOREION_LOCK_TTL`)
e da **Email (SMTP)**. Una nuova impostazione modificabile va lì, non in una nuova variabile.

Il compose crea al primo avvio un **admin bootstrap** da `CHOREION_ADMIN_EMAIL` /
`CHOREION_ADMIN_PASSWORD`, solo se non esiste già alcun admin. Nessun segreto committato: `.env` è
in `.gitignore`, `.env.example` è versionato.

## Git e versioning

- Sviluppo su `develop`; feature branch da `develop` (`feature/...`), merge in `develop`.
- Release: merge `develop` → `master`, aggiornare `VERSION`, tag **`vX.Y.Z`** su `master`
  (Semantic Versioning). Il workflow `release.yml` verifica che il tag coincida con `VERSION` e
  pubblica le immagini `ghcr.io/trekkete/choreion-backend` e `choreion-frontend`.
- **Mai committare PDF.**

### Tracciamento su GitHub (issue e milestone)

Il lavoro va annotato su GitHub **mentre si sviluppa** (richiesta dell'utente):
- **Milestone = versione** (`v1.2.0`, `v1.3.0`, …) più `Backlog` per ciò che non è pianificato. Le
  milestone delle versioni rilasciate sono chiuse e contengono le loro PR.
- Si parte da zero: la vecchia issue #1 non è un riferimento per i requisiti (che sono in questo file).
- **Una issue per ogni funzionalità, bug o lavoro tecnico** prima (o all'inizio) dello sviluppo, con
  milestone e label (`enhancement`/`bug`/`documentation` + `area: backend`/`area: frontend`/`area: ci`).
  Decisioni e dettagli emersi durante il lavoro vanno anche nei commenti della issue.
- **Ogni PR** ha milestone e label e cita la issue (`Closes #n`). Le PR vanno in `develop`, che non è
  il branch di default: GitHub **non** chiude la issue da solo, quindi al merge in `develop` si chiude
  la issue a mano con un commento che rimanda alla PR.
- Al rilascio: la PR `develop` → `master` elenca le issue incluse; dopo il tag si chiude la milestone.
- **Bacheca**: GitHub Project "Choreion" (https://github.com/users/trekkete/projects/2), con tutte le
  issue. Stato: Backlog → Da fare → In corso → In revisione (PR aperta) → Fatto; campi Priorità
  (P0/P1/P2) e Dimensione (XS–XL). Ogni nuova issue va aggiunta alla bacheca e il suo stato aggiornato
  quando si inizia, si apre la PR e si unisce (`gh project item-add` / `item-edit`, serve lo scope
  `project` del token di `gh`).
- `docs/TODO.md` resta il registro delle decisioni e il piano; le voci aperte rimandano alla loro issue.
- Aggiornare `docs/TODO.md` quando si completa un task o si prende una decisione.
- **Documentazione utente automatica** (richiesta dell'utente, 2026-12-13): ogni funzionalità aggiunta o
  cambiata in modo visibile ha, senza bisogno di chiederlo, la sua pagina nella guida (repository
  `choreion-docs`, italiano e inglese, con screenshot se utile) in una PR collegata, oltre alla voce nel
  `CHANGELOG.md`; se servono screenshot nuovi si aggiungono a `e2e/screenshots/guide.spec.ts`. Una
  funzione visibile senza guida non è completa.
- Il repository **choreion-docs** si gestisce allo stesso modo (develop/master, issue, milestone uguali
  alle versioni dell'app, bacheca condivisa); la sua versione coincide con quella dell'app documentata
  e si rilascia dopo l'app (`RELEASE.md` di quel repository).
