# Firebase setup

**Planned in A3, A4 and D.** The repository has a conditional Google Services hook. Production push delivery has not been verified.

1. Have school IT create or designate a Firebase project under institutional control. Assign named administrators and document recovery access.
2. Register the Android application using the exact package ID `com.rounds.campusit`. Keep test and production environments distinguishable.
3. Supply the matching client configuration at `android/app/google-services.json` through the build environment. Keep service-account private keys exclusively on the backend.
4. Integrate the Capacitor push plugin. Handle permission denial, registration, token changes, sign-out and notification taps.
5. Configure the backend sender with restricted credentials. Keep device registrations private and validate active staff status before sending.
6. Send one test alert, then check foreground, background, locked screen and closed-app behavior. Record dispatch and arrival times and confirm the correct handoff opens.

Update this guide with the deployed function name, scheduler configuration and verified troubleshooting steps when implemented. See [notification defaults](../plan.md#proposed-notification-defaults).
