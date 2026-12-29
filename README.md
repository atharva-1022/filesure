# FileSure company search

A search page over the 600-company sample register. It finds a company by current name, former name, or CIN, including spelling mistakes, and shows enough detail to tell near-identical names apart.

## Run locally

```bash
npm install
npm test
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

The production files land in `dist/`. That folder can be hosted on GitHub Pages, Vercel, Netlify, or any static host.

## What the page does

- Search by name, old name, or company number
- Tolerate spelling mistakes such as `Kaveria Trading` or `Bluepeek`
- Treat `Pvt Ltd` as `Private Limited`
- Filter by state and status
- Show CIN, state, status, incorporation date, paid-up capital, and former name
- Explain empty, too-short, too-long, generic, and no-match searches

## Data

`companies.csv` is the supplied register. The app loads `public/companies.csv` in the browser. There is no backend.

## Docs for the video and submission

- [docs/PROJECT.md](docs/PROJECT.md) — how the project is built and how it works
- [docs/VIDEO-TALKING-POINTS.md](docs/VIDEO-TALKING-POINTS.md) — points to glance at while you talk. Do not read them aloud.
- [docs/HOW-TO-SUBMIT.md](docs/HOW-TO-SUBMIT.md) — live page, GitHub, AI chats, video
