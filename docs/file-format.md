# Formato file `.choreion`

Un progetto Choreion si può esportare in un file locale e reimportare ottenendo esattamente lo
stesso contenuto (decisioni D6 e D22). Il file è un archivio **ZIP**, come un `.docx`.

- Estensione: `.choreion`
- Media type: `application/vnd.choreion.project+zip`
- Codifica dei JSON: UTF-8

## Contenuto dell'archivio

| Voce | Obbligatoria | Contenuto |
|---|---|---|
| `manifest.json` | sì | formato e versione dello schema |
| `project.json` | sì | il documento di progetto |
| `audio/<idBrano>.<estensione>` | no | audio di un brano (D73), indicato da `pieces[].audio.path` |
| altre voci | no | ignorate in lettura: riservate a estensioni future |

### `manifest.json`

```json
{
  "format": "choreion-project",
  "schemaVersion": 3,
  "appVersion": "0.1.0",
  "exportedAt": "2026-12-12T10:00:00Z"
}
```

- `format` deve valere `choreion-project`.
- `schemaVersion` è la versione dello schema di `project.json`. Un file con una versione maggiore di
  quella supportata dall'app viene rifiutato (`unsupported_file_version`). Le versioni precedenti
  vanno migrate in lettura (`ProjectFileCodec.read`).
- `appVersion` ed `exportedAt` sono solo informativi.

### `project.json` (schema versione 3)

```jsonc
{
  "project": {
    "id": "uuid",
    "name": "Stagione 2027",
    "description": null,
    "settings": {
      "fieldWidth": 28.0,        // metri, lato giuria
      "fieldDepth": 22.0,        // metri
      "snapStep": 0.5,           // passo minimo dello snap, metri
      "gridVisible": true,       // griglia a "parcheggi"
      "gridSize": 2.5,           // lato del parcheggio, metri
      "categoryColors": { "FLAG_BEARER": "#F2C744", "WIND": "#F07F2C", "PERCUSSION": "#1FB36A" },
      // facoltativo (#101): formazioni disegnate dagli editor, posti relativi al loro centro (metri)
      "customFormations": [ { "id": "uuid", "name": "Stella", "points": [ { "x": -1.0, "y": 0.0 } ] } ]
    }
  },
  "athletes": [
    { "id": "uuid", "name": "Chiara", "initial": "C", "category": "WIND", "sortOrder": 1 }
  ],
  "pieces": [
    {
      "id": "uuid",
      "name": "Gladiatore",
      "sortOrder": 1,
      "section": "BOTH",                 // WINDS | PERCUSSION | BOTH
      "bpm": 112,                        // riferiti al passo veloce
      "lengthSteps": 20,                 // lunghezza del brano in passi lenti
      "tempoChanges": [                  // cambi di tempo (D72), per battito crescente; [] = tempo costante
        { "beat": 31, "bpm": 80 }        // dal battito 31 (passo lento 16) a 80 BPM
      ],
      "audioOffsetMs": 50,               // scostamento fine dell'audio (ms), facoltativo
      "audio": {                         // facoltativo: audio del brano nell'archivio
        "path": "audio/<idBrano>.mp3", "fileName": "Sepol.mp3", "mime": "audio/mpeg"
      },
      "meritClassOverride": null,        // null = classe calcolata dalla durata (E..A)
      "flagBearersInvolved": false,
      "choreographies": [
        {
          "id": "uuid",
          "name": "Apertura",
          "startStep": 1,                // passo lento di partenza nel brano (da 1)
          "lengthSteps": 10,             // durata in passi lenti
          "windPace": "SLOW",            // FAST | SLOW
          "percussionPace": "FAST",
          "flagBearerPace": "FAST",
          "movements": [
            {
              "athleteId": "uuid",
              "positions": [ { "x": -2.0, "y": 6.0 }, { "x": -1.0, "y": 6.0, "facing": 90.0 } ]
            }
          ]
        }
      ]
    }
  ]
}
```

## Versioni dello schema

| Versione | App | Differenze |
|---|---|---|
| 1 | 1.0.0 | i brani hanno `durationSeconds` |
| 2 | 1.1.0 | i brani hanno `lengthSteps` (passi lenti); la durata in secondi non è salvata ma calcolata (D69) |
| 3 | 1.3.0 | i brani hanno `tempoChanges` (D72), `audioOffsetMs` e `audio` (D73); i file con schema 1–2 si importano senza |

All'importazione un file versione 1 viene convertito: `lengthSteps = max(1, round(durationSeconds × bpm / 120))`.
I file esportati con uno schema non si aprono con le versioni dell'app precedenti a quello schema.

## Regole e semantica

- **Coordinate** in metri. Origine al centro del lato giuria; `x` cresce verso destra vista dalla
  giuria, `y` cresce allontanandosi dalla giuria. L'asse centrale è `x = 0`; la linea dei 6 metri è
  a `y = fieldDepth - 6`.
- **`facing`** (facoltativo): orientamento esplicito in gradi (0 = verso la giuria, senso orario
  visto dall'alto). Se assente, l'orientamento si ricava dalla direzione di marcia.
- **Tempo**: i passi delle coreografie si contano in passi lenti; il passo lento *k* cade sul passo
  veloce *2k − 1*. Una coreografia di N passi lenti dura N passi per chi marcia lento e 2N − 1 per
  chi marcia veloce.
- **Numero di posizioni** di uno spostamento = passi dell'andatura dell'atleta + 1 (la posizione
  iniziale). Lento: N + 1. Veloce: 2N.
- Un atleta non può avere spostamenti in due coreografie dello stesso brano che si sovrappongono nel
  tempo. Gli sbandieratori possono avere spostamenti solo nei brani con `flagBearersInvolved`.
- **Tempo**: `bpm` vale dal battito 0 (e per lo stacco che lo precede) fino al primo elemento di
  `tempoChanges`; ogni cambio vale da `beat` in poi. `beat` è sulla linea temporale (0 = posizione di
  partenza, passo lento k sul battito 2k − 1), anche frazionario.
- **Audio**: il file inizia con lo stacco (prima battuta 4/4); il tempo nell'audio del battito `b` è
  `secondi(b) + 3 movimenti al BPM iniziale + audioOffsetMs/1000`, dove `secondi` segue la mappa dei
  tempi. Formati: mp3, ogg, wav, flac, m4a, aac, webm (max 20 MB).
- **Durata di un brano** = tempo dei primi `2 × lengthSteps` battiti secondo la mappa dei tempi
  (`lengthSteps × 120 / bpm` a tempo costante); da essa dipende la classe di merito, se
  `meritClassOverride` è `null`.
- Iniziali: massimo 2 caratteri, uniche all'interno della categoria.
- **Esclusi** dal file: utenti, assegnazioni ai progetti, mapping utente↔atleta, versioni salvate,
  password.

## Import

- **Come nuovo progetto** (solo admin): tutti gli id vengono rigenerati.
- **Sostituzione di un progetto esistente** (admin/editor con il lock): se `project.id` coincide con
  il progetto di destinazione gli id vengono mantenuti, così i mapping degli atleti ancora presenti
  sopravvivono. Altrimenti gli id vengono rigenerati e i mapping persi.

Il file viene validato per intero prima di modificare il database: un file non valido non cambia
nulla.
