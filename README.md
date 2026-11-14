# Crystalcalamagalistic

A static HTML dashboard prototype for Cloudflare Pages.

## Deploy with Cloudflare Pages

1. In Cloudflare, open **Workers & Pages** and create a **Pages** project connected to this GitHub repository.
2. Select the `main` branch.
3. For this plain HTML site, choose **None** for the framework preset, leave the build command empty, and set the build output directory to `.` (the repository root).
4. Save and deploy. Cloudflare Pages will publish `index.html` and provide a `*.pages.dev` address.
5. To use a domain you own, open the Pages project’s **Custom domains** settings and add it there. Follow Cloudflare’s DNS prompts; do not share passwords or API tokens.

## Simulation and personal metrics

The systems simulator is an interactive fictional model. Its temperature, power, load, and stability telemetry responds to the environment-load and assist-output controls; it is not connected to a real suit, person, or sensor.

The separate personal log records focus sessions, daily self-reported mood, and glasses of water in this browser's local storage. Data remains after reloading the page and is shown in a seven-day history. There is no backend, account, cross-device sync, or cloud backup; clearing this browser's site data erases these entries.

The other prototype files in this repository are not required to render the website.

## Run the browser test

With dependencies installed, run `npm run test:e2e`. The Playwright test starts a local static server and verifies that metrics persist across a page reload.
