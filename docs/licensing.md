# Licenze a pagamento — progetto (bozza)

Stato: **in preparazione** sul branch `feature/licensing` (#42), da non unire finché le domande aperte
Q30–Q39 (`docs/OPEN_QUESTIONS.md`) non hanno risposta. Decisione provvisoria D76.

## Requisiti (richiesta 2026-12-13)

1. Auto-registrazione degli utenti (supera D10).
2. Inviti via link per unirsi a un progetto come utente base; il link contiene il collegamento all'atleta.
3. Prova gratuita per creare un proprio progetto: una settimana, durata configurabile. **La prova è Silver** (Q32).
4. **Silver** a pagamento: al massimo N progetti (configurabile, default 1).
5. **Gold**, costo maggiore: progetti illimitati.
6. Dati di pagamento chiesti all'attivazione della prova; rinnovo automatico se non c'è disdetta.
7. Pagina admin delle licenze: consultazione, attivazione e assegnazione manuale ad account esistenti.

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
| 2. Proprietà e ruoli per progetto | `projects.owner_id`; ruoli per progetto (proprietario, editor, atleta) al posto di EDITOR/USER globali; ADMIN di piattaforma; migrazione degli utenti esistenti; `ProjectAccess` basato sui ruoli di progetto | Q34, Q35 |
| 3. Limiti | creazione e import di progetti consentiti a chi ha una licenza attiva, entro il limite; licenza scaduta o declassata → progetti oltre il limite in sola lettura (mai cancellati), esportazione sempre consentita | Q33 |
| 4. Inviti | entità `Invitation` (progetto, atleta, ruolo, codice, scadenza, usi, revoca); link `/invito/<codice>`; accettazione con account esistente o nuovo; generazione dal dialogo Utenti e atleti | Q36 |
| 5. Registrazione | registrazione pubblica con verifica dell'email, CAPTCHA/limiti, termini e privacy, eliminazione dell'account | Q37, Q39 |
| 6. Pagamenti | fornitore esterno (proposta: Stripe Billing: Checkout per la prova con carta, Customer Portal per disdetta e fatture); webhook firmati che creano/aggiornano licenze `PAYMENT` (`external_ref` = abbonamento); nessun dato di carta sul server; segreti in `.env` | Q30, Q31, Q32, Q37 |
| 7. Pagina "Piano e fatturazione" | piano attuale, scadenza, progetti usati/disponibili, passaggio Silver ↔ Gold, disdetta | fase 6 |

Ogni fase aggiorna guida utente, `docs/api.md`, `CLAUDE.md` (sezione ruoli) e `docs/OPERATIONS.md`.
