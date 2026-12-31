# Aptitude prep: Go + React migration

## Intent
Move the quiz app to a Go backend, a React frontend and SQLite, organised by topic instead of by company.

**Non-goals:** new features, accounts, deployment, new questions.

## Approaches
| Option | Trade-off |
|---|---|
| **A. Go API + React; server samples questions, browser runs timer, scoring and abstract generator (chosen)** | Small API, existing generator logic is reused |
| B. All quiz sessions on the server | Hides answers, but adds session state a self-study app does not need |
| C. Go only serves questions.json to React | Least work, but no real layers or database |

## Layout
```
backend/
  cmd/server/            wiring; serves /api and frontend/dist
  internal/handler/      HTTP, input validation
  internal/service/      sampling, mock assembly, stats
  internal/repository/   SQL
  internal/model/
  migrations/  seed/  data/aptitude.db
frontend/src/            pages/ components/ api/ lib/
```
Calls go handler -> service -> repository only. Go uses net/http and modernc.org/sqlite (no C compiler). React uses Next.js (static export), TypeScript, Tailwind and shadcn/ui, with no state library (changed 2026-12-31).

## Data
- `topics(id, name, group_name)`
- `questions(id, topic_id, pool[practice|mock], difficulty[normal|hard], context, text, options JSON, answer, explanation, fixed_order)`
- `personality_items(id, text, trait, key)`
- `notes(id, topic_id, title, html, sort)`
- `answers(id, at, mode, topic_id, question, explanation, chosen, correct, ok, sec)`

## Topics
- **Technical** (Notion "Spaced Repetition" board): DSA, Java, JavaScript/TypeScript, Python, Database, Devops, Computer Networking, Operating System, System Design, AI/ML
- **Aptitude:** Numerical, Verbal, Abstract, Critical Thinking, Personality
- **Other:** Security

Company questions, company notes and the company section of the mocks are dropped. They remain in git history.

Only topics with content are shown. Each question gets one topic.

## API
| Route | Purpose |
|---|---|
| GET /api/topics | topics with question counts |
| GET /api/questions?topic=&n=&difficulty= | random practice set |
| GET /api/notes?topic= | study notes |
| GET /api/mocks | mock list |
| GET /api/mocks/{id} | sections with sampled questions |
| POST /api/answers | log answers (size capped) |
| GET /api/stats | accuracy per topic |

## GUI
The screens will be redesigned. That design is agreed separately before any screen is built.

## Behaviour
- Kept: instant feedback in training, timed sections, mistake review, personality profile, keyboard shortcuts.
- Mocks: "Cognitive" (was Momo), "Personality + abstract" (was AlphaSphere), "Technical" and "Technical hard" (were Acme). Same counts and timings.
- "Technical" draws 22 technical and 3 numerical questions (25 in 10 min); the fixed share of 4 scenario questions is dropped. Questions from one scenario stay together.
- Notes keep their text except company-specific parts.
- The server listens on 127.0.0.1 and serves only the built frontend and /api.

## Migration and safety
- Commit the current folder on a new branch before any change.
- The importer loads questions.json and answers.jsonl and can be re-run on an empty database without duplicates.
- Browser localStorage stats are not copied; stats come from the imported answer log.
- Old files are removed only after you have tried the new app.

## Done when
- `go test` and the frontend build pass.
- Question, note and answer counts in the database match the source files.
- Every screen works in the browser.
