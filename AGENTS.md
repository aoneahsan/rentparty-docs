# AGENTS.md — Rent Party public docs

**Last Updated:** 2026-12-28

| Context record | Value |
|---|---|
| Last optimized | 2026-11-10 |
| Last verified | 2026-12-28 |
| Next routine optimization eligible | 2027-01-19 |
| Guide bytes | 8798 B |

The `AGENTS.md` and `CLAUDE.md` pair are mirrors except for the first heading. Update both together.

## Repository boundary

This public repository is `aoneahsan/rentparty-docs`, branch `main`, remote `o`. It builds [docs.playrentparty.com](https://docs.playrentparty.com) with Docusaurus and GitHub Pages. The private game code is the sibling `../rentparty/` checkout and is never edited from a docs task.

Use the product's published pages and approved screens as facts. The approved voice, glossary, and public-surface rules live in `../docs/story/`. Never invent a feature, number, limit, quote, plan fact, or service behavior.

## Commands and done condition

Use the Yarn version pinned in `package.json`.

```bash
yarn install --immutable
yarn typecheck
yarn build
yarn serve
```

A docs change is ready only when typecheck and build pass without errors, the exact build has been read in controlled Chrome at desktop and phone widths in light and dark themes, links and anchors work, and `git diff --check` passes. A push to `main` is source control only and publishes nothing: publish the verified `build/` tree to the `gh-pages` branch by hand with an ordinary push (no Actions, no `docusaurus deploy`, which force-pushes), then check representative live routes and the served asset hash.

## Content contract

- Every statement about the game must match the game's published pages or approved screens. Link to changing plan prices and limits instead of copying them.
- Plans and legal pages summarize and link to the product legal pages. No sentence about refunds appears in docs, pricing, checkout, or plan copy.
- Card payments are handled by “our payment partner” except where an already-approved legal surface names a processor.
- The docs speak as the Rent Party team. Do not use a personal byline or another board game's brand, streets, tokens, or card names.
- Every docs page has `title`, `description`, and `topics` front matter, answer-first question headings with explicit IDs, and relative links between docs pages. Follow `CONTRIBUTING.md`.
- `docs/MANUAL-TASKS.md` and `docs/story/**` remain excluded from published docs in `docusaurus.config.ts`.
- Public prose follows the approved Story Bible and content map. New or rewritten surfaces use the story workflow and its owner gates.

## Site and deployment contract

- `static/CNAME` contains exactly `docs.playrentparty.com`; `docusaurus.config.ts` uses the same canonical URL and `/` base path.
- GitHub Pages serves the `gh-pages` branch (`build_type` legacy, path `/`); there is no GitHub Actions workflow (owner, 2026-10-31). `static/CNAME` and `static/.nojekyll` must stay. Method: `aoneahsan-cccs-docusaurus` → `references/domains-and-deploy.md`. Do not add another host or deploy script.
- Cloudflare proxies the docs address (2026-12-28) and adds the security headers and the `pricing.md` canonical, by two response rules in the `playrentparty.com` zone. Keep TLS at "Full", never "strict": GitHub may not renew its certificate behind the proxy.
- `plugins/site-pages.ts` generates `/sitemap`, `/feed`, and `feed.xml`; it gives sitemap entries their last-modified date. `src/theme/BlogListPage` supplies the blog list's missing `<h1>`, and `src/theme/SiteMetadata` gives the 404 page `noindex` and no canonical, `og:url` or language alternates (F-DISC-03, held by `plugins/seo-contract.mts`); `src/theme/NavbarItem/LocaleDropdownNavbarItem` draws the language control as the app's globe in the navbar at every width and as the footer's language button, which the wrapped `src/theme/Footer/Copyright` puts first on the footer's last line (A-030, D-265). `src/theme/NavbarItem/DropdownNavbarItem/Desktop` is the stock desktop dropdown plus Escape, which closes an open list, even one under a resting pointer, and gives focus back to its button (WCAG 1.4.13). Every component under `src/theme/` must be checked after Docusaurus upgrades.
- Each language is held at build time. `plugins/locale-proof.ts` fails a release build that still carries a copied English guide, blog post, navbar or footer label, or a component word a locale's `code.json` lacks or leaves in English: `plugins/code-words.ts` reads every `translate()` and `<Translate>` id under `src/`, lists the ids built from data (product lines, `/apps` cards, comparison facts), and fails on a call it cannot read. It also fails bold that Japanese or Chinese punctuation keeps from closing (`plugins/markdown-bold.ts`), and `plugins/seo-contract.mts` fails a page that still prints `**` (ISSUE-037). `plugins/faq-page.ts` gives every Q&A page FAQPage data from its own headings and answers, through `src/components/FAQPage` and the wrapped `src/theme/MDXComponents`; the contract holds each page to its headings, keeps it off the More from Zaions pages, and fails a question and answer marked on two pages (D-288). The More from Zaions band uses the game's own words; each product line is the lead of that product's page here. The config reads the site's name and the blog feed's title, description and credit from each locale's own files (`localeWords`), and `plugins/feed-links.ts` renames the feed links Docusaurus titles in English. `src/theme/SearchBar` gives the search field its translated label. `src/css/navbar-fit.css` keeps the navbar on one row in all ten: 44 px controls on a phone, where the site's name leaves the logo by language, and fold steps from 997 px up; `src/css/language-control.css` styles the globe, its list and the footer button. Recheck the feed links, the search label and the navbar fit after every Docusaurus or search-plugin upgrade.
- Search speaks every language: `plugins/search-words.ts` rebuilds each language's search index with the words `Intl.Segmenter` finds (the search plugin keeps only ASCII letters), and `src/search/excerpt-pieces.ts` cuts the lines the results show; `plugins/seo-contract.mts` fails a build whose index can't find a page by its title. `plugins/feed-files.ts` finishes the blog's feed files (categories in the page's language) and `plugins/llms-index.ts` writes each translation's `llms.txt`.
- Layout law for readers: `src/css/reading.css` holds running text to 80 characters (about 40 in Chinese and Japanese) at every width (C-08); `src/css/touch.css` gives every control that stands alone 44 by 44 px up to 1024 px and on touch screens, and no phone text under 16 px (C-07), with `plugins/lone-links.ts` marking the links that stand alone; `src/css/navbar-fit.css` keeps the bar one row in all ten languages.
- Analytics stays disabled while `.env.example` IDs are empty. Enabling analytics requires the approved first-visit notice in the same change.
- Never commit an `.env`, key, token, password, product secret, private product source, or private operational record.
- The owner maintains `main` directly. Other contributors use forks and pull requests. Never force-push or weaken branch protection.
<!-- RULE:stop-work-git-gate v2026-10-20 -->
- **Stop-work Git gate:** Before ending any work session, audit the coordination root, `rentparty/`, and
  `rentparty-docs/`. Commit every legitimate change in its owning repository, push its designated branch to `o`,
  then verify all three worktrees are clean and each branch is 0 ahead and 0 behind. Never leave intended work only
  on disk; if a push is impossible, do not call the task complete and report the exact blocker.

## Route by task

| Need | Read |
|---|---|
| Writing, front matter, links, contribution flow | `CONTRIBUTING.md` |
| Site metadata, navigation, plugins | `docusaurus.config.ts` · `sidebars.ts` |
| Generated sitemap/feed behavior | `plugins/site-pages.ts` |
| Theme and components | matching file under `src/` |
| Player facts | matching published product page, then the smallest page in `docs/` |
| Product voice and names | `../docs/story/story-bible.md` · `voice-fingerprint.md` · `content-map.md` |
| Restore and ownership | `../RESTORE.md` |

Do not load generated `.docusaurus/` or `build/`, dependencies, or every docs page for orientation.

## Context record

The 2026-10-21 maintenance pass verified repository root, docs, blog, plugins, theme/source, static files, and build output. The workspace + coordination root + docs guide chain remains below 32 KiB.

## Owner-typed exceptions

| Date | His words (verbatim) | Thing | Exception |
| --- | --- | --- | --- |
| 2026-12-21 | "DEPLOY EACH AS YOU FINISH IT AS BEST AS POSSIBLE, I APPROVE" | The long home pages (site and docs home, 3,000+ words) written in the SEO + AEO programme on 21 December 2026 (projects-finalization-record#4, `seo-aeo-fix/home-content-brief.md`) | GATE 4 (owner sign-off before publishing new reader-facing words) is waived for these home pages: each deploys as it is finished. Approved words elsewhere stay as they are. |
