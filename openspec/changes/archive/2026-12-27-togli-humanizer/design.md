# Design

- **Rimozione completa** e non solo della regola: una skill rimasta in `.claude/skills/` verrebbe ancora aperta da sola dagli
  assistenti, e il controllo mensile continuerebbe a proporne gli aggiornamenti.
- **Le nostre regole per l'italiano** stavano nella copia della skill e nella sezione di `AGENTS.md`. Se ne vanno con lei;
  nessun altro documento vi rimanda.
- **Test**: gli esempi che usavano Humanizer passano a una skill ancora presente, così i controlli provati restano gli stessi.
- **Per rimetterla** basta un revert della PR.

Guide web moderne, skill Cloudflare e revisione di design non servono, perché non cambiano codice del browser, backend o
schermate.
