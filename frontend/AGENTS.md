# Frontend working agreement

## Scope and source of truth

This directory contains the Bazarcheh support dashboard, a small React, Vite, and TypeScript application. Its purpose and acceptance criteria are defined by the repository root `README.md`.

Before changing frontend code:

- Read the root `README.md`, this file, and the closest relevant implementation.
- Treat `package.json`, `package-lock.json`, TypeScript/Vite configuration, API contracts, and existing tests as sources of truth.
- Preserve user-owned and unrelated changes.
- Make the smallest complete change that satisfies the requirement.
- Do not introduce routing, global state, a component library, a form library, or another dependency unless the requested behavior genuinely needs it.
- Use npm and never edit `package-lock.json` manually.

## Target architecture

Keep the application as a small single-screen dashboard, with clear boundaries for UI, transport, domain behavior, and pure helpers:

```text
src/
  api/                    HTTP transport and endpoint functions
    client.ts             Shared request/error handling when needed
    analysis.ts           /api/analyze contract
    drafts.ts             /api/draft contract
  hooks/                  TanStack Query adapters for API operations
    useAnalyzeMessages.ts Upload/analysis mutation
    useDraftReply.ts      On-demand draft mutation
    useColorScheme.ts     Persisted light/dark appearance preference
    useMinuteClock.ts     Local minute tick without API/LLM requests
  providers/
    QueryProvider.tsx     QueryClient setup and application provider
  components/             React dashboard sections and reusable UI
    AttentionList.tsx
    CategoryBreakdown.tsx
    MessagesTable.tsx
    SummaryTiles.tsx
    UploadForm.tsx
    ThemeToggle.tsx
  services/               Stateful/domain workflows and browser integrations
    businessTime.ts       Live Tehran business-minute calculations
    clipboard.ts          Draft approval/copy behavior when extracted
  styles/                 Sass entry point and focused partials
    _tokens.scss
    _base.scss
    _layout.scss
    components/           One partial per rendered component plus shared primitives
      _app.scss
      _upload-form.scss
      _summary-tiles.scss
      _category-breakdown.scss
      _dashboard-workspace.scss
      _attention-list.scss
      _messages-table.scss
      _pagination.scss
      _theme-toggle.scss
      _shared.scss
    main.scss
  types/                  Shared API and domain types
    api.ts
  utils/                  Small stateless, side-effect-free helpers
    format.ts
    text.ts               Safe text splitting/highlighting when needed
  App.tsx                 Page-level result/loading/error composition
  main.tsx                Browser bootstrap
  setupTests.ts           Test environment setup
```

Create a directory or file only when real implementation is moved into it. Do not create empty placeholders merely to match the tree.

Layer boundaries:

- `components` render UI and own only the interaction state closest to that UI. They do not construct endpoint URLs or contain HTTP transport code.
- `api` owns `fetch`, request serialization, response parsing, endpoint paths, and typed API errors. It contains no JSX or presentation behavior.
- `hooks` adapts API functions to TanStack Query and exposes typed query/mutation state to components.
- `providers` owns the application-level `QueryClient` and provider configuration.
- `services` owns reusable workflows with side effects or domain coordination, such as timers, business-time calculation, and Clipboard access. It does not render UI.
- `utils` contains deterministic pure helpers. Utilities do not call `fetch`, browser storage, Clipboard, timers, or React hooks.
- `types` contains genuinely shared API/domain contracts; component-only prop types stay beside their components.
- Avoid catch-all files or directories such as `helpers`, `common`, or `misc`.

Do not impose routing, global state, or a speculative feature-folder architecture on this single-screen application. Keep components focused, use stable message IDs as keys, derive display values instead of duplicating state, and clean up timers or browser resources created by effects.

## Product rules

- The primary interface is Persian and the page itself must be RTL.
- Handle Persian, English, Finglish, identifiers, timestamps, URLs, and other mixed-direction content deliberately. Customer subject/body content should normally use `dir="auto"`; isolated code and identifiers may use LTR.
- The needs-attention list contains every high-severity, unanswered, non-duplicate message, including messages that have not yet breached the SLA.
- Display business minutes remaining or overdue using the Tehran business calendar defined in the root README.
- Order the list by most overdue first, then by closest to breaching.
- Use the browser clock as “now” and refresh time-dependent UI at least once per minute without re-uploading and without making LLM requests.
- The urgent count must always equal the number of overdue attention messages.
- Preserve explicit loading, empty, error, disabled, and pending states.
- Keep the dashboard usable on narrow screens and with long mixed-direction messages.

Business-time rules should have one authoritative implementation or shared contract. Do not silently duplicate a different calendar calculation in the UI.

## API contracts

- Use `@tanstack/react-query` as the server-state layer and native `fetch` inside the `api` modules as the HTTP transport.
- Mount one stable `QueryClient` through `src/providers/QueryProvider.tsx`; never create it during component renders.
- Treat CSV upload/analysis and on-demand draft generation as mutations because both are explicit user-triggered POST operations.
- Keep React Query hooks in `src/hooks`; components consume their typed data, pending, and error state instead of duplicating request state manually.
- Do not use a query, polling, invalidation, or refetch for the live browser clock. Minute ticks must remain local and must not trigger API or LLM requests.
- Do not prefetch, automatically retry, or automatically generate drafts. A draft mutation runs only after its row's button is clicked.
- Configure retries deliberately. Do not retry unsafe or quota-consuming POST operations by default.
- Keep mutation state scoped so requesting a draft for one message does not disable unrelated rows.
- Use relative same-origin paths: `/api/analyze` and `/api/draft`. Docker/Vite proxy configuration owns the backend destination.
- Keep request and response field names exactly aligned with the backend and root README.
- Keep multipart construction in `src/api/analysis.ts`; the upload field name is `file`.
- Return typed domain payloads and handle non-successful HTTP responses deliberately.
- Prevent duplicate submissions while a request is pending.
- Do not fabricate results, counts, drafts, or successful states after an API failure.
- Do not log customer messages, credentials, API keys, or sensitive response bodies.
- Browser-bundled environment variables are public; never place an LLM key or another secret in frontend code or `VITE_` variables.

## Draft reply safety and interaction

Customer text is untrusted data.

- Generate a draft only after the user clicks the draft button; never prefetch drafts from the frontend.
- Show a blocked or failed draft through `data-testid="draft-warning"`.
- A successful draft must be editable in a `textarea` with `data-testid="draft-text"`.
- Approval uses `data-testid="draft-approve"` and only copies the edited text; it does not send anything.
- Never imply that a reply was sent.
- Respect the API's `blocked`, `warnings`, and `language` fields.
- Never render customer text or draft text with `dangerouslySetInnerHTML`. Build highlighted text with escaped React text nodes/elements.

The backend is responsible for enforcing draft safety. The frontend must still render blocked/error states faithfully and must not bypass them.

## Required QA hooks

Preserve these test contracts exactly:

- `upload-input`: the CSV file input.
- `analyze-button`: the analysis action when analysis is not automatic.
- `urgent-count`: text containing the overdue count.
- `attention-row`: one per attention message in display order.
- Every attention row has `data-message-id` and integer `data-business-minutes-left`; zero or negative is overdue.
- `draft-button`: inside its attention row.
- `draft-text`: the editable draft textarea.
- `draft-approve`: the approve/copy action.
- `draft-warning`: blocked or failed draft feedback.

Do not rename, move out of the relevant row, or change the meaning of these hooks for styling convenience.

## TypeScript, React, and accessibility

- Keep strict TypeScript enabled.
- Use function components and hooks.
- Use `import type` for type-only imports.
- Avoid `any`, `@ts-ignore`, and broad casts that hide untrusted data.
- Model finite values with literal unions or `as const` collections.
- Never call hooks conditionally.
- Use effects only for external synchronization, and always clean up timers/listeners.
- Prefer semantic HTML and native controls; never use a `div` as a button or textarea.
- Associate form controls with labels or meaningful accessible names.
- Preserve keyboard operation, visible focus, sufficient contrast, and status text that does not rely on color alone.
- Keep comments for non-obvious constraints, especially business-time behavior.

## Styling

Use Sass/SCSS for frontend styling. Install the `sass` package as a development dependency and use `src/styles/main.scss` as the single global entry imported by `main.tsx`.

- Keep design tokens and recurring values in `_tokens.scss`.
- Keep reset, typography, document direction, and element defaults in `_base.scss`.
- Keep page/grid/responsive structure in `_layout.scss`.
- Keep each dashboard component's selectors in its matching `styles/components` partial. Put only genuinely cross-component primitives in `_shared.scss`.
- Use Sass modules through `@use`; do not add new `@import` directives.
- Keep selector nesting shallow and avoid coupling styles to deep DOM structure.
- Do not introduce Tailwind, CSS Modules, CSS-in-JS, or a component framework alongside Sass.
- Use logical CSS properties where they make RTL behavior clearer.
- Prefer tokens, mixins, and small reusable patterns over repeated magic values, but do not build a speculative design system.
- Avoid unrelated redesign while implementing functional requirements.
- Do not use inline styles for repeated application styling; calculated values such as progress width are acceptable.

## Verification and change discipline

- Add or update focused tests for changed behavior.
- Cover business-minute boundaries, live clock updates, list ordering, count/list agreement, blocked drafts, editing/approval, RTL, mixed-direction content, and untrusted HTML where relevant.
- Review the diff for accidental formatting churn, stale debug code, unsafe HTML, and API contract drift.
- Ask before running the production build, full test suite, lint, or another resource-intensive check.
- Never claim tests, build, Docker, or browser verification passed unless actually executed successfully.
- Do not modify backend, Docker, Nginx, dependencies, deployment, or repository-level deliverables unless the task requires it.
- Do not create commits, branches, tags, pushes, or pull requests unless requested.
- Never reset, clean, or discard user changes.

When handing work back, report the behavior changed, important files, checks actually run, checks left unrun, and remaining risks.
