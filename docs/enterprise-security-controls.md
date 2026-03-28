# Enterprise Security Controls

## Implemented controls

- Role-based access control for sensitive business administration routes.
- Audit logging for appointment, membership, payment, business profile, team, security, export, and delete actions.
- Business-scoped data export and permanent client-data deletion endpoints.
- Business security settings for SSO metadata, allowed email domains, security contact, retention, and backup metadata.
- Request IDs, structured logs, rate limits, security headers, and restricted CORS configuration.

## SSO readiness fields

Stored on the `Business` record and exposed through `GET/PATCH /api/v1/business/security`:

- `ssoProvider`
- `ssoEntryPoint`
- `ssoIssuer`
- `ssoAudience`
- `allowedEmailDomains`
- `securityContactEmail`

These settings provide a procurement/security control surface even before a full enterprise SSO login flow is implemented.

## Operational endpoints

- `GET /api/v1/business/team`
- `POST /api/v1/business/team`
- `PATCH /api/v1/business/team/:userId`
- `GET /api/v1/business/audit-logs`
- `GET /api/v1/business/security`
- `PATCH /api/v1/business/security`
- `GET /api/v1/business/compliance/export`
- `DELETE /api/v1/business/compliance/clients/:clientId`
