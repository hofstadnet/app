# Ett produkt: kontrakten mellom skallet og delene

Hvordan skallet på app.hofstad.net og delene (Flylogg, Været, Status og senere andre) henger sammen. Valget står i
[beslutning 0003](decisions/0003-ett-produkt.md). Konseptet med skisser: https://claude.ai/artifact/MQQX6kC7KZ8G8qevTpbrh4

## Hvem eier hva

| Del | Eier | Hvor |
| --- | --- | --- |
| Landingsside, «I dag», reserven `/sok`, lista over delene | Skallet | dette repoet |
| Toppfelt, meny og søkevinduet (Søk i Felles, over siden man står på) | Fellespakken | account |
| Toppfelt, meny (sidemeny på PC, bunnmeny på mobil), farger, bakgrunn, tema, ikoner | Fellespakken | `hofstadnet/account` |
| Sidene i hver del, og meny, kort og søk for delen | Tjenesten selv | flights, wx, status, account |
| Én side per sted (vær, webkamera, luftrom, turer) | Flylogg, som eier startstedene | flights, henter fra wx og luftrom over binding |

## Lista over delene

`src/parts.js` har én oppføring per del: `id` (prefikset), `binding`, `host`, `name`, `about`, `icon` (navnet på ikonet
i fellespakken), `order` og `blocked`. Rekkefølgen følger `order`. Lista over delene i menyen på forsiden står i
fellespakken (`PARTS` i `shell.js`), og forsiden henter ikke menyene til delene. Kort og søk hentes bare fra delene
personen har (`sites` i `api/konto/me`).

## Endepunktene hos hver del

Skjemaet er [contracts/produkt/v1.json](../contracts/produkt/v1.json). Delene har en kopi og en test mot den, og
kopiene holdes like med dette.

Alle `href` er relative til delens prefiks og løses som `new URL(href, '/<id>/')`, så `turer`, `#/tur/12` og `?fav=1`
virker. En del som er én side med ruter etter `#`, bruker `#/…`.

Alle ligger under `api/produkt/v1/` hos tjenesten, altså `/<id>/api/produkt/v1/…` gjennom skallet. De står bak
innloggingen, svarer bare med det brukeren har tilgang til, og gir JSON med `Cache-Control: private, max-age=60`.
Feil eller tidsavbrudd (1,5 s) betyr at delen hoppes over, aldri at skallet feiler.

### `meny`

Brukes av delen selv når den står under `/<del>/` (sidemenyen og bunnmenyen der) og av Konto-siden. Forsiden på app
bruker den ikke.

```json
{ "v": 1, "items": [ { "id": "turer", "label": "Turer", "href": "turer" }, { "id": "logg", "label": "Logg tur", "href": "logg", "primary": true } ] }
```

- `icon` (valgfri) er navnet på et ikon i fellespakken (`konto/shell/v1/icons.js`).
- `group` (valgfri, høyst 30 tegn) er overskriften punktet står under, som «Meg» og «Fellesskap» i Flylogg. Gruppene
  vises i den rekkefølgen de først dukker opp, og punkter uten `group` står øverst uten overskrift. Hvert punkt bør ha
  `icon`, så menyen ikke blir flat.
- `href` er relativ til delens prefiks. Høyst 14 punkter. `primary` (høyst ett) blir den fremhevede knappen øverst i
  sidemenyen og pluss-knappen i bunnmenyen. På mobil står `primary` og de punktene som har `tab: true` (høyst tre), ellers de tre første, i bunnmenyen, og resten under
  «Mer» med de samme gruppene.
- Valg som står i menyen, gjentas ikke som faner eller knapperad på siden. Faner som bytter visning av samme innhold
  (Liste, Kart, Begge) er greit.
- Tom `items` betyr at brukeren ikke har tilgang til delen.

### `kort`

```json
{ "v": 1, "cards": [ { "id": "favoritter", "title": "Favoritter nå", "priority": 80, "kind": "list", "href": "#favoritter",
  "rows": [ { "label": "Heia", "value": "4 (6) NV", "tone": "ok" } ] } ] }
```

- `kind`: `list` (høyst 5 `rows`), `stat` (`value`, `unit`, `note`), `status` (`tone`, `note`) eller `map` (kart, se under).
- En rad i `list` kan ha `href` (relativ til delens prefiks), så raden åpner det den viser.
- `list` kan også ha `stations` (høyst 5), så stasjonene ser ut som stasjonskortet i Været: retningsringen med
  sektorene, navnet med en kort linje (retning, hvordan den passer, temperatur, alder) og vind og kast. Felt: `label`,
  `href`, `tone`, `wind`, `gust` (m/s), `dir` (grader, der vinden kommer fra), `sectors` (`from`, `to`, `q`: `good` eller
  `marginal`), `fit`, `temp` (°C), `age` og `flag`. `rows` står der likevel, så et eldre skall viser radene.
- Alle kort kan ha `images` (høyst 3): `src`, `label` og `href`, som siste bilde fra webkameraene. `src` er relativ til
  delens prefiks, så bildet alltid kommer fra egen opprinnelse (CSP `img-src 'self' blob:`, der blob: er bildene vinduet fra delen henter selv). Bildene lastes når kortet
  nærmer seg skjermen, og ett bilde som ikke kommer, viser bare navnet.
- `viewer` (valgfri) er en modul rett under delens prefiks, som `overlay.js`. Da åpner et klikk på en stasjon eller et
  bilde med `id` et vindu oppå siden i stedet for å bytte side: skallet laster modulen (`import('/<del>/<viewer>')`) og
  kaller `open({ kind: 'station', id, href })` eller `open({ kind: 'images', items: [{ id, label, timeline, station }], index,
  title })`. Med mus viser `peek({ kind: 'station', id }, element)` en oversikt ved peking og gir en funksjon som skjuler
  den. Delen henter selv det vinduet viser, med samme tilgang som ellers. Gir `open` false eller feiler modulen, følger
  skallet lenken. Ctrl/Cmd-klikk åpner lenken som vanlig. Stasjoner og bilder har `id` (delens egen), og bilder kan ha
  `timeline` når kameraet har bilder bakover, og `station` (stasjonen kameraet hører til), så delen kan hente
  kameraet med kreditering, kilde og deling som på sin egen side.
- `map` (med `kind` `map`) er `{ module, ids }`: en modul rett under delens prefiks (som `mapcard.js` i Været) og
  høyst 20 id-er (favorittene). Skallet laster modulen (`import('/<del>/<module>')`) og kaller `mount(boks, { ids })`,
  som lager kartet i boksen og gir en funksjon som stopper det. Delen henter selv det kartet viser, med samme tilgang
  som ellers, og bruker sitt eget kart (Været: samme bakgrunnskart, zoom, fullskjerm og vindmerker som i Været).
  Skallet stopper kartet før forsiden tegnes på nytt. Feiler modulen, står «Fikk ikke vist kartet nå». Et eldre skall
  viser ikke kortet. Fra 1200 px tar kartet to kolonner, som webkameraet.
- Skallet sender ingenting fra nettleseren med kortene. Favoritter og andre valg henter delen selv for den som er
  logget inn (Været fra Konto, `api/konto/prefs`), så en annen pilot på samme PC aldri får sine. Uten favoritter gir
  delen et rolig kort som forklarer hvordan man legger dem til.
- Tid: «I dag» viser kortene som har kommet etter 1,5 s, og legger til kortene fra en del som svarer senere (opptil 8 s)
  når de kommer, med «Henter kortene fra …» imens. Først når en del ikke har svart på 8 s eller svarer med feil, står
  det «Fikk ikke hentet kortene fra …». Valgene i Konto (oppsettet og «hoppet over») hentes samtidig med kortene.
- `tone`: `ok`, `warn`, `bad` eller `calm`. Skallet velger fargene.
- `priority` 0–100 avgjør rekkefølgen i «I dag» når personen ikke har satt opp forsiden selv. Høyst 4 kort per del.
- Et kort med `hero: true` (høyst ett, og bare når det er viktig nå) vises stort når det står øverst, med `action`
  (`label`, `href`).

#### Forsiden med widgeter

Hvert kort er en widget personen kan flytte, fjerne og legge til igjen med «Tilpass» på «I dag» (dra i håndtaket,
eller pilene med tastatur). Nøkkelen er `<del>:<id>`, så gi kortene en fast `id`. Bildene i et kort (webkamera) blir en
egen widget, `<del>:<id>-kamera`, og uten eget oppsett står webkameraet øverst og stasjonskortet det kom fra rett under:
været er det viktigste på forsiden. Resten følger `priority`. En ny pilot får i tillegg «Kom i gang» (nøkkel `hn:start`)
som nummer to: bare det første kortet står over den, og bare når det er fra Været (webkameraet når det finnes, ellers
det første stasjonskortet). Har en ny pilot webkamera, står altså stasjonskortet det kom fra rett under «Kom i gang», ikke
rett under kameraet (`arrange()` i `public/today.js`). Uten kort fra Været står «Kom i gang» øverst. En ny pilot ser ikke
de tomme kortene (rolig status uten tall, rader, stasjoner, bilder eller knapp, som «Ingen favoritter ennå»): stegene
sier det samme.

- Oppsettet lagres i Konto under nøkkelen `forside` i rommet `app` (`PUT api/konto/prefs/forside` på app, over
  bindingen til Konto), som `{ "v": { "order": [nøkler], "hide": [nøkler], "preset"? } }`. Det følger personen mellom
  enheter og avhenger ikke av hvilke deler personen har. «Tilbake til standard» lagrer `{ "std": true }`.
- Eldre kopier hos delene (`<del>/api/konto/prefs/forside`, fra før bindingen) leses bare når app ikke har noe: den
  nyeste flyttes til app, og kopiene slettes.
- Svarer ikke app sin `api/konto/prefs`, er «Tilpass» sperret, så standard ikke skriver over det personen har.
- Kort som ikke står i `order` (nye fra delene), kommer etter dem personen har ordnet, så ingenting nytt forsvinner. Kort
  som mangler når man lagrer (delen svarte ikke), står igjen i oppsettet der de sto.
- Ferdige oppsett øverst i Tilpass (`PRESETS` i `public/today.js`): Vær først, Kart først, Sammenlign steder (bare
  stasjonskort, webkamera og kartet), Enkel (ett kort fra Været og ett fra Flylogg) og Flylogg først. Et valgt oppsett lagres som `preset` og
  regnes ut fra kortene hver gang. Flytter personen noe selv, blir det «Eget oppsett».
- Feiler lagringen, blir man stående i Tilpass med en melding.
- På brede skjermer bruker «I dag» hele bredden, og kortene pakkes som murverk (hver tar så mange rader på 4 px som
  høyden trenger), så korte kort ikke lager hull. Webkameraet tar to kolonner fra 1200 px.

#### `steps`: «Kom i gang»

`kort` kan også ha `steps` (høyst 5), stegene en ny bruker bør gjøre i delen. Skallet viser dem som widgeten «Kom i gang»
på «I dag», i rekkefølgen delene står i (`order`): én linje med fremdrift og neste steg, og hele lista under «Alle steg».

```json
{ "v": 1, "cards": [], "steps": [ { "id": "omrade", "title": "Velg området du flyr i", "label": "Velg område", "href": "flyvaer", "done": false, "note": "…" } ] }
```

- Delen avgjør selv når et steg er gjort (`done`), ut fra det den alt lagrer. Ingen nye lagre for det samme.
- Steg kommer bare fra delene personen har, så en som bare har Været, får bare Værets steg.
- Hopp over lagrer skallet i Konto hos delen (`PUT <del>/api/konto/prefs/komigang` med `{ "v": ["id", …] }`), så valget
  følger personen og aldri ligger i nettleseren. «Skjul alt» hopper over resten. Når alt er gjort eller hoppet over,
  blir «Kom i gang» borte. Feiler lagringen, står steget igjen med en melding.
- Kortene hentes uten mellomlager (`cache: no-cache`), så et steg man nettopp har gjort, er ferdig når man kommer tilbake.
- I dag: Været (`omrade`, `favoritter`) og Flylogg (`synlighet`, `forste-tur`, `klubb`). `/?demo=ny` viser en ny pilot.

### `sok?q=`

```json
{ "v": 1, "hits": [ { "kind": "sted", "label": "Heia", "sub": "Startsted · 620 moh", "href": "sted/heia" } ] }
```

- `q` er minst 2 tegn. Høyst 8 treff. Søkevinduet i fellespakken slår sammen treffene fra alle delene.

### `eksport`

«Last ned alt ditt» på Konto › Innstillinger. Delen gir sine egne data om personen, og Konto-siden legger dem under
`<part>/` i én ZIP sammen med `konto/konto.json` (README i hofstadnet/account).

```json
{ "v": 1, "part": "flylogg", "name": "Flylogg", "readme": "…", "files": [
  { "path": "flylogg.json", "json": { } }, { "path": "turer.csv", "text": "…" },
  { "path": "spor/2026-06-01_tur.igc", "href": "api/produkt/v1/eksport/spor/t1" } ] }
```

- Hver fil har `path` (relativ, med `/` mellom mappene, uten `..`) og én av `json`, `text` eller `href`. Små filer står
  i svaret. Store hentes én og én fra `href` (relativ til delens prefiks), så verken delen eller nettleseren må ha alt i
  minnet samtidig.
- Bare personens egne data: aldri andres turer eller navn, og aldri tokener, økter, e-post eller nøkler. Uten tilgang er
  `files` tom. `Cache-Control: private, no-store`.
- En del uten egne data om personen trenger ikke endepunktet (404 er greit). Flylogg har det, og Været har det for
  varslene i nettleseren (`varsler.json`, uten adressen hos push-tjenesten). Status og Kunnskap har ingen egne data om
  personen (valgene ligger i Konto).

### `varsler`

«Varsler» på Konto › Innstillinger (README i hofstadnet/account, beslutning 0008 der). Kategoriene og av/på står i
Konto (`src/alerts.js`); delen gir det som er aktuelt nå for personen, og hvor mange enheter som får varsler i
nettleseren fra den.

```json
{ "v": 1, "part": "flylogg", "devices": 0, "items": [
  { "id": "utstyr-w1-sjekk", "category": "utstyr", "title": "Sjekk av vingen", "due": "2027-02-01", "tone": "warn",
    "note": "12 t siden sist", "href": "#/utstyr" } ] }
```

- `category` er id-en til kategorien i Konto. Konto-siden viser bare radene for kategoriene som er på.
- `tone`: `bad` forfalt, `warn` snart, `ok` noe godt (som en favoritt som kan passe), `calm` til orientering. Siden
  sorterer forfalt først, så etter `due`.
- Høyst 20 rader, bare personens egne. `devices` er valgfri og aldri adressene hos push-tjenesten.
- Konto-siden spør bare delene på samme opprinnelse: alle på app.hofstad.net, ellers delen man står i. 1,5 s, ellers
  hoppes delen over. En del uten noe å vise trenger ikke endepunktet (404 er greit).
- Været har det (favorittene i morgen og enhetene). Flylogg får det med påminnelsene om utstyret.

## Regler

- Bare tekst og tall i svarene. Skallet bygger elementene med `textContent` (Trusted Types).
- Ingen navn på kilder uten åpent API i svarene, med mindre de allerede vises i delen.
- Logger har aldri søketeksten, bare delens id, status og tid.
- Kontrakten får nytt versjonsnummer (`v2/`) hvis den endres slik at gamle svar ikke lenger passer.

## Rekkefølge

1. Kontrakten (dette dokumentet).
2. Samtidig: fellespakken med toppfelt, meny og farger; skallet med landingsside, «I dag» og søk på prøvedata; delene
   lager `meny`, `kort` og `sok`.
3. Delene tar i bruk fellespakken: Status, så Været, så Flylogg. Flylogg går over til de felles fargene og skriften.
4. Én side per sted og ett kart med lag fra alle delene.
5. Flytting av lagrede valg. Om de egne adressene skal sende videre, avgjøres for seg.
