# Copilot instructions for Crystalcalamagalistic

## Repository overview

This repository is a minimal static HTML dashboard prototype intended for Cloudflare Pages deployment. The actual front-end deliverable is the root-level `index.html`; the repo does not include a framework build system or app server.

Relevant files:
- `README.md`: deployment and hosting instructions for Cloudflare Pages
- `index.html`: the page that Cloudflare serves
- `beingsuit`: a standalone Python prototype / simulation script
- `Flutter.dart1try`: a standalone Dart/Flutter prototype sketch; not wired into the Pages app
- `mongodb_url`: local environment artifact; not used by the page

## Build, test, and lint commands

There is no formal build, test, or lint pipeline configured in this repository.

Use these commands only when validating the repo as-is:

- Preview the static site locally:
  - `python -m http.server 8000`
  - then open `http:// 8000
  localhost:8000/`
- Smoke-test the Python prototype:
  - `python beingsuit`
- Syntax-check the Python prototype without running the script body:
  - `python -m py_compile beingsuit`

There are no single-test commands in the usual sense because there is no automated test suite or package manifest in the repo.

## High-level architecture

The project is intentionally simple:

- `index.html` is the deployable product and should remain self-contained.
- `README.md` expects a Cloudflare Pages project configured with:
  - branch: `main`
  - framework preset: `None`
  - build command: empty
  - output directory: `.` (the repository root)
- The repository root is served directly, so adding new build tooling or framework scaffolding changes the deployment assumptions and should be deliberate.
- `beingsuit` and `Flutter.dart1try` are experiment/prototype files and are not part of the production static site path. They may be used for ideas or simulation logic, but they do not drive the deployed page.

## Key conventions specific to this repo

- Treat the project as a static-site deployment, not a traditional web app with `npm`/`vite`/`next`/`rails` scaffolding.
- Keep changes compatible with Cloudflare Pages serving the repo root directly.
- Avoid assuming backend connectivity or persistent storage; the README explicitly notes this is a front-end demo only.
- Keep prototype scripts separate from the deployable page. Do not rewrite `index.html` to depend on the Python or Dart experiments unless the project intentionally shifts to a different architecture.
- If adding assets or dependencies, prefer minimal changes that still work when the site is served as plain static files.

## Working style for future sessions

When making changes, favor the smallest possible edit that preserves the static-page deployment model. If a change affects the HTML page itself, verify it still renders correctly from the repo root without any build step. If a change affects a prototype script, keep it isolated and do not treat it as part of the production app unless explicitly intended.
