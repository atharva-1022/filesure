# Video talking points — do not read this aloud

FileSure said: talk to them, do not read to them. If you read a script, they cannot take the project forward.

Use this page only as a reminder of what to cover. Glance at a line, then look at the camera or the screen and say it in your own words. Simple English is fine. Pauses are fine.

About 5 minutes. 10 at most. Share your screen, turn your camera on, show your face and voice.

Record with Loom, or Google Drive / YouTube unlisted, and make sure the link opens without signing in.

## 1. What you built (about 1 minute)

Open the live page.

Say, in your own words:

- This is a company search over the 600-company list they gave
- People rarely type the registered name
- You can search current name, former name, or CIN
- Spelling mistakes still work

Then actually use it, the way a customer would:

- Click or type `Kaveria Trading` and show that several companies share the name
- Point at CIN, state, status, date, and capital — that is how you tell them apart
- Search `Everline Foods` and show Quillon Agro, with the former name on the card
- Search a CIN, or the last digits
- Set a state or status filter
- Search nonsense and show the “what to try next” message
- If you can, show the same page on a phone-width window

## 2. How the parts connect (about 1 minute)

Trace one example from input to result. `Everline Foods` is a good one.

- The browser loads `companies.csv`
- The query is cleaned
- Each company is checked on CIN, current name, and former name
- The former name matches Quillon Agro
- The card is drawn with the fields that identify that company

What could go wrong:

- The CSV does not load
- A renamed company is missed
- Two companies with the same name look identical

How you would check: run those searches, and run `npm test`.

You do not need to read code line by line.

## 3. Decisions (about 45 seconds)

- Search runs in the browser because 600 rows is small and the page has to be easy to host
- Cards instead of a bare table, so a phone still shows CIN, state, status, date, and capital
- Empty search does not dump all 600 companies
- You did not add a backend

## 4. How you steered the AI (about 45 seconds)

Say what you asked for: read the brief, use the CSV, handle misspellings, old names, CIN, filters, and empty states.

Say where you had to change direction if that happened. Examples you can check on the page:

- Former-name hits should not sit above current-name hits for the same query
- `Private Limited` alone should not pretend to be a useful search
- Twin companies need more than the name on the card

Use a real example you actually saw. Do not invent one.

## 5. What the AI got wrong, and how you fixed it (about 45 seconds)

Show one real miss on the page or in the chat. Say how you noticed, and what you did.

If you have not yet checked the page yourself, do that before you record. The video has to be your understanding.

## Close

Stop when you have shown the page, one traced example, the decisions, and one AI miss. Do not keep talking to fill time.
