# Infrastruktur (OpenTofu)

Access-appen foran `/<del>/api` på den samlede siden, som kode. Ingen database. Workeren og domenet publiseres av
[deploy.yml](../.github/workflows/deploy.yml).

Samme oppsett som Status: OpenTofu, provideren låst i `versions.tf`, state kryptert i R2-bøtta fra `TOFU_STATE_BUCKET`
under nøkkelen `app/terraform.tfstate`, og Google-innloggingen fra infra/ i flights (bare id-en).

## Flyt

[infra.yml](../.github/workflows/infra.yml): `check` på alle endringer, `plan` på `main`, `apply` etter godkjenning i
miljøet `cloudflare`, og `drift` hver mandag. `plan` og `apply` kjører bare når repovariabelen `TOFU_ENABLED` er `true`.
Etter apply starter publiseringen.

## Utenfor koden (gjøres én gang)

Repoet må være offentlig for å få miljøer på GitHub Free, som de andre sidene. Det har ingen hemmeligheter. Kjør
oppsettskriptet på PC-en, i mappen til repoet. Det lager miljøene `tofu-plan`, `cloudflare` og `production` (bare
`main`), passfrasen (vises én gang) og repovariablene. Det kan kjøres på nytt. Tokenene lager det ikke (se under).

```
gh auth login
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
```

Tokenene og rettighetene står bare i tokens.json i [hofstadnet/token-rotator](https://github.com/hofstadnet/token-rotator/blob/main/tokens.json), som er den eneste lista. Fornyeren lager dem som mangler, neste natt.
Skal de lages med en gang (første oppsett, eller når fornyeren står), kjøres `scripts/tokens.mjs` der med et
oppstartstoken (*Account API Tokens: Edit* og *Zone: Read*, utløp 1 dag), se `docs/drift.md` i token-rotator.

| Token | Hemmelighet | Miljø |
| --- | --- | --- |
| `app-tofu-read` | `CLOUDFLARE_API_TOKEN_READ` | tofu-plan |
| `app-tofu` | `CLOUDFLARE_API_TOKEN` | cloudflare |
| `app-tofu-state-read` | `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | tofu-plan |
| `app-tofu-state` | `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | cloudflare |
| `app-deploy` | `CLOUDFLARE_DEPLOY_TOKEN` | production |

`app-deploy` har
*Individual Workers Editor* bare for Workeren `hofstadnet-app`. Publiseringen oppdaterer ikke adressen (custom domain), som er
satt opp fra før: ny eller endret adresse gjøres med `npx wrangler deploy` fra PC-en med et token som har Workers
Scripts Write for kontoen og Workers Routes Write for sonen, og som slettes etterpå.

Tokenene for OpenTofu har Access-appene og -policyene, men ikke innloggingen (IdP). Repovariabler:
`CLOUDFLARE_ACCOUNT_ID`, `GOOGLE_IDP_ID` og `TOFU_STATE_BUCKET` kopieres fra hofstadnet/wx (`-SharedFrom`), og skriptet
setter `APP_HOSTNAME=app.hofstad.net` og `TOFU_ENABLED`. `DEPLOY_PAUSED=true` stopper publiseringen.

Etter første apply: legg aud-en til Access-appen (`access_aud`, står i planen og i Zero Trust → Access → Applications →
app) til i `ACCESS_AUD` i flights, wx og status (README.md, «Ny del»).
