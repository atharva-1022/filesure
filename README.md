# FileSure company search

A static search page over the supplied 600-company sample register. It finds a company by current name, former name, or CIN, including spelling mistakes, and shows enough detail to tell near-identical names apart.

Repository: [https://github.com/atharva-1022/filesure](https://github.com/atharva-1022/filesure)

## Problem statement

People rarely type a company's name the way it is registered. FileSure asked for a search page over 600 made-up companies that:

- Finds companies by name, old name, or company number, even with a spelling mistake
- Shows enough to tell two similar companies apart
- Filters by state and status
- Makes it clear when nothing matches, and what to try next

The page is meant to work for CAs, lawyers, and business owners, on a laptop and on a phone. Empty, wrong, and very long input must be explained. The supplied `companies.csv` is the dataset.

## Features

- Search by current name, former name, or CIN
- Tolerate spelling mistakes such as `Kaveria Trading` or `Bluepeek`
- Treat `Pvt Ltd` as `Private Limited`
- Match a full CIN, a CIN prefix, or the last digits of a CIN
- Filter by state and status, including browse-by-filter with an empty search box
- Compare twins with CIN, state, status, incorporation date, paid-up capital, and former name
- Open a company record, copy the CIN, and keep the search in the URL
- Explain empty, too-short, generic, unmatched, overlong, punctuation-only, and filter-excluded searches
- Desktop comparison table and phone cards
- Keyboard access to results and the record drawer

## Technology stack

- TypeScript
- Vite
- Vitest
- HTML and CSS, with no UI framework
- Browser `fetch` for the CSV; no backend and no database

Runtime dependencies: none. Development dependencies: TypeScript, Vite, and Vitest.

## System architecture

```text
companies.csv  ->  public/companies.csv  ->  browser fetch
                                              |
                                              v
                                         src/csv.ts  parse and validate
                                              |
                                              v
                                      in-memory Company[]
                                              |
                     query + state + status --+
                                              v
                                         src/search.ts
                                              |
                                              v
                                          src/main.ts  render results
```

The search module is independent of the page. The page loads the CSV once, keeps the register in memory, and re-runs search when the query or filters change.

Main files:

| Path | Role |
| --- | --- |
| `companies.csv` | Supplied register, used by tests |
| `public/companies.csv` | Same register, served to the browser |
| `src/csv.ts` | CSV parser and validation |
| `src/search.ts` | Matching, scoring, and ranking |
| `src/main.ts` | Page, filters, empty states, drawer |
| `src/format.ts` | Dates, INR amounts, highlighting |
| `src/styles.css` | Layout for laptop and phone |
| `tests/search.test.ts` | Search and ranking checks |
| `tests/csv.test.ts` | Parser and malformed-file checks |

`vite.config.ts` sets `base: "./"` so the built files can be hosted from a domain root or a subdirectory.

## Dataset handling

The supplied file has 600 companies and these columns:

`company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`

Measured contents of the supplied register:

- 600 unique CINs
- 424 unique current names
- 90 former names
- 132 duplicate-name groups covering 308 companies
- Statuses: Active, Strike Off, Amalgamated, Under Liquidation
- 10 states

The parser:

- Requires every column
- Accepts quoted commas
- Rejects blank identifying fields, malformed CIN, date, capital, or status
- Rejects duplicate CINs and unclosed quotes
- Treats an HTML fallback page as a failed download, which can happen if a static host rewrites a missing CSV to `index.html`

The root `companies.csv` and `public/companies.csv` are copies of the same file. Tests read the root copy. The page loads the public copy.

## Search algorithm and ranking strategy

1. Trim the query and use at most 80 characters.
2. Normalize text: lower case, punctuation to spaces, `Pvt` to `Private`, `Ltd` to `Limited`.
3. Ignore legal filler words such as `Private`, `Limited`, and `India` when deciding whether a query is distinctive.
4. Apply state and status filters before scoring.
5. Score each remaining company on CIN, current name, and former name.

Name matching uses exact normalized equality, prefix and substring checks on distinctive tokens, and Damerau-Levenshtein distance for spelling mistakes. Allowed edits grow with token length. CIN matching uses the compacted uppercase number and accepts an exact CIN, a prefix or substring of at least four characters, and a one- or two-character typo on a near-complete CIN.

Ranking, best match first:

1. Higher score
2. CIN match, then current name, then former name
3. Smaller edit distance to the typed query
4. Active companies before other statuses
5. Name, then CIN, for a stable order

A current-name match outranks a former-name match when another company is still registered under the old name. That is why searching a former name still returns the renamed company, but may not place it first.

Queries shorter than three letters are refused unless they look like a CIN fragment of at least four characters. A query made only of legal words returns no hits.

## Design decisions and engineering trade-offs

Chosen:

- Client-side search, because 600 rows fit in memory and the brief asked for a page that can go on a free static host
- Custom matching, so CIN, former names, `Pvt Ltd`, and spelling mistakes are handled on purpose
- A comparison table on a laptop, and cards on a phone, so distinguishing fields stay visible
- An empty first screen, with example chips, rather than dumping all 600 rows
- URL query parameters, so a search can be reopened or shared

Decided against:

- A backend or database, which would add hosting and failure points without improving search on this list
- A third-party fuzzy-search library, which would hide the ranking rules FileSure is likely to probe
- Exact-name matching only, which fails the brief
- Showing only the company name, which cannot separate twins

Trade-offs:

- Each keystroke rebuilds the page HTML and re-runs search in memory. On this register, typical result updates measured about 10–12 ms.
- Typo tolerance is bounded. A heavily garbled name can still miss.
- Google Fonts are loaded from the network. Local fallbacks exist if that request fails.
- The CSV is stored twice so tests and the browser each have a stable path.

## Installation and execution

Requirements: Node.js 18 or later, and npm.

```bash
git clone https://github.com/atharva-1022/filesure.git
cd filesure
npm install
npm test
npm run dev
```

Open the local URL Vite prints, usually `http://localhost:5173`.

Production build and local preview:

```bash
npm run build
npm run preview
```

On Windows PowerShell, if `npm run preview -- --port 4173` drops the port flag, use:

```bash
npx vite preview --port 4173 --strictPort
```

The production files land in `dist/`. Serve that folder over HTTP. Opening `index.html` as a local file will not load the CSV.

Typecheck only:

```bash
npm run typecheck
```

Static hosts:

- Build command: `npm run build`
- Output folder: `dist`
- `vercel.json` and `netlify.toml` are included for those hosts

## Testing methodology and verified results

`npm test` runs Vitest against the supplied register and against hand-built CSV fixtures.

Search checks include exact name, misspelling, former name, `Pvt Ltd`, CIN, last CIN digits, twin names, state and status filters, empty and long input, generic legal words, and filter exclusion versus a missing company. Full-register loops also check:

- every company by exact current name and CIN
- every former name
- every duplicate-name group
- a one-transposition typo in the first word of every company name

CSV checks cover the supplied file, quoted commas, missing columns, short rows, blank fields, malformed values, duplicate CINs, unclosed quotes, and an HTML fallback payload.

Verified on 29 December 2026:

| Check | Result |
| --- | --- |
| `npm test` | 53 passed, 0 failed, 14.67 s |
| `npm run typecheck` | Passed |
| `npm run build` | Passed |
| Companies loaded | 600 unique CINs |
| Exact name and CIN recall | 600 / 600 |
| Former-name recall | 90 / 90, all marked as former-name matches |
| Duplicate-name groups | 132 / 132 fully returned |
| First-word transposition typos | 600 / 600 found |
| Representative search time | About 4–8 ms median on the 600-row register |
| Production preview | `http://localhost:4173/` served the page and CSV |

These results describe the supplied sample register. They are not a claim about live MCA data.

## Known limitations and future scalability

- The register is a made-up sample, not a live FileSure or MCA extract.
- Search is linear over the in-memory list. That is appropriate for 600 rows. A much larger register would need an index, pagination, and probably a server.
- Typo matching is token-based and conservative. Phonetic matching is not implemented.
- A former name can rank below a company that currently holds that name.
- The page rebuilds its HTML on each input event.
- Screen-reader output and a physical phone were not part of the automated suite.
- There is no authentication, because the brief asked for a public page.

If the list grew toward hundreds of thousands of companies, the next step would be a precomputed index, server-side search, and result paging. The current split between CSV parsing, search, and rendering is meant to make that replacement possible without rewriting the page from scratch.

## Deployment

No public deployment URL has been verified for this repository. GitHub Pages is not enabled, and the repository homepage is empty.

Local production preview is available after `npm run build` and `npm run preview`. A live link should be added here only after the hosted page has been opened without signing in.

## Docs

- [docs/PROJECT.md](docs/PROJECT.md) — how the project is built and how it works
- [docs/VIDEO-TALKING-POINTS.md](docs/VIDEO-TALKING-POINTS.md) — points to glance at while you talk. Do not read them aloud.
- [docs/HOW-TO-SUBMIT.md](docs/HOW-TO-SUBMIT.md) — live page, GitHub, AI chats, video

`ai-chats/` is reserved for the original exported conversations. Those files must stay unedited.
