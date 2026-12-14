## 1. Indirizzi

- [x] 1.1 Rotte `/eventi` e `/eventi/:id` nel frontend; `/uscite` e `/uscite/:id` portano a `/eventi` con `Navigate`
- [x] 1.2 Rimando 301 da `/uscite` e `/uscite/...` a `/eventi` nel Worker, query compresa, con test API
- [x] 1.3 `eventi` tra gli indirizzi riservati delle pagine dell'editor; rimandi dei vecchi indirizzi di Google Sites verso `/eventi`
- [x] 1.4 Link interni (schede, home, pagina dell'evento, copertine social, testi predefiniti) verso `/eventi`

## 2. Nomi

- [x] 2.1 Menu del sito e anteprima del menu nell'editor: Eventi
- [x] 2.2 Pagina del calendario: "I nostri eventi", "Prossimi eventi", messaggi vuoti e di caricamento
- [x] 2.3 Home e pagina di un evento: "Tutti gli eventi", "Torna agli eventi" e simili
- [x] 2.4 Area soci: schede Eventi e I miei eventi, storico e traguardi, testi della privacy che le citano

## 3. Verifica

- [x] 3.1 Test API ed e2e aggiornati ai nuovi indirizzi e nomi; `npm run check` verde
- [x] 3.2 Revisione di design con Impeccable (critique e audit) di menu, calendario, home e area soci a 390 e 1440 px, chiaro e scuro
- [x] 3.3 README e docs allineati
