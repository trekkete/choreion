# Logo di Choreion

Logo scelto il 2026-12-14 (#82, D85; sostituisce il logo «io» della D82): la **C** di "Choreion" è
una chiarina piegata (bocchino in basso, pistone sul fianco, campana in alto) con le bacchette da
rullante incrociate dietro, che escono sopra e sotto la scritta. La C prende il posto esatto della C
di Poppins SemiBold; il resto è Poppins. Colore blu scuro `#1F2A44`, bianco sul blu dell'app.

Dove si usa:
- **pagina di accesso**: logo completo (`brand/logo.svg`);
- **barra in alto e menu**: la scritta "Choreion" con una C normale (`brand/wordmark-white.svg`,
  `brand/wordmark.svg`): a quelle dimensioni gli strumenti rimpicciolirebbero la scritta;
- **favicon e icone dell'app installabile**: la sola C, centrata (`favicon.svg`, `brand/mark*.svg`,
  `icons/*.png`).

`build_logo.py` genera i file in `frontend/public/` con le lettere convertite in tracciati:

| File | Uso |
|---|---|
| `brand/logo.svg`, `brand/logo-white.svg` | logo completo D2 (su chiaro, su scuro) |
| `brand/wordmark.svg`, `brand/wordmark-white.svg` | "Choreion" con C normale |
| `brand/mark.svg`, `favicon.svg` | la C su quadrato arrotondato |
| `brand/mark-maskable.svg` | a tutto campo, con margine per la zona sicura (Android) |
| `brand/mark-square.svg` | a tutto campo (iOS arrotonda da sé) |
| `icons/*.png` | icone della PWA |

```bash
python3 -m venv .venv && .venv/bin/pip install fonttools pillow
curl -sLo Poppins-SemiBold.ttf https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-SemiBold.ttf
.venv/bin/python build_logo.py Poppins-SemiBold.ttf ../../frontend/public
cd ../../frontend/public
rsvg-convert -w 192 -h 192 brand/mark.svg -o icons/icon-192.png
rsvg-convert -w 512 -h 512 brand/mark.svg -o icons/icon-512.png
rsvg-convert -w 512 -h 512 brand/mark-maskable.svg -o icons/maskable-512.png
rsvg-convert -w 180 -h 180 brand/mark-square.svg -o icons/apple-touch-icon.png
rsvg-convert -w 32 -h 32 favicon.svg -o icons/favicon-32.png
```

Poppins è sotto SIL Open Font License: il logo può contenerne i tracciati. Le immagini di riferimento
(foto d'archivio) non vanno nel repository.
