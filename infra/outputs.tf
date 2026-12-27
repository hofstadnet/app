# Ikke hemmelig. Legges inn i ACCESS_AUD hos delene (README.md, «Ny del»).
output "access_aud" {
  value = cloudflare_zero_trust_access_application.site.aud
}
