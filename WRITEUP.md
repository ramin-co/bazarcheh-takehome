# Bazarcheh Support Dashboard — Write-up

## Problem and assumptions

Sara needs a trustworthy triage tool, not merely a CSV viewer: duplicate messages must not inflate totals, serious unanswered cases must be prioritized against a two-business-hour promise, and the screen must stay current without repeatedly consuming LLM quota. Draft replies are assistive; Sara edits and approves them, and nothing is sent automatically.

I treat Tehran business time as Saturday–Wednesday, 09:00–17:00, excluding the listed 1405 holidays; exactly zero minutes remaining is overdue. A resend is the same normalized body from the same customer, with the earliest occurrence canonical. `severity_hint` is evidence, not truth. The browser clock drives the live dashboard; CLI `--now` remains fixed UTC for reproducible jobs.

## What was wrong and how I found it

- README/code comparison found a 24-hour Compose SLA, Monday–Friday UTC arithmetic, and no holiday handling.
- Sampling both exports exposed Jalali timestamps and Persian/Arabic order digits unsupported by the ISO parser and ASCII-only regex.
- Data-flow tracing showed parsed LLM severity was discarded while urgency trusted `severity_hint`; duplicates and category totals could therefore mislead Sara.
- UI tracing found the attention list contained only already-overdue IDs, used wall-clock minutes, sorted by ID, and never refreshed.
- Draft-path inspection found eager LLM calls, fixed English output, no deterministic safety validation, and no blocked-200 fallback.
- Rendering and contract review found unsafe HTML rendering, missing editable/approve/warning QA hooks, and missing delivery artifacts.

## Decisions and implementation

I kept the single-screen architecture, same-origin API proxy, and CLI schema. Backend business-time calculations now use Tehran, the correct workweek, and all supplied holidays; `persiantools` handles Jalali conversion and digit normalization. Classification uses quota-conscious batches, validates every returned ID/category/severity, and falls back per item. Explicit double-charge, account-takeover, delivered-but-missing, and dangerous-product patterns cannot be downgraded or miscategorized by a model. Duplicates inherit classification but never enter attention or urgent counts.

Drafts run only after a click. Customer text is isolated as untrusted input; language is detected; missing configuration, timeouts, and provider failures return `200 blocked`. Deterministic output checks reject empty drafts and promises involving refunds, compensation, money, amounts, or dates. Approval only copies the edited text.

The Persian RTL frontend uses TanStack Query mutations, safe React text nodes, live Tehran business-minute calculations, one local minute timer, and no polling or LLM calls. The browser clock is sent with live analysis; attention eligibility, ordering, and the urgent total are re-derived from the same current time. An explicitly selected Jalali reference time creates a clearly labelled fixed historical view. The UI also provides category filtering, tabs, pagination, responsive tables/cards, Persian error mapping, and persisted light/dark themes. Sass is split by component; no routing, global state, or component framework was added.

## AI mistakes and validation

AI output was treated as a hypothesis. A stratified review of `eval_messages.csv` exposed false urgent results because an early rule made every `severity_hint=high` authoritative, including routine invoice and support-hours questions. It also categorized a Finglish duplicate charge as account access. The hint is now non-authoritative, explicit critical patterns are protected, and fenced JSON from OpenAI-compatible providers is accepted.

Tests cover Tehran boundaries, holidays, exact two-hour urgency, Jalali parsing, Persian digits, deduplication, malformed/partial LLM output, provider failure, prompt injection, unsafe drafts, live minute updates, ordering, RTL/mixed text, and required QA hooks. The final `predictions.csv` has 332 rows for 332 nonblank messages; all IDs and allowed values were validated. Its three urgent cases were manually reviewed: one delivered-but-missing parcel and two duplicate charges. Detailed AI-assisted work history is in `AI_LOGS/`.
