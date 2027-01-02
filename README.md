# Hora ToolBox

The internal tool for Hora staff: services, feature flags, configuration, chat commands, partner discounts, client demos and staff accounts. It manages the backend in `Backend_SD`.

```bash
npm install
npm run dev     # http://localhost:5175
npm test
npm run lint
npm run build
```

## Regions

The region (DEV, STAGE, PROD) picks the backend every page works on. The addresses are in `src/services/regions.js`. Each region has its own staff accounts and login; with none chosen, ToolBox uses PROD.

## Client demos

Demos run on a separate backend with its own staff accounts (`deploy/DEMO.md` in `Backend_SD`), so the Client Demos page asks your region for a short pass to it. In a region that gives none (`DEMO_PASS_PRIVATE_KEY` is not set there), the page asks for a demo server login. To connect it, build with:

```bash
VITE_DEMO_BACKEND_URL=https://<the demo backend>
```

ToolBox's own address must also be in `ALLOWED_ORIGINS` on that backend.

## Code

| Path | What it holds |
| --- | --- |
| `src/tools.js` | The list of tools in the sidebar and dashboard |
| `src/access.js` | Staff access levels. The server enforces them; the app only hides what would be refused |
| `src/services/` | API clients, one login per backend |
| `src/components/ui/` | Table, dialogs, form fields and messages shared by every page |
| `src/pages/` | One file per page |
