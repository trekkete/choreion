# Licenze a pagamento — progetto (bozza)

Stato: **in preparazione** sul branch `feature/licensing` (#42), da non unire per ora. Decisioni D76
(provvisoria) e D77 (risposte a Q31–Q39). Resta aperta Q30 (fornitore di pagamento). Aspetti legali e
fiscali da chiarire prima della produzione: `docs/legal-production.md`.

## Requisiti (richiesta 2026-12-13)

1. Auto-registrazione degli utenti (supera D10).
2. Inviti via link per unirsi a un progetto come utente base; il link contiene il collegamento all'atleta.
3. Prova gratuita per creare un proprio progetto: una settimana, durata configurabile. **La prova è Silver** (Q32).
4. **Silver** a pagamento: al massimo N progetti (configurabile, default 1).
5. **Gold**, costo maggiore: progetti illimitati.
6. Dati di pagamento chiesti all'attivazione della prova; rinnovo automatico se non c'è disdetta.
7. Pagina admin delle licenze: consultazione, attivazione e assegnazione manuale ad account esistenti.

## Decisioni dalle risposte (2026-12-13, D77)

- **Piani e prezzi** definiti solo nel fornitore di pagamento; nell'app solo durata della prova e N di
  Silver (Q31).
- **Il piano si sceglie all'attivazione** (Silver o Gold); la prova è facoltativa. Durante la prova la
  licenza vale come **Silver** anche se si è scelto Gold; al primo pagamento diventa il piano scelto
  (Q32).
- **Licenza scaduta o declassata**: progetti **bloccati** (nessuna modifica) ma mai cancellati;
  **esportazione non consentita** fuori dal periodo di licenza (Q33). Da chiarire: se gli atleti
  invitati possono ancora consultare un progetto bloccato (la proposta diceva sì).
- **Ruoli per progetto** (proprietario, editor, atleta); gli editor usano la licenza del proprietario;
  ADMIN resta ruolo di piattaforma (Q34).
- **Migrazione**: l'admin diventa proprietario dei progetti esistenti, con una **licenza perpetua**;
  gli EDITOR diventano editor dei loro progetti, gli USER atleti. L'admin **non vede i progetti altrui**
  senza l'approvazione del proprietario, a cui fa una richiesta (Q35).
- **Inviti**: un link per atleta, monouso, scadenza configurabile (default 14 giorni), revocabile e
  rigenerabile; non valido se l'atleta è già collegato; inviti da editor con link separato (Q36).
- **Una prova per account e per carta**, email verificata obbligatoria; **niente import/export di
  progetti durante la prova** (Q37).
- **Licenze manuali** dell'admin gratuite, scadenza facoltativa, modificabili solo dall'admin (Q38).

## Cosa c'è già su questo branch (fase 1)

- Tabella `licenses` (Flyway V5): utente, piano (`TRIAL`/`SILVER`/`GOLD`), origine (`MANUAL`/`PAYMENT`),
  limite di progetti facoltativo (null = valore del piano), inizio, fine facoltativa, rinnovo automatico,
  revoca, nota, riferimento esterno al fornitore di pagamento.
- Stato calcolato al momento, mai salvato: `SCHEDULED`, `ACTIVE`, `EXPIRED`, `REVOKED`.
- Impostazioni `choreion.licensing.trial-days` (7) e `silver-max-projects` (1), con le variabili
  `CHOREION_TRIAL_DAYS` e `CHOREION_SILVER_MAX_PROJECTS`.
- `LicenseService.entitlement(utente)`: la migliore licenza attiva (Gold/illimitata, poi più progetti, poi
  scadenza più lontana). Servirà a far valere i limiti.
- API admin `/api/admin/licenses` (elenco, solo attive, impostazioni, licenza effettiva di un utente,
  assegnazione manuale, modifica, revoca) e pagina **Amministrazione → Licenze**. Le licenze da
  pagamento non si modificano a mano (`license_not_manual`).
- **Nulla viene ancora fatto valere**: i progetti li crea solo l'admin, come oggi.

## Fasi successive (da pianificare in issue separate)

| Fase | Contenuto | Dipende da |
|---|---|---|
| 2. Proprietà e ruoli per progetto | `projects.owner_id`; ruoli per progetto (proprietario, editor, atleta) al posto di EDITOR/USER globali; ADMIN di piattaforma con licenza perpetua, senza accesso ai progetti altrui salvo richiesta approvata dal proprietario (con registro degli accessi); migrazione degli utenti esistenti; `ProjectAccess` basato sui ruoli di progetto | Q34, Q35 |
| 3. Limiti | creazione di progetti consentita a chi ha una licenza attiva, entro il limite; import ed export solo con licenza pagata o manuale (non in prova); licenza scaduta o declassata → progetti bloccati (mai cancellati) ed esportazione non consentita | Q33, Q37 |
| 4. Inviti | entità `Invitation` (progetto, atleta, ruolo, codice, scadenza, usi, revoca); link `/invito/<codice>`; accettazione con account esistente o nuovo; generazione dal dialogo Utenti e atleti | Q36 |
| 5. Registrazione | registrazione pubblica con verifica dell'email, CAPTCHA/limiti, età minima, termini e privacy versionati con accettazione registrata, eliminazione dell'account | Q37, `legal-production.md` |
| 6. Pagamenti | fornitore esterno (Stripe Billing o merchant of record, Q30); piano scelto al checkout, prova facoltativa che vale come Silver fino al primo pagamento; webhook firmati che creano/aggiornano licenze `PAYMENT` (`external_ref` = abbonamento); nessun dato di carta sul server; segreti in `.env` | Q30, Q31, Q32, Q37, `legal-production.md` |
| 7. Pagina "Piano e fatturazione" | piano attuale, scadenza, progetti usati/disponibili, passaggio Silver ↔ Gold, disdetta | fase 6 |

Ogni fase aggiorna guida utente, `docs/api.md`, `CLAUDE.md` (sezione ruoli) e `docs/OPERATIONS.md`.
