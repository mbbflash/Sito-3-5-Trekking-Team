## Decisions

- Un nuovo tentativo si riconosce dal contenuto: se i blocchi mandati sono già la bozza (o la pagina online, per "Pubblica")
  la risposta è positiva con la versione attuale. Per questo "Pubblica" manda anche i blocchi.
- `ferma(slug, riga)` è la condizione "la pagina è ancora quella letta" per `batchSe`: pubblicazione, storico e registro si
  scrivono insieme o per niente.
- Una scheda dell'editor aperta prima della pubblicazione del sito non manda la versione a "Scarta": riceve l'avviso di
  ricaricare, senza perdere nulla.
- `--superficie` esiste anche nel tema chiaro (bianco): i fondi dell'editor usano quella invece di un bianco fisso.
- Il giallo dell'evidenziato è chiaro in tutti e due i temi, quindi il testo sopra è sempre scuro.

Migrazione: nessuna. Si resta nel piano gratuito.

Skill Cloudflare: `workers-best-practices`. Guide web moderne: `css`, `dark-mode`, `js`.
