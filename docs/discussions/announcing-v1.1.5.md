---
permalink: discussions/announcing-v1.1.5/
layout: default
title: Announcing packstruct v1.1.5
description: packstruct v1.1.5 - the coreforge 1.1.4 shell adoption. One identity file, the shell surfaces, baseurl-relative docs permalinks.
version: 1.1.5
nav_order: 1
---

# Announcing packstruct v1.1.5

packstruct now runs on the coreforge 1.1.4 shell.

```bash
npx packstruct@1.1.5
```

## What landed

- **One identity file.** `site.config.js` is the only place the packstruct name and domains live; `coreforge sync` derives the engine configs, webmanifest, and Jekyll config.
- **The shell surfaces.** SSR config is the import adapter; landing shell, nav/footer, paint-scheme presets, and docs layout are the shell's.
- **Baseurl-relative docs permalinks.** The shell's docs lane composes `/packstruct/<permalink>`; the docs follow that convention.
- **coreforge 1.1.4.** The residue gate scans only structural surfaces, so the docs may name `FORGE-TODO`.

## Verification

- `npm test` 80 pass.
- `npm run check`, `npm run build`, and `coreforge doctor` are green.
