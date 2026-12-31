# BloodlineUI
Independent original dual-client design system written in Blood 0.0.26 for native Desktop (`bloodlineui.desktop` on the official Blood `ui` API) and Web (`bloodlineui.web` on the self-contained `web_runtime` DOM + CSS / SSR / SSG / WASM Islands engine).

## Architecture & Package Boundaries
- `packages/core/` (`bloodlineui.core`): Pure data, design tokens, verified WCAG AA/AAA palettes, density/metric math, localization helpers, headless interaction state machines (`roving`), and domain utilities (calendar, date range, pagination window, validation, diff/Markdown/log parsing). Must keep `caps: []`, zero `ui`/DOM/FFI dependencies, and compile cleanly for both native and `wasm32`.
- `packages/desktop/` (`bloodlineui.desktop`): Native desktop primitives and components built on `bloodlineui.core` and official Blood 0.0.26 `ui`, `ui.tokens`, and `motion`. Keep library `caps: []`; OS side effects (`ui.desktop.Host`, `ui.desktop.CredentialHost`, `ui.Window`, `ui.app.Runner`) belong to host apps, not component `draw`.
- `packages/web_runtime/` (`web_runtime`, `web_runtime.slots`, `web_runtime.http`, `web_runtime.dev`, `web_runtime.build`, plus dependency-free `js/`): Self-contained in-repo Blood Web runtime (DOM/View/Tree/Reconciler, SSR/streaming, SSG, 3-tier Islands — Tier 0 zero-JS / Tier 1 `blood-tap` / Tier 2 WASM, zero-marker hydration, SPA router, Motion, fetch/SSE, HTTP/CSRF, HMR dev server, Worker adapter). Referencing MIT-licensed `anomalyco/blood-web` is permitted strictly as a self-contained in-repo implementation; always preserve MIT attribution and upstream source commit SHA in `packages/web_runtime/NOTICE`, with zero runtime or package dependency on external repositories.
- `packages/web/` (`bloodlineui.web`): Web-native semantic HTML + CSS (`--bl-*` custom properties generated from `bloodlineui.core`) components covering Authenticated Web Apps/SaaS, Content/Marketing/Docs, and Commerce/Consumer, with explicit Tier 0 / Tier 1 / Tier 2 classification. Keep `caps: []`, zero `unsafe`, and compile cleanly for both native and `wasm32`.
- `apps/studio_desktop/` (`studio`, `./start.sh`) and `apps/studio_web/` (`studio_web`, `studio_web.wasm`, `studio_web.build`, `./start_web.sh`): Interactive component showcases and deterministic verification harnesses.

## Originality & Dependencies
- Do not copy other component libraries' source, API implementation, assets, docs, or history (the sole approved external reference is MIT-licensed `anomalyco/blood-web` strictly for `packages/web_runtime/`).
- Do not add external UI dependencies (no CSS frameworks, component libraries, JS UI frameworks, or external CDNs).
- Playwright is permitted strictly as a dev-only browser verification tool isolated under `scripts/web_qa/`, never imported or bundled into any Blood package or shipped app.

## Component & UI/UX Principles
- Keep library components stateless in `draw`; application state, routing, persistence, and side effects belong to callers.
- Follow purposeful layout, clear visual hierarchy, consistent geometry, no decoration for decoration's sake, immediate meaningful feedback, responsive widths, controls near the object, no nested modal, stable identity, and no fake business states.
- Provide 3–5 distinct behavior/layout variants per scenario family rather than recolors.
- Support all 4 `StylePreset`s (`Standard`, `LiquidGlass`, `Editorial`, `Elevated`), Light/Dark, WCAG AAA High Contrast (`>= 7.0:1`, automatically degrading `LiquidGlass` to opaque solid surfaces and honoring `prefers-reduced-transparency`), Density (`Compact`/`Default`/`Comfortable`), RTL (`ui.Direction.RightToLeft` / `dir="rtl"` + CSS logical properties), Reduced Motion, and EN/ZH locales.

## Verification, Docs & Git Policy
- Build, lint, and test on the pinned Blood 0.0.26 toolchain (`.blood/toolchains/0.0.26/blood`) using isolated cache/DB paths outside the workspace.
- Verify real native Metal captures and interactions on Desktop (`scripts/verify.py`, `scripts/interactions.py`), real browser behavior, hydration tiers, computed tokens, and captures on Web (`scripts/web_qa/verify_web.mjs`), plus catalog parity (`scripts/catalog.py --check`, `scripts/web_catalog.py --check`) and palette contrast (`scripts/contrast.py`).
- Keep documentation split by audience: `README.md` (end users), `docs/developer.md` + `docs/design.md` + `docs/verification.md` (developers), `AGENTS.md` + `docs/llms.txt` (AI agents), and `docs/archive/` (read-only historical logs). For full public API signatures and commands, read `docs/llms.txt`.
- Main workspace only — no git worktree and no remote push without explicit user approval.
