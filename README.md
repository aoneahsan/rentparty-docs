<div align="center">

<img src="./static/img/logo.svg" alt="Rent Party" width="96" />

<h1>Rent Party docs</h1>

**The player docs for Rent Party, a property-trading party game for friends and family.**

[Docs site](https://docs.playrentparty.com) · [Play Rent Party](https://playrentparty.com) · [Contributing](./CONTRIBUTING.md) · [Support the team](https://aoneahsan.com/payment?project-id=rent-party&project-identifier=com.aoneahsan.rentparty)

</div>

This repository is the source of the Rent Party docs: the rules, house rules, pausing, online play, your account, plans and help. It's a [Docusaurus](https://docusaurus.io) site, published to GitHub Pages.

The game's own code isn't here. For help with a game, your account or a plan, use the game's [Help page](https://playrentparty.com/help).

<a id="documentation"></a>
## 📚 Documentation&nbsp;[#](#documentation)

Read the docs at [docs.playrentparty.com](https://docs.playrentparty.com). AI agents can start from [llms.txt](https://docs.playrentparty.com/llms.txt), a short index of every page.

<a id="requirements"></a>
## 📋 Requirements&nbsp;[#](#requirements)

- Node.js 20 or newer.
- Corepack, which provides the Yarn version pinned in `package.json`. This repository uses Yarn only.

<a id="quick-start"></a>
## 🚀 Quick Start&nbsp;[#](#quick-start)

```bash
corepack enable
yarn install --immutable
yarn start
```

`yarn start` serves the site locally while you edit. Before you open a pull request, run the typecheck and build:

```bash
yarn typecheck
yarn build
```

The build fails on any broken link, anchor or image, so a green build is also the link check.

<a id="repository"></a>
## 🗂️ Repository&nbsp;[#](#repository)

| Path | Holds |
|---|---|
| `docs/` | Every docs page, as Markdown. The sidebar order comes from each page's `sidebar_position` and each folder's `_category_.json`. |
| `docs/tags.yml` | The tags a page may use. |
| `blog/` | The what's-new posts, and `authors.yml`. |
| `src/css/custom.css` | The theme: the game's colors and typefaces, light and dark. |
| `src/fonts/` | The two self-hosted typefaces, beside their OFL licences. |
| `static/` | Files served as they are: `CNAME`, `robots.txt`, `llms.txt` and the logo. |
| `docusaurus.config.ts` | Site settings, search, feeds and the sitemap. |
| `gh-pages` (a branch) | The published build, which GitHub Pages serves. The team pushes it by hand after reading the build. |

<a id="contributing"></a>
## 🤝 Contributing&nbsp;[#](#contributing)

Corrections and missing answers are welcome.

- A ruleset protects `main` against deletion and force-pushes.
- The Rent Party team maintains `main` and pushes to it directly.
- Everyone else contributes through a fork and a pull request, which needs no access.

[CONTRIBUTING.md](./CONTRIBUTING.md) covers reporting a problem, the writing rules, pull requests and asking for collaborator access.

<a id="support"></a>
## 💬 Support&nbsp;[#](#support)

- A mistake in the docs, or an answer that's missing: [open an issue](https://github.com/aoneahsan/rentparty-docs/issues/new/choose).
- A game, your account or a plan: the game's [Help page](https://playrentparty.com/help).
- To support the Rent Party team: [aoneahsan.com/payment](https://aoneahsan.com/payment?project-id=rent-party&project-identifier=com.aoneahsan.rentparty).

<a id="links"></a>
## 🔗 Links&nbsp;[#](#links)

[Docs](https://docs.playrentparty.com) · [Rent Party](https://playrentparty.com) · [How to play](https://playrentparty.com/how-to-play) · [Pricing](https://playrentparty.com/pricing) · [Privacy](https://playrentparty.com/privacy) · [Terms](https://playrentparty.com/terms)

<a id="more-from-zaions"></a>
## 🌐 More from Zaions&nbsp;[#](#more-from-zaions)

[See all products from Zaions](https://playrentparty.com/ecosystem) · [About the developer](https://playrentparty.com/about-developer)
