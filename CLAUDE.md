# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

SaaS PWA per società sportive, multi-tenant. Monorepo senza workspace root: `apps/api` (NestJS 11, Fastify, MikroORM 6, Postgres 16) e `apps/web` (Nuxt 4 SPA con `ssr: false`, Nuxt UI 4, Pinia, `@nuxtjs/i18n` v10). Specifiche: `ANALISI.md`, `mockup/PROMPT-UI.md`, `mockup/ui`. Deploy: `README.md` (Coolify). Il codice è in inglese: identificatori, rotte API e URL web, schema DB, codici errore, commenti, titoli dei test, commit, issue e PR (glossario IT-EN in `docs/glossary.md`). L'italiano resta solo nei testi per l'utente (i18n, mail, pagine legali) e nelle specifiche (`ANALISI.md`, `mockup`).

## Metodo: TDD obbligatorio

Ogni funzionalità e ogni bug parte da un test che fallisce (rosso, codice minimo, verde, refactor). Livelli, convenzioni e checklist per fetta in `TESTING.md`.

- Regole di business (permessi per ruolo e ambito, isolamento tra società, validazioni, codici errore) come test prima del codice; poi store e composable web; poi UI.
- Logica in funzioni pure testate per prime; guard, componenti e middleware restano gusci sottili (esempi: `decideAccess` in `apps/web/app/utils/access.ts`, `outboxEnabled`).
- Un bug si riproduce prima con un test, nel livello più basso che lo cattura. Un e2e solo per un percorso critico nuovo.
- Chiusura lavoro: lanciare solo i test necessari alla modifica, cioè quelli che la coprono più le suite dove una regressione è plausibile (moduli che usano il codice toccato, stessi tipi, codici errore o chiavi i18n: un codice nuovo o un testo nuovo richiede `tests/unit/i18n.test.ts`). La suite completa (`npm test`) solo su richiesta esplicita. Sempre puliti `npm run typecheck` (api) e `npx nuxt typecheck` (web); `npm run test:e2e` solo se toccati i percorsi coperti. Riportare i fallimenti con l'output.
- Ogni modifica alla UI si verifica nel browser reale prima di chiudere l'issue: dev server web e API accesi, pagina aperta con Chrome DevTools MCP, flusso provato con utenti veri (anche ruoli diversi), console senza errori, screenshot a larghezza mobile. Un e2e Playwright si aggiunge per ogni percorso critico nuovo. Nel messaggio di chiusura dire cosa si è provato nel browser; se non è stato possibile, dirlo e non chiudere la card.

## Comandi

Ambiente di sviluppo (Docker, dalla radice): `docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build`. API su :3001 (`/api`), Postgres su localhost:5433 (utente e db `teammanix`, password `devpassword`). All'avvio applica migrazioni e seed. Web: `cd apps/web && npm run dev` (:5173).

Variabili d'ambiente: un file per app, nella cartella dell'app, mai nella radice. API: default di sviluppo versionati in `apps/api/.env.dev` (letti dal compose), valori personali o segreti in `apps/api/.env` (non versionato, sovrascrive `.env.dev`; modello `apps/api/.env.example`); il compose fissa solo `DATABASE_URL`, `PORT`, `NODE_ENV`, `STORAGE_DIR`. Web, stessa regola: default versionati in `apps/web/.env.dev`, personali in `apps/web/.env` (modello `.env.example`, solo `NUXT_PUBLIC_*`). Nuxt legge solo `.env`, quindi `.env.dev` lo carica `loadEnvDev` (`apps/web/env-dev.ts`, chiamata in `nuxt.config.ts`): riempie solo le variabili non definite, mai in produzione, `.env` e shell vincono. Dopo una modifica: API `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d api`, web riavvio di `npm run dev`. L'API non carica `.env` da sola: fuori da Docker le variabili vanno passate dalla shell.

`apps/api`:
- `npm run test:unit` (senza Docker, `src/**/*.spec.ts`), `npm run test:int` (Testcontainers, serve Docker, `test/*.int-spec.ts`), `npm run test:watch`
- singolo file o test: `npx jest --selectProjects unit -- token.service`, `npx jest --selectProjects integration -- club-invitations -t "nome del test"`
- `npm run typecheck`, `npm run build`
- Chiavi per ambiente: `npm run keys:gen -- [dev|staging|prod]` scrive `JWT_SECRET` e `STORAGE_ENCRYPTION_KEY` in `secrets/<env>/` nella radice (ignorata da git; per staging e prod anche `coolify-env.txt` da incollare in Coolify), non sovrascrive mai. Nucleo testato in `src/dev/gen-keys.ts`.
- Provisioning Coolify: `infra/coolify` (OpenTofu, guida in `infra/coolify/README.md`, stato cifrato, un workspace per ambiente `staging` e `prod`) si lancia solo con `infra/coolify/tofu.ps1`, che prende token e passphrase dal Credential Manager di Windows (`credentials.ps1` li salva, nessun modulo) e non li lascia in file o variabili permanenti: mai leggere o chiedere quei valori. `npm run coolify:secrets -- [staging|prod]` prepara `secrets/<env>/secrets.json` e la deploy key (registra la chiave su GitHub). Nucleo testato in `src/dev/coolify-secrets.ts`, che deve restare allineato con `docker-compose.prod.yml` (lo verifica il suo spec). Un plan di prod che sostituisce (`-/+`) o distrugge `coolify_database_postgresql.db` si ferma prima dell'apply: dump a mano, poi ripristino in avanti, mai `destroy` (README di `infra/coolify`, sezione 5).
- Migrazioni (nel container, schema in `src/migrations`, con snapshot): `docker compose -f docker-compose.yml -f docker-compose.dev.yml exec api npm run migration:create`
- Reset dei dati di sviluppo (nel container): `docker compose -f docker-compose.yml -f docker-compose.dev.yml exec api npm run dev:reset-data -- --keep <email>` cancella ogni società con i suoi dati, ogni utente tranne quello indicato (resta senza appartenenze), le prove di accettazione rimaste senza account, l'audit e i file nello storage; profili sport e seed restano. Rifiuta con `NODE_ENV=production`. Nucleo testato in `src/dev/reset-data.ts`, script sottile in `reset-data.cli.ts`. Si lancia prima di una migrazione che cambia il modello senza mappare i dati, solo dopo conferma dell'utente.

`apps/web`:
- `npm run test:unit` (Vitest node, `tests/unit`), `npm run test:nuxt` (runtime Nuxt, `tests/nuxt`), `npm test` (entrambi), `npm run test:coverage`
- singolo file: `npx vitest run --project unit tests/unit/accesso.test.ts`; per nome: `-t "testo"`
- `npx nuxt typecheck`
- E2E: `npm run test:e2e` (Playwright su Chrome installato). Richiede API con `E2E_OUTBOX=1`, già acceso in `apps/api/.env.dev`. Gli e2e creano utenti con email uniche nel DB di sviluppo.

## Architettura

Backend in `apps/api/CLAUDE.md`, frontend in `apps/web/CLAUDE.md`: leggerli prima di modificare quella app.

## Ambiente Windows

Shell git-bash: node nativo vuole percorsi `C:/...`. Alcuni file sono CRLF: preservare il fine riga nelle modifiche con script. Per file con virgolette miste usare lo strumento Write, non heredoc annidati.
