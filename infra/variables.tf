variable "account_id" {
  description = "Cloudflare-kontoen. Fra repovariabelen CLOUDFLARE_ACCOUNT_ID."
  type        = string
}

variable "hostname" {
  description = "Adressen til den samlede siden. Fra repovariabelen APP_HOSTNAME."
  type        = string
}

variable "parts" {
  description = "Stiene til delene, samme som id i src/parts.js (testen i tests/unit/infra.test.mjs sjekker at de er like)."
  type        = list(string)
}

variable "session_duration" {
  description = "Hvor lenge en innlogging i Access varer."
  type        = string
}

variable "google_idp_id" {
  description = "Google-innloggingen i Access, som deles med de andre sidene. Fra repovariabelen GOOGLE_IDP_ID."
  type        = string
}

variable "state_passphrase" {
  description = "Passfrasen som krypterer state og planer. Fra GitHub-miljøet."
  type        = string
  sensitive   = true
}
