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

## Guida utente come sito separato

La guida è già dentro l'app, all'indirizzo `/guida` (pubblica, senza accesso). La stessa guida si può
pubblicare anche come sito statico a parte, per esempio su `docs.choreion.com`:

```bash
cd frontend
npm ci
VITE_APP_URL=https://choreion.example.com npm run build:guide   # VITE_APP_URL facoltativo: link "Vai all'app"
# pubblica il contenuto di dist-guide/ su qualsiasi hosting statico
```

Il sito usa rotte con `#` (es. `https://docs.choreion.com/#/guida/playback`), quindi non serve alcuna
regola di riscrittura. Un esempio con nginx:

```nginx
server {
    listen 80;
    server_name docs.choreion.com;
    root /srv/choreion-docs;   # contenuto di dist-guide/
    index index.html;
}
```

