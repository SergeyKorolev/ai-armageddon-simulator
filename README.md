# AI Armageddon Simulator

**What happens to jobs in your country when companies elsewhere adopt AI?**

Explore 45 economies, 15 sectors and 60 quarters from Q1 2026 through Q4 2040. Change the pace of adoption, try five policy responses and see what happens to employment, pay, spending, housing and public finances. The simulation runs in your browser. No account or API key is needed.

## Try a scenario

1. Choose the **Country** you want to observe. Choose **Where AI is adopted** separately, or keep **Everywhere**.
2. **Current trajectory** starts with four sectors enabled worldwide at Expected speed. The slider opens at Q1 2027. Drag left to explore 2026 or right to follow jobs, GDP and pay through Q4 2040. All eight charts under **Projected figures** run from Q1 2026 to the selected quarter. Hover or tap to inspect an earlier value, or focus a chart and use the arrow keys.
3. Use the switch beside the active count to toggle a whole group. If some sectors are active, the first click enables all of them and the next turns the group off. A 12-month rollout at Expected takes 20 months on Slow or 8 on Fast. At full adoption, Software & IT assumes 2.5× productivity. At fixed output that saves 60% of labour time, before demand and hiring adjust.
4. Check the **AI news log** at the bottom of the page. Timing adjustments apply automatically to matching sectors you enable. Each report includes a date, source and link.
5. Choose **Copy link** on a hosted copy. The recipient can change settings, restore the original or share a remix. When opening a local HTML file, **Copy settings** copies only the query string so your local file path stays private.

| Try viewing | Adoption area | Question to investigate |
|---|---|---|
| India | United Kingdom | Do software and call-centre orders fall at the same rate? |
| Vietnam | Japan | How much does speeding up adoption change outsourcing orders? |
| Brazil | Everywhere | Does retraining protect pay as well as employment? |
| South Africa | South Africa | Which sectors lose jobs from weaker spending even with local switches off in those sectors? |

These are **what-if projections**. Q1 2026 is the comparison date. The 2026 results are simulated estimates. The simulator leaves earlier job losses unestimated. Starting data are rounded estimates. Task exposure, deployment reports and job losses are different quantities. See the [model and its limits](DESIGN.md).

## Run locally

Use Node.js 24 and npm. From the project root run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. With its default port, try [the India example in Q1 2031](http://localhost:5173/?run=2&country=IND&scope=GBR&t=20&speed=1&sectors=admin,bpo,fin,sw&policies=&metric=it).

| Command | Result |
|---|---|
| `npm test` | Offline simulation, sharing, feed and employment card tests |
| `npm run lint` | Source checks |
| `npm run news:update` | Refresh the 90-day news snapshot over HTTPS |
| `npm run build` | Type-checked static site in `dist/` |
| `npm run build:single` | Standalone preview in `dist-single/index.html` |

Both builds use the snapshot on disk. Rebuild after a refresh. The preview includes the code, map, data, icons and license notices. Google Fonts requests are optional and system fonts work offline.

## How updates work

[The importer](scripts/update-news.mjs) reads [OpenAI](https://openai.com/news/rss.xml), [Google](https://blog.google/innovation-and-ai/technology/ai/rss/) and [AWS](https://aws.amazon.com/blogs/machine-learning/feed/) RSS feeds. It records matched headlines, dates and links. The [timing rule](src/model/timing.ts) moves a sector’s adoption curve one quarter per report, capped at two quarters either way. New runs use the bundled update. Shared runs record the date and sector shifts, so opening the same link after a refresh preserves the timing assumptions. A vendor’s announcement alone cannot establish the rate at which an economy is adopting AI.

[GitHub Actions](.github/workflows/build.yml) checks pushes and pull requests. Scheduled runs at 06:17 UTC and manual runs refresh the news and build downloadable artifacts. Failed refreshes preserve the last successful snapshot and block deployment. The daily workflow requires an active GitHub repository with Actions enabled. Opening an existing HTML file cannot start background updates.

To host a copy, deploy `dist/` to a static host. For the optional [GitHub Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), set the Pages source to GitHub Actions and set the repository variable `PUBLISH_PAGES` to `true`. Dispatch the workflow on the default branch. The publishing step is disabled by default.

## Contribute

Find a surprising result? Submit its scenario link and the assumption you would change. Evidence from a local statistical office, a documented AI withdrawal or a reproducible counterexample is especially useful. See [Contributing](CONTRIBUTING.md), [Requirements](REQUIREMENTS.md) and [Design](DESIGN.md).

Original code is available under the [MIT license](LICENSE). The world map uses [Natural Earth](https://www.naturalearthdata.com/) via world-atlas. The static release includes `THIRD_PARTY_NOTICES.md`. The standalone file embeds those notices. External statistics, fonts and linked reporting retain their own terms.
