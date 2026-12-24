# Amdavad Hacks 2027 — auth.md

> Auth.md agent registration and discovery document for **https://amdavadhacks.com**.
> Supports **anonymous** short-lived Bearer tokens scoped strictly to public read-only event metadata (`read:event`). Admin, volunteer, payment, and participant PII routes remain human-only via signed `HttpOnly` browser session cookies.

## Intended Agent Audience

- **Discovery & Research Agents:** AI assistants, answer engines, and search agents gathering verified Amdavad Hacks 2027 event facts.
- **User-Assisted Agents:** Assistants helping students, sponsors, or team members explore tracks, fees, brochures, or public endpoints.
- **Automated Health & Schema Monitors:** Read-only tooling checking OpenAPI, API Catalog, and service health.

## Discovery Metadata

- **OAuth Protected Resource Metadata (RFC 9728):** `https://amdavadhacks.com/.well-known/oauth-protected-resource`
- **OAuth Authorization Server Metadata (RFC 8414):** `https://amdavadhacks.com/.well-known/oauth-authorization-server`
- **API Catalog (RFC 9727):** `https://amdavadhacks.com/.well-known/api-catalog`
- **OpenAPI 3.1 Spec:** `https://amdavadhacks.com/openapi.json`

## Supported Registration Method: Anonymous

- **Identity Type:** `anonymous`
- **Registration Endpoint (`register_uri`):** `POST https://amdavadhacks.com/api/agent/auth`
- **Credential Type:** `bearer_token` (HMAC-SHA256 signed JWT-like token, **1-hour TTL**)
- **Scopes Granted:** `read:event` (strictly read-only; no database account creation, no emails sent, no PII/admin/payment access)
- **Claim / Human Escalation URI (`claim_uri`):** `https://amdavadhacks.com/register`

### Example Request

```http
POST https://amdavadhacks.com/api/agent/auth
Content-Type: application/json

{"identity_type": "anonymous", "agent_name": "research-agent"}
```

### Example Response (`201 Created`)

```json
{
  "token_type": "Bearer",
  "access_token": "<signed-token>",
  "expires_in": 3600,
  "scope": "read:event",
  "identity_type": "anonymous",
  "resource": "https://amdavadhacks.com"
}
```

### Using Credentials

Include the issued token in the `Authorization` header:

```http
Authorization: Bearer <access_token>
```

_(Note: Public read-only endpoints such as `/api/health`, `/api/config/public`, `/llms.txt`, `/llms-full.txt`, and `Accept: text/markdown` pages also work without a token.)_

## Human-Only Flows (Not Available via Agent Registration)

- **Hackathon Registration & Razorpay Checkout (₹99/person):** `POST /api/register/initiate` (human browser checkout)
- **Early-Bird Interest & Sponsor Enquiries:** `POST /api/interest` · `POST /api/sponsor` (form submission, 10 req / 15 min per IP)
- **Volunteer & Campus Ambassador Portal (`/volunteer/dashboard`):** Requires manual organizer approval + `POST /api/volunteers/auth` (`ah27_volunteer_session` cookie)
- **Organizer Admin Console (`/maxcheco`):** `POST /api/admin/auth` (`ah27_admin_session` cookie; passkey required, 8 attempts / 15 min per IP)

## Rate Limits & Safety

- **Edge Rate Limit (Cloudflare):** 10 requests / 10 seconds per IP on non-payment `/api/*` routes.
- **Registration Rate Limit:** 10 requests / 15 minutes per IP on `POST /api/agent/auth`.
- **Contact:** `hello@amdavadhacks.com` · `tickets@amdavadhacks.com` · `sponsors@amdavadhacks.com`
