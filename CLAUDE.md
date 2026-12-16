# Working rules for this repo

- REQUIREMENTS.md drives the product. Nothing goes into product logic, UI or the model without a requirement ID there.
- For every change: update REQUIREMENTS.md first (add or edit the requirement, origin, acceptance criteria, status), then implement, then tag the code with `// REQ: <ID>`, then add a line to the change log.
- Items with origin "Proposed" need Sergiy's approval. If he rejects one, remove the code with it.
- DESIGN.md explains how the model works. Keep it consistent with REQUIREMENTS.md.
- Build: `npm run build` (static site), `npm run build:single` (one-file preview).
