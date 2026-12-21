# Local promos catalog (working name: Sulit Spots)

Mobile-first catalog of local promos from small businesses in the Philippines.
One brand, cities as sections. First city: Angeles City & Clark (Pampanga) at `/angeles/`.
Static site: plain HTML/CSS/JS, no build step. Hosted on GitHub Pages.

## Structure
- `index.html` — brand home page with the list of cities.
- `angeles/index.html` — city page: filters, promo cards, details, "Add your business" form, FAQ.
- `data/venues.json` — brand name, cities, areas, categories, venues.
- `i18n/en.json` — all interface texts (`{brand}` and `{city}` are filled in automatically).
- `assets/css/site.css`, `assets/js/common.js` (shared), `assets/js/city.js` (city page), `assets/img/` (illustrations).

## Add or edit a venue (no coding)
1. Open `data/venues.json` on GitHub and click the pencil icon (Edit).
2. Copy one `{ ... }` block inside `"venues"`, paste it after the last one, put a comma between blocks.
3. Change the text. `area` and `category` must match an `id` from the lists at the top of the file.
   - `demo`: `true` for sample listings, `false` for real ones.
   - `price` / `regularPrice`: pesos, or `null` for promos without a price.
   - `verified`: date we last confirmed the offer with the owner (`YYYY-MM-DD`). Shown as "Checked with owner".
   - `validUntil`: `YYYY-MM-DD`. `messenger`: the business's m.me link.
4. Click **Commit changes**. The site updates in about a minute.

A single venue opens directly at `/angeles/#v=<venue id>` (for QR codes and sharing).

Tip: paste the file into https://jsonlint.com if the site stops loading after an edit (usually a missing comma).

## Change the brand name
Edit `site.brand` in `data/venues.json`. It changes on every page and in the owner message.

## Add a city
1. Add it to `cities` in `data/venues.json` (`path` = `"<id>/"`, `live: true`) and add its `areas` with `"city": "<id>"`.
2. Copy the folder `angeles/` to a folder named after the city id and change `data-city="angeles"` in its `index.html`.

## Other settings
- `site.contactUrl`: our Messenger / WhatsApp link for business owners (shows an "Open our Messenger" button in the form).
- The demo banner hides itself when no venue in the city has `"demo": true`.

## Run locally
`python3 -m http.server 8080` and open http://localhost:8080
