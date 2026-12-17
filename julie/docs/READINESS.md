# Readiness report (read this before go-live)

This is an honest statement of what was verified, not a certification. Nobody has audited this system independently; treat "approved for deployment" as **your** decision after the checks below.

## Verified (evidence is in the repository)
| Area | Evidence |
|---|---|
| Backend behaviour | `npm test`: **93 tests pass** (domain rules, every feature, permission matrix over all guarded routes, CSRF, production configuration, backup/restore) |
| Real browser journeys | `e2e/browser-e2e.py`, `browser-e2e-extra.py`, `auth-shots.py`, `role-dashboards.py` pass in Chromium with no unexpected console errors (student, teacher, admin and developer flows, phone width, light and dark theme) |
| Startup guard rails | Production refuses to start without an API-key pepper; seeding refused in production (tested) |
| Data safety | Backup command and restore compared by table counts (tested) |
| Look and feel | Dark-navy/blue design following the supplied reference screens (see `docs/screenshots/`) |

## Not verified
- **Live payment provider** (only signed test webhooks) and **live AI provider** (only a fake provider).
- **Docker image** (never built), **HTTPS/reverse-proxy setup**, systemd unit, backups on your disk.
- **Real phones and other browsers** (only Chromium; the "mobile app" is this responsive web app, installable from the browser. No native iOS/Android app exists).
- **Performance and capacity** (no load test), **multi-instance use** (unsupported), **accessibility audit** (keyboard focus and labels were considered, no formal review).
- **Independent security testing.** The tests above are mine, written alongside the code.
- Firebase auth, email verification, password reset, MFA (not built).

## Gaps compared with the reference mock-ups
Photos in news/courses and profile pictures (no image upload for them); Google/Facebook sign-in and "Forgot password" (no backend for either); biometric/PIN/2FA settings (a browser cannot offer them); "time spent" (not tracked; XP per day is shown instead); revenue in UGX and mobile-money accounts (amounts use the plan currency; payment methods are shown as not connected until you integrate a provider); admin bell badge.

## Suggested pre-launch checklist
1. Deploy to a staging server over HTTPS; run through each role by hand.
2. Connect your payment provider in test mode; confirm a payment, a replayed webhook and a refund behave.
3. Set the AI variables; send a few messages as a free user and watch the daily limit.
4. Take a backup, restore it to a second machine, and sign in.
5. Have someone independent review `docs/SECURITY.md` and probe the staging site.
6. Decide who is on call and where logs go.
