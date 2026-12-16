# Supabase database setup

For an existing project, compare applied SQL with release records and take a [backup](BACKUP_AND_RESTORE.md). Apply only missing changes. Stop if the current state is unclear.

## Fresh test project

Run [schema.sql](../schema.sql) first. Apply the files in [migrations](../supabase/migrations/) once each in this order. The first filename uses a shorter date format.

1. `20261115_client_integration.sql`
2. `20261115120000_admin_data_management.sql`
3. `20261115130000_limit_round_generation_to_today.sql`
4. `20261116120000_prevent_schedule_overlaps.sql`
5. `20261118120000_reconcile_rounds_and_staff_claims.sql`
6. `20261118130000_replace_selected_schedules.sql`
7. `20261214090000_save_room_plan.sql`
8. `20261214120000_preserve_completed_handoffs.sql`

Create the first administrator in Supabase Auth. New profiles default to staff. A trusted project operator must verify the account ID and set its role to `admin` in `public.profiles`. Verify row-level security and private access to the `round-photos` bucket.

From the repository root, run `npx supabase login` and then `npx supabase functions deploy create-staff --project-ref <target>` with the intended project reference substituted. Keep service credentials in Supabase.

Run [SQL regression checks](../test/rounds-regression.sql) only on a disposable project. Test staff creation, permissions, schedule conflicts and simultaneous claims with two demo accounts. Record results and migration versions before [deployment](DEPLOYMENT.md).
