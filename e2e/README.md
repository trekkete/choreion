# Prove end-to-end e screenshot della guida

Playwright contro uno stack `docker compose` usa e getta (progetto `choreion-e2e`, porta 18190),
costruito da questa copia del repository. Dettagli e decisioni: `CLAUDE.md` (sezione Comandi), D79.

```bash
npm ci
npx playwright install chromium      # oppure: export CHROMIUM_PATH=/usr/bin/chromium
./stack.sh up
npm test                             # desktop e mobile
npm run screenshots                  # screenshots-out/<it|en>/<desktop|mobile>/<nome>.png
./stack.sh down
```

- `fixtures/show.json`: spettacolo **inventato** (atleti, brani, figure), generato da
  `fixtures/generate.py` (`python3 -m pip install numpy`); ricaricato a ogni esecuzione da
  `support/seed.ts`, che crea anche gli utenti di prova (`support/env.ts`).
- `screenshots/guide.spec.ts`: gli screenshot citati dalla guida (repository choreion-docs come
  `![...](screenshots/<device>/<nome>.png)`). Non si salvano in nessun repository.
