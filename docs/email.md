# Email di primo accesso ai soci (Resend)

Il sito manda una sola email: quella di **primo accesso all'area soci**, sempre su richiesta del direttivo
(change `email-primo-accesso`). Il socio riceve un link valido 7 giorni e usabile una volta sola, apre la pagina
`/primo-accesso` e sceglie "Continua con Google" oppure una password sua. Nell'email non c'è nessuna password.

## Dove sono i pulsanti

Area soci > Direttivo > **Soci**:

- **Invia email** / **Reinvia email** sulla riga di un socio attivo "Mai entrato". Un reinvio annulla il link
  precedente.
- **Invia a tutti i soci in regola mai entrati**: soci attivi con la quota dell'anno in corso, senza un accesso
  loro e senza un invito ancora valido. Prima di partire il pannello mostra quante email saranno e chiede conferma.
- Dopo l'approvazione di una richiesta di adesione (o l'aggiunta a mano di un socio) c'è anche
  **Invia email primo accesso** accanto alla password temporanea.

Ogni riga mostra lo stato dell'ultimo invito (in coda, inviata il…, link usato, link scaduto, non partita).

## Limiti

Il piano gratuito di Resend permette **100 email al giorno e 3.000 al mese**. Il sito ne manda al massimo **90 in
24 ore** (margine per le prove) e **25 per volta**; le altre restano in coda e partono da sole con il cron orario,
nelle ore e nei giorni seguenti. Un invio fallito si ritenta fino a 3 volte, poi compare come "non partita".

Il servizio email di Cloudflare scrive a indirizzi qualsiasi solo con il piano Workers a pagamento, per questo si
usa Resend.

## Configurazione (una volta, dalla dashboard)

1. Crea un account gratuito su <https://resend.com> con la casella dell'associazione.
2. **Domains > Add domain**: `trequintitrekking.it`. Il dominio è già su Cloudflare: Resend può aggiungere da solo
   i record DNS (configurazione automatica con Cloudflare), oppure si copiano a mano in Cloudflare > DNS. Sono record
   DKIM, SPF e MX del sottodominio di invio `send`, che non toccano la posta attuale del dominio.
   Aspetta che il dominio risulti **Verified**.
3. **API Keys > Create API key** con permesso **Sending access**, limitata al dominio. Copiala subito.
4. Salvala come secret del Worker di produzione (e, se vuoi provarla nelle anteprime, anche di anteprima):

   ```bash
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put RESEND_API_KEY --env anteprima
   ```

   Non va mai scritta nel codice, nei commit o in chat.

Facoltativi:

| Secret | Predefinito | A cosa serve |
|---|---|---|
| `EMAIL_MITTENTE` | `Tre Quinti Trekking <noreply@trequintitrekking.it>` | mittente delle email (deve essere del dominio verificato) |
| `EMAIL_RISPONDI_A` | `trequintitrekking@gmail.com` | casella che riceve le risposte dei soci |

Senza `RESEND_API_KEY` il pannello lo dice e non parte nessuna email; il resto del sito funziona come prima.

## Database

La tabella `inviti` è nello schema iniziale (`migrations/0000_schema_iniziale.sql`), che il workflow **Pubblica in
produzione** applica da solo al database di produzione e il workflow delle anteprime a quello di anteprima dopo il
merge su `main` (change `migrazioni-database`). Non serve nessun comando a
mano.

## Sito in prova

Finché la beta mostra la pagina "Vetta in costruzione", chi apre il link per la prima volta preme **OK, entra** e si
apre subito la pagina di primo accesso.
