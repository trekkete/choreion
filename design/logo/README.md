# Logo di Choreion

Logo approvato il 2026-12-13 (#59): "Choreion" in Poppins SemiBold, con la sillaba **«io»** disegnata
come strumenti dei Musici. La **i** è una chiarina a pistone singolo, con la campana che fa da puntino.
La **o** è un tamburo visto dall'alto: cerchio sottile, tiranti a cupola con foro e bacchette incrociate
dietro. Colore principale blu scuro `#1F2A44`, bianco sul blu dell'app `#1F4E9A`.

`build_logo.py` genera i file in `frontend/public/` con le lettere convertite in tracciati, quindi
nessun file dipende dal carattere:

| File | Uso |
|---|---|
| `brand/logo.svg` | logo su fondo chiaro (pagina di accesso, menu) |
| `brand/logo-white.svg` | logo su fondo blu (barra dell'app) |
| `brand/logo-blue.svg` | variante con «io» nel blu dell'app |
| `brand/mark.svg`, `favicon.svg` | marchio «io» su quadrato arrotondato |
| `brand/mark-maskable.svg` | marchio a tutto campo, disegno nella zona sicura (icona Android) |
| `brand/mark-square.svg` | marchio a tutto campo (iOS arrotonda da sé) |
| `icons/*.png` | icone della PWA (#60) |

```bash
python3 -m venv .venv && .venv/bin/pip install fonttools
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
usate per il disegno (foto d'archivio) non vanno nel repository.
