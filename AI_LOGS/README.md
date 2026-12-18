# AI-assisted work log

This repository was developed with Codex as a pair-programming assistant. This log summarizes the material prompts, recommendations, corrections, and verification performed during the session. Secrets and raw customer-message data are intentionally excluded.

## Work requested

- Audit the starter against `README.md` before changing behavior.
- Correct Tehran/Jalali SLA, deduplication, order extraction, classification, urgency, and draft safety.
- Support an OpenAI-compatible LLM endpoint, including Groq, without spending quota for live UI updates or pre-generated drafts.
- Refactor the React frontend into focused API, hook, service, type, utility, component, and Sass boundaries.
- Build a Persian RTL dashboard with filters, tabs, pagination, responsive layouts, user-safe errors, Jalali reference time, and light/dark themes.
- Produce and validate `predictions.csv`, `WRITEUP.md`, and the required AI log.

## Important AI corrections

- Initial calendar arithmetic was replaced with `persiantools`; custom Jalali conversion was rejected as unnecessary risk.
- A first classification rule treated `severity_hint=high` as authoritative. Reviewing evaluation output showed routine questions becoming urgent, so the hint was made non-authoritative unless supported by critical content or a valid model result.
- A Finglish duplicate-charge example was initially categorized as account access because it contained `hesab`. A precise payment pattern and regression test were added.
- OpenAI-compatible responses wrapped in Markdown JSON fences were initially rejected. The parser now accepts one fenced JSON payload while still validating every result.
- The first frontend countdown used elapsed wall time. It was replaced with Tehran business-minute arithmetic and a local minute clock shared by the queue and urgent count.

## Verification performed during the session

- Backend focused and cumulative tests were run after SLA, classification, LLM, and draft changes; the latest focused classification/LLM run passed 19 tests.
- Frontend focused tests covered components, theme persistence, Tehran business time, ordering, urgent-count derivation, and minute refresh; the latest focused run passed 13 tests.
- Sass compilation and `git diff --check` completed successfully during frontend work.
- The evaluation export was analyzed with its documented reference time, `2026-04-15T07:00:00Z`.
- `predictions.csv` was checked for exact headers, source order, unique IDs, allowed categories/booleans, and one row per nonblank source message.

## Still requiring final release verification

The complete backend and frontend test suites, production frontend build, exact README CLI command, and full `docker compose up` smoke test should be run once more on the final working tree before submission.
