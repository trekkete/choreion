# Questioni aperte

Rispondi direttamente sotto ogni domanda (riga `Risposta:`). Dove c'è una **proposta** è ciò che
farò se non indichi diversamente. Le domande Q1–Q8 bloccano l'impostazione del modello dati.

## Dominio

### Q1 — Colori delle categorie
In `Coreo_2026.pdf` ci sono tre colori: **giallo**, **verde**, **arancione**. Dalle figure deduco che il
giallo siano gli **sbandieratori** (sono al centro, contenuti dai musici). Verde e arancione: quale è
fiati/chiarine e quale tamburi/percussioni?
**Proposta**: giallo = sbandieratori, verde = fiati, arancione = tamburi.
Risposta: giallo sbandieratori, verde tambuti e arancione fiati, ma rendilo configurare per editor e admin dalle impostazioni del progetto

### Q2 — Campo di gara
Quali sono le dimensioni del campo (larghezza × profondità in metri) e cosa rappresenta un quadrato
della griglia in `Coreo_2026.pdf`? Cosa indicano le **linee rosse orizzontali** nell'esempio (zona
pre-gara? altro)? Esistono altre zone da disegnare (es. "spazio musico", posizione della giuria)?
Nell'esempio compare "scendere di mezzo **parcheggio**": cos'è un parcheggio in metri?
**Proposta**: dimensioni e griglia configurabili per progetto, con un default da te indicato.
Risposta:la linea rossa orizzontale era la linea pre-gara (cosidetta dei 6 metri), ogni quadrato è un parcheggio che corrisponde circa a 2,5 metri. 
mentre la linea dei sei metri e la linea verticale del centro sono sempre presenti ovunque venga eseguita la coreografia per regolamento, i "parcheggi" potrebbero anche non esistere, ma lascerei la possibilità
di disegnare i punti degli spostamenti con scatti fissi minimi, per facilitare la costruzione di coreografie simmetriche

### Q3 — Coreografia = uno spostamento?
Nel PDF d'esempio ogni pagina è un brano con 2–3 figure e conteggi tipo `(10 - 4 - 20)`,
`(20 - 4 di pausa - 12)`, `(11 - 3 di artistico)`. Nel nuovo modello una **coreografia** ha nome,
progressivo e numero di passi. Confermi che una coreografia rappresenta **uno spostamento** da una
figurazione alla successiva (quindi `(10 - 4 - 20)` = tre coreografie da 10, 4 e 20 passi)?
Come vanno rappresentati pause e "artistico" (fermi/movimenti sul posto)? Una coreografia di tipo
"pausa", oppure passi in cui nessuno si muove?
**Proposta**: coreografia = uno spostamento di N passi; una pausa è una coreografia senza spostamenti
(o con un flag "pausa"), così il playback dell'intero brano rispetta i tempi.
Risposta: 10-4-20 vuol dire coreo 1 da 10 passi, 4 passi fermi (da regolamento) e coreo 2 da 20 passi.
si, fai in modo che le pause rispettino i tempi in modo da poter visualizzare il playback in modo completo.

### Q4 — Tempo dei passi e BPM
Un passo corrisponde a un battito (BPM del brano)? Il regolamento distingue **passo veloce** e
**passo lento** (8 veloci = 4 lenti): serve un tipo di passo per coreografia (lento = 2 battiti)?
**Proposta**: durata passo = 60/BPM; campo "tipo passo" per coreografia (veloce = 1 battito,
lento = 2 battiti).
Risposta: i tamburi si muovono sempre a passo veloce. le chiarine si muovono quasi sempre a passo lento se suonano, a passo veloce se è un brano eseguito
solo dai tamburi. darei in qualche modo la possibilità all'editor di definire questa cosa

### Q5 — Continuità e posizione iniziale
La posizione di partenza di ogni atleta in una coreografia è la posizione finale della coreografia
precedente (anche tra un brano e il successivo)? Come si definisce la posizione iniziale della
primissima coreografia (es. uno "schieramento iniziale" del progetto)? Un atleta può entrare/uscire
dal campo a metà?
**Proposta**: continuità automatica attraverso coreografie e brani; schieramento iniziale modificabile
nella prima coreografia del primo brano.
Risposta: si confermo

### Q6 — Iniziali
Nell'esempio ci sono più atleti con la stessa iniziale (molte `K`, `F`, `G`, `M`) e iniziali di 2
lettere (`An`). L'iniziale deve essere unica nel progetto? Max 2 caratteri?
**Proposta**: non unica (si distinguono per colore/selezione), max 3 caratteri, nome completo nel
tooltip.
Risposta: unica all'interno della sezione (fiati/percussioni/sba), per il resto di distingue dal colore, al massimo 2 caratteri

### Q7 — Brano: categoria e sezione
Per "categoria" del brano intendi la **classe di merito** del regolamento (E, D, C, B, A — la AA è
abrogata nella Rev. 34/2026), che dipende dalla durata? Va calcolata automaticamente dalla durata o
inserita a mano? Serve anche il **numero di voci** (1–3)? Se il brano è "fiati e percussioni" la
durata può differire tra le due sezioni?
**Proposta**: classe calcolata dalla durata (sovrascrivibile), sezione = fiati/percussioni/entrambi,
durata unica.
Risposta: ok

### Q8 — Sbandieratori
Anche gli sbandieratori hanno spostamenti disegnati passo per passo come i musici, con gli stessi
conteggi? (Nell'esempio sono posizionati nelle figure.)
**Proposta**: sì, stesso modello per tutte e tre le categorie.
Risposta: gli sbandieratori concorrono alla coreografia solo in alcuni brani, nella maggior parte sono ignorati (non concorrono al giudizio), solo le figurazioni d'insieme li prevedono

### Q9 — Orientamento nella vista atleta
"Orientato come se si muovesse nella vita reale": la direzione è quella di marcia. Quando l'atleta è
fermo (o cammina all'indietro/di lato, o ruota sul posto come nell'eccezione dei 90°), dove guarda?
**Proposta**: orientamento = direzione di marcia; da fermo mantiene l'ultimo orientamento; opzione per
fissare a mano l'orientamento di un passo (es. "fronte giuria", "rotazione 90°").
Risposta: ok, capita che si scenda all'indietro senza girarsi, o che ci si giri di 90° all'ultimo passo

## File di progetto e cloud

### Q10 — Locale vs cloud
- Chi può aprire/salvare file locali: solo admin/editor, o anche gli utenti base (in sola lettura)?
- Un progetto aperto da file è modificabile **senza essere loggati/senza backend** (app usata offline)?
- Caricare un file in cloud: crea sempre un **nuovo** progetto, oppure può sovrascrivere uno esistente
  (stesso ID)? Chi può farlo (gli editor non possono creare progetti)?
- Il file deve contenere utenti/assegnazioni/mapping, o solo il contenuto (atleti, brani, coreografie,
  spostamenti, impostazioni)?
**Proposta**: file = solo contenuto + impostazioni (niente utenti, mai password); salva/apri locale per
admin/editor; editor locale utilizzabile anche senza backend; import in cloud come nuovo progetto
(admin) o sostituzione di un progetto assegnato (admin/editor, con conferma).
Risposta: app non utilizzabile offline, almeno in questa fase. ok non salvare il mapping, tendenzialmente comunque i file sono salvati in cloud quindi i mapping sono salvati li; se un admin decide di esportare il progetto, perde il mapping perche gli utenti potrebbero non esistere quando/dove lo reimporta, quindi ci sta.

### Q11 — Salvataggio in cloud
Salvataggio automatico (debounced dopo ogni modifica) o esplicito con pulsante "Salva"? Serve uno
storico delle versioni / ripristino?
**Proposta**: automatico con indicatore di stato; storico versioni rimandato a dopo la v1.
Risposta: salvataggio automatico, con versioning però esplicito (quindi l'admin/editor può salvare esplicitamente una certa versione per fare un ripristino in futuro)

### Q12 — Modifiche concorrenti
Più editor possono lavorare contemporaneamente sullo stesso progetto?
**Proposta**: sì ma senza collaborazione in tempo reale: concorrenza ottimistica per coreografia, con
avviso di conflitto e ricarica.
Risposta: no, il primo che accede acquisisce "lock" di modifica, tutti gli altri in read only

## UX

### Q13 — Strumenti di disegno aggiuntivi
In `TODO.md` (Fase 3) c'è una lista di strumenti proposti (linea retta, specchiatura sull'asse,
gruppi, rotazione su perno, forme predefinite, avvisi di regolamento, ...). Quali vuoi in v1, quali
dopo, quali scartare?
Risposta: tutti

### Q14 — Lingua
Solo italiano, o italiano + inglese come nel prototipo?
**Proposta**: italiano, con i18n predisposta.
Risposta: ok

### Q15 — Account
Gli utenti accedono con username o email? Serve il recupero password via email (richiede SMTP), o la
reimpostazione la fa l'admin?
**Proposta**: username + password, reset fatto dall'admin, cambio password dal profilo.
Risposta: email + password con configurazione smtp fatta da admin da interfaccia

## Infrastruttura e processo

### Q16 — Branch principale
Il repo oggi ha `master`; nelle linee guida scrivi `main`. Rinomino `master` in `main` (anche sul
remote)?
Risposta: va bene master

### Q17 — CI e registry
Il repo è su GitHub? Vuoi GitHub Actions per build/test e pubblicazione delle immagini Docker (es. su
GHCR) al push di un tag `vX.Y.Z`?
Risposta: si

### Q18 — Deploy
Dove girerà l'app (server/VPS proprio, dietro un reverse proxy con HTTPS già esistente)? Serve un
dominio/HTTPS gestito dal compose (es. Caddy/Traefik) o basta esporre la porta di nginx?
**Proposta**: il compose espone solo nginx su una porta; HTTPS a carico del proxy esterno.
Risposta: ok

### Q19 — Vecchio codice
Posso eliminare del tutto `choreion-backend/` e `choreion-frontend/` (restano nella storia git), e
non migrare i dati del vecchio database?
**Proposta**: sì.
Risposta: si

---

## Domande di approfondimento (dopo le risposte del 2026-12-12)

Le risposte sopra sono state registrate come decisioni D13–D24 in `TODO.md`.

### Q20 — Passo veloce/lento nella stessa coreografia
In `(10 - 4 - 20)` i numeri sono passi. Se nella stessa coreografia le chiarine vanno a passo lento e i
tamburi a passo veloce, il "10" a cosa si riferisce?
- (a) alla durata in **marcature veloci** (battiti): tamburi 10 passi, chiarine 5 passi;
- (b) ai **passi di ciascun atleta**: tutti fanno 10 passi, quindi le chiarine impiegano il doppio
  del tempo dei tamburi (le durate non coincidono).
**Proposta**: (a). La coreografia ha una durata in battiti; ogni sezione ha un'andatura (veloce = 1
battito per passo, lento = 2). L'andatura di default dipende dal brano: chiarine lente se suonano,
veloci nei brani di sole percussioni; tamburi sempre veloci; l'editor può cambiarla per coreografia.
Risposta: 10 passi lenti, cioè 19 veloci (risposta in chat, 2026-12-12).

### Q21 — Pause tra coreografie
"4 passi fermi" tra due coreografie: li modello come **pausa dopo la coreografia** (campo "passi di
blocco" della coreografia, default 8 veloci / 4 lenti come da regolamento), così il playback del brano
rispetta i tempi senza dover creare coreografie vuote. Va bene, o preferisci le pause come elementi
separati nella lista?
Risposta: non legare la pausa alla coreografia precedente (un brano può partire da fermo): o coreografia ferma ad hoc, oppure ogni coreografia indica il passo (lento) di partenza nel brano. Scelta la seconda (D36).

### Q22 — Sbandieratori nei brani in cui non concorrono
Quando in un brano gli sbandieratori non concorrono alla coreografia, come li mostro?
**Proposta**: flag per brano "sbandieratori in coreografia". Se è spento restano visibili ma
attenuati e fermi nell'ultima posizione nota, e non si disegnano spostamenti per loro.
Risposta: non li mostri.

### Q23 — Dimensioni del campo e scatto minimo
Non c'è ancora la dimensione del campo. Che default uso per larghezza e profondità in metri (poi
configurabili per progetto)? A quale distanza dalla giuria sta la linea dei 6 metri (6 m dal bordo
lato giuria)? Che **scatto minimo** di default per lo snap dei punti (es. 0,5 m, oppure 1/4 di
parcheggio ≈ 0,625 m)?
Risposta: campo da regolamento 28 m × 22 m; scatto minimo 50 cm; la linea dei 6 m è a 6 m dal fondo piazza (lato opposto alla giuria).

### Q24 — Lock di modifica
Il lock si rilascia uscendo dal progetto o dopo un periodo di inattività. **Proposta**: scade dopo
2 minuti senza heartbeat (es. browser chiuso); un admin può forzare il rilascio. Va bene?
Risposta: il lock si rilascia quando l'editor esce dalla modalità editor (passa al playback) o quando chiude la sessione.

### Q25 — Allineamento passi lenti/veloci (conferma)
Da "10 lenti = 19 veloci" deduco che il primo passo lento coincide con il primo passo veloce, e che il
passo lento *k* cade sul passo veloce *2k − 1*. Esempio con 3 lenti:

```
veloci:  1  2  3  4  5
lenti:   1     2     3
```

Quindi una coreografia di N passi lenti dura 2N − 1 passi veloci, e chi marcia veloce fa 2N − 1 passi.
È corretto?
Risposta: sì.

### Q26 — Unità dei BPM
I BPM del brano si riferiscono al passo veloce (1 battito = 1 passo veloce, quindi un passo lento = 2
battiti)?
**Proposta**: sì.
Risposta: sì.

---

## Audio del brano (2026-12-13)

### Q27 — Conteggio dei passi e stacco
Lo stacco occupa la prima battuta (i primi 2 passi lenti) e la musica parte al 3° passo lento. Nella
numerazione delle coreografie, il "passo 1" è il primo passo dello stacco (quindi le coreografie
partono di solito dal passo 3) oppure il primo passo dopo lo stacco (e lo stacco va considerato
"fuori" dalla linea temporale)?
Risposta: il passo 1 è il primo passo dopo lo stacco (lo stacco è fuori dalla linea temporale).

### Q28 — Cambi di tempo
I brani possono avere variazioni di velocità (accelerando/rallentando, cambi di BPM), che il
regolamento riconosce come difficoltà aggiuntiva? Se sì, la mappa dei tempi del MIDI diventa
necessaria e la durata in secondi non sarà più semplicemente passi × 120 / BPM.
Risposta: sì, possono esserci cambi di tempo, se gestibili.

### Q29 — Metro
I brani sono sempre in 4/4 (un passo lento = 2 movimenti, una battuta = 2 passi lenti)? Ci sono
brani in 2/4, 3/4 o 6/8?
Risposta: sempre 4/4.

---

## Licenze a pagamento (2026-12-13, #42)

### Q30 — Fornitore di pagamento
Quale fornitore usare per carte, abbonamenti, trial e rinnovi (Stripe, PayPal, Paddle, Lemon Squeezy…)?
Con un "merchant of record" (Paddle, Lemon Squeezy) IVA e fatture sono a carico del fornitore. Con
Stripe sono a carico tuo, ma con commissioni più basse.
**Proposta**: Stripe Billing (Checkout + Customer Portal per carte, disdette e fatture), salvo
preferenze fiscali diverse.

### Q31 — Prezzi e periodicità
Prezzi di Silver e Gold? Abbonamento mensile, annuale o entrambi? Prezzi configurabili da
interfaccia o solo dal fornitore di pagamento?
**Proposta**: piani e prezzi definiti nel fornitore; nell'app solo durata della trial e N di Silver.
Risposta: si nel fornitore

### Q32 — Piano dopo la trial
Alla fine della trial, se non c'è disdetta, si passa automaticamente a Silver o a Gold? La trial
è "pro" = Gold (progetti illimitati) oppure dà un solo progetto?
**Proposta**: la trial vale come Gold; alla scadenza scatta il piano scelto all'attivazione (Silver
di default).
Risposta (parziale): la licenza di prova è **Silver**. Da chiarire se alla scadenza si può scegliere Gold.
Il tipo di licenza si sceglie prima, non è obbligatorio passare per la free trial. se anche si sceglie la gold, fino alla free trial la licenza è silver e poi passa a gold nel momento in cui si arriva al primo pagamento

### Q33 — Licenza scaduta o declassata
Cosa succede ai progetti quando la licenza scade, viene disdetta, o si passa da Gold a Silver con
più progetti di N?
**Proposta**: nessuna cancellazione; i progetti oltre il limite (o tutti, se la licenza è scaduta)
diventano in sola lettura per il proprietario, mentre gli atleti invitati continuano a consultarli.
Esportazione `.choreion` sempre consentita.
Risposta: progetti bloccati, mai cancellati, esportazione non consentita (D77); **gli atleti non vedono i
progetti bloccati** (2026-12-15, D87).
Risposta: progetti bloccati, esportazione non consentita fuori dal periodo di licenza, ma nessuna cancellazione

### Q34 — Ruoli nei progetti
Con l'auto-registrazione, i ruoli globali EDITOR/USER vanno sostituiti da ruoli per progetto
(proprietario, editor, atleta)? Il proprietario può nominare altri editor del proprio progetto, e
questi devono avere una licenza?
**Proposta**: ruoli per progetto; il proprietario (con licenza) invita editor e atleti; gli editor
non hanno bisogno di licenza (conta quella del proprietario); ADMIN resta un ruolo di piattaforma.
Risposta: si

### Q35 — Utenti e progetti esistenti
Come si migrano gli utenti attuali? I progetti creati dall'admin a chi appartengono, e con quale
licenza?
**Proposta**: l'admin diventa proprietario dei progetti esistenti con una licenza Gold manuale
illimitata; gli EDITOR esistenti diventano editor dei progetti a cui erano assegnati, gli USER atleti.
Risposta: si. L'admin ha una licenza perpetua ma non può visualizzare i progetti di cui non è proprietario senza approvazione del proprietario del progetto, a cui deve fare richiesta

### Q36 — Link di invito
Il link vale per un solo uso o per più persone? Scade? Cosa succede se l'atleta è già collegato a un
altro utente? Si può invitare anche come editor?
**Proposta**: un link per atleta, monouso, con scadenza configurabile (default 14 giorni),
revocabile e rigenerabile; se l'atleta è già collegato il link non è valido; invito come editor con
un link separato senza atleta.
Risposta: si

### Q37 — Una trial per persona
Come evitare trial ripetute con email diverse?
**Proposta**: una trial per account e per carta (il fornitore espone l'impronta della carta);
email verificata obbligatoria.
Risposta (2026-12-15, D87): la prova la avvia da sé un utente **registrato con verifica dell'email**; una
prova per account (il controllo sulla carta arriverà con i pagamenti).
Risposta: si. L'import/export di progetti non è consentito in free trial.

### Q38 — Licenze manuali dell'admin
Le licenze assegnate a mano dall'admin hanno una scadenza? Sono gratuite (es. per società
sportive) e non passano dal fornitore di pagamento?
**Proposta**: sì, licenze manuali gratuite con scadenza facoltativa, distinte da quelle pagate e
modificabili solo dall'admin.
Risposta: si

### Q39 — Aspetti legali
Chi è il titolare del trattamento e il venditore (persona fisica, associazione, società)? Servono
termini d'uso, informativa privacy e cookie prima di aprire la registrazione. Le società FISB
pagherebbero con fattura elettronica?
**Proposta**: da chiarire prima di andare in produzione; la parte tecnica può procedere in parallelo.
Risposta: creami un file apposito in cui mi elenchi tutto quello che c'è da considerare su questi aspetti per andare in produzione, i vincoli legali e gli aspetti normativi, soprattutto con la questione dei pagamenti
→ `docs/legal-production.md`.
