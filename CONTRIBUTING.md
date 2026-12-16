# Contributing to AI Armageddon Simulator

The most useful contribution is one someone else can reproduce.

## Report a result or suggest evidence

- **Model correction** — Copy the scenario link, describe the metric and quarter, give the expected result and say why. For a local file, paste the settings string without your filesystem path.
- **Country data** — Give the country, indicator, unit, observation year, publisher, stable source link and any transformation. Distinguish an observed figure from an estimate. A country’s export share is different from the share of software work done for foreign clients.
- **News evidence** — Link to a dated report and identify the actual task, deployment or withdrawal. Say if the publisher sells the technology. Include corrections and examples where the current rule should abstain. Avoid pasting entire articles.

Use the issue forms in [.github/ISSUE_TEMPLATE](.github/ISSUE_TEMPLATE). Keep personal information, private correspondence and credentials out of examples.

## Change the model or interface

1. Check [REQUIREMENTS.md](REQUIREMENTS.md) for the applicable ID. Describe the behaviour and acceptance test first. New product ideas need the owner’s approval before implementation.
2. Keep the change focused. Tag the implementation with `// REQ: ID` and add a reproducible test in [scripts](scripts). A model change should show a before-and-after run and one unaffected control.
3. Update [DESIGN.md](DESIGN.md), the requirement status and the change log. Document an incompatible shared-link change as a new query version.
4. On Node.js 24, run the checks below. Refresh news separately when changing the importer. Ordinary checks use the checked-in snapshot and offline fixtures.

```sh
npm ci
npm run lint
npm test
npm run build
npm run build:single
```

For UI work, try a narrow phone viewport, keyboard navigation and a desktop browser. Open a shared run, change the viewing country and verify that the adoption scope stays fixed. Check that news applies automatically to matching sectors and the bottom log identifies the saved timing if it differs from the current update. Submit source changes only. Generated builds and dependency folders stay out of version control.

## Where to start

| Change | Files |
|---|---|
| Country assumptions and cross-border links | [countries](src/model/countries.ts), [foreign demand](src/model/foreign.ts), [references](src/model/sources.ts) |
| Automation and worker accounting | [scenarios](src/model/scenarios.ts), [engine](src/model/engine.ts), [labour](src/model/labour.ts) |
| News filters | [importer](scripts/update-news.mjs), [fixtures](scripts/review-news.mjs), [timing](src/model/timing.ts) |
| Reproducible links | [encoder and decoder](src/model/share.ts), [sharing tests](scripts/review-share.mjs) |
| Front end | [App](src/App.tsx), [components](src/ui), [styles](src/index.css) |
