# Angeles Deals

Mobile-first catalog of local promos in Angeles City & Clark (Pampanga, PH).
Static site: plain HTML/CSS/JS, no build step. Hosted on GitHub Pages.

## Add or edit a venue (no coding)
1. Open `data/venues.json` on GitHub and click the pencil icon (Edit).
2. Copy one `{ ... }` block inside `"venues"`, paste it after the last one, put a comma between blocks.
3. Change the text. `area` and `category` must match an `id` from the lists at the top of the file.
   `validUntil` is `YYYY-MM-DD`. `price`/`oldPrice` are in pesos, or `null` for non-price deals.
4. Click **Commit changes**. The site updates in about a minute.

Tip: paste the file into https://jsonlint.com if the site stops loading after an edit (usually a missing comma).

## Other settings
- `site.contactUrl` in `data/venues.json`: link for the "Add my business" button (Messenger, WhatsApp, Google Form).
- Remove the word `DEMO` from `_help` to hide the demo banner once real venues are in.
- Texts live in `i18n/en.json` (ready for a Tagalog `tl.json`).

## Run locally
`python3 -m http.server 8080` and open http://localhost:8080
