# AGENTS.md

Instruksjoner for kodeagenter og andre som jobber i repoet. Beskrivelsen av prosjektet står i [README.md](README.md).

## Prosjektet

Den samlede siden app.hofstad.net: en Worker som viser Flylogg, Været og Status under hver sin sti over service
binding. Skallet har ingen database og ingen kopi av tjenestenes kode.

## Kommandoer

| Kommando | Når |
|---|---|
| `npm ci` | Etter kloning og etter endringer i `package-lock.json` |
| `npm run test:unit` | Etter endringer i `src/`, `infra/` eller `wrangler.jsonc` |
| `npm run dev` | Lokalt på http://localhost:4345/ |

Hele appen med alle delene lokalt, og en full gjennomgang som bruker: skillen
[test-hele-appen](.claude/skills/test-hele-appen/SKILL.md). Legg nye fallgruver inn der.

## Regler

- Følg de felles retningslinjene i https://github.com/hofstadnet/guidelines.
- Alle endringer går via pull request med grønne sjekker. Ikke push til `main`.
- Oppdater dokumentasjonen i samme pull request som endringen.
- Ingen hemmeligheter, tokens eller private opplysninger i repoet.
- Skallet skal være tynt: ingen logikk fra tjenestene, ingen lagring av data om brukerne. Funksjoner bygges i tjenesten
  selv og vises her gjennom bindingen.
- Endringer i Cloudflare gjøres i `infra/` eller `wrangler.jsonc`, aldri i dashbordet.
- Ingen innebygd kode eller style-attributter (`public/_headers`), og ingen HTML fra tekst uten escaping (`src/home.js`).
- Logger har aldri IP, nettleserinfo, spørrestrenger eller innhold fra forespørselen. Skallet logger ingenting selv.
- Arbeidsflyter: actions låst til SHA med versjonen i en kommentar, minst mulig `permissions`, og tokenene bare i
  miljøene.
- Innstillingene i GitHub (regelsett, påkrevde sjekker, miljøer, variabler) endres i `github.json` i
  [hofstadnet/operations](https://github.com/hofstadnet/operations), ikke i nettleseren.
- Personvernet for hele appen står i `src/personvern-tekst.js` (app.hofstad.net/personvern/, beslutning 0005). Endres det
  som lagres i en del, eller tjenestene en del bruker, endres teksten der i samme omgang, på norsk og engelsk.
- Valg som binder siden for lengre tid, får et beslutningsnotat i [docs/decisions/](docs/decisions/).
