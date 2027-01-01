# Den samlede siden (app.hofstad.net)

Et tynt skall som viser Flylogg, Været, Status og Kunnskap på én adresse: forsiden lister delene, og `/flylogg/`,
`/vaeret/` og `/status/` er de samme tjenestene som på flights.hofstad.net, wx.hofstad.net og status.hofstad.net.
`/kunnskap/` (kursene, hofstadnet/knowledge) har ingen egen adresse og finnes bare her. Skallet har ingen kopi av
koden og ingen database. De egne adressene virker som før. Valgt som selve produktet 27.12.2026
([beslutning 0001](docs/decisions/0001-tynt-skall.md) og [0002](docs/decisions/0002-en-adresse-en-tillitsgrense.md)).
Skallet bygges videre til ett produkt med felles meny, «I dag» og søk ([beslutning 0003](docs/decisions/0003-ett-produkt.md),
kontrakten i [docs/produkt.md](docs/produkt.md)).

## Slik henger det sammen

```
nettleseren ── app.hofstad.net ── Worker hofstadnet-app ──┬─ /flylogg/… ── binding FLIGHTS ── Worker flights
                  │                  (src/index.js)        ├─ /vaeret/…  ── binding WX      ── Worker wx
                  └─ Access foran /<del>/api               └─ /status/…  ── binding STATUS  ── Worker hofstadnet-status
```

- **Ingen sti for tjenesten:** skallet sender `/vaeret/api/me` videre som `/api/me`, med tjenestens egen vert. Tjenesten
  ser de samme adressene som på egen adresse. Derfor bruker sidene relative adresser (`docs/grunnsti.md` i wx og
  flights, «Under en sti» i status/worker/README.md).
- **Videresendinger:** en `Location` fra roten (`/flyvaer`) eller til tjenestens egen vert får stien foran. Relative og
  `/cdn-cgi/` (innloggingen på verten) står urørt (`src/route.js`).
- **Innlogging:** Access-appen i [infra/](infra/README.md) står foran `/<del>/api` med samme Google-innlogging. Hver
  tjeneste godtar aud-en til appen i tillegg til sin egen (`ACCESS_AUD` med flere verdier) og avgjør selv hvem som får se
  hva.
- **Fra skallet:** forespørslene til delene har overskriften `X-HN-App`, så delene ikke sender dem videre hit igjen
  under overgangen fra de gamle adressene (docs/flytting.md).
- **Bare for nettleseren:** token-API, MCP og mottak fra andre tjenester (`blocked` i `src/parts.js`), og administrasjon
  og tokener i Konto (`COMMON_BLOCKED` i `src/route.js`), gir 404 her og brukes på tjenestens egen adresse. Stier med
  tomme ledd (`//`), `.`/`..` eller kodet punktum eller skråstrek slippes ikke gjennom (`canonical`).
- **Lagring i nettleseren:** delene deler opphav her, så nøklene har prefiks (`flylogg.`, `wx.`, `status.`), og
  service workerne gjelder bare sin sti. Valg som er lagret på de egne adressene, følger ikke med hit.

## Forsiden og «I dag»

Før innlogging viser forsiden delene og «Logg inn med Google» (`/api/konto/login`, bak Access her, som sender tilbake
til `/`). Etter innlogging viser `public/app.js` kort fra delene etter [produktkontrakten](docs/produkt.md):
`<del>/api/produkt/v1/kort` (delen henter favorittene selv fra Konto, ingenting fra nettleseren) og søket i Felles (fellespakken, `konto/shell/v1/search.js`) bruker `<del>/api/produkt/v1/sok?q=`.
Svarene slås sammen i nettleseren (`public/today.js`): høyst 4 kort per del (også kartet fra Været), ett hero-kort, høyst 8 treff per del. Kortene er widgeter personen setter opp selv med «Tilpass» (flytte, fjerne, legge til), lagret i Konto (`api/konto/prefs/forside` i rommet `app`), med ferdige oppsett å velge mellom, og uten eget oppsett står webkamera og favorittstasjonene øverst (docs/produkt.md).
Alt vaskes og vises med `textContent`, og lenker fra en del holdes inne i delens sti. Svarer ikke en del innen 1,5 s,
vises de andre. `/?demo` viser prøvedata uten innlogging, og `/?demo=ingen` viser siden for innlogget uten tilgang, og `/?demo=ny` en ny pilot med «Kom i gang» (docs/produkt.md).

Hvem man er, kommer fra `api/konto/me`, slått opp én gang og delt med toppfeltet og menyen (`mountShell({ me })`), så de aldri er uenige om innloggingen. Skallet spør Konto direkte (site `app`), og
den som har minst én del, er innlogget her, også en som bare har Flylogg. Forsiden har fire tilstander: innlogget
(kort og søk bare fra delene personen har, `sites` i svaret), ikke innlogget (401 eller sendt til innloggingen),
innlogget uten tilgang (403 fra Konto, med Logg ut), ukjent (feil, for mange kall eller tidsavbrudd, med
«Prøv igjen») og uten nett (oppslaget avvises uten svar: lenker til Flylogg og Været, som viser det de sist lagret).
Etter innlogging registreres `public/sw.js` med omfang `/`. Den lagrer bare forsiden og skallets egne filer
(`app-skall-v1`, nettet først med 4 s grense), så forsiden åpner uten nett. Delene, `/api/` og `/cdn-cgi/` går utenom
den (`addRoutes`), og Flylogg og Været har egne service workere under sine stier. Ingenting om personen lagres der. Svarer ikke en del med
kort, står det hvilken, ikke «Ingen kort ennå». Uten fellespakken står reservemenyen på egen linje på smal skjerm. `/?demo=feil` viser den siste. Når man
er innlogget, setter forsiden hintet `hn_innlogget` på hele domenet som `sso.js` i delene, og fjerner det før utlogging. Står hintet, skjuler `public/hint.js` (i `<head>`, før første bilde) landingssiden med
innloggingen til svaret er kommet, og menyen tegnes med en gang, så et bytte til forsiden ikke viser innloggingen først.
Er man ikke innlogget likevel, kommer landingssiden når svaret er der (eller etter 6 sekunder). «Logg ut» rydder også lokale data om brukeren som delene har meldt fra om (`local.js` i fellespakken), før Access logger ut.
Ukjente adresser gir `public/404.html` med lenke til forsiden, også når en del svarer 404 uten HTML på en side (ikke `api/`) som nettleseren ber om. Siden får samme toppfelt fra fellespakken som forsiden uten innlogging (`public/nf.js`). Svarer ikke en del, eller svarer den med feil uten egen feilside på en side nettleseren ber om, kommer `public/503.html` med «Prøv igjen», «Til forsiden» og Status; API-et under delen får 503.

## Personvern

Personvernet for hele appen (Flylogg, Været, Status og Kunnskap, også på de egne adressene) står på `/personvern/`, åpent uten
innlogging (bare norsk, som resten av appen) ([beslutning 0005](docs/decisions/0005-egen-personvernside.md)). Teksten
står i `src/personvern-tekst.js`, og `src/personvern.js` lager siden fra malen `public/personvern.html`. `/personvern`,
`/personvern.html` og `/privacy/` sendes til `/personvern/`. Delene lenker til ankrene `#felles`, `#flylogg`,
`#vaeret`, `#luftrom`, `#status` og `#kunnskap`, så de endres ikke. Bloggen på hofstad.net har sin egen side.

## Toppfelt og meny

Forsiden og kortene bruker klassene fra fellespakken (`hn-hero`, `hn-lead`, `hn-login`, `hn-features`, `hn-card`, `hn-btn`, `hn-foot`). `public/style.css` har bare det som er eget for app.

Toppfeltet, sidemenyen (PC) og bunnmenyen (mobil) kommer fra fellespakken i Konto (`konto/shell/v1/`, hofstadnet/account).
Skallet har egen binding til Konto (`ACCOUNT`, [beslutning 0004](docs/decisions/0004-direkte-binding-til-konto.md)):
filene, `/api/konto/me`, `/api/konto/prefs` (forsidens innstillinger, eget rom i Konto) og `/api/konto/meld` («Meld fra» i menyen, bare POST) går rett dit med
`site: 'app'` (`src/konto.js`), og delene spørres ikke. Access står foran `/api/konto` her (`infra/main.tf`), og Konto
sjekker JWT-en selv og tar e-posten bare derfra. På forsiden har menyen «Felles» og delene, og skallet henter ingen menyer der. Under `/<del>/` bruker delen
sin egen meny (`api/produkt/v1/meny`). Søk i Felles åpner et søkevindu over siden man står på. Reserven er `/sok`, som sender til forsiden med `?q=`, og
«Logg inn» går til `/api/login`, som sender til `/api/konto/login` (bak Access) og så til forsiden. `/konto/` sender via
`/api/konto/side` til Konto-siden under første del personen har, og resten av `/api/konto/` (tokener, eksport, admin)
brukes bare på delenes egne adresser. Svarer ikke Konto, står det enkle toppfeltet i `public/index.html`.

## Overgang

1. Felles toppfelt og meny fra fellespakken i Konto, styrt av sidene personen har tilgang til (i drift).
2. Tjenestene godtar skriving fra app.hofstad.net over bindingen. Det følsomme stoppes fortsatt her.
3. Engangsflytting av lagrede valg fra de gamle adressene.
4. De gamle adressene serverer en `sw.js` som avregistrerer seg selv.
5. flights.hofstad.net og wx.hofstad.net sender videre (301) til stien her, unntatt API og MCP med token, mottak og
   Konto-administrasjon. Én del om gangen.
6. Flylogg installeres på nytt fra denne adressen (deling fra telefonen).

Planen for overgangen fra de gamle adressene står i [docs/flytting.md](docs/flytting.md).

## Ny del

1. Tjenesten bruker relative adresser og har en Worker i samme Cloudflare-konto.
2. Legg delen i `src/parts.js` (id, binding, vert, navn, tekst, stier som skal stoppes, og `smoke`: åpne stier og stier
   Access skal stoppe), bindingen i `wrangler.jsonc` og id-en i `infra/terraform.tfvars`. Testene sjekker at de tre
   stemmer, og at delen har med seg kontrollen etter publisering.
3. Legg aud-en fra Access-appen (`tofu output access_aud`, eller planen etter apply) til i `ACCESS_AUD` hos tjenesten.

## Kommandoer

| Kommando | Når |
| --- | --- |
| `npm ci` | Etter kloning og etter endringer i `package-lock.json` |
| `npm run test:unit` | Etter endringer i `src/`, `infra/` eller `wrangler.jsonc` |
| `npm run dev` | Lokalt på http://localhost:4345/. Start `wrangler dev` i flights, wx og status/worker først, så kobles bindingene til dem. Åpne http://app.localhost:4345/ for å se fellespakken som under app; delene ser da `localhost`, så testbrukeren (`DEV_USER`) slipper inn |

## Publisering

[deploy.yml](.github/workflows/deploy.yml) tester på hver pull request og publiserer fra `main` i miljøet `production`
når `APP_HOSTNAME` er satt. Etter publiseringen sjekker `scripts/smoke.mjs` forsiden, hver del i `src/parts.js` (åpne
stier og at Access stopper API-et) og at fellespakken fra Konto kommer gjennom, ikke den tomme reserven. Før publiseringen
lagres versjonen som kjører. Kjører ikke den nye versjonen etterpå, eller feiler røyktesten, settes skallet tilbake til
den, og jobben feiler. Skallet har ingen database, så det går alltid an. [infra.yml](.github/workflows/infra.yml) lager Access-appen etter godkjenning. Oppsettet
første gang står i [infra/README.md](infra/README.md).

## Sikkerhet

Se [SECURITY.md](SECURITY.md).
