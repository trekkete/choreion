# Aspetti legali e normativi per andare in produzione

Risposta a Q39 (2026-12-13). Lista di controllo di ciò che va considerato prima di aprire la
registrazione pubblica e i pagamenti (licenze, #42). Si riferisce a un servizio venduto dall'Italia
a utenti in Italia e nell'Unione Europea.

> **Questo documento non è una consulenza legale o fiscale.** Serve a preparare le domande e i
> documenti da far verificare a un **commercialista** (fisco, fatture, IVA) e a un **avvocato** o
> consulente privacy (contratti, GDPR). Le norme citate vanno controllate nella versione vigente.

Legenda: **[blocca]** = necessario prima di aprire registrazione o pagamenti; **[app]** = richiede
lavoro nell'applicazione; **[decidi]** = scelta tua.

## 1. Chi vende: forma giuridica e fisco

- **[decidi] [blocca] Soggetto venditore.** Un'attività di vendita abituale di abbonamenti richiede
  normalmente la **partita IVA**: ditta individuale (eventualmente in regime forfettario, con i suoi
  limiti di ricavi), società (SRL/SRLS) o un'associazione con attività commerciale. La forma
  determina responsabilità patrimoniale, contributi INPS, costi fissi e chi è il titolare del
  trattamento dei dati. Le vendite occasionali senza partita IVA non si adattano a un abbonamento
  con rinnovo automatico.
- **[blocca] Codice ATECO** adeguato (software/servizi SaaS) e, se ditta, iscrizione alla Camera di
  Commercio e posizione INPS.
- **Dichiarazione dei redditi** dei ricavi, conservazione delle fatture e delle scritture
  (10 anni).

## 2. IVA e fatture

- **IVA sui servizi digitali B2C nell'UE.** Ai consumatori di altri Paesi UE si applica l'IVA del
  Paese del cliente. Superata la soglia UE (10.000 € l'anno di vendite B2C transfrontaliere), serve
  il regime **OSS** (One Stop Shop) per dichiararla e versarla dall'Italia. Il fornitore di pagamento
  deve raccogliere le prove della residenza del cliente (indirizzo di fatturazione, Paese della carta).
- **B2B nell'UE** (società, associazioni con partita IVA): inversione contabile (reverse charge),
  verificando la partita IVA su VIES.
- **[blocca] Fattura elettronica in Italia.** Per i clienti italiani la fattura va emessa in formato
  elettronico tramite il **Sistema di Interscambio (SdI)**, sia B2B sia B2C (salvo esoneri da
  verificare col commercialista). Le ricevute o fatture di Stripe **non** sono fatture elettroniche
  valide: servono un collegamento a un servizio di fatturazione (Fatture in Cloud, Aruba, ecc.) o
  la scelta di un merchant of record (vedi sotto).
- **Società sportive e ASD come clienti.** Possono avere solo codice fiscale, partita IVA, codice
  destinatario o PEC: il checkout deve raccogliere questi dati per la fattura. Valuta se offrire
  pagamento con bonifico e fattura per le società (licenza manuale dell'admin, Q38).
- **[decidi] Fornitore di pagamento (Q30, ancora aperta).**
  - *Stripe Billing*: commissioni più basse; IVA, OSS e fatture elettroniche sono a tuo carico.
  - *Merchant of record* (Paddle, Lemon Squeezy, ecc.): il fornitore vende al cliente al posto tuo,
    gestisce IVA mondiale, fatture e rimborsi; tu fatturi solo al fornitore (una fattura periodica).
    Commissioni più alte, ma molta meno burocrazia, soprattutto con pochi clienti.
- **Prezzi ai consumatori** sempre mostrati **IVA inclusa**; indicazione chiara del prezzo dopo la
  prova e della periodicità.

## 3. Contratto a distanza e tutela del consumatore (Codice del Consumo, D.Lgs. 206/2005)

- **[blocca] [app] Condizioni generali di vendita / termini d'uso**: chi vende (dati completi,
  partita IVA, PEC), cosa si compra (Silver/Gold, limiti), prezzo, durata, rinnovo, disdetta,
  recesso, limitazioni di responsabilità, legge applicabile e foro (per i consumatori è quello del
  consumatore), risoluzione online delle controversie.
- **[app] Informazioni precontrattuali** prima del pagamento, su un supporto durevole (email di
  conferma con i termini in allegato o con link a una versione datata).
- **[app] Pulsante d'ordine** con dicitura esplicita tipo "Ordine con obbligo di pagamento" o
  "Attiva prova e abbonamento" (art. 51 Codice del Consumo): l'utente deve capire che si impegna a
  pagare, anche se il primo addebito è dopo la prova.
- **[blocca] [app] Diritto di recesso di 14 giorni** per i consumatori. Per i servizi digitali
  si può perdere il diritto solo se il servizio inizia con **richiesta espressa** e
  **presa d'atto** della perdita del recesso: due caselle da spuntare al checkout, e conferma via
  email. Senza, il cliente può recedere entro 14 giorni anche dopo il primo addebito.
- **[blocca] [app] Prova gratuita con rinnovo automatico.**
  - prima dell'attivazione: durata della prova, data e importo del primo addebito, periodicità,
    come disdire;
  - **promemoria via email** qualche giorno prima del primo addebito (non sempre obbligatorio, ma
    fortemente consigliato e richiesto da molte linee guida e dai circuiti di carte);
  - **disdetta facile**, dallo stesso canale e con la stessa semplicità dell'attivazione (pagina
    "Piano e fatturazione" o portale del fornitore);
  - le clausole di **rinnovo tacito** nei contratti per adesione sono tra quelle "vessatorie"
    (art. 1341 c.c. e art. 33 Codice del Consumo): vanno evidenziate e approvate specificamente
    (casella separata), e non devono essere sbilanciate a danno del consumatore.
- **Garanzia di conformità** dei contenuti e servizi digitali (artt. 135-octies e seguenti del Codice
  del Consumo): il servizio deve funzionare come descritto per tutta la durata dell'abbonamento.
- **Prezzi e promozioni** (direttiva Omnibus): in caso di sconti, indicare il prezzo più basso dei
  30 giorni precedenti.
- **[app] Ripartizione B2C/B2B**: le società sportive acquistano come professionisti (niente
  recesso, condizioni diverse); il checkout dovrebbe chiedere se si acquista come privato o ente.

## 4. Pagamenti e carte

- **Nessun dato di carta sul server**: checkout ospitato dal fornitore (Stripe Checkout, Paddle
  Checkout). Così la conformità **PCI DSS** si limita all'autovalutazione più semplice (SAQ A).
- **PSD2 / autenticazione forte (SCA)**: l'attivazione della prova salva la carta con
  autenticazione forte e un **mandato** per gli addebiti successivi (transazioni avviate dal
  venditore). Il fornitore lo gestisce; vanno gestiti nell'app i casi "pagamento richiede
  autenticazione" e "pagamento fallito" (periodo di tolleranza, email, poi licenza scaduta).
- **[app] Webhook firmati** come unica fonte di verità per lo stato dell'abbonamento; idempotenza;
  segreti in `.env`, mai nel repository.
- **Una prova per persona (Q37)**: impronta della carta fornita dal fornitore + email verificata;
  informare nell'informativa privacy di questo trattamento (antifrode, legittimo interesse).
- **Rimborsi e contestazioni (chargeback)**: politica di rimborso scritta nei termini.

## 5. Privacy (GDPR, Reg. UE 2016/679, e Codice Privacy, D.Lgs. 196/2003)

- **[decidi] [blocca] Ruoli nel trattamento.**
  - Per i dati degli **account** (email, nome, password, licenze, pagamenti) sei **titolare**.
  - Per i dati inseriti nei **progetti** (nomi e iniziali degli atleti, coreografie, audio) il
    titolare è di fatto il proprietario del progetto o la sua società sportiva, e tu sei
    **responsabile del trattamento**: serve un **accordo di trattamento (DPA, art. 28)** inserito nei
    termini, che il proprietario accetta.
- **[blocca] [app] Informativa privacy** (artt. 13–14): titolare e contatti, dati trattati, finalità
  e basi giuridiche (contratto, obblighi fiscali, legittimo interesse antifrode, consenso per
  eventuali email promozionali), destinatari, trasferimenti fuori UE, tempi di conservazione,
  diritti, reclamo al Garante. Link nella registrazione, nel piè di pagina e nella guida.
- **Minori.** Molti atleti sono minorenni. In Italia un minore può prestare da solo il consenso ai
  servizi della società dell'informazione dai **14 anni**; sotto, serve chi esercita la
  responsabilità genitoriale. Conseguenze da decidere:
  - registrazione autonoma consentita solo dai 14 anni (dichiarazione dell'età), oppure dai 18 per
    acquistare licenze (un minore non può sottoscrivere validamente un abbonamento a pagamento);
  - gli inviti agli atleti minori di 14 anni passano dal genitore o dalla società;
  - informativa scritta in modo comprensibile anche ai minori.
- **Registro dei trattamenti** (art. 30): consigliato anche se piccoli, obbligatorio in vari casi.
- **Fornitori (sub-responsabili)**: hosting, database e backup, email (SMTP), pagamento,
  fatturazione. Per ciascuno: DPA firmato, sede dei dati, trasferimenti fuori UE (ad esempio Stripe
  negli USA: Data Privacy Framework o clausole contrattuali standard). Preferire hosting nell'UE.
- **Conservazione e cancellazione**: account eliminabile dall'utente; progetti bloccati ma non
  cancellati alla scadenza della licenza (Q33): fissare comunque un termine massimo (per esempio
  cancellazione dopo N mesi di inattività, con preavviso via email), altrimenti si conservano dati
  senza limite. Dati fiscali conservati 10 anni anche dopo la cancellazione dell'account.
- **Accesso dell'admin ai progetti (Q35)**: l'admin vede un progetto altrui solo dopo
  l'approvazione del proprietario. Va scritto nei termini e nell'informativa; gli accessi
  andrebbero registrati (log di chi ha visto cosa e quando).
- **Sicurezza** (art. 32): password con hash (già fatto), HTTPS, backup cifrati, aggiornamenti,
  limiti ai tentativi di accesso, cifratura dei segreti (già fatta per SMTP).
- **Violazioni dei dati**: procedura per notificarle al Garante entro 72 ore se necessario.
- **Valutazione d'impatto (DPIA)**: probabilmente non obbligatoria, ma da valutare per la presenza
  di dati di minori.

## 6. Cookie e tracciamento

- Oggi l'app usa solo memoria locale tecnica (token di accesso, preferenze): **non serve il banner**
  dei cookie, basta l'informativa. Il checkout del fornitore può usare propri cookie tecnici e
  antifrode, da citare.
- Se in futuro si aggiungono statistiche o marketing (Google Analytics, pixel): banner con consenso
  preventivo secondo le linee guida del Garante (giugno 2021), con rifiuto semplice quanto
  l'accettazione.

## 7. Contenuti caricati dagli utenti

- **Audio dei brani**: gli utenti caricano file musicali. I termini devono dire che l'utente
  garantisce di averne i diritti e che il file serve solo alla prova privata del gruppo. Il
  servizio non deve diventare un mezzo di diffusione pubblica (niente link pubblici agli audio).
- **Digital Services Act (Reg. UE 2022/2065)**: come servizio di hosting servono almeno un punto di
  contatto, termini chiari sulle restrizioni ai contenuti e un modo per segnalare contenuti
  illeciti. Le micro e piccole imprese sono esentate da molti obblighi aggiuntivi.
- **Marchi e nomi**: verificare la disponibilità del nome "Choreion" (marchio e dominio) e non
  usare loghi della FISB senza autorizzazione.

## 8. Accessibilità

- **European Accessibility Act** (D.Lgs. 82/2022, in vigore dal 28 giugno 2025): si applica ai
  servizi di commercio elettronico per i consumatori; le **microimprese** (meno di 10 dipendenti e
  meno di 2 milioni di fatturato) sono esentate per i servizi. Buona pratica comunque: rispettare le
  WCAG 2.1 AA nelle pagine di registrazione, checkout e account.

## 9. Lavoro nell'applicazione derivato da questi punti

Da pianificare nelle fasi 5–7 di `docs/licensing.md`. **Fatto** (fase 5, #94, D92): pagine `/terms` e
`/privacy` con versione (`Terms.VERSION`) e **testi provvisori marcati come bozza** (i18n `legal.*`, con
segnaposto per titolare e contatti), accettazione di termini e informativa e dichiarazione dei 14 anni
alla registrazione (versione e data salvate nell'account), eliminazione dell'account dal Profilo,
richiesta di accesso dell'admin con approvazione e registro (#91). **Prima di aprire la registrazione in
produzione** vanno sostituiti i testi con quelli definitivi (e aggiornato `Terms.VERSION`).

Restano:

- pagine pubbliche **Termini**, **Privacy**, **Condizioni di vendita** (versionate, con data), link
  nel piè di pagina e nella guida;
- registrazione: accettazione dei termini, informativa, dichiarazione dell'età, consenso separato
  per le email promozionali; memorizzazione di versione e data delle accettazioni;
- checkout: scelta privato/ente, dati di fatturazione, caselle per recesso e rinnovo tacito,
  pulsante "ordine con obbligo di pagamento";
- email: conferma con termini, promemoria prima della fine della prova, ricevute, pagamento fallito,
  scadenza;
- pagina **Piano e fatturazione** con disdetta immediata;
- eliminazione dell'account ed esportazione dei propri dati (diritto di accesso e portabilità);
- richiesta di accesso dell'admin a un progetto con approvazione del proprietario e registro
  degli accessi;
- pulizia periodica dei progetti bloccati da lungo tempo, con preavviso.

## 10. Da chiedere ai professionisti

1. Forma giuridica più adatta e regime fiscale (forfettario sì/no) per i ricavi attesi.
2. Merchant of record o Stripe + fatturazione elettronica: costi complessivi e adempimenti.
3. Revisione di termini, condizioni di vendita, informativa privacy e DPA.
4. Gestione dei minori (età minima, consenso dei genitori) e delle società sportive come clienti.
5. Recesso e rinnovo automatico: formule e caselle al checkout.
