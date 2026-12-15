# Licenze — progetto

Stato: fasi 1–5 pronte sul branch `feature/licensing` (#42, PR a catena #95–#98), da unire quando
l'utente lo chiede; prima di aprire la registrazione in produzione servono i testi definitivi di
termini e privacy (`docs/legal-production.md`). Decisioni D76, D77, D87. I **pagamenti sono rimandati** (Q30 aperta): per ora i piani si
ottengono con la prova o da una licenza manuale dell'admin. Aspetti legali e fiscali da chiarire prima
di aprire la registrazione in produzione: `docs/legal-production.md`.

## Piani

| | Prova | Silver | Gold |
|---|---|---|---|
| Progetti propri | come Silver | al massimo **N** | illimitati |
| Durata | **7 giorni** | finché è attiva | finché è attiva |
| Import/export `.choreion` | no | sì | sì |

- Durata della prova e N si impostano in **Amministrazione → Configurazione** (di base 7 giorni e 1
  progetto). Prezzi e periodicità non stanno nell'app (Q31).
- **La prova** la avvia da sé un utente **registrato con email verificata**, **una sola volta per
  account**, e vale come Silver (D87, Q37).
- **Senza pagamenti**: finita la prova, Silver e Gold si ottengono solo come **licenze manuali**
  dell'admin: gratuite, scadenza facoltativa, limite di progetti personalizzabile, modificabili solo
  dall'admin (Q38). Con i pagamenti il piano si sceglierà all'attivazione e la prova varrà come Silver
  fino al primo pagamento (Q32).
- Con più licenze vale la migliore: Gold o illimitata, poi più progetti, poi la scadenza più lontana.

## Licenza scaduta, revocata o declassata

- I progetti del proprietario diventano **bloccati**: nessuna modifica, **mai cancellati**,
  **esportazione non consentita** (Q33).
- **Gli atleti non vedono i progetti bloccati** (D87); il proprietario li vede in sola lettura.
- Da Gold a Silver (o con un limite più basso) con più di N progetti: **il proprietario sceglie** quali
  restano attivi; gli altri sono bloccati (D88).
- Una nuova licenza sblocca i progetti, entro il suo limite.

## Ruoli (Q34, Q35) — fatto in #91 (D89)

- **Ruoli per progetto**: proprietario, editor, atleta, al posto dei ruoli globali EDITOR/USER.
  ADMIN resta un ruolo di piattaforma.
- **Serve una licenza solo al proprietario**: editor e atleti del progetto usano la sua.
- **Migrazione**: l'admin diventa proprietario dei progetti esistenti, con una licenza perpetua; gli
  EDITOR diventano editor dei progetti a cui erano assegnati, gli USER atleti.
- **L'admin non vede i progetti altrui** senza l'approvazione del proprietario, a cui fa una
  richiesta con un motivo; l'accesso approvato dura 7 giorni (Configurazione), si può revocare, e
  richieste, decisioni e aperture restano nello storico del proprietario.
- Il proprietario aggiunge account esistenti per email (fino agli inviti) come editor o atleti.

## Inviti (Q36) — fatto in #93 (D91)

Un link per atleta, monouso, scadenza configurabile (di base 14 giorni), revocabile e rigenerabile;
non valido se l'atleta è già collegato. Inviti come editor con un link separato, senza atleta.

## Cosa c'è già su questo branch (fase 1)

- Tabella `licenses` (Flyway **V7**): utente, piano (`TRIAL`/`SILVER`/`GOLD`), origine
  (`MANUAL`/`PAYMENT`), limite di progetti facoltativo (null = valore del piano), inizio, fine
  facoltativa, rinnovo automatico, revoca, nota, riferimento esterno al fornitore di pagamento.
- Stato calcolato al momento, mai salvato: `SCHEDULED`, `ACTIVE`, `EXPIRED`, `REVOKED`.
- Durata della prova e progetti Silver in `app_settings` (pagina Configurazione).
- `LicenseService.entitlement(utente)`: la migliore licenza attiva.
- API admin `/api/admin/licenses` e pagina **Amministrazione → Licenze** (elenco, assegnazione
  manuale, modifica, revoca). Le licenze da pagamento non si modificano a mano (`license_not_manual`).
- Dalla fase 3 (#92, D90) le licenze **valgono**: `ProjectPlans` decide chi crea, quanti progetti restano
  attivi e quali sono bloccati; il primo admin riceve una Gold perpetua all'avvio.

## Fasi

| Fase | Contenuto | Dipende da |
|---|---|---|
| 2. Proprietà e ruoli per progetto (#91, fatta) | `projects.owner_id`; ruoli per progetto; `ProjectAccess` basato su di essi; admin senza accesso ai progetti altrui salvo richiesta approvata (con registro); migrazione degli utenti esistenti (V8) | — |
| 3. Limiti (#92, fatta, D90) | creare progetti solo con licenza attiva, entro il limite; import/export non in prova; progetti bloccati (sola lettura per il proprietario, invisibili agli atleti, niente export) | fase 2 |
| 4. Inviti (#93, fatta, D91) | entità `Invitation`; link `/invito/<codice>`; accettazione con account esistente o nuovo; generazione dal dialogo Utenti e atleti | fase 2 |
| 5. Registrazione e prova (#94, fatta, D92) | registrazione pubblica con verifica dell'email, limiti contro gli abusi, età minima, termini e privacy con accettazione registrata, eliminazione dell'account; pulsante "Attiva la prova" (una per account) | fase 3, `legal-production.md` |
| 6. Pagamenti | fornitore esterno, webhook che creano/aggiornano licenze `PAYMENT`, prova con carta | Q30, `legal-production.md` |
| 7. "Piano e fatturazione" | piano attuale, scadenza, progetti usati/disponibili, cambio piano, disdetta | fase 6 |

Le fasi 2–5 bastano per prova, Silver e Gold senza pagamenti. Ogni fase aggiorna guida utente,
`docs/api.md`, `CLAUDE.md` (sezione ruoli) e `docs/OPERATIONS.md`.
