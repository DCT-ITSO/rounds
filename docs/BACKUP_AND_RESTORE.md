# Backup and restore

**Proposed procedure.** School IT must confirm retention, recovery targets and the available backup method before relying on it.

## Capture

- Record the project, timestamp, release commit and applied migrations. Confirm a recoverable database backup and verify which Auth records it covers.
- Back up private Storage objects separately, preserving paths in `round-photos`. Database photo references alone cannot restore the images.
- Inventory Auth settings, access policies, deployment variables, functions and scheduled jobs. Keep credentials in the school vault. Encrypt backups and restrict access.

## Rehearse before production recovery

1. Prepare an isolated target with outbound notifications and scheduled jobs disabled. Use approved test accounts and protect any personal data.
2. Restore the database using the chosen backup method. Restore matching Storage objects and configuration. Verify Auth identities match profile IDs before enabling access.
3. Compare record counts, sampled room timetables, completed checks, issue history and authorized photo access. Confirm staff cannot perform admin actions.
4. Record elapsed time, missing data and test results. Obtain school approval before switching production. Preserve the previous environment until acceptance.

Document the tested restore method, recovery point and responsible operator in the school's restricted operations record. See [maintenance](MAINTENANCE.md).
