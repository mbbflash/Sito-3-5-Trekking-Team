## Context

Le anteprime delle PR sono Worker Previews (`wrangler preview --name pr-<numero>`), ognuna con il suo Durable Object del quiz. Il limite del piano gratuito è di 100 namespace di Durable Object per account e oggi è pieno.

## Goals / Non-Goals

**Goals:** anteprime di nuovo funzionanti e che non si riempiano più.

**Non-Goals:** cambiare come si pubblica l'anteprima o togliere il Durable Object dalle anteprime.

## Decisions

- **Pulizia prima di ogni anteprima**, non solo alla chiusura: così la PR che introduce la pulizia libera da sola i posti e anche le PR chiuse prima di questa change vengono pulite. Il passo ha `continue-on-error`, quindi un problema dell'API non ferma l'anteprima.
- **Elenco da Cloudflare** (`GET .../workers/workers/<worker>/previews`), con ripiego sui numeri delle ultime 300 PR chiuse da GitHub se l'elenco non si legge: i nomi inesistenti rispondono 404 e si ignorano.
- **PR da tenere**: quelle aperte secondo GitHub, più quella della run in corso (`TENERE`).
- **Cancellazione** con `DELETE .../previews/<nome>`, la stessa chiamata di `wrangler preview delete`, a gruppi di 8.
- Script in un file (`scripts/`) e non dentro il workflow, perché lo usano due job.

## Risks / Trade-offs

- [Una PR chiusa per sbaglio e riaperta perde l'anteprima] → al primo push dopo la riapertura (`reopened`) si ricrea.
- [Il token dell'anteprima non ha il permesso di cancellare] → serve lo stesso permesso usato per pubblicare (Workers Scripts: Edit); in caso contrario lo script lo scrive nel log e l'anteprima resta come oggi.
