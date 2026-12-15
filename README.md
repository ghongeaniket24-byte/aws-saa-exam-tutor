# AWS SAA-C03 Exam Tutor

A free, open-source study app for the **AWS Certified Solutions Architect – Associate (SAA-C03)** exam.
Built for a 13-day sprint, useful for any timeline. Anyone can register and use it — no Muse account, no paywall.

**Live app:** https://aws-saa-exam-tutor.vercel.app

<!-- Screenshots: add docs/dashboard.png, docs/flashcards.png, docs/quiz.png, docs/admin.png -->

## Features

- **Study-plan generator** — exam date + hours/day + mode (**cram / builder / deep**) → a day-by-day task list with check-offs, weighted to the four exam domains (Secure 30% · Resilient 26% · High-Performing 24% · Cost-Optimized 20%), ending with timed practice exams.
- **Dashboard** — exam countdown, today's tasks, plan/flashcard/quiz progress.
- **Flashcards** — 40 cards across all domains (10 each). Front shows the acronym + full form; back gives a plain-English definition, what it does, the exam trap, and key-term definitions. Mark *known / still learning*, mastery tracking, plus your own custom cards.
- **Acronym Arcade** — a 2–3 minute daily memory game: 10 acronyms a day in mixed modes (pick the full form, pick the acronym from its definition, type-the-full-form hard mode), instant teaching feedback, Leitner spaced repetition (misses resurface tomorrow, mastered terms fade to weekly/monthly), streak counter, points, and a match-pairs mini-game.
- **Installable PWA** — add to iOS/Android home screen (manifest, icons, service-worker offline shell).
- **Glossary** — 160 terms with full forms, zero-assumed-knowledge definitions and exam relevance, searchable and grouped by domain. Every acronym in the app (VPC, NACL, IAM…) is underlined: tap or hover it anywhere for its definition.
- **Stepped quiz levels** — a 170-question original bank (written for this app in the style of the official exam guide; no leaked exam questions): **Easy** 20 · **Medium** 50 · **Hard** 100 (take in sets of 10, progress auto-saves and resumes) · **Very Hard — Exam Simulation**: exactly 65 questions, 130-minute timer, domain-weighted like the real exam, explanations locked until submission, estimated scaled score vs the 720 pass mark, full review after. Best scores and progression (≥80% suggests the next level) tracked per user; teaching explanations expand every acronym.
- **Labs** — learn by building. Six **architecture-simulator scenarios** (VPC design, highly available web tier, S3 lockdown, disaster-recovery strategy, cost optimization, database choice): place components, configure settings, or pick designs for client briefs, with plain-English feedback on every choice. Plus six **guided hands-on labs** (EC2, S3 website, VPC from scratch, IAM, RDS Multi-AZ, CloudWatch alarms) to build the real thing in your own AWS Free Tier account — step-by-step with cost warnings, mandatory cleanup, and check-your-work questions. Progress tracked per user.
- **Cheat sheets** — must-know traps, the which-service map, numbers to memorize, and an exam-day checklist.
- **Per-topic learning resources** — every plan task, flashcard and quiz explanation has an expandable “📚 Learn this” section with 1–3 concrete links (official AWS docs, free Skill Builder, Tutorials Dojo cheat sheets, freeCodeCamp). The Resources page is organized by exam domain and topic. All URLs verified live.
- **Verified free resources** — freeCodeCamp full course, AWS Skill Builder free 20-question official set, Tutorials Dojo study path + cheat sheets, Anki SAA-C03 deck, official exam guide.
- **Accounts** — register with name/email/password, get a unique learner ID (`SAA-0001`, …), 30-day sign-in, per-user private history across phone and laptop.
- **Admin dashboard** — the first registered account becomes Admin/Owner: total users, active today/week, plans and tasks, average quiz score, 14-day signup chart, activity breakdown, per-user detail, live activity feed, promote/demote admins. Non-admins are blocked server-side.

## Stack

- **Next.js** (App Router) on **Vercel**
- **Data:** a single private Vercel Blob JSON document, read/written only from server API routes with the server-only `BLOB_READ_WRITE_TOKEN` (auto-injected when a Blob store is connected to the project). Passwords are scrypt-hashed with per-user salts; sessions are httpOnly cookies with hashed tokens stored server-side.
- The document mirrors the relational schema in [`supabase/migrations/0001_saa.sql`](supabase/migrations/0001_saa.sql) (`saa_users`, `saa_plans`, `saa_tasks`, `saa_flashcard_progress`, `saa_quiz_attempts`, `saa_events`, RLS enabled) so the app can be migrated to Supabase/Postgres without reshaping data. Local dev without a Blob token falls back to `./data/db.json`.

## Run locally

```bash
npm install
npm run dev   # http://localhost:3000 — zero setup, uses ./data/db.json
```

## Deploy your own

1. Fork/clone this repo and import it into Vercel (framework preset: Next.js).
2. In the Vercel project, create/connect a **Blob store** (Storage tab, private access). Vercel injects `BLOB_READ_WRITE_TOKEN` automatically.
3. Deploy. **Register first** — the first account becomes Admin/Owner and claims the seeded example sprint plan.
4. Optional maintenance: set `SAA_RESET_KEY` in the project env vars to enable `POST /api {"action":"reset","key":"…"}` (wipes all data back to first-run state), then delete the env var after use.

## Content notes

Questions and flashcards are original, written around the exam's favorite traps (Multi-AZ vs read replicas, SG vs NACL, SQS standard vs FIFO, Lambda limits, DR/RTO-RPO mapping, "minimize cost" patterns). They are practice material, not real exam questions. Not affiliated with Amazon Web Services.

## License

MIT — see [LICENSE](LICENSE).
