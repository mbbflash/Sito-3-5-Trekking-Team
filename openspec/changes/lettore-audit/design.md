# Design

## Perché un file nella repo

Claude Code carica gli agenti di `.claude/agents/` all'avvio della sessione. Un file creato a sessione avviata non è stato
riconosciuto (provato), quindi deve esserci già quando parte il thread che fa l'audit.

`tools: Read, Grep, Glob` è un elenco chiuso: shell, scrittura, web, altri agenti e connettori restano fuori. Il modello
e l'effort sono fissati nel file. `omitClaudeMd: true` evita che le regole di lavoro della repo si mescolino al compito.

Alternative scartate: gli agenti già pronti, che hanno la shell e i connettori; lo script `run-agents.cjs`, che nelle
sessioni cloud non ha l'accesso al modello; lo script di avvio dell'ambiente cloud, che varrebbe per ogni progetto.

## Limiti

La lettura non è chiusa dentro la repo. Prima di ogni audit si fa la prova dei limiti prevista dalla skill, e se la shell o
la scrittura risultano disponibili non si parte.
