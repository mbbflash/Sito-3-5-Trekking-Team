# Design

## Copia nella repo e non plugin

L'obbligo vale per tutti, quindi le skill devono arrivare a tutti. Alternative guardate:

- **Plugin dichiarato in `.claude/settings.json`**: scartato. Secondo la
  [documentazione](https://code.claude.com/docs/en/plugins/org.md) dichiararlo non lo installa, ogni persona deve farlo a mano.
  Vale solo per Claude Code, non fissa la versione che abbiamo letto e porta anche altre skill e il server MCP di Cloudflare.
- **Copia nella repo**: scelta. Funziona appena si scarica la repo, con qualunque assistente, e ogni aggiornamento passa da
  una PR. È lo stesso metodo delle altre skill.

Chi ha anche il plugin vede due versioni della stessa skill (`cloudflare:workers-best-practices` e `workers-best-practices`).
La nostra sezione dice di seguire quella della repo.

## Cosa si copia

`SKILL.md`, `references/*.md` e `LICENSE`. Resta fuori `references/skill-feedback.md`, che spiega come aprire una issue
pubblica nella repo di Cloudflare. Ogni altro file ferma l'aggiornamento.

## Dove le skill non vanno seguite alla lettera

La sezione "Regole di questo progetto" copre i punti in contrasto trovati leggendole: data di compatibilità e tracce da
cambiare in `wrangler.jsonc`, servizi fuori dal progetto (Queues, Workflows, Hyperdrive), comandi di pubblicazione, CLI `cf`,
esempi con CORS aperto a tutti e `Env` scritta a mano.

## Aggiornamento mensile

`cloudflare/skills` non ha tag, come Security Audit. La funzione che segue i commit diventa comune (`daCommit`) e cambia solo
l'elenco dei file accettati. Le due skill hanno commit propri, quindi due voci in `versioni.json` e due PR separate.

La versione è una data: al cambio d'anno il primo numero cambia senza che la skill sia davvero una versione maggiore. Per
le skill con un commit la regola "versione maggiore" non si applica. Il merge può farlo anche un assistente, perché sono solo
testi; Security Audit resta a chi cura la repo.

## Controllo dell'obbligo

Come per le altre skill, l'obbligo sta nelle istruzioni che gli assistenti leggono e nel template della PR. La CI non può
sapere se una guida è stata letta. Un test controlla però che le skill obbligatorie siano nella repo con le nostre regole.

Piano gratuito di Cloudflare: nessun effetto. Database: nessuna migrazione.
