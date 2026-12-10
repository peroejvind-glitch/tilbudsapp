# Tilbudsapp

Dansk tilbudsberegner til el-opgaver, bygget med React, Vite og Tailwind CSS.

## Start

```bash
npm ci
npm run dev
```

Åbn http://localhost:5173. Timepris og materialeavance sættes til venstre. Materialepriser i kataloget er kostpris ekskl. moms. Avancen lægges kun på materialer. Arbejdsløn er timer gange timepris. Moms er 25 %.

## Filer

- `src/data/elKatalog.js` — standardopgaver, kostpris og timer
- `src/utils/beregnTilbud.js` — materialer, arbejdsløn og moms
- `src/components/OpgaveBygger.jsx` — venstre side
- `src/components/TilbudsVisning.jsx` — kundetilbud og udskrift
- `src/App.jsx` — de to sider ved siden af hinanden
