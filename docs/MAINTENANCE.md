# Maintenance

Proposed cadence for school IT. Assign an owner and backup operator at [turnover](TURNOVER_CHECKLIST.md).

- **Each release** — Review migrations and compatibility, test in isolation, verify [backups](BACKUP_AND_RESTORE.md), record the release and check the deployed screens. Update affected guides and [plan](../plan.md).
- **Weekly** — Check failed deployments, function errors, storage usage and backup completion. Review unresolved issues with the IT lead.
- **Each term** — Review staff access and active schedules. Rehearse recovery and verify a second operator can build and deploy.
- **On staff departure or device loss** — Disable affected access as appropriate, review sessions and rotate exposed credentials. Verify the former user cannot access private records.
- **After push rollout** — Monitor scheduler runs, failed sends and duplicate alerts. Test one authorized device after changes and verify lost-device revocation.

For incidents, record impact, affected version, recovery action and verification. Use the [troubleshooting guide](TROUBLESHOOTING.md) for initial checks.
