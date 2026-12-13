# Brani, tempo e audio

Un **brano** è un pezzo musicale dell'esercizio. Lo crei con **Nuovo brano** nella colonna di
sinistra e lo modifichi con la matita accanto al nome.

## Dati del brano

- **Nome** e **sezione** che suona: fiati, percussioni, oppure fiati e percussioni.
- **BPM**: i battiti al minuto del **passo veloce** (un passo lento vale due battiti).
- **Durata in passi lenti**: da questa e dai BPM l'app calcola la **durata in secondi** e la
  **classe di merito** (E, D, C, B, A). Puoi anche scegliere la classe a mano.
- **Gli sbandieratori concorrono alla coreografia**: se è spento, gli sbandieratori non compaiono in
  questo brano.

## Cambi di tempo

Se il brano accelera o rallenta, aggiungi un **cambio di tempo**: _dal passo lento X, Y BPM_.
Durata, classe, riproduzione, contatore, audio ed esportazione seguono tutti i cambi.

## Importare da MuseScore (MIDI)

Con **Importa da MIDI (MuseScore)** carichi il file `.mid` esportato da MuseScore: l'app ricava
BPM, numero di passi lenti e cambi di tempo. La **prima battuta** è considerata lo **stacco** e resta
fuori dal conteggio; il passo lento 1 è il primo dopo lo stacco. Il brano deve essere in 4/4: se non
lo è, compare un avviso. Controlla i valori e poi salva.

## Audio

Dopo aver salvato il brano puoi **caricare l'audio** esportato da MuseScore: mp3, ogg, wav, flac,
m4a, aac o webm, fino a 20 MB. In riproduzione l'audio resta sincronizzato con i passi, anche ai
cambi di tempo.

Se l'audio arriva un po' in anticipo o in ritardo rispetto ai passi, correggilo con lo
**scostamento audio** in millisecondi: valori negativi se è in anticipo, positivi se è in ritardo.
Gli MP3 hanno di solito un ritardo di circa 50 ms.

## Linea temporale

Sopra il campo, la **linea temporale del brano** mostra le coreografie (blocchi numerati) e le pause
tra una e l'altra. Un clic su un blocco seleziona la coreografia.
