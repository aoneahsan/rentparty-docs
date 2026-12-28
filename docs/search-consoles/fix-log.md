# Search-console fix log — rentparty-docs

Fixed path in every repo (`aoneahsan-cccs-search-issue-remediation`). Newest first. Not published: excluded in
`docusaurus.config.ts`. The audit session retests with the commands under **Retest**.

## projects-finalization-record#4, check SEO-34 — the docs home blocked a phone for 290 to 370 ms · 2026-12-21
Status: live, `gh-pages` `8d78031c` from `1544b144`. The live run with Lighthouse on 2026-12-21 at 02:36 (UTC+5), 500 of 820 pages: **Gate SEO PASS** (0 open, 0 not run, 10 waiting on the search consoles) and **Gate AEO PASS** (3 waiting); SEO-34 passes. Two runs started minutes after a publish met GitHub Pages answering 503 for two addresses each (SEO-01, SEO-21); the same addresses answered 200 from the cache straight after, and the next run met none. `yarn build` (with `seo:contract`) passes for 10 locales, and the built pages are the live ones byte for byte, asset names aside.

| Box | SA | What was wrong (evidence) | Root fix (file) | Contract test | Live proof |
|---|---|---|---|---|---|
| SEO-34 Total Blocking Time at most 200 ms | none | Lighthouse on the live home: 290, 297 and 360 ms, a long page 370 ms. A CPU profile of the home on a 4x slowed phone: the start-up script ran 239 ms, 124 of them evaluating Prism and its grammars, on a page with no code (4 developer pages of 82 have a code block) | `plugins/lazy-highlighter.ts` swaps the classic theme's start-up module for `plugins/empty-start-module.ts`; `src/theme/MDXComponents/Code/index.tsx` requires the code block, and Prism with it, when a page renders its first block | the audit's Lighthouse check (`seo-audit.mjs --live --lighthouse`); the build stops if `prism.additionalLanguages` is set, since nothing would add those languages now | start-up script 104 to 106 ms (was 239); local build, home 30 to 180 ms over 6 runs, a long page 40, a code page 190, the Arabic home 180 |
| SEO-34, the second cause | none | With the highlighter fixed, the live home still read 230, 240 and 290 ms (the gate's run: 260). Laying out the home took about 120 ms. Hiding one part at a time showed where it went: the two closed language lists 33 ms (ten names in six scripts, laid out while hidden), the "More from Zaions" band 29 ms, the footer 22 ms; text wrapping and the page's contents list cost nothing | `src/css/custom.css`: a closed `.dropdown__menu` is `content-visibility: hidden` until it opens, and still fades shut (`transition-behavior: allow-discrete`); the footer's link columns and the band (`.showcase` in `src/components/EcosystemDirectory/styles.module.css`) are `content-visibility: auto`, their measured heights kept in reserve | none: the gate's own Lighthouse run is the check | built locally: layout 120 → 65 ms; Lighthouse on the home as a phone 150, 110 and 70 ms, layout shift 0; both lists open by hover, Enter and tap, Tab reaches the list, the close still fades; `/`, `/ar/` and `/developers/mcp` at 390 and 1440 answer 200 with no errors |

## projects-finalization-record#2 (A)+(B), rentparty-docs#1 — docs home Google won't index · 2026-12-18 · live 2026-12-19
Status: live. `yarn build` (with `seo:contract`) passes for 10 locales.

| Box | SA | What was wrong (evidence) | Root fix (file:line) | Contract test | Live proof |
|---|---|---|---|---|---|
| (A) unique 150-250 word intro | SA-P32 | the intro read like the product home | `docs/intro.md` (213-word intro: who the docs are for, what they cover), 9 locale copies under `i18n/<locale>/docusaurus-plugin-content-docs/current/intro.md` | `plugins/seo-contract-pages.mts` `homeProblems` (article >= 500 words) | live 2026-12-19 |
| (A) Start here (3-5) | SA-P32 | missing | `## Start here {#start-here}`, 4 linked steps, all locales | `homeProblems` (#start-here lists 3-5) | live 2026-12-19 |
| (A) Popular guides (8-12) | SA-P32 | "Where next?" had 7 | `## Popular guides {#popular-guides}`, 10 guides (house rules, city boards, plans added), all locales | `homeProblems` (#popular-guides lists 8-12) | live 2026-12-19 |
| (A) FAQ 4-6 + FAQPage | SA-P30 | 3 question sections | new "Can you play alone? {#solo}" (no Q&A repeated elsewhere, D-288); FAQPage from `plugins/faq-page.ts` | `homeProblems` (one FAQPage, 4-6 questions) + D-288 duplicate check | live 2026-12-19 |
| (A) last-updated date, 500+ words | SA-P20 | date from git only | `last_update` on every changed page (2026-12-19: the words are still uncommitted on that day, so `staleDates` asks for it) | `homeProblems` + `staleDates` | live 2026-12-19 |
| (A) footer/sidebar links to product home, /pricing, download | SA-P22 | already present (footer "Get Rent Party" + "Play") | none needed | `homeProblems` (footer links app home, `/pricing`, Google Play) | live 2026-12-19 |
| (B) 8-12 siblings server-rendered before the footer | SA-P22 | 3 cards in the page file | `src/components/EcosystemDirectory/index.tsx:144` (`SERVED_CARDS = 10`, row scrolls) | `homeProblems` (8-12 distinct followed sibling hosts) | live 2026-12-19 |
| (B) this host's own card lines | SA-P32 | the 22 lines equalled the web app's (coordinator audit 2026-12-18) | 22 lines x 10 locales in the "It never ..., so ..." family: `src/data/ecosystem-cards.json`, `i18n/<locale>/code.json`, each `/ecosystem/<id>` page's description and lead | `plugins/code-words.ts` + `locale-proof.ts` in the build | live 2026-12-19 |
| (B) achat line no longer near another host's | SA-P32 | coordinator cross-host audit: the achat line paraphrased SlackVault's (ratio 0.73) | "It never treats a stranger as a contact: AchatAI is for the people you choose, on the web and Android" in `src/data/ecosystem-cards.json`, `src/data/ecosystem.json`, `static/llms.txt`, `docs/ecosystem/achat.mdx` and 9 locale copies + `code.json` | coordinator's cross-host check | live 2026-12-19 |
| No private record path in client scripts | none (coordinator item: a private path in shipped code) | the vendored roster's per-fact `source` (`production-projects/all-projects-brand-kits/...`) shipped in 270 built scripts, every locale | `source` dropped from all 87 facts in `src/data/ecosystem.json` (`sourceCommit`, `vendored` kept) | `plugins/seo-contract-pages.mts` `privatePathProblems` (any `build/**/assets/js/*.js` naming `production-projects/` or `all-projects-brand-kits`): 270 problems on the build before the strip | live 2026-12-19 |
| Product ⇄ docs ⇄ portfolio link | SA-P22 | no page linked Rent Party's portfolio page | footer "Site" group: "Rent Party in Ahsan Mahmood’s portfolio" → https://aoneahsan.com/projects/com.aoneahsan.rentparty (`docusaurus.config.ts`, 9 locale `footer.json`), followed (`link-policy.ts` own host) | `plugins/seo-contract-pages.mts` `portfolioProblems`: 820 pages failed on the build before the link | live 2026-12-19 |
| `onBrokenLinks: 'throw'` asserted | SA-P31 | config only, not in the contract | `plugins/seo-contract.mts` main block | itself | n/a |

Fail-before / pass-after: on the 2026-11-30 build, `homeProblems` reported 4 problems per locale (no #start-here, no #popular-guides, no FAQPage, 3 sibling hosts); on the new build `seo-contract: 10 locale(s) pass`. `staleDates` moved verbatim into `plugins/seo-contract-pages.mts` (keeps `seo-contract.mts` at 468 lines).

### Pending
| Box | Why not done | Who | Next action |
|---|---|---|---|
| New copy | intro, Start here, Popular guides, solo answer and 22 card lines are new words in 10 locales | owner | live review (decision 6) |
| `projects-finalization-record/ecosystem/angles.json` `rentparty-docs` key | outside this repo's scope | main session | write the 22 new lines there |
| Comparison-hub refresh | data checked 2026-12-10, inside 14 days | agent | next refresh by 2026-12-24 |
| Deploy, live proof, IndexNow | not this agent's to run | main session | publish `build/` to gh-pages, then the retest below |

### Retest
`curl -s https://rentparty-docs.aoneahsan.com/ | grep -c 'id=start-here'` -> 1 · `grep -c 'id=popular-guides'` -> 1 · `grep -o '"@type":"FAQPage"'` present · in the band (`aria-labelledby=docs-ecosystem-heading`) 10 `https://` product links, none `nofollow`.

## 2026-11-28 source pass for rentparty-docs#1

The eleven comparison guides now each link to a relevant peer, so each has the hub plus a contextual inbound
route. The competitors' own pricing and feature pages were refreshed on 2026-11-27 in the shared data; the old
11-07 refresh warning below is historical. The docs home, account, online play, first-game guide, help, apps,
licensing pages and API reference now link to related guides with descriptive anchors. `new-versions.md` now
explains the product's normal and urgent release behavior, browser and Android update paths, and where to get
help. All ten locale guides and UI catalogues are pushed at `cf9c15a`. The full Docusaurus build and
`yarn typecheck` passed; `yarn seo:contract` re-ran on 2026-11-28 and passed all ten locales. The new output
has not passed the 1440/390 browser render gate, been published, or been checked in Search Console, so the issue
remains open.

## rentparty-docs#1 — URL-level indexing + AEO fix list · 2026-11-27 · commit: see `git log -- docs/search-consoles/fix-log.md`

Status: boxes 4, 5, 7 and 8 plus the slash switch fixed; 1, 2 and 6 Pending; 3 answered by owner law. `yarn build`
(zero warnings) ends with `yarn seo:contract` (`plugins/seo-contract.mts`), which failed on a planted noindex on the home
page, then passed. Rendered `/sitemap/` at 1440 (topic chips intact). Live-verified, google-pending (commit `d745d64`, gh-pages
`0c083a9`, IndexNow 200): Person, Organization and WebSite on every page; `/blog/archive/` carries no noindex; old tag
and author URLs land; 0 unslashed sitemap URLs.

| Box | SA | What was wrong (evidence) | Root fix (file) | Contract | Live proof |
|---|---|---|---|---|---|
| found · slashed URLs 404 | P26 | `trailingSlash: false` wrote `x.html` | `docusaurus.config.ts` `trailingSlash: true`; ignore patterns gain slashed forms; `plugins/site-pages.ts` dates routes slashless (`routeKey`) | fails on any `x.html` page, unslashed canonical or sitemap URL | see Retest |
| 4 · 8 tag pages | P32 / P24 | generated lists, and seven theme wrappers (`src/theme/*Tag*`, `*Authors*`, `BlogArchivePage`, via `src/components/NoIndex`) forced `noindex` on public pages, an older audit decision (SA-RENTPARTY-005, 2026-11-10) the link law now overrides | tags → `topics:` in 47 docs, `docs/tags.yml` → `docs/topics.yml` (the `/sitemap` chips read its labels); blog tags and `authors.yml` removed, the team written inline as author; the seven wrappers and `NoIndex` deleted; every old tag and author URL redirects (`plugins/seo-redirects.mts`, new dependency `@docusaurus/plugin-client-redirects`). `/search/` keeps its noindex (`src/theme/SearchPage`) | no public noindex; each redirect and target checked | see Retest |
| 7, 8 · no publisher entity, no sameAs | SA-P20 | none on the site | `docusaurus.config.ts` `headTags`: a `@graph` on every page — Person `https://aoneahsan.com/#person` with the sameAs list from `owner-profile.json` (= aoneahsan.com's), Organization Zaions, WebSite with publisher, author and the Rent Party SoftwareApplication | JSON-LD must parse | see Retest |
| 5 · feeds / llms.txt / sitemap | P33 | machine files; no `.md` mirrors | none needed | — | — |
| 3 · white-label pages | P32 | audit asked for noindex | overruled (owner, 2026-11-27: public pages are never noindexed) | contract: no noindex | — |

### Pending

| Box | Why not done | Who | Next action |
|---|---|---|---|
| 2 · 10 compare pages | competitor facts were refreshed in source on 2026-11-27; the new guides are not published | Rent Party terminal | render, publish, then verify the live guides and dated facts |
| 1 · home not indexed | new source links and localized home are not published; Google's decision still needs a fresh console report | Rent Party terminal + desktop session | render and publish, then inspect the home URL in Search Console |
| 6 · 30 other pages | descriptive internal links and ten-locale source are not published; indexing remains unconfirmed | Rent Party terminal + desktop session | render and publish, check live route links, then inspect the affected URLs in Search Console |
| Google re-crawl and Validate fix | console | daily audit | Validate fix |

### Retest

```bash
H=https://rentparty-docs.aoneahsan.com
for p in /learn-the-game /tags/basics/ /blog/authors/team/; do printf '%s %s\n' "$p" "$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$H$p")"; done
curl -s "$H/" | grep -oE '"@type":"(Person|Organization|WebSite)"' | sort -u
curl -s "$H/blog/archive/" | grep -c noindex   # 0
curl -s "$H/sitemap.xml" | grep -oE '<loc>[^<]*</loc>' | grep -vc '/</loc>'   # 0
```

### 2026-12-20 · seo-submit · docs

- IndexNow: 820 addresses, 200
- Google sitemap: not sent, no service account
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-21 · seo-submit · docs

- IndexNow: 820 addresses, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-24 · seo-submit · docs

- IndexNow: 820 new or changed addresses in groups of 100, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-24 · seo-submit · docs

- IndexNow: nothing new or changed since the last submission
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-28 · seo-submit · docs

- IndexNow: 820 new or changed addresses in groups of 100, 200
- Google sitemap: not sent, the service account has no property for docs.playrentparty.com
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)
