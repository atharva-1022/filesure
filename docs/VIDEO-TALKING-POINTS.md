# Video talking points — do not read this aloud

FileSure said: talk to them, do not read to them. If you read a script, they cannot take the project forward.

Use this page only as a reminder of what to cover. Glance at a line, then look at the camera or the screen and say it in your own words. Simple English is fine. Pauses are fine.

About 5 minutes. 10 at most. Share your screen, turn your camera on, show your face and voice.

Record with Loom, or Google Drive / YouTube unlisted, and make sure the link opens without signing in.

Use the live page if it is already online. If it is not, say that plainly and use the local production preview. Do not call localhost a live submission link.

## 1. What you built (about 1 minute)

Open the page.

Say, in your own words:

- This is a company search over the 600-company list they gave
- People rarely type the registered name
- You can search current name, former name, or CIN
- Spelling mistakes still work
- The list is a sample register, not live MCA data

Then actually use it, the way a customer would:

- Click or type `Kaveria Trading` and show that several companies share the name
- Point at CIN, state, status, date, capital, and former name — that is how you tell them apart
- Search `Everline Foods` and show Quillon Agro, with the former name on the result
- Search a CIN, or the last digits
- Set a state or status filter
- Search nonsense and show the “what to try next” message
- If a filter hides a real match, show that the page says the company exists outside the filter
- Shrink the window and show the phone cards

## 2. How the parts connect (about 1 minute)

Trace one example from input to result. `Everline Foods` is a good one.

- The browser loads `companies.csv` once
- The parser checks columns, CINs, dates, and statuses
- The query is cleaned
- Each company is checked on CIN, current name, and former name
- The former name matches Quillon Agro
- The page draws the fields that identify that company

What could go wrong:

- The CSV does not load, or the host returns a web page instead of the CSV
- A renamed company is missed
- Two companies with the same name look identical
- A filter hides a company and the page looks like a failed search

How you would check: run those searches, and run `npm test`.

You do not need to read code line by line.

## 3. Decisions and trade-offs (about 45 seconds)

- Search runs in the browser because 600 rows is small and the page has to be easy to host
- Matching is custom, so former names, CIN fragments, `Pvt Ltd`, and spelling mistakes can be checked on purpose
- Laptop uses a comparison table; phone uses cards
- Empty search does not dump all 600 companies
- You did not add a backend
- The cost of that choice: each keystroke searches the in-memory list again. On this file that stayed fast. A much larger register would need an index or a server
- A former name can sit below a company that still uses that name today. The renamed company is still in the results

## 4. How you steered the AI (about 45 seconds)

Say what you asked for: read the brief, use the CSV, handle misspellings, old names, CIN, filters, and empty states.

Say where you had to change direction if that happened. Examples you can check on the page:

- Former-name hits should not sit above current-name hits when another company still has that name
- `Private Limited` alone should not pretend to be a useful search
- `Private L` should not match hundreds of companies
- Twin companies need more than the name on the result
- A filter miss should not look like “this company does not exist”

Use a real example you actually saw. Do not invent one.

## 5. What the AI got wrong, and how you fixed it (about 45 seconds)

Show one real miss on the page or in the original chat. Say how you noticed, and what you did.

Possible real checks, only if you actually saw them:

- Incomplete legal words matching too many companies
- A missing CSV being treated as a successful download because the host returned HTML
- Keyboard focus disappearing after a result was opened

If you have not yet checked the page yourself, do that before you record. The video has to be your understanding.

## Close

Stop when you have shown the page, one traced example, the decisions, and one AI miss. Do not keep talking to fill time.
