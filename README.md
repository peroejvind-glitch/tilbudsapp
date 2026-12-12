# Tilbudsapp

Dansk tilbudsberegner til el-opgaver, bygget med React, Vite og Tailwind CSS.

## Start

```bash
npm ci
npm run dev
```

Åbn http://localhost:5173. Timepris og materialeavance sættes til venstre. Materialepriser i kataloget er kostpris ekskl. moms. Avancen lægges kun på materialer. En linje kan have en føringsvej: tidsfaktoren ganges på timerne, og ekstra materialer lægges på kostprisen. Arbejdsløn er de justerede timer gange timepris. Moms er 25 %.

## Filer

- `src/data/elKatalog.js` — standardopgaver, føringsveje, kostpris og timer
- `src/utils/beregnTilbud.js` — materialer, arbejdsløn og moms
- `src/components/OpgaveBygger.jsx` — venstre side
- `src/components/TilbudsVisning.jsx` — kundetilbud og udskrift
- `src/App.jsx` — faser, overblik og sagsbjælke
- `src/worker.js` — Cloudflare Worker: `/api/sager` (D1) + Static Assets fra `dist/`
- `wrangler.jsonc` — Worker-navn, assets-binding og D1-skabelon

## Cloudflare (sager i skyen)

1. Opret D1-database: `npx wrangler d1 create eltilbud-sager`
2. Bind den til Worker-projektet som `DB` (dashboard → Settings → Bindings), eller udfyld `d1_databases` i `wrangler.jsonc`.
3. Valgfrit: sæt Environment Variable `APP_PIN` — så kræves header `x-app-pin` (indtastes via tandhjul i appen).
4. Deploy: `npm run build` og `npx wrangler deploy` (Worker + Vite-assets i `dist/`).

Tabellen `sager` oprettes automatisk ved første API-kald. Aktivt arbejde gemmes løbende i `localStorage` som backup.
