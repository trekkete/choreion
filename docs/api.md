# API REST (v1)

Base: `/api`. JSON in ingresso e in uscita. Autenticazione: `Authorization: Bearer <token>`, il token
si ottiene da `POST /api/auth/login`. Gli errori sono *problem details* (RFC 9457) con una proprietà
`code` stabile da tradurre nel frontend (es. `invalid_credentials`, `lock_required`,
`locked_by_other`, `initial_taken`, `wrong_position_count`, `overlapping_movement`).

Livelli di accesso a un progetto: **VIEW** (utente base assegnato), **EDIT** (admin, o editor
assegnato). Le modifiche al contenuto richiedono anche il **lock di modifica** (`423 Locked`
altrimenti). Un progetto non visibile risponde `404`.

## Sistema e autenticazione

| Metodo | Percorso | Accesso | Note |
|---|---|---|---|
| GET | `/system/info` | pubblico | nome, versione e `guideUrl` (sito della guida, `null` se non configurato) |
| POST | `/auth/login` | pubblico | `{email, password}` → `{token, expiresAt, user}` |
| GET | `/auth/me` | autenticato | |
| POST | `/auth/change-password` | autenticato | `{currentPassword, newPassword}` |
| POST | `/auth/logout` | autenticato | rilascia i lock dell'utente |
| POST | `/auth/onboarding-seen` | autenticato | l'introduzione del primo accesso è stata vista (o saltata): nell'utente `onboardingSeen` diventa `true` |
| POST | `/auth/password-reset/request` | pubblico | `{email}`, risponde sempre 202 |
| POST | `/auth/password-reset/confirm` | pubblico | `{token, newPassword}` |

### Registrazione (#94, D92, pubbliche)

| Metodo | Percorso | Note |
|---|---|---|
| POST | `/auth/register` | `{email, fullName, password, acceptTerms, ageConfirmed, termsVersion, next?}` → 202 sempre uguale (anche se l'email esiste); `registration_closed`, `registration_unavailable` (niente SMTP), `terms_required`, `terms_outdated`, `too_many_attempts` |
| POST | `/auth/verify-email` | `{token}` dal link dell'email; `invalid_token` |
| POST | `/auth/verify-email/resend` | `{email, next?}` → 202 sempre |
| POST | `/auth/delete-account` | autenticato: `{password}`; `wrong_password`, `user_owns_projects`, `last_admin` |

Il login di un account non confermato dà `email_not_verified` (403). `/system/info` ha
`registrationEnabled` e `termsVersion`.

## Amministrazione (solo ADMIN)

| Metodo | Percorso | Note |
|---|---|---|
| GET/POST | `/admin/users` | crea: `{email, fullName, role, password}`; `role` = `ADMIN` o `USER` (#91); le risposte hanno `editsProjects` (proprietario o editor di almeno un progetto) |
| PUT | `/admin/users/{id}` | `{email, fullName, role, enabled}` |
| PUT | `/admin/users/{id}/password` | `{password}` |
| DELETE | `/admin/users/{id}` | `user_owns_projects` se è proprietario di progetti |
| GET/PUT | `/admin/smtp` | la password non viene mai restituita (`hasPassword`) |
| POST | `/admin/smtp/test` | `{to}` invia un'email di prova |
| GET/PUT | `/admin/settings` | configurazione (#51): `{stored, defaults, effective, updatedAt}`; PUT con i valori (`null` = predefinito): `publicUrl`, `guideUrl`, `sessionMinutes` 15–43200, `lockTtlSeconds` 30–3600, `passwordResetMinutes` 10–10080, `loginFailuresPerEmail` 3–100, `loginFailuresPerClient` 5–1000, `resetRequestsPerEmail` 1–20, `audioMaxMb` 1–45, `trialDays` 1–365, `silverMaxProjects` 1–100, `adminAccessDays` 1–90, `inviteDays` 1–90, `registrationEnabled` |

### Licenze (solo ADMIN, in preparazione: #42, D76)

| Metodo | Percorso | Note |
|---|---|---|
| GET | `/admin/licenses[?activeOnly=true]` | elenco con utente, piano, stato, limite effettivo |
| GET | `/admin/licenses/settings` | `{trialDays, silverMaxProjects}` |
| GET | `/admin/licenses/entitlement/{userId}` | migliore licenza attiva `{plan, maxProjects, endsAt}` o vuoto |
| POST | `/admin/licenses` | licenza manuale `{userId, plan, startsAt?, endsAt?, maxProjects?, note?}`; prova senza fine = giorni configurati |
| PUT | `/admin/licenses/{id}` | `{plan, startsAt, endsAt?, maxProjects?, note?}`, solo licenze manuali |
| POST | `/admin/licenses/{id}/revoke` | termina subito una licenza manuale |

### Progetti degli altri (solo ADMIN, D89)

| Metodo | Percorso | Note |
|---|---|---|
| GET | `/admin/projects` | tutti i progetti senza contenuto: nome, proprietario, numero di persone, `myRole`, `myRequest` |
| POST | `/admin/projects/{id}/access-requests` | `{reason}` chiede l'accesso al proprietario (email se l'SMTP è configurato) |
| DELETE | `/admin/access-requests/{requestId}` | ritira la richiesta o chiude l'accesso |

## Inviti (#93, D91)

| Metodo | Percorso | Accesso |
|---|---|---|
| GET | `/invitations/{code}` | **pubblico**: `{state, projectName, ownerName, role, athleteName, expiresAt}`; `state` = `VALID`, `USED`, `EXPIRED`, `REVOKED`, `ATHLETE_TAKEN`, `UNAVAILABLE`; codice sconosciuto 404 |
| POST | `/invitations/{code}/accept` | autenticato: entra nel progetto (e si collega all'atleta); `invitation_<stato>`, `already_owner` |

## Progetti

Ruoli per progetto (#91): `OWNER` (proprietario), `EDITOR`, `ATHLETE`, `ADMIN` (amministratore con accesso
approvato dal proprietario, D89). VIEW = qualunque ruolo; EDIT = tutti tranne `ATHLETE`; OWNER = solo il
proprietario. Chi non ha un ruolo riceve 404. Un progetto **bloccato** dalla licenza del proprietario
(#92, campo `blocked`: `NO_LICENSE`, `PARKED`, `OVER_LIMIT`) è VIEW solo per il proprietario e per un admin
con accesso, 404 per gli altri; ogni scrittura dà `project_blocked`. Export e import da file danno
`not_in_trial` se il proprietario è in prova (`filesAllowed`).

| Metodo | Percorso | Accesso |
|---|---|---|
| GET | `/projects` | quelli in cui si ha un ruolo, con `access`, `role`, `owner`, `adminAccessUntil`, `pendingAccessRequests` |
| POST | `/projects` | chi ha una licenza attiva con posto nel piano (`license_required`, `plan_limit_reached`); chi crea è il proprietario |
| GET | `/projects/plan` | piano dell'utente: `{plan, maxProjects, endsAt, ownedProjects, activeProjects, canCreate, canImport, overLimit}` |
| POST | `/projects/plan/trial` | avvia la prova (una per account, senza licenza attiva); `trial_not_available` |
| PUT | `/projects/{id}/parked` | OWNER: `{parked}` archivia o riattiva (D88); riattivare richiede posto (`plan_limit_reached`) |
| GET | `/projects/{id}` | VIEW |
| PUT | `/projects/{id}` | EDIT + lock (nome, descrizione) |
| PUT | `/projects/{id}/settings` | EDIT + lock |
| DELETE | `/projects/{id}` | OWNER |
| GET | `/projects/{id}/document` | VIEW: tutto il contenuto in una chiamata |
| GET | `/projects/{id}/members` | EDIT: proprietario e membri con ruolo e atleta mappato |
| POST | `/projects/{id}/members` | OWNER: `{email, role}` (`EDITOR`/`ATHLETE`) di un account esistente; `user_not_found`, `already_member` |
| PUT | `/projects/{id}/members/{userId}/role` | OWNER: `{role}` |
| DELETE | `/projects/{id}/members/{userId}` | OWNER |
| PUT/DELETE | `/projects/{id}/members/{userId}/athlete` | EDIT, `{athleteId}` |
| GET | `/projects/{id}/my-athlete` | VIEW |
| GET | `/projects/{id}/lock` | VIEW: stato del lock |
| POST | `/projects/{id}/lock` | EDIT: acquisisce o rinnova (heartbeat) |
| DELETE | `/projects/{id}/lock[?force=true]` | rilascia; `force` solo proprietario o admin con accesso |
| GET | `/projects/{id}/invitations` | EDIT: link di invito con stato (`ACTIVE`, `USED`, `EXPIRED`, `REVOKED`) |
| POST | `/projects/{id}/invitations` | `{role, athleteId?}`: `ATHLETE` (EDIT, atleta non collegato; annulla il link precedente dell'atleta) o `EDITOR` (OWNER); risponde `{invitation, link}`, il link solo qui |
| DELETE | `/projects/{id}/invitations/{invitationId}` | annulla (i link da editor solo il proprietario) |
| GET | `/projects/{id}/access-requests` | OWNER: `{requests, log, approvalDays}` degli accessi dell'amministrazione |
| POST | `/projects/{id}/access-requests/{requestId}/approve` \| `/deny` | OWNER |
| DELETE | `/projects/{id}/access-requests/{requestId}` | OWNER: revoca un accesso in corso |

## Contenuto (lettura VIEW, scrittura EDIT + lock)

| Metodo | Percorso |
|---|---|
| GET/POST | `/projects/{id}/athletes` |
| PUT/DELETE | `/projects/{id}/athletes/{athleteId}` |
| GET/POST | `/projects/{id}/pieces` |
| PUT | `/projects/{id}/pieces/order` (`{ids: [...]}`) |
| PUT/DELETE | `/projects/{id}/pieces/{pieceId}` |
| GET/POST | `/projects/{id}/pieces/{pieceId}/choreographies` |
| PUT/DELETE | `/projects/{id}/choreographies/{choreographyId}` |
| GET/PUT | `/projects/{id}/choreographies/{choreographyId}/movements` (PUT: più atleti insieme) |
| PUT/DELETE | `/projects/{id}/choreographies/{choreographyId}/movements/{athleteId}` |

Un brano si crea/modifica con `{name, section, bpm, lengthSteps, tempoChanges, meritClassOverride, flagBearersInvolved}`
(`tempoChanges`: `[{beat, bpm}]` crescenti, vedi `docs/file-format.md`):
`lengthSteps` è la lunghezza in passi lenti; nelle risposte `durationSeconds` (tempo dei `2 × lengthSteps` battiti con la mappa dei tempi)
e `meritClass` sono calcolati.

Audio del brano (D73): `GET /projects/{id}/pieces/{pieceId}/audio` (VIEW, restituisce il file),
`PUT` multipart `file` (EDIT + lock; mp3, ogg, wav, flac, m4a, aac, webm, max 20 MB), `DELETE` (EDIT + lock).
Nei brani: `audio` (`{fileName, mime, sizeBytes}` o `null`) e `audioOffsetMs` (modificabile col brano).

Cambiando durata o andatura di una coreografia, gli spostamenti esistenti vengono ricampionati sul
nuovo numero di passi mantenendo i punti di partenza e di arrivo.

## File e versioni

| Metodo | Percorso | Accesso |
|---|---|---|
| GET | `/projects/{id}/export` | EDIT: scarica il `.choreion` |
| POST | `/projects/import` | admin, multipart `file`: nuovo progetto |
| POST | `/projects/{id}/import` | EDIT + lock, multipart `file`: sostituisce il contenuto |
| GET/POST | `/projects/{id}/snapshots` | EDIT: elenco / salva versione `{name}` |
| POST | `/projects/{id}/snapshots/{sid}/restore` | EDIT + lock |
| DELETE | `/projects/{id}/snapshots/{sid}` | EDIT |

## Bozze (#108, D95)

| Metodo | Percorso | Accesso |
|---|---|---|
| PUT | `/projects/{id}/pieces/{pieceId}/draft` | EDIT + lock: `{draft}`; pubblicare (`false`) registra `publishedAt` |
| PUT | `/projects/{id}/choreographies/{choreographyId}/draft` | EDIT + lock: `{draft}` |

Creazione di brani e coreografie con `draft: true` facoltativo. Nel documento: `draft` e `publishedAt` su
brani e coreografie; per chi non può modificare, i brani con bozze hanno `inProgress: true`, nessuna
coreografia e `carry` (`[{athleteId, position}]`, dove sono tutti alla fine del brano). Elenco delle
coreografie vuoto e spostamenti 404 per quei brani. File `.choreion`, versioni con nome ed export
senza bozze.

