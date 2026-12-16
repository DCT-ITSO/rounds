# Troubleshooting

| Symptom | First checks |
| --- | --- |
| Login fails | Confirm the site, intended Supabase project and active profile. Ask an admin to verify access. |
| Room missing | Clear filters. Verify building, active room, weekday and schedule in Manila time. Check whether consecutive classes share an instructor. |
| Wrong check time | Compare the selected handoff with the form header. Stop before submitting and report the discrepancy. |
| Check unavailable | Refresh and look for an existing claim, completion or schedule change. |
| Save result unclear | Verify the record and connection before trying again. A photo upload warning can occur separately. |
| Pages reports zero artifacts | Inspect the build and upload logs for the same workflow run. Verify the artifact name and rerun the full workflow after correcting failures. |
| Android shows older screens | Compare installed version with the latest [Android build](ANDROID_BUILD.md). Web releases deploy separately. |
| No Android push | Check [implementation status](../plan.md) first. After rollout, verify OS permission, device preferences, network, registration and dispatch logs. |

When escalating, include app version, device, local time, steps and a redacted screenshot. Keep passwords, tokens, personal records and private photos out of tickets.
