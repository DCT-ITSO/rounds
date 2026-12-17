# Rounds Mobile implementation plan

Working checklist for the development team. Next up is **A2 — Android appearance and Back behavior**. GitHub Actions builds the debug APK. Android push delivery and a signed school release are pending.

Use the task IDs when requesting work, for example “Implement A1 and A2.” Check a box only after the acceptance check passes. Record the date, commit, evidence and remaining gaps in the progress log. Update the linked guides alongside each feature. Keep credentials and actual staff or classroom data out of these files.

## A — Android foundation

- [x] A0. Locate the existing Capacitor wrapper and confirm the package ID `com.rounds.campusit`. Electron remains the desktop client.
- [x] A1. Build a debug APK using GitHub Actions and the existing Pages Supabase configuration. Install it, sign in as staff and admin, and verify session recovery after restarting. Use designated demo records for changes.
- [ ] A2. Check the icon, splash screen, system bars and Android Back behavior. Back should dismiss an open panel before leaving a screen.
- [ ] A3. Register the Android app under school-owned Firebase. Request notification permission, register each installation, handle token refresh and detach it on logout or account change.
- [ ] A4. Send a test message to one phone. Confirm both permission acceptance and denial leave the room list usable.

**Exit** — A physical phone opens the test workspace and receives a test alert. B and C can proceed after A1 while school access is arranged.

Guides · [Installation](docs/INSTALLATION.md) · [Android build](docs/ANDROID_BUILD.md) · [Firebase](docs/FIREBASE_SETUP.md)

## B — Mobile interface

- [ ] B1. Streamline staff navigation to Home, Rounds, My checks, Alerts and More as the corresponding screens become available. Keep staff permissions and desktop workflows.
- [ ] B2. Show room, building, floor, handoff and status without truncating essential information. Compact the filters while preserving search and reset.
- [ ] B3. Check touch targets, light and dark themes, keyboard, camera, text scaling, scrolling and system insets.

**Exit** — At 320, 360, 390, 412 and 768 px, complete a sample check and navigate back without hidden actions. Repeat on Android hardware. The timetable may scroll horizontally within its grid.

Guide · [Staff manual](docs/STAFF_MANUAL.md)

## C — Room assignments

- [ ] C1. Open the exact round from its ID. After sign-in fetch current availability. Show room, floor, instructor, class, time and status before Accept or Dismiss.
- [ ] C2. Reuse the atomic claim operation. Dismiss leaves it available. Accept assigns the signed-in person and opens the existing questions. Only submission completes the inspection.
- [ ] C3. Add My checks, resume and release. Enforce ownership on the server and log releases. Refresh other clients.
- [ ] C4. Handle already claimed, completed, cancelled and outdated requests. Show the current assignee when available.

**Exit** — Two staff accept simultaneously. Only one succeeds. Release makes the check available again. An old notification cannot claim another handoff in the same room.

Guides · [Database](docs/DATABASE_SETUP.md) · [Staff manual](docs/STAFF_MANUAL.md)

## D — Scheduled notifications

- [ ] D1. Generate and reconcile today's rounds on the server even with every client closed. Preserve Asia/Manila dates and instructor handoff rules. The existing generator requires an active user. Design a restricted scheduler entry point.
- [ ] D2. Send due and reminder events through a Supabase Edge Function and Firebase Cloud Messaging. Include the round ID. Check eligibility and current state immediately before sending.
- [ ] D3. Send completion, assignment, release and issue events. Respect device preferences and expire stale requests.
- [ ] D4. Deduplicate by round, event occurrence and device. Retry temporary failures, retire invalid tokens and record results without exposing tokens.

### Proposed notification defaults

| Event | Example | Default |
| --- | --- | --- |
| Scheduled start | HR 304 needs to be checked | On |
| Accepted | John accepted HR 304 | Off |
| Completed | John checked HR 304 | Off |
| Released | HR 304 is available again | On |
| Overdue | HR 304 is overdue | On |
| Ending soon | HR 304 ends in 10 minutes and is still unchecked | On |
| Issue reported | HR 304 has a display issue | On |
| Issue resolved | The HR 304 issue was resolved | Off |

**Exit** — For a 7–10 AM test handoff, observe dispatch at 7 AM, overdue after 25 minutes and a reminder at 9:50 AM if unfinished. Complete early and verify later reminders stop. Repeat after rescheduling. Measure dispatch and handset arrival separately.

Guides · [Firebase](docs/FIREBASE_SETUP.md) · [Deployment](docs/DEPLOYMENT.md)

## E — Personal notification settings

- [ ] E1. Add per-device event toggles, building and room coverage, quiet hours and reminder timing.
- [ ] E2. Show permission status, Android sound and vibration settings, and a test alert action.
- [ ] E3. Add notification history with read and unread states. Recheck availability when reopening an alert.

**Exit** — Two phones on one account can use different preferences. A signed-out phone receives no new personal alerts.

Guides · [Staff manual](docs/STAFF_MANUAL.md) · [Troubleshooting](docs/TROUBLESHOOTING.md)

## F — Reliability and administration

- [ ] F1. Show offline state and preserve unsent observations per user and round. Revalidate ownership before retrying. Prevent duplicate submissions.
- [ ] F2. Add audited admin reassignment and missed-check reporting after agreeing on the late-check policy.
- [ ] F3. Revoke lost devices and stop alerts for archived staff. Check multiple phones, logout and account switching.

**Exit** — Disconnect during an inspection, reconnect after reassignment and confirm no answers overwrite another user's work.

Guides · [Admin manual](docs/ADMIN_MANUAL.md) · [Maintenance](docs/MAINTENANCE.md)

## G — Release and school acceptance

- [ ] G1. Run regression checks and the two-device scenarios above using synthetic records. Cover locked, background and closed app states, poor connectivity and denied permissions.
- [ ] G2. Build a signed release with school-controlled keys. Install over an earlier signed build, confirm login and push, and document the distribution route.
- [ ] G3. Rehearse recovery and complete the [turnover checklist](docs/TURNOVER_CHECKLIST.md) with school personnel.

**Exit** — School IT can independently operate, restore, build and update Rounds.

## Decisions to confirm before rollout

- Who receives reminders after a claim? Proposed default is the assignee, with unclaimed requests going to eligible staff.
- At class end, should a missed check still allow a late submission? Preserve current behavior until agreed.
- Who owns release signing, support and distribution? Choose the school distribution channel before issuing a production build.

## Progress log

| Date | Task | Evidence | Remaining work |
| --- | --- | --- | --- |
| 2026-12-16 | A0 and B baseline | [Architecture](docs/SYSTEM_OVERVIEW.md). Browser sample checked at 320–768 px. Room details truncated at 360 px. | A1 physical device build and B2 layout fixes |
| 2026-12-16 | A1 partial | Shared web and mobile build, Capacitor sync and asset checks passed with placeholder settings. All 14 Node tests passed. | Gradle stopped before compilation because Java was unavailable. Need Android SDK, test backend and device for sign-in and restart checks. |
| 2026-12-16 | A1 build verified | [GitHub Actions run 49745215397](https://github.com/DCT-ITSO/rounds/actions/runs/49745215397) built and uploaded Rounds-debug-1-1 from f7647de. | Install on a phone, verify both roles and restart. Use designated test records on the shared backend. |
| 2026-12-16 | B2 browser layout | Long room and course details wrap. Chrome sample showed 9 AM, 1 PM and 4 PM handoffs without row overflow at 320, 360, 390, 412, 640 and 768 px. | Verify search, filter reset and check submission on hardware. |
| 2026-12-17 | A1 and B2 phone check | User confirmed installation, admin sign-in and session recovery after swiping away and reopening Rounds. Room rounds → Open issues → Room rounds returned to readable checks. The downloaded ZIP matched the f7647de artifact checksum. | Search, filter reset and check submission remain unverified on hardware. |
| 2026-12-17 | Navigation with demo data | Local simulated staff and admin sessions returned to today's rounds and displayed 9 AM, 1 PM and 4 PM entries for the same room. All 14 regression tests passed. | Simulated sessions do not verify Android authentication. |
| 2026-12-17 | A2 implementation | Added a vector launcher and splash, native system bar insets and layered Back handling. All 15 tests and Capacitor sync passed. | Run the [A2 phone checks](docs/ANDROID_BUILD.md#a2-phone-checks) on the new APK before closing A2. |
| 2026-12-17 | A1 complete | User confirmed the staff account also stayed signed in after reopening the Android app built from f7647de. Both roles passed the phone test. | A2 appearance and Back behavior checks |
