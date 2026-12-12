# TODO e registro decisioni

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
| D19 | 2026-12-12 | Categoria brano = classe di merito (E–A) calcolata dalla durata e sovrascrivibile; sezione fiati/percussioni/entrambi; durata unica | Q7 |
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
- [ ] Prima esecuzione reale della CI su GitHub (dopo il push)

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
- [ ] Rate limiting del login (tentativi ripetuti) — da valutare prima del rilascio
- [ ] Pulizia periodica dei token di reset scaduti — minore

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
- [ ] Verifica visiva su browser reale (desktop e mobile)

## Fase 3 — Campo di gara e disegno

- [ ] Rendering campo: dimensioni reali (D38), linea dei 6 m dal fondo e asse centrale sempre, griglia a parcheggi opzionale, giuria
- [ ] Atleti come cerchi/etichette con iniziale e colore di categoria (D13)
- [ ] Pan/zoom fluido (wheel, pinch), snap alla griglia attivabile
- [ ] Selezione atleta attivo (click sul campo o dalla lista), evidenziazione
- [ ] Strumento **click per passo**
- [ ] Strumento **traiettoria a mano libera** → ricampionamento in N passi equidistanti
- [ ] Strumento **clona da altro atleta** (scegli punto di partenza, traslazione)
- [ ] Modifica puntuale: trascinamento di un singolo passo, inserimento/eliminazione passo
- [ ] Ghost: posizione iniziale/finale e traiettorie degli altri atleti in trasparenza
- [ ] Scrubber dei passi (vai al passo k, anche in modifica)

### Strumenti aggiuntivi (tutti in v1, D25)

- [ ] **Linea retta**: solo punto finale, N passi equidistanti dalla posizione di partenza
- [ ] **Specchiatura** rispetto all'asse centrale (le figure dell'esempio sono quasi sempre simmetriche):
      genera lo spostamento di un atleta "gemello" o di un intero gruppo
- [ ] **Selezione multipla / gruppi**: muovi, ruota, scala un blocco di atleti; disegna una volta per
      tutto il gruppo (traslato per ciascuno)
- [ ] **Rotazione attorno a un perno** (cancello / rotazione di figura ≥ 45°/90°) in N passi
- [ ] **Interpola** tra posizione iniziale e una posizione finale posata a mano (con curva opzionale)
- [ ] **Pausa/blocco**: tieni ferma la posizione per k passi dentro lo spostamento
- [ ] **Forme predefinite** per la figura d'arrivo: linea, blocco righe×colonne, arco, cerchio, V
- [ ] **Copia figura** da un'altra coreografia come arrivo
- [ ] **Avvisi regolamento** (non bloccanti): spostamento < 1 m, atleti fermi oltre l'eccezione,
      passi < 8 veloci/4 lenti, figurazione identica alla precedente, collisioni/distanza minima
- [ ] Scorciatoie da tastiera (strumenti, passo ±, atleta successivo, undo/redo)

## Fase 4 — Playback e viste

- [ ] Motore di animazione (requestAnimationFrame) con tempo derivato da BPM e andatura (D35, D40)
- [ ] Play/pausa, stop/reset, contatore passi, velocità (0.5×/1×/2×)
- [ ] Movimento fluido (interpolato) e a scatti (impostazione)
- [ ] Riproduzione dell'intero brano (timeline: coreografie per passo di partenza, pause nei vuoti, D36) oltre alla singola coreografia
- [ ] Vista **giuria** (default admin/editor)
- [ ] Vista **atleta**: centrata sull'atleta mappato, ruotata secondo l'orientamento (D21)
- [ ] Vista **libera**: pan/zoom/rotazione, salto da un atleta all'altro
- [ ] Layout mobile read-only (touch, schermo piccolo, orientamento)

## Fase 5 — File di progetto

- [x] Specifica `docs/file-format.md` (manifest, schema JSON, versioning, migrazioni)
- [ ] Serializzazione/deserializzazione nel frontend (round-trip testato: apri → salva = identico)
- [x] Esporta su file locale (File System Access API + fallback download)
- [x] UI di importazione: nuovo progetto (admin) o sostituzione di un progetto assegnato (admin/editor) (D22)

## Fase 6 — Rilascio

- [ ] Immagini Docker multi-stage, utente non root, healthcheck
- [ ] Procedura di release (merge, tag `vX.Y.Z`, changelog) documentata
- [ ] Backup/restore del DB documentato
- [ ] `v1.0.0`

## Idee per dopo (non in scope v1)

- Audio del brano sincronizzato al playback
- Esportazione PDF in stile `Coreo_2026.pdf` (una pagina per brano)
- Sbandieratori: movimenti/figure con le bandiere, sincronismi
- Calcolo indicativo del punteggio di Coreografia secondo il regolamento
- Modalità offline/PWA per gli atleti (esclusa per ora, D22)
