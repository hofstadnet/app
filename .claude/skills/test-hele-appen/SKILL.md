---
name: test-hele-appen
description: Test hele den samlede siden fra ende til ende lokalt, med alle tjenestene koblet sammen over bindingene, som bruker på mobil og PC og per nivå, og sammenlign at like funksjoner virker likt i alle delene.
---

# Test hele appen fra ende til ende

Bruk denne før en større publisering, etter endringer som går på tvers av delene (meny, innlogging, Konto, deling,
varsler, lenker mellom delene), og når noen ber om en full gjennomgang som bruker. Skallet i dette repoet har ingen
logikk selv, så de fleste feilene sitter i delene eller i bindingene mellom dem. De felles reglene for testing står i
[testing.md](https://github.com/hofstadnet/guidelines/blob/main/testing.md).

## 1. Start hele stakken

Alle repoene ligger ved siden av hverandre. Hver del har sin faste port:

| Del | Mappe | Port |
|---|---|---|
| Flylogg | `flights` | 4341 |
| Været | `wx` | 4342 |
| Status | `status/worker` | 4343 |
| Luftrom | `airspace` | 4344 |
| Konto | `account` | 4345 (`/konto/`) |
| Skallet | `app` | 4346 |
| Varsel for Været | `wx/fc` | 4347 |

Hver del trenger `.dev.vars` med `DEV_USER` og `OWNER_EMAIL` på `example.invalid` (samme eier i alle). Flylogg trenger i
tillegg `DEV_LOGIN=1` og en `TOKEN_KEY` på 43 tegn når testen skal logge inn i siden selv.

```bash
cd ..   # mappen med alle repoene
mkdir -p /tmp/stack
pkill -f "wrangler dev"; pkill -f workerd; sleep 1
start(){ dir=$1; name=$2; shift 2; (cd "$dir" && nohup npx wrangler dev "$@" > /tmp/stack/$name.log 2>&1 &); sleep 6; }
start account  account  --persist-to /tmp/stack/st-account
start airspace airspace --persist-to /tmp/stack/st-airspace
start status/worker status --persist-to /tmp/stack/st-status
start wx/fc    fc       --persist-to /tmp/stack/st-fc --port 4347
start wx       wx       --persist-to /tmp/stack/st-wx
start flights  flights  --assets public --persist-to /tmp/stack/st-flights
start app      app      --port 4346 --local-upstream localhost:4346
```

Fallgruver:

- Delene startes med noen sekunders mellomrom. Starter de samtidig, får de «Address already in use» i registeret for
  bindingene.
- Skallet må ha `--local-upstream localhost:4346`. Ellers skriver `wrangler dev` verten om til ruten i
  `wrangler.jsonc`, og testbrukeren slipper ikke gjennom.
- Testbrukeren godtas bare på `localhost`. Fellespakken oppfører seg som «under app» bare på verter som begynner med
  `app.`, så `app.localhost:4346` viser menyen som i drift, men uten innlogging i delene. Test funksjonene på
  `localhost:4346` og utseendet under app på `app.localhost:4346`, og si hvilken du brukte.
- Tabellene lages ved første kall. Kall API-et til delen én gang før du legger inn testdata med
  `npx wrangler d1 execute <db> --local --persist-to /tmp/stack/st-<del> --file <fil>`.
- Stopp stakken før nettlesertestene i et repo. Ellers binder testene seg til de lokale tjenestene, og noen feiler.
- Skal flere agenter teste samtidig, startes stakken én gang. Ingen andre stopper den. En ekstra kopi av en del går på en
  ledig port (4360–4399) med egen `--persist-to`, og et annet Worker-navn (`--name`) så den ikke tar over bindingen.

## 2. Testdata

- Bare oppdiktede personer, piloter, steder, stasjoner og spor, og adresser på `example.invalid`.
- Flylogg: last opp spor laget med `track()` og `igc()` fra `flights/tests/e2e/fixtures.mjs`, eller bruk en ekstra
  Flylogg med `--name flights-seed --port 4361 --var DEV_LOGIN:1` på samme `--persist-to`.
- Nivåene (Basic, Premium, VIP, Admin): legg personen rett i Konto-databasen (`people`), bytt nivå med `UPDATE`, og vent
  til hurtiglageret i delene har gått ut (rundt ett minutt). Test også en ny pilot uten data og en person uten tilgang
  til en del.

## 3. Hva som testes

Gå gjennom som bruker, i Playwright med `serviceWorkers: 'block'` og `executablePath: '/opt/pw-browsers/chromium'`,
på mobil (390 px), iPad (1024 px) og PC, i mørk og lys visning:

- Hver knapp, lenke, fane, filter, kart og skjema. Tomme tilstander, feil og tregt nett.
- Alt som nevner en pilot, et startsted, en stasjon, en klubb, en tur eller en dag, kan trykkes på, og tilbakeknappen
  og en delt adresse gir samme visning.
- Lenker går ikke ut av den samlede siden (`/flylogg/` til egen adresse), og ingen sider gir 404.
- Konsollen: ingen feil, ingen CSP-brudd, ingen 4xx eller 5xx i nettverket.
- Det som er stoppet under app (token, admin, MCP), sier hvor det finnes, i stedet for å feile stille.

## 4. Like funksjoner virker likt

Lag en tabell over funksjonene som finnes i flere deler, og prøv hver av dem i hver del:

| Funksjon | Se etter |
|---|---|
| Toppfelt, meny, søk og lys/mørk | Samme plass, samme ord, samme valg huskes mellom delene |
| Innlogging, utlogging og «ingen tilgang» | Samme side og samme vei tilbake |
| Kart, lag og filtre | Samme panel og samme knapp, valgene huskes |
| Del, last ned og eksport | Samme knapp, samme regler for hva som deles |
| Favoritter, varsler og innstillinger | Lagres i Konto og følger personen mellom delene og enhetene |
| Tider, datoer, enheter og tall | Norsk tid, samme format og samme avrunding |
| Tomme lister og feilmeldinger | Sier hva brukeren kan gjøre |

Reglene for like funksjoner og klossene i fellespakken (knapperad `.seg`, bredden `--hn-max`, brødsmuler `.hn-crumbs`,
tom liste `.hn-empty`) står i `docs/like-funksjoner.md` i account. Fallgruve: en felles modul som legger på en klasse
bare én del har stil for, blir standardknapper i de andre. Ta et bilde av klossene med stilarket til hver del.

Mål det som kan måles (tid til siden er klar, antall kall og byte, tid for søk og kart) for hver del med samme metode,
så forskjellene kan sammenlignes.

## 5. Rapporten

- Hvert funn: alvor (høy, middels, lav), hvor (adresse og enhet), hva du gjorde, hva som skjedde, hva som burde skjedd,
  og fil og linje når årsaken er funnet.
- Skill mellom «sett lokalt», «sett i drift» og «kunne ikke testes», med grunnen.
- I drift: bare se og klikk. Ingen skjemaer som lagrer, og ingenting slettes.
- Funn sendes til repoet som eier delen. Hver feil som rettes, får en nettlesertest med oppdiktede data i det repoet.
- Brukerveier som bør bli faste tester, foreslås med testfilen de passer i. Kontrollen etter publisering
  (`operations`, røyktesten) må tåle videresending og sjekke innholdet, ikke bare 200 på forsiden.
