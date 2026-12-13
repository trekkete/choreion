# Ruoli e permessi

Ogni account ha un ruolo. I permessi sono sempre controllati dal server: non basta nascondere un
pulsante.

| Puoi…                                                          | Utente (atleta) | Editor | Amministratore |
| -------------------------------------------------------------- | :-------------: | :----: | :------------: |
| Vedere i progetti a cui sei assegnato e riprodurli             |        ✓        |   ✓    |   ✓ (tutti)    |
| Esportare la riproduzione come video o GIF                     |        ✓        |   ✓    |       ✓        |
| Modificare brani, coreografie, atleti e spostamenti            |                 |   ✓    |       ✓        |
| Collegare gli utenti del progetto ai loro atleti               |                 |   ✓    |       ✓        |
| Salvare e ripristinare versioni, esportare il file `.choreion` |                 |   ✓    |       ✓        |
| Creare, importare ed eliminare progetti                        |                 |        |       ✓        |
| Creare utenti e assegnarli ai progetti                         |                 |        |       ✓        |
| Configurare l'invio delle email (SMTP)                         |                 |        |       ✓        |

- **Utente (atleta)**: consulta in sola lettura. Se l'amministratore o un editor ti ha collegato al tuo
  atleta, la riproduzione parte nella [vista atleta](views), centrata su di te.
- **Editor**: lavora sui progetti a cui è assegnato. Modifica solo da computer, e solo dopo essere
  entrato in [modalità modifica](editing).
- **Amministratore**: ha tutti i poteri di un editor su ogni progetto, più la [gestione](admin) di
  utenti e progetti.
