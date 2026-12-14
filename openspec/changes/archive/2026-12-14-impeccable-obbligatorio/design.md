# Design

## Quando scatta

Una PR "tocca l'interfaccia" se cambia file in `src/app/`, `src/quiz/`, `index.html`, `quiz.html`, `anteprima.html`
o `public/img/`. Il criterio è sui file e non sul giudizio, così chi inizia non deve decidere da solo se serve.

## Cosa si fa

1. Si apre il sito in locale (`npm run dev`) o l'anteprima con dati finti (`npm run build:anteprima`).
2. `/impeccable critique <schermate toccate>` e `/impeccable audit <schermate toccate>`, a 390 px e a 1440 px, in
   tema chiaro e scuro. Con un altro assistente: leggere `.claude/skills/impeccable/SKILL.md` e i file
   `reference/critique.md` e `reference/audit.md`.
3. I problemi P0 e P1 legati alla modifica si correggono nella stessa PR; quelli che escono dalla modifica si scrivono
   nella PR come da fare. P2 e P3 sono facoltativi.
4. Nella PR, sezione "Revisione di design (Impeccable)": schermate guardate, voto dell'audit, cosa è stato corretto.

## Perché non in CI

Il rilevatore automatico della skill scarica ed esegue un binario esterno ed è stato escluso dalla change
`skill-design-impeccable`; un controllo di CI richiederebbe di toccare i workflow. Il passo resta umano e dichiarato
nella PR, come la lettura dell'anteprima.
