# Tre Quinti Trekking – app web

Sito pubblico (calendario uscite, iscrizione alle uscite aperte, richiesta di adesione) + area soci con login + pannello direttivo.
Gira su Cloudflare Workers con database D1 (gratuito per questi volumi).

## Pubblicazione (una volta sola)
1. `npm install`
2. `npx wrangler login`
3. `npx wrangler d1 create tre-quinti-db` → copia il `database_id` in `wrangler.jsonc`
4. `npx wrangler d1 execute tre-quinti-db --remote --file=schema.sql`
   poi `npx wrangler d1 execute tre-quinti-db --remote --file=seed.sql` (cena di fine anno e ultima escursione dal vecchio sito)
   e copia logo e foto in `public/img/` (vedi il LEGGIMI lì dentro)
5. `npx wrangler r2 bucket create tre-quinti-foto` → spazio per le foto delle pagine delle uscite (gratis fino a 10 GB)
   poi `npx wrangler secret put SETUP_CODE` → scegli un codice segreto (serve solo al primo avvio)
6. `npm run deploy` (controlli, build con Vite e pubblicazione)
7. Apri l'indirizzo, vai su **Area soci**: compare "Primo avvio". Crea il tuo account del direttivo con il codice del punto 5.

Dominio proprio (es. soci.trequinti.it): Cloudflare → Workers → tre-quinti-trekking → Settings → Domains & Routes.

## Flusso delle credenziali
Richiesta dal sito → **⚙ Richieste** → *Approva* (dopo aver incassato la quota) → l'app genera una password temporanea,
mostrata una sola volta, e prepara l'email di benvenuto con il pulsante "✉ Prepara email". Al primo accesso il socio deve sceglierne una sua.
Password dimenticata: **⚙ Soci** → *Nuova password*.
Soci iscritti di persona: **⚙ Soci** → *Aggiungi socio a mano*.

## App installabile (PWA)
Il sito si può installare sul telefono (pulsante "Installa l'app" nel menu, su iPhone Condividi > Aggiungi alla schermata Home) e mostra calendario e pagine delle uscite anche senza rete.
- **A ogni deploy che modifica `src/pagina.html` o `public/sw.js` cambia la costante `VERSIONE` in cima a `public/sw.js`** (per esempio la data e un numero). Così chi ha l'app installata vede "Nuova versione disponibile".
- Se il service worker desse problemi, sostituisci il contenuto di `public/sw.js` con questo e ripubblica; si disattiva e svuota le cache su tutti i dispositivi:
  ```js
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.map((n) => caches.delete(n)))).then(() => self.registration.unregister())));
  ```

## Calendario
`/calendario.ics` è un feed: incollandolo in Google Calendar ("Da URL") o sull'iPhone le uscite si aggiornano da sole.

## Sicurezza inclusa
Password cifrate (PBKDF2), cookie HttpOnly/Secure, blocco dopo 8 tentativi errati, cambio password obbligatorio, campo anti-spam nei moduli.

## Backup
`npx wrangler d1 export tre-quinti-db --remote --output=backup.sql`

Il Worker fa ogni notte la pulizia dei dati personali scaduti (`triggers.crons` in `wrangler.jsonc`, vedi
[docs/foglio-iscrizioni.md](docs/foglio-iscrizioni.md#dati-personali)): prima del primo deploy che la attiva fare
l'export qui sopra e tenerlo finché non si è controllato il risultato.

## Dominio trequintitrekking.it
Il dominio oggi punta a Google Sites. Per spostarlo:
1. Aggiungi trequintitrekking.it a Cloudflare (piano gratuito) e cambia i nameserver dal registrar dove l'hai comprato.
2. Prima di cambiare, ricopia in Cloudflare i record DNS esistenti (soprattutto quelli MX se usi email sul dominio).
3. Workers → tre-quinti-trekking → Settings → Domains & Routes → aggiungi trequintitrekking.it e www.trequintitrekking.it.
4. In Google Sites rimuovi il dominio personalizzato dal sito vecchio.

## Contenuti fissi
Direttivo, convenzioni e FAQ sono in cima a src/pagina.html (costanti DIRETTIVO, CONVENZIONI, FAQ): si modificano lì e si ripubblica con `npm run deploy`.

## Pagine delle uscite
Area soci → ⚙ Gestisci uscite → **Crea pagina** su un'uscita.
- **Editor grafico**: la pagina si modifica direttamente com'è: clic su un testo per scriverci (barra in alto: grassetto, corsivo, sottolineato, evidenziatore, testo bordeaux, elenco, link, allineamento e dimensione del testo); clic sul quadratino accanto a un titolo per scegliere un'icona; blocchi "Riquadro" (informazione, attenzione, consiglio) e "Grafica" (montagne, sentiero, bosco, segnavia), clic su "Cambia foto", "+" tra due blocchi per aggiungerne uno, maniglia ⠿ per trascinarli, ⧉ per duplicare, ✕ per eliminare.
- La pagina parte già dal **modello** (stesso schema delle pagine del vecchio sito: foto, dati tecnici, difficoltà, necessario, percorso, auto e ritrovi, com'è andata).
- Difficoltà, km e dislivello si prendono dai dati dell'uscita; durata e quote si scrivono nel blocco "Dati tecnici".
- **Riusa una pagina già fatta**: copia testi e foto di un'uscita precedente (utile per i percorsi che si ripetono).
- Le foto si caricano dal telefono o dal PC e vengono rimpicciolite in automatico (max 1600 px).
- Spunta "Pubblicata" e salva: la pagina compare nel calendario e nell'archivio.
- Per una pagina già esistente nel database (schema vecchio) aggiungere le colonne:
  `ALTER TABLE eventi ADD COLUMN pagina TEXT; ALTER TABLE eventi ADD COLUMN pagina_pubblicata INTEGER NOT NULL DEFAULT 0;`
