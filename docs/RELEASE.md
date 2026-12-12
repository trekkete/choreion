# Procedura di rilascio

La versione è unica per backend e frontend e sta nel file `VERSION` (Semantic Versioning).

1. Su `develop`, con tutte le PR della release unite e la CI verde:
   - aggiorna `VERSION` (es. `1.1.0`);
   - aggiungi la sezione della versione in `CHANGELOG.md`;
   - commit: `Release vX.Y.Z`.
2. Apri una PR `develop` → `master`, attendi la CI verde e uniscila con un merge commit.
3. Crea il tag sul commit di `master` e pubblicalo:
   ```bash
   git checkout master && git pull
   git tag -a vX.Y.Z -m "Choreion vX.Y.Z"
   git push origin vX.Y.Z
   ```
4. Il workflow `release.yml`:
   - verifica che il tag coincida con `VERSION` e che il commit sia su `master`;
   - pubblica `ghcr.io/trekkete/choreion-backend` e `ghcr.io/trekkete/choreion-frontend` con i tag
     `X.Y.Z` e `latest`;
   - crea la GitHub Release con le note generate.
5. Riporta `master` in `develop` se ci sono differenze (non dovrebbero esserci).

Versioni: PATCH per correzioni, MINOR per funzionalità compatibili, MAJOR per cambi incompatibili
(per esempio del formato dei file `.choreion` senza migrazione o delle API).
