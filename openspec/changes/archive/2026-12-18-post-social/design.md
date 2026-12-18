## Decisions

- Disegno su canvas con le stesse risorse delle copertine (caratteri, logo, velo, pillole), in un modulo caricato a parte.
- Testi proposti: un file di dati nel codice (`testi-social.ts`), scritto in italiano con il tono dei post dell'associazione; nessun servizio esterno di intelligenza artificiale (niente chiavi né costi). Si possono aggiungere testi nuovi con una PR.
- Il carosello si scarica scheda per scheda o tutto insieme (più file uno dopo l'altro; dove il telefono lo permette, condivisione di tutti i file in un colpo).
- Calendario: la scelta delle uscite e le voci aggiunte restano solo nella finestra, non si salvano.

## Risks / Trade-offs

- Titoli molto lunghi → corpo ridotto e a capo su più righe, come nelle copertine.
