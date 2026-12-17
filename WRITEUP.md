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

AI suggestions are treated as hypotheses, especially around Jalali conversion, severity, mixed-language classification, and reply safety. Classification quality will be checked against a manually labeled Persian/English/Finglish sample with category and high-severity edge cases, then documented with observed errors rather than asserted from prompt quality alone. Draft safety will use both restrictive instructions and deterministic output checks for promises involving money, refunds, compensation, amounts, or dates; prompt-injection, provider failure, and timeout cases must return a blocked draft.

## Implementation log

- Added project-specific frontend working rules covering the lightweight folder boundaries, React Query mutations, Sass, RTL/mixed-direction rendering, QA hooks, live-clock isolation, and safe handling of untrusted text. No product behavior has been changed yet.
- Corrected the Compose SLA default to two hours; replaced UTC Monday–Friday arithmetic with the Saturday–Wednesday Tehran calendar and all listed 1405 holidays; added ISO/Jalali timestamp parsing with explicit invalid-row errors; and normalized Persian/Arabic order digits. `persiantools` owns calendar/digit conversion instead of custom date arithmetic. Real-data CLI verification succeeded and all 25 backend tests passed, including invalid Esfand and the exact two-hour boundary.
- Classification now returns both category and validated severity. Deterministic Persian/English/Finglish rules provide an offline fallback and prevent an LLM from downgrading clear double-charge, account-takeover, missing-delivery, or safety cases; malformed/provider-failed LLM results fall back per message. `needs_attention` now means canonical + high severity + unanswered, independently of whether the two-hour SLA has elapsed, while duplicates inherit classification without entering the queue. API details expose inferred severity, original hint, and attention state; the CLI schema remains unchanged and category counts always include all six categories. All 38 backend tests passed.
- Draft generation is now strictly click-triggered: analysis no longer prefetches or spends LLM quota. The API detects Persian/English, isolates customer text as untrusted input, applies a restrictive system prompt, and deterministically blocks empty output or promises involving refunds, compensation, amounts, and dates. Missing configuration, provider errors, and timeouts return the required HTTP 200 blocked contract. The dependency-free HTTP client was contract-tested against Groq's OpenAI-compatible `/chat/completions` shape; a live call remains pending because no endpoint, key, or model is configured. All 49 backend tests passed.
- LLM classification now sends bounded batches (20 messages by default, configurable with `LLM_BATCH_SIZE`) instead of one quota-consuming request per message. Inputs are JSON-delimited as untrusted data; returned IDs, categories, and severities are validated independently, so missing or malformed items fall back to deterministic rules without discarding valid neighbors. All 51 backend tests passed.
