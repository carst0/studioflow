# Backup And Restore Runbook

## Scope

This runbook covers the Studioflow Postgres database and the operational steps required to export, restore, and validate production data safely.

## Backup policy

- Primary datastore: managed Postgres backing the `backend/prisma/schema.prisma` models.
- Target cadence: at least daily snapshots. Higher-risk environments can move to hourly backups.
- Retention baseline: keep at least 30 days of backups and align the exact value with the business `dataRetentionDays` setting.
- Region tracking: record the active backup region in the business security settings (`backupRegion`).

## Before production changes

1. Confirm the latest scheduled backup completed successfully.
2. Export a fresh application-level compliance bundle through `GET /api/v1/business/compliance/export`.
3. Verify the current Prisma migration state with `npm run db:migrations:check` and `npm run db:migrate:deploy`.
4. Record the deployment timestamp, commit/build identifier, and operator.

## Restore procedure

1. Put the API into maintenance mode or otherwise stop writes.
2. Restore the latest known-good database snapshot in the managed Postgres provider.
3. Point a non-production validation environment at the restored database first.
4. Run:
   - `cd backend`
   - `npm ci`
   - `npm run db:generate`
   - `npm run db:migrate:deploy`
   - `npm run build`
5. Validate core data:
   - business profile loads
   - auth login succeeds for an active owner/admin user
   - clients, appointments, payments, and memberships return expected counts
6. Re-enable production traffic only after validation passes.

## Point-in-time export

- Use `GET /api/v1/business/compliance/export` for a business-scoped JSON export containing profile, staff, clients, services, appointments, payments, reviews, memberships, workflows, and recent audit logs.
- Use this export before high-risk deletes and before major migrations.

## Compliance delete flow

- Permanent client data deletion is available via `DELETE /api/v1/business/compliance/clients/:clientId`.
- This removes the client's memberships, reviews, appointments, payments, and the client record itself, then writes an audit event.

## Post-incident checks

1. Review recent audit events through `GET /api/v1/business/audit-logs`.
2. Confirm request/error logs include request IDs for the affected window.
3. Verify mobile telemetry events and crash reports resumed after recovery.
