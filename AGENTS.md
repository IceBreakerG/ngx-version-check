# AGENTS.md

Guidance for coding agents working in this repo.

## What this is

Nx workspace with an Angular library and a demo app:

- `libs/ngx-version-check` — the library (Angular 21+, zoneless-compatible, ng-packagr). Polls `version.json` over HTTP and notifies the app when a new build is deployed.
- `apps/version-check-demo` — the demo app (standalone components + signals, zoneless).

## Workflow

- PRs target the `integration` branch, never `main`, until the v21 release is cut. After the release, PRs target `main`. Branch prefix is `feature/`.
- After a PR merges, delete the merged feature branch (local and remote).
- Tests, lint, and production build must pass before a PR is opened.

## Commands

- `npm run dev` — dev server (never stamps `version.json`; shows placeholders).
- `npm run build` — production build (stamps `version.json` with version/hash/buildDate).
- `npm run demo` — serve the built `dist/version-check-demo/browser` (requires `npm run build` first).
- `npm test` / `npm run lint` — run all suites via `nx run-many -t`.

## Conventions

- Angular 21, standalone components + signals, zoneless (`provideZonelessChangeDetection()`).
- Dark-mode selectors in component SCSS use `:host-context(.dark)` (emulated encapsulation) — never `.dark .card`.
- Angular class structure: properties grouped under `// Injections` / `// Service Properties` / `// Private Properties` sections (in that order), injected fields in Injections, alphabetical within sections. Enforced by the custom `local/class-sections` ESLint rule (`tools/rules/class-sections.js`).
- Tests use Jest + @ngneat/spectator (`createHttpFactory`, `createComponentFactory`); setup uses `setupZonelessTestEnv`.
- Lint has one pre-existing `any` warning in the demo spec — not ours to fix.

## Versioning

- `version.json` is stamped by the post-build script on every build: `version` (semver from the application package.json), `hash` (main bundle hash), `buildDate` (`YYYY.MM.DD`, informational, never compared).
- Unreleased fallback: application package.json at `0.0.0` -> date-based version string.

## Optional: private vault

If a private Obsidian vault exists (e.g. `~/Obsidian/AI`), update it as part of done — the project note (`Projects/ngx-version-check/`), `MEMORY.md` for durable facts, and today's daily note (`Daily Notes/YYYY/Mon/YYYY-MM-DD.md`). Vault changes are never committed. If no vault exists, skip this.
