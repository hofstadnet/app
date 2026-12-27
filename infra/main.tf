# Cloudflare-ressursene til den samlede siden: bare innloggingen (Access). Workeren og domenet publiseres av
# deploy.yml. Ingen database: skallet lagrer ingenting.

# Samme Google-innlogging som Flylogg, Været og Status. Identitetsleverandøren eies av infra/ i flights; her brukes
# bare id-en. Access sjekker bare hvem man er; hver tjeneste avgjør selv hva personen får se (src/access.js der).
resource "cloudflare_zero_trust_access_policy" "login" {
  account_id       = var.account_id
  name             = "app: innlogging med Google"
  decision         = "allow"
  session_duration = var.session_duration
  include = [{
    login_method = { id = var.google_idp_id }
  }]
}

# Access står foran /<del>/api i hver del, som på tjenestenes egne adresser, og foran /api/konto (Konto-svaret til
# toppfeltet, src/konto.js). Forsiden og sidene til delene er åpne.
# Tjenestene godtar aud-en til denne appen i tillegg til sin egen (ACCESS_AUD med flere verdier).
resource "cloudflare_zero_trust_access_application" "site" {
  account_id                 = var.account_id
  name                       = "app"
  type                       = "self_hosted"
  domain                     = "${var.hostname}/${var.parts[0]}/api"
  destinations               = concat([for p in var.parts : { type = "public", uri = "${var.hostname}/${p}/api" }], [{ type = "public", uri = "${var.hostname}/api/konto" }])
  allowed_idps               = [var.google_idp_id]
  auto_redirect_to_identity  = true
  app_launcher_visible       = false
  session_duration           = var.session_duration
  http_only_cookie_attribute = true
  same_site_cookie_attribute = "lax"
  enable_binding_cookie      = false
  policies = [{
    id         = cloudflare_zero_trust_access_policy.login.id
    precedence = 1
  }]
}
