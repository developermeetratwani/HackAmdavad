# Amdavad Hacks 2027 — auth.md

> Self-contained agent authentication and registration guide for **https://amdavadhacks.com**.
> Amdavad Hacks 2027 does **not** operate an OAuth 2.0 Authorization Server or issue autonomous API keys. All authenticated operations use signed, `HttpOnly`, `SameSite=Lax`, `Secure` session cookies issued to human users or approved volunteers/organizers.

## Intended Agent Audience
- **Discovery & Research Agents:** AI assistants, search indexers, and answer engines gathering verified facts about Amdavad Hacks 2027.
- **User-Assisted Agents:** Agents helping a student, sponsor, or team member prepare an enquiry, check ticket status, or verify a QR pass.
- **Automated Verification Tools:** Read-only monitors checking health, OpenAPI specs, and discovery metadata.

## Public Read-Only Endpoints (No Authentication Required)
| Resource | URL | Format |
| --- | --- | --- |
| API Catalog (RFC 9727) | `https://amdavadhacks.com/.well-known/api-catalog` | `application/linkset+json` |
| OpenAPI 3.1 Spec | `https://amdavadhacks.com/openapi.json` | `application/json` |
| Service Health | `https://amdavadhacks.com/api/health` | `application/json` |
| Public Config | `https://amdavadhacks.com/api/config/public` | `application/json` |
| Markdown Pages | `GET /`, `/register`, `/join`, `/interest`, `/sponsor`, `/volunteer`, `/brochure` with `Accept: text/markdown` | `text/markdown; charset=utf-8` |
| LLM Summary & Full Docs | `https://amdavadhacks.com/llms.txt` · `/llms-full.txt` | `text/plain` |
| QR Ticket Verification | `GET https://amdavadhacks.com/api/verify?ticket={ID}&sig={SIG}` | `application/json` |
| Referral Code Check | `GET https://amdavadhacks.com/api/volunteers/validate?code={CODE}` | `application/json` |

## Registration & Provisioning Endpoints
No anonymous account creation or OAuth token exchange endpoints are offered. Human-initiated registration and enquiry endpoints are:

- **Early-Bird Interest:** `POST https://amdavadhacks.com/api/interest` (unauthenticated form submission; rate-limited to 10 requests / 15 min per IP)
- **Sponsor / Partner Enquiry:** `POST https://amdavadhacks.com/api/sponsor` (unauthenticated form submission; rate-limited to 10 requests / 15 min per IP)
- **Volunteer / Campus Ambassador Application:** `POST https://amdavadhacks.com/api/volunteers/register` (creates a **pending** application; manual organizer approval is required before referral links `/r/CODE` or dashboard access activate)
- **Hackathon Registration Checkout (₹99/person):** `POST https://amdavadhacks.com/api/register/initiate` (must be completed by a human via PhonePe checkout; issues a signed `ah27_pending_order` cookie to the initiating browser)

## Supported Authentication Methods & Credential Use
All protected routes use server-verified HMAC-SHA256 signed cookies (`HttpOnly`, `SameSite=Lax`, `Secure`) or a per-ticket HMAC signature:

1. **Ticket Access (`GET /api/ticket/{ticketId}`):** Pass the signed `?key={qrSignature}` from the confirmation email or hold the `ah27_ticket_session` cookie.
2. **Team Leader Portal (`/dashboard`):** Signed `ah27_leader_session` cookie issued via team lookup/checkout in the user's browser.
3. **Volunteer Portal (`/volunteer/dashboard`):** `POST /api/volunteers/auth` with volunteer code + passcode (`ah27_volunteer_session` cookie; requires admin-approved status for active referral tools).
4. **Organizer Admin Console (`/admin`):** `POST /api/admin/auth` with organizer passkey (`ah27_admin_session` cookie; strictly human-only — rate-limited to 8 attempts / 15 min per IP).

## Rate Limits & Safety Policy
- **Edge Rate Limit (Cloudflare):** Non-payment `/api/*` routes are capped at **10 requests / 10 seconds per IP**.
- **Application Rate Limits (MongoDB):** Applied across auth, verification, resend, interest, and sponsor routes (`429 Too Many Requests` with `Retry-After`).
- **Do Not:** Probe private admin routes, replay payment webhooks, or submit bulk automated registrations.
- **Contact:** `hello@amdavadhacks.com` · `tickets@amdavadhacks.com` · `sponsors@amdavadhacks.com`
