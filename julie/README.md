# JULIE

A learning platform for students, teachers, admins and developers: courses, lessons, quizzes with server-side grading, XP / levels / streaks / badges, goals, timetable, progress, an AI tutor, subscriptions, an admin console and a developer console.

**One responsive web app** serves desktop and phone (bottom tab bar on phones; installable from the browser via the web manifest). There is no separate native iOS/Android app in this package.

```bash
# needs Node >= 22.18, nothing to install
export JULIE_DEV_SEED_PASSWORD='choose-a-password'
npm run seed && npm start          # http://localhost:3000  (users: student@ teacher@ admin@ developer@ example.test)
npm test                           # 93 tests
```

| Read | For |
|---|---|
| `docs/READINESS.md` | what is and is not verified (read before go-live) |
| `docs/DEPLOYMENT.md` | production setup, HTTPS, backups, integrations |
| `docs/SECURITY.md` | protections and known limits |
| `docs/STANDALONE.md` | commands and feature list |
| `docs/API.md`, `docs/DESIGN.md`, `docs/IMPLEMENTATION_STATUS.md` | reference |

Payments and the live AI provider are yours to connect (`.env.example`).
