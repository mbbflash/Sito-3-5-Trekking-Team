## Context

La disdetta è una segnatura del direttivo (`iscrizioni.disdetto`): la riga resta, non conta nei totali, ma il socio non la vedeva e una nuova iscrizione aggiornava la riga lasciandola disdetta. `promuoviDaCoda` usciva subito con `lista_attesa = 'no'`, lasciando in coda per sempre chi c'era già.

## Decisions

- **Nuova iscrizione dopo la disdetta**: la stessa riga torna valida (`disdetto`, `subentrato`, `conferma_entro` e `confermato` azzerati, `creato` ad adesso) dopo il controllo dei posti fatto come per un nuovo iscritto. Una riga sola per socio e uscita, come oggi.
- **`disdetto` in `/api/mie` come 0/1**: al socio basta sapere che c'è, non quando.
- **Coda con lista spenta**: `promuoviDaCoda` non guarda più `lista_attesa`; tocca solo righe `in_attesa = 1`, che esistono solo se la lista era accesa. L'iscrizione e l'ospite chiamano sempre il subentro prima di contare i posti.
- **Invito a diventare socio**: il criterio passa da "quota dell'anno pagata" a "ha fatto l'accesso", perché chi è entrato è già socio (o direttivo) e per lui "Diventa socio" porta a una richiesta di adesione sbagliata.
- **Pagine pubbliche**: per chi è entrato si legge `/api/mie` (già in cache dall'area soci) con la stessa chiave di query.
