# Crystalcalamagalistic

A static HTML dashboard prototype for Cloudflare Pages.

## Deploy with Cloudflare Pages

1. In Cloudflare, open **Workers & Pages** and create a **Pages** project connected to this GitHub repository.
2. Select the `main` branch.
3. For this plain HTML site, choose **None** for the framework preset, leave the build command empty, and set the build output directory to `.` (the repository root).
4. Save and deploy. Cloudflare Pages will publish `index.html` and provide a `*.pages.dev` address.
5. To use a domain you own, open the Pages project’s **Custom domains** settings and add it there. Follow Cloudflare’s DNS prompts; do not share passwords or API tokens.

This is a front-end demo only. It does not connect to a backend or store user data. The other files in this repository are not required to render the website.
