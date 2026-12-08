# Tre Quinti Trekking – app web

Sito pubblico (calendario uscite, iscrizione alle uscite aperte, richiesta di adesione) + area soci con login + pannello direttivo.
Gira su Cloudflare Workers con database D1 (gratuito per questi volumi).

## Pubblicazione (una volta sola)
1. `npm install`
2. `npx wrangler login`
3. `npx wrangler d1 create tre-quinti-db` → copia il `database_id` in `wrangler.toml`
4. `npx wrangler d1 execute tre-quinti-db --remote --file=schema.sql`
   poi `npx wrangler d1 execute tre-quinti-db --remote --file=seed.sql` (cena di fine anno e ultima escursione dal vecchio sito)
   e copia logo e foto in `public/img/` (vedi il LEGGIMI lì dentro)
5. `npx wrangler secret put SETUP_CODE` → scegli un codice segreto (serve solo al primo avvio)
6. `npx wrangler deploy`
7. Apri l'indirizzo, vai su **Area soci**: compare "Primo avvio". Crea il tuo account del direttivo con il codice del punto 5.

Dominio proprio (es. soci.trequinti.it): Cloudflare → Workers → tre-quinti-trekking → Settings → Domains & Routes.

## Flusso delle credenziali
Richiesta dal sito → **⚙ Richieste** → *Approva* (dopo aver incassato la quota) → l'app genera una password temporanea,
mostrata una sola volta, e prepara l'email di benvenuto con il pulsante "✉ Prepara email". Al primo accesso il socio deve sceglierne una sua.
Password dimenticata: **⚙ Soci** → *Nuova password*.
Soci iscritti di persona: **⚙ Soci** → *Aggiungi socio a mano*.

## Calendario
`/calendario.ics` è un feed: incollandolo in Google Calendar ("Da URL") o sull'iPhone le uscite si aggiornano da sole.

## Sicurezza inclusa
Password cifrate (PBKDF2), cookie HttpOnly/Secure, blocco dopo 8 tentativi errati, cambio password obbligatorio, campo anti-spam nei moduli.

## Backup
`npx wrangler d1 export tre-quinti-db --remote --output=backup.sql`

## Dominio trequintitrekking.it
Il dominio oggi punta a Google Sites. Per spostarlo:
1. Aggiungi trequintitrekking.it a Cloudflare (piano gratuito) e cambia i nameserver dal registrar dove l'hai comprato.
2. Prima di cambiare, ricopia in Cloudflare i record DNS esistenti (soprattutto quelli MX se usi email sul dominio).
3. Workers → tre-quinti-trekking → Settings → Domains & Routes → aggiungi trequintitrekking.it e www.trequintitrekking.it.
4. In Google Sites rimuovi il dominio personalizzato dal sito vecchio.

## Contenuti fissi
Direttivo, convenzioni e FAQ sono in cima a src/pagina.html (costanti DIRETTIVO, CONVENZIONI, FAQ): si modificano lì e si ripubblica con `npx wrangler deploy`.
