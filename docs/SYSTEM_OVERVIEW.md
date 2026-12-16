# Rounds system overview

Rounds helps campus IT check classroom equipment at instructor handoffs. Admins maintain rooms, schedules and accounts. Staff record observations. The [existing architecture guide](../SYSTEM_OVERVIEW.md) describes the shared client and data flow.

## Current system

- The web app runs on GitHub Pages. Electron and Capacitor package the same interface for desktop and Android.
- Supabase provides authentication, database access, live updates, private photos and staff provisioning.
- A signed-in client requests today's rounds. The database reconciles active schedules in Manila time. Consecutive classes with the same instructor do not automatically create separate checks.
- A claim identifies the person doing the work. Completion records observations. An issue may remain open after completion.

## Planned Android flow

A scheduled backend job prepares checks and sends eligible events through Firebase. Tapping a notification opens the specific round. The app checks availability before offering acceptance. Supabase remains responsible for assignment and completion.

Follow the [working plan](../plan.md) for delivery status and the [turnover checklist](TURNOVER_CHECKLIST.md) for school acceptance.
