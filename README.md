# Choreion

Applicazione web per progettare e consultare le coreografie della **Grande Squadra FISB**
(Federazione Italiana dei Giuochi e Sports della Bandiera).

> In sviluppo. Stato, decisioni e roadmap in [`docs/TODO.md`](docs/TODO.md).

## Avvio rapido (Docker)

```bash
cp .env.example .env      # imposta password del DB e credenziali dell'admin iniziale
docker compose up --build -d
```

L'app è su `http://localhost:8080` (porta configurabile con `CHOREION_HTTP_PORT`). Al primo avvio
viene creato l'utente admin indicato in `.env`.

## Sviluppo

Requisiti: Java 21, Node 24, Docker.

```bash
# backend
cd backend && ./mvnw -Drevision=$(cat ../VERSION) verify

# frontend
cd frontend && npm install && npm run dev
```

Dettagli per chi sviluppa in [`CLAUDE.md`](CLAUDE.md).

## Licenza

Vedi [`LICENSE`](LICENSE).
