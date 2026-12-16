# Deployment

1. Record the release commit and last working version. Run `npm ci`, `npm test` and `npm run web:build` against test configuration. Verify staff and admin workflows with demo records.
2. Review [database changes](DATABASE_SETUP.md) separately. Back up before production changes. Confirm compatibility with installed clients. Pages does not apply SQL or deploy Supabase functions.
3. In GitHub, select GitHub Actions as the Pages source. Check repository variables `ROUNDS_SUPABASE_URL` and `ROUNDS_SUPABASE_PUBLISHABLE_KEY`. Only use public client configuration.
4. Push the reviewed release to main or manually run the [Pages workflow](../.github/workflows/deploy-pages.yml). Verify the build, artifact upload and deployment for the same commit.
5. Open [Rounds](https://dct-itso.github.io/rounds/) in a fresh session. Confirm sign-in, role, rooms and timetable without submitting a live check.

For a frontend regression, redeploy a known compatible revision. Handle database recovery separately with [school IT](BACKUP_AND_RESTORE.md). Android needs its [own build](ANDROID_BUILD.md). Add scheduler deployment instructions after D is tested.
