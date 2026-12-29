# Company search — project explanation

Read this until you can explain it in your own words. FileSure will ask you to talk through the work. They said they will not take the project forward if you read a script.

## The problem

FileSure holds records of Indian companies and LLPs. People rarely type a company's name the way it is registered.

The task was to build a search page over 600 made-up companies that:

1. Finds a company by name, old name, or company number, even with a spelling mistake
2. Shows enough to tell two similar companies apart
3. Filters by state and status
4. Makes it clear when nothing matches, and what to try next

The page is meant to feel like something that could go live on filesure.in for CAs, lawyers, and business owners. It also has to work on a phone, and it has to explain empty, wrong, and very long input.

The list is in `companies.csv`. It is the dataset. It was not ignored.

What is in the file:

- 600 companies, each with a unique 21-character CIN
- Columns: `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`
- 90 companies have a former name
- 424 unique current names
- 132 duplicate-name groups covering 308 companies
- Some former names use `Pvt Ltd`, while current names use `Private Limited`
- `Kaveriya Trading Private Limited` appears 5 times, in different states, with different CINs, statuses, years, and capital
- Statuses: Active, Strike Off, Amalgamated, Under Liquidation
- 10 states

That is why a name alone is not enough. Two companies can look the same until you show CIN, state, status, year, capital, and former name.

## What was built

A static web page. No login. No server. The browser loads the CSV, searches in memory, and draws the results.

Why this shape:

- 600 rows is small. A backend would add hosting and failure points without helping the search.
- A static page can go on GitHub Pages, Vercel, or Netlify, which is what the brief asked for.
- A CA or lawyer can open the link and search immediately.

Main files:

- `companies.csv` — the supplied register, also used by tests
- `public/companies.csv` — the same register, loaded by the page
- `src/csv.ts` — reads and validates the CSV
- `src/search.ts` — matching and ranking
- `src/format.ts` — dates, rupee amounts, and highlight markup
- `src/main.ts` — page, filters, empty states, company detail
- `src/styles.css` — layout for laptop and phone
- `tests/search.test.ts` — search, ranking, and full-register checks
- `tests/csv.test.ts` — parser and malformed-file checks

The page loads `./companies.csv` once. If the download fails, or a host returns HTML instead of CSV, the page shows an error and does not pretend the register is empty.

## How a search works

Take one example: someone types `Everline Foods`.

1. The page reads the query, plus any state or status filter.
2. The query is cleaned: lower case, punctuation removed, `Pvt` treated as `Private`, `Ltd` treated as `Limited`.
3. The search looks at three fields on every company that survives the filters: CIN, current name, former name.
4. `Everline Foods` does not match a current name. It does match the former name of **Quillon Agro India Private Limited**, CIN `U91543WB1991PTC100411`, West Bengal, Active.
5. The result shows the current name, the former name, CIN, state, status, incorporation date, and paid-up capital. The label says it matched the former name.
6. If a state filter is on, companies outside that state never enter the result list.

Another example: `Kaveria Trading`.

- The registered spelling is `Kaveriya`.
- The search allows a small edit distance on longer words, so `Kaveria` still matches `Kaveriya`.
- Several companies share that name. The page warns that some names repeat, and each result shows the fields that separate them.

A third example: `100411`.

- The query contains digits, so it is treated as a company-number search.
- It matches CIN `U91543WB1991PTC100411`.

On a laptop, several matches appear in a comparison table. On a phone, the same fields appear on cards. Opening a row or card shows the full record and a Copy CIN button.

## Ranking

Each hit gets a score from CIN, current name, or former name. Then the list is sorted:

1. Higher score first
2. CIN matches before current-name matches, and current-name matches before former-name matches
3. Closer spelling before a looser spelling
4. Active companies before other statuses, when the rest is equal
5. Name, then CIN, so the order stays stable

If someone searches a former name, and another company is still registered under that name, the current-name company ranks first. The renamed company still appears, marked as a former-name match.

## Empty, wrong, and very long input

- Empty box, no filters: the page explains what to type. It does not dump all 600 rows.
- Empty box, with a state or status filter: it lists the companies in that filter, sorted by name.
- One or two letters: it asks the person to keep typing. A CIN fragment needs at least four characters.
- Only words like `Private Limited`: it says those words appear in almost every name, and asks for a distinctive word.
- Incomplete legal suffixes such as `Private L` do not match hundreds of companies.
- Punctuation only: it asks for a name or CIN.
- No match: it says nothing matched, and lists what to try next — spelling, fewer words, former name, CIN.
- Matches exist, but not inside the current filters: it says so, and points to Reset filters.
- Unknown state or status in the URL: that filter is cleared, and the page says why.
- Very long query: it uses the first 80 characters and says so.

## Decisions

Chosen:

- Client-side search, because the list is 600 rows and the page must be easy to host
- Custom matching, so CIN, former name, `Pvt Ltd`, and spelling mistakes can be handled on purpose
- A comparison table on a laptop, and cards on a phone, so the distinguishing fields stay visible
- Sample chips, so a first-time visitor can try a misspelling, a former name, and a CIN without instructions
- URL parameters for query, filters, and the open CIN

Decided against:

- A backend or database, which would not improve search on this list
- Dumping the full register on first load, which hides the search task
- Matching only exact names, which fails the brief
- Showing only the company name, which cannot separate twins
- A fuzzy-search library, which would make the ranking harder to explain and check

## What can go wrong, and how to check

- CSV fails to load: the page shows an error and asks to refresh or serve the folder over HTTP, not as a raw file
- A renamed company is searched by the old name: try `Everline Foods` and confirm Quillon Agro appears
- A misspelling: try `Kaveria Trading` or `Bluepeek`
- Twin names: search `Kaveriya Trading Private Limited` and confirm the results differ by CIN, state, status, date, and capital
- Filters: search a name, then set Maharashtra and Strike Off, and confirm every result matches
- Filter exclusion: search `Kaveria Trading`, set Kerala, and confirm the page says matches exist outside the filter
- Phone layout: shrink the window and confirm search, filters, and cards still work
- Keyboard: Tab to a result, press Enter, then Escape, and confirm focus returns

Automated checks live in `npm test`. On 29 December 2026 that suite passed 53 tests.

## How AI was used

AI was used to read the brief, inspect the CSV, write the search page, and draft these notes. The useful checks were against the actual file: duplicate names, former names written as `Pvt Ltd`, and CIN search. If a first version ranked a former-name hit above a current-name hit, treated `Private Limited` as a real query, or matched hundreds of companies from `Private L`, that was a miss and had to be corrected.

You still need to walk the live page yourself before the video. FileSure is judging whether you understand the work.
