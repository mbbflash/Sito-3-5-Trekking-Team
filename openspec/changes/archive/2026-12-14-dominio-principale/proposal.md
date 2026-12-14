# Proposal

## Why

Il nuovo sito è in prova su `beta.trequintitrekking.it` da dicembre 2026 e il direttivo ha deciso (Matteo, 14 dicembre
2026) che è pronto a prendere il posto di quello su Google Sites. Oggi `www.trequintitrekking.it` punta a Google Sites
(CNAME `ghs.googlehosted.com`) e `trequintitrekking.it` punta a un server di inoltro di Aruba che rimanda a www.
Il vecchio sito deve restare consultabile su `old.trequintitrekking.it`.

## What Changes

- Il Worker di produzione risponde anche su `trequintitrekking.it` e `www.trequintitrekking.it` (custom domain in
  `routes` di `wrangler.jsonc`), oltre a `beta.` e `quiz.`. Il dominio principale è `trequintitrekking.it`.
- `www.trequintitrekking.it` e `beta.trequintitrekking.it` rimandano a `trequintitrekking.it` con lo stesso percorso e
  la stessa query (301 per GET e HEAD, 308 per gli altri metodi), con una durata in cache di un giorno, così un ritorno
  indietro resta possibile senza browser bloccati su un rimando vecchio.
- Su `beta.` l'indirizzo `/sw.js` non rimanda ma restituisce un service worker che svuota le cache, si cancella e porta
  le schede aperte sul dominio principale: chi aveva aperto o installato la beta non resta con una copia vecchia.
- I vecchi indirizzi di Google Sites (`/home-page`, `/prossima-escursione`, `/archivio-escursioni` e le sue
  sottopagine, `/cena-fine-anno`, `/associazione/comitato-direttivo`, `/associazione/storia`) rimandano alle pagine
  nuove (home, uscite, archivio delle uscite, associazione). L'elenco viene dalla lettura di tutte le pagine del
  vecchio sito il 14 dicembre 2026. `/associazione`,
  `/convenzioni`, `/contatti` e `/faq` hanno già lo stesso indirizzo. Quegli indirizzi diventano riservati nell'editor
  delle pagine.
- Nuovo `robots.txt` pubblico: tiene fuori dai motori di ricerca area soci, API e primo accesso.
- Documentazione: README, LEGGIMI (sezione dominio, ora con l'ordine dei passi), `docs/contributi-e-segreti.md`,
  `docs/punti-aperti.md`, testi dei workflow **Pubblica in produzione** e **Importa vecchio sito**.

Passi a mano, fuori dal codice e descritti in LEGGIMI.md: CNAME `old` e dominio personalizzato in Google Sites, nuovo URI
di reindirizzamento nel client OAuth di Google, cancellazione dei record DNS di radice e www prima della pubblicazione,
avviso "Vetta in costruzione" acceso o spento dal foglio soci.

Resta fuori: sitemap, Google Search Console, cambio del Worker o del database, la pagina "Vetta in costruzione" (resta
com'è e si spegne dal foglio), i record di posta (MX, SPF, DKIM, DMARC) che non si toccano, il rimando delle singole
pagine dell'archivio di Google Sites verso le uscite corrispondenti (vanno tutte all'archivio).

Impatto su dati personali: nessuno, non cambia cosa si raccoglie. Sicurezza: i cookie sono legati all'host (nessun
attributo Domain), quindi le sessioni della beta non valgono sul dominio nuovo e chi era entrato rifà il login una
volta; HSTS resta senza `includeSubDomains`; i rimandi portano solo verso il dominio principale fisso, mai verso un host
preso dalla richiesta. Piano gratuito di Cloudflare: i custom domain sono gratuiti e le richieste in più dei rimandi
sono poche.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: domini del Worker di produzione e rimandi verso il dominio principale.
- `sito-pubblico`: vecchi indirizzi di Google Sites e `robots.txt`.
- `pwa`: chiusura dell'app aperta o installata dalla beta.
