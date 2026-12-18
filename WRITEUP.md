# Bazarcheh Support Dashboard — Write-up

## The real problem

Sara needs a trustworthy triage view, not only a CSV dashboard: duplicate messages must not distort totals, high-severity unanswered messages must be prioritized against a two-business-hour SLA, and the result must remain current without repeatedly spending the limited LLM quota. Draft replies are assistive only; Sara remains the decision-maker and nothing is sent automatically.

## Assumptions

- Tehran business time is Saturday–Wednesday, 09:00–17:00, excluding the 1405 holidays listed in `README.md`; exactly zero business minutes left is overdue.
- A resend means the same normalized body from the same customer; the earliest occurrence is canonical.
- `severity_hint` is only a hint because the evaluation data contains content whose apparent severity conflicts with it.
- Browser time drives the live attention view, while CLI `--now` remains the fixed UTC reference for reproducible batch output.

## Existing problems and how they were found

- Code/contract comparison found `URGENT_SLA_BUSINESS_HOURS: "24"` in Compose instead of 2.
- Boundary inspection of `sla.py` and its tests found a Monday–Friday UTC calendar, no Tehran conversion, and no holidays; the product requires Saturday–Wednesday Tehran time.
- Sampling the provided CSVs found Jalali answered timestamps and Persian/Arabic order digits that the ISO-only parser and `[0-9]` order regex cannot handle.
- Data-flow tracing found LLM severity is parsed but discarded, while urgency trusts `severity_hint` exclusively.
- UI tracing found the attention list contains only already-urgent IDs, uses elapsed wall-clock minutes, is not refreshed by a timer, and is sorted by ID rather than SLA position.
- Draft-path tracing found eager draft prefetching, a fixed English language, no safety validation, and no required blocked-200 fallback when the LLM is unavailable.
- Rendering review found untrusted customer text reaches `dangerouslySetInnerHTML`, creating an XSS risk.
- Contract review found missing editable draft/approve/warning hooks and missing deliverables (`predictions.csv` and `AI_LOGS/`).

## Scope decisions

- Keep the single-screen React architecture and same-origin Nginx proxy; avoid routing and global application state.
- Use TanStack Query mutations for explicit analyze/draft POST actions, never for the minute clock.
- Use Sass with a small partial structure; do not introduce a component framework or speculative design system.
- Preserve the required CLI schema and QA attributes while correcting the underlying calculations.

## AI judgment and validation

AI suggestions are treated as hypotheses, especially around Jalali conversion, severity, mixed-language classification, and reply safety. A stratified review of the evaluation output exposed false urgent results: an earlier rule treated every `severity_hint=high` as authoritative, including routine invoice and support-hours questions, and a Finglish double charge was categorized as account access. The hint is now only fallback evidence, explicit critical patterns are protected from model downgrade/miscategorization, fenced JSON from compatible providers is accepted, and Persian/English/Finglish edge cases are contract-tested. The final evaluation output has 332 rows for 332 nonblank messages and three reviewed urgent cases: one delivered-but-missing parcel and two duplicate charges. Draft safety combines restrictive instructions with deterministic checks for promises involving money, refunds, compensation, amounts, or dates; prompt-injection, provider failure, and timeout cases return a blocked draft.

## Implementation log

- Added project-specific frontend working rules covering the lightweight folder boundaries, React Query mutations, Sass, RTL/mixed-direction rendering, QA hooks, live-clock isolation, and safe handling of untrusted text. No product behavior has been changed yet.
- Corrected the Compose SLA default to two hours; replaced UTC Monday–Friday arithmetic with the Saturday–Wednesday Tehran calendar and all listed 1405 holidays; added ISO/Jalali timestamp parsing with explicit invalid-row errors; and normalized Persian/Arabic order digits. `persiantools` owns calendar/digit conversion instead of custom date arithmetic. Real-data CLI verification succeeded and all 25 backend tests passed, including invalid Esfand and the exact two-hour boundary.
- Classification now returns both category and validated severity. Deterministic Persian/English/Finglish rules provide an offline fallback and prevent an LLM from downgrading or miscategorizing clear double-charge, account-takeover, missing-delivery, or safety cases; a valid model may correct a noncritical `severity_hint`, and malformed/provider-failed results fall back per message. `needs_attention` means canonical + high severity + unanswered, while duplicates inherit classification without entering the queue. API details expose inferred severity, original hint, and attention state; the CLI schema remains unchanged and category counts always include all six categories.
- Draft generation is now strictly click-triggered: analysis no longer prefetches or spends LLM quota. The API detects Persian/English, isolates customer text as untrusted input, applies a restrictive system prompt, and deterministically blocks empty output or promises involving refunds, compensation, amounts, and dates. Missing configuration, provider errors, and timeouts return the required HTTP 200 blocked contract. The dependency-free HTTP client was contract-tested against Groq's OpenAI-compatible `/chat/completions` shape; a live call remains pending because no endpoint, key, or model is configured. All 49 backend tests passed.
- LLM classification now sends bounded batches (20 messages by default, configurable with `LLM_BATCH_SIZE`) instead of one quota-consuming request per message. Inputs are JSON-delimited as untrusted data; returned IDs, categories, and severities are validated independently, so missing or malformed items fall back to deterministic rules without discarding valid neighbors. All 51 backend tests passed.
- The frontend now follows explicit transport, React Query mutation, provider, shared-type, service, pure-utility, and Sass boundaries without adding global state or routing. Analyze and per-row draft POSTs do not retry; the responsive Persian/RTL workspace uses category filters, paginated attention/messages tabs, isolated mixed-direction fields, and safe React text nodes. Backend/provider errors map to safe Persian copy. Drafts are editable and approval only copies Sara's final text.
- After a successful upload, the large form collapses into a compact source summary with the file name, size, message count, analysis time, and an explicit new-analysis action. Reopening the form keeps the current dashboard visible, and failed replacement uploads do not discard the last successful result.
- The upload flow now supports a clear click/drop zone with selected-file feedback. Its optional reference-time input uses a Persian/Jalali calendar and Tehran clock, then converts the selected value to UTC before calling the API. This preserves the backend/CLI ISO contract and fixes the previous 3.5-hour shift caused by labeling a zone-less browser value as UTC.
- Sass ownership is component-based: every rendered dashboard component has a matching partial, while tokens, document defaults, page layout, and genuinely shared primitives remain centralized. The previous monolithic component stylesheet was removed.
- Added an accessible light/dark appearance switch that starts from the saved preference or operating-system setting and persists the user's choice. Semantic color tokens now cover cards, filters, tables, upload controls, errors, and the Jalali calendar in both themes; the header control and dashboard layouts remain compact at mobile and desktop widths.
- The attention queue now derives remaining and overdue minutes from Tehran business time, excluding nights, Thursdays, Fridays, and the listed 1405 holidays. A local one-minute clock re-sorts the queue and updates the urgent total from the same calculation without uploading again or making API/LLM calls.
