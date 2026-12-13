# Amministrazione

Dal menu principale (☰), gli amministratori trovano la sezione **Amministrazione**.

## Utenti

- **Nuovo utente**: email (serve per accedere), nome e cognome, ruolo (_Utente_, _Editor_,
  _Amministratore_) e una password iniziale.
- Da qui modifichi i dati, **disattivi** un account senza eliminarlo, **imposti una nuova password**
  o elimini l'utente.
- Deve restare sempre almeno un amministratore attivo, e non puoi togliere il ruolo a te stesso.

## Progetti

Dall'elenco dei progetti l'amministratore **crea** un progetto, ne **importa** uno da file
`.choreion` o lo **elimina**. Per far lavorare qualcuno su un progetto, assegnalo da
**Utenti e atleti** dentro il progetto (vedi [Impostazioni e utenti](project-settings)).

## Email (SMTP)

Per inviare le email di recupero password, configura il server di posta: server, porta, utente,
password, sicurezza (nessuna, STARTTLS o SSL/TLS) e mittente. Con **Invia prova** controlli che
funzioni. La password è salvata cifrata e non viene più mostrata.

## Progetti bloccati

Se un progetto resta bloccato da qualcuno che non lo sta più modificando, l'amministratore lo libera
con **Sblocca**.
