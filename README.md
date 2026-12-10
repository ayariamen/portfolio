# Amen Allah Ayari — Cybersecurity Portfolio

The Digital Observatory V3 is a static GitHub Pages portfolio. The original portrait, Arduino recording, Aegis screenshot and certificate live in `assets/`. TutorFlow previews use cropped areas of the original dashboard. The Arduino simulator runs locally with a new four-digit PIN on each restart.

## Build and verify

Run `npm ci` and `npm run build`. The build bundles the JavaScript in `src/`, copies local fonts to `static/`, and assembles a standalone site in `dist/`. The checked-in bundles also support the existing GitHub Pages branch-root deployment.

Run `npm test` after building. Install Google Chrome and run `npx playwright install firefox` once. The browser checks launch Chrome and Firefox via Playwright, serve the production build under `/portfolio/`, and exercise the simulations, navigation, media, responsive widths and graphics fallbacks.

## Preview locally

Run `python -m http.server 8000` in this folder, then open http://localhost:8000. To test GitHub Pages subdirectory behavior locally, serve the parent directory after naming this folder `portfolio` and visit http://localhost:8000/portfolio/.

## Publish after approval

1. Create a separate **public** repository at `ayariamen/portfolio`. If it already exists, inspect its contents and permissions before touching it. Do not use another project repository.
2. Commit all files in this folder, including `.nojekyll`, to `main`. From the repository, open **Settings → Pages → Build and deployment**. Select **Deploy from a branch**, then **main** and **/(root)**, and save.
3. Wait for a successful Pages deployment. Open https://ayariamen.github.io/portfolio/ over HTTPS, verify media playback and navigation, and turn on **Enforce HTTPS** if available and not already enabled.
4. The canonical URL, sitemap, Open Graph URLs, and Person schema use the expected Pages address above. If the actual address differs, update these together and recheck the live result.

[GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Google Search Console

1. Add **URL prefix** `https://ayariamen.github.io/portfolio/` in [Google Search Console](https://search.google.com/search-console).
2. Choose **HTML tag**, add the provided meta element to the homepage head, redeploy, and click **Verify**. Leave the tag in place. Alternatively, use the verification file at the URL Search Console specifies.
3. Use **URL Inspection** to test the homepage and request indexing. Submit `https://ayariamen.github.io/portfolio/sitemap.xml` in **Sitemaps**.
4. On a GitHub Pages project site, crawlers look for robots.txt at the **host root** (`https://ayariamen.github.io/robots.txt`). The copy included here deploys under `/portfolio/`, so it is not the host-level file. Check the actual host-level policy. Do not change another repository just to add it; submit the sitemap directly in Search Console.
5. Check the inspection results after Google processes the request. Indexing and search position are not guaranteed.

[Verify ownership](https://support.google.com/webmasters/answer/9008080) · [Inspect a URL](https://support.google.com/webmasters/answer/9012289/)
