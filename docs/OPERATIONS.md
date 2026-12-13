# Esercizio: installazione, aggiornamento, backup

## Installazione con le immagini pubblicate

1. Copia `docker-compose.yml` e `.env.example` sul server; crea `.env` da `.env.example` e compila
   password, `CHOREION_JWT_SECRET` (`openssl rand -base64 48`), `CHOREION_ENCRYPTION_KEY`
   (`openssl rand -base64 32`), `CHOREION_PUBLIC_URL` e le credenziali dell'admin iniziale.
2. Per usare le immagini pubblicate invece di costruirle, imposta nel `.env`:
   ```
   CHOREION_IMAGE_PREFIX=ghcr.io/trekkete/choreion
   CHOREION_VERSION=1.0.0
   ```
   e avvia con `docker compose pull && docker compose up -d --no-build`.
3. Metti davanti un reverse proxy con HTTPS verso la porta `CHOREION_HTTP_PORT` (default 8080).

**Non cambiare mai `CHOREION_ENCRYPTION_KEY` dopo il primo avvio**: la password SMTP salvata non
sarebbe più leggibile (andrebbe reinserita). Cambiare `CHOREION_JWT_SECRET` disconnette tutti.

## Aggiornamento

```bash
# imposta la nuova CHOREION_VERSION nel .env, poi
docker compose pull && docker compose up -d --no-build
```
Le migrazioni del database (Flyway) partono da sole all'avvio del backend. Fai sempre un backup
prima di aggiornare.

## Backup

```bash
docker compose exec -T db pg_dump -U choreion -d choreion -Fc > choreion-$(date +%F).dump
```
Conserva i backup fuori dal server. In alternativa o in aggiunta, gli editor possono esportare i
singoli progetti in file `.choreion` (senza utenti e mapping).

## Ripristino

```bash
docker compose stop backend
docker compose exec -T db pg_restore -U choreion -d choreion --clean --if-exists < choreion-AAAA-MM-GG.dump
docker compose start backend
```

## App installabile (PWA)

Il frontend pubblica `manifest.webmanifest` e un service worker (`sw.js`): da telefono o computer l'app
si installa come un'app. Serve **HTTPS** (in locale basta `localhost`). nginx serve `sw.js`,
`manifest.webmanifest` e `index.html` senza cache (`Cache-Control: no-cache`), così un nuovo rilascio
arriva agli utenti alla riapertura; il service worker non mette mai in cache `/api`.

## Configurazione dall'app

Nel `.env` restano solo database, segreti (`CHOREION_JWT_SECRET`, `CHOREION_ENCRYPTION_KEY`),
amministratore iniziale e porta. Il resto si imposta da **Amministrazione → Configurazione** ed è
valido subito, senza riavviare: indirizzo pubblico dell'app (link nelle email), indirizzo della
guida, durata della sessione, scadenza del blocco di modifica, validità del link di recupero
password, limiti contro i tentativi di accesso, dimensione massima dell'audio (fino a 45 MB: il
server accetta caricamenti fino a 50 MB). L'SMTP si configura da **Email (SMTP)**.
Le variabili `CHOREION_PUBLIC_URL`, `CHOREION_GUIDE_URL`, `CHOREION_JWT_TTL` e `CHOREION_LOCK_TTL`,
se presenti, valgono solo come valori predefiniti finché l'amministratore non li cambia.

## Guida utente

La guida è un sito statico a parte, nel repository privato `trekkete/choreion-docs` (rotte con `#`,
es. `https://docs.choreion.com/#/it/playback`, quindi nessuna regola di riscrittura). Ogni versione
della guida coincide con quella dell'app e il suo workflow `publish.yml` produce il sito, con gli
screenshot generati dall'app, come zip allegato alla release (o su GitHub Pages).

Per collegarla all'app imposta l'indirizzo in **Amministrazione → Configurazione** (es.
`https://docs.choreion.com`): il menu Guida, il link nella pagina di accesso e i "?" aprono il sito
nella lingua dell'app. Senza indirizzo i link non compaiono. Un esempio con nginx per il sito:

```nginx
server {
    listen 80;
    server_name docs.choreion.com;
    root /srv/choreion-docs;   # contenuto dello zip della release della guida
    index index.html;
}
```

