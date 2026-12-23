# Xander Hudson — website

A fast, mobile-first artist site. Plain HTML/CSS/JS, no build step.

- **index.html**: link-in-bio home (mailing list, Spotify, TikTok), shows & merch by continent, the first postcards, the bio
- **about.html**: About, one poster with short lines, and the locked Journey under it
- **journey.html**: life in music, stage by stage (locked: set `journeyLocked` to false in `content/config.js` to open it)
- **merch.html**: postcards and prices
- **fans.html**: Founding Fans: the first 1,000 on the mailing list, share links, the demo fans break open, and the wall of names
- **fans.html** (top): the postcard wall (pictures and their sources in images/wall/). Fans write Xander a public postcard (the Sheet's "Postcards" tab; untick "Show on site" to take one down). message.html, the old Contact page, forwards here. Contact for business is a strip on about.html that opens the EPK's private form
- **contact.html**: Industry, a contact form for labels, booking, management, publishing, brands and press

**The password gate:** while the site isn't ready, every fan page asks for a password once per browser (`js/gate.js`, the page is `soon.html`). To open the site to everyone, set `LOCK` to `""` in `js/gate.js`. A new fan page needs the same `js/gate.js` line first in its `<head>`. Test: `sh backend/test-gate.sh`.

## Editing (no code needed)

Everything you'd change lives in the **`content/`** folder. On GitHub, open a file and click the pencil icon.

| File | What it controls |
| --- | --- |
| `content/config.js` | Music email, industry email, Spotify / TikTok / Instagram / YouTube links, the Google Sheet backend link |
| `content/tourpage.js` | Tour page photos and words, until you save them on the dashboard (admin.html) |
| `content/tour.js` | Tour dates, until you save them on the dashboard (admin.html, "Shows") |
| `content/merch.js` | Postcards: price, place, date, photo, song clip, checkout link |
| `content/journey.js` | Journey stages |
| `content/fanwall.js` | The fan wall on the home page: fan photos, fan art and comments |

### Adding journey stages
1. Open **`yoursite/journey.html?edit`**.
2. The newspaper at the top is the front page: type your headline and what the journey means to you. Add your birth year under it and your age shows next to each year down the left (or type an age on a stage).
3. Type into the dashed boxes. Use **+ Add stage** for a new one. Pick **Postcard** (smaller moment) or **Video** (bigger moment).
4. For photos: upload them to `images/journey/` on GitHub (Add file → Upload files), then type the path, e.g. `images/journey/first-show.jpg`.
5. For video: paste a YouTube link, or upload an `.mp4` to `images/journey/` and type its path.
6. Press **Download journey.js**, then upload it into the `content/` folder on GitHub, replacing the old one.

## Mailing list + analytics (Google Sheet)

Every email and every visit, click and song play goes into a Google Sheet you own. Your private dashboard is **`yoursite/admin.html`**. Setup takes about 5 minutes; follow **`backend/SETUP.md`**.

**Tip:** tag each link-in-bio URL so the dashboard knows exactly where people came from:
- TikTok bio: `https://xanderhudson.com/?utm_source=tiktok`
- Instagram bio: `https://xanderhudson.com/?utm_source=instagram`

Until the Sheet is connected, the Join form opens an email to your music address instead.

**Encore** (the artist-manager app) reads the same numbers and the full member list on its **Fans** page, using this same admin key. Nothing extra to set up here beyond keeping `backend/Code.gs` current.

## The fan wall

The "Made by you." section on the home page is two rows of fan photos, fan art and comments that drift slowly across the screen (they pause when you hover). To add a piece, ask the fan first, upload the picture to `images/fans/` on GitHub, then add a line to `content/fanwall.js`; the examples at the top of that file show each kind. Until there are 8 pieces, empty frames ("your selfie with Xander", "your drawing"...) fill the gaps and invite fans to send theirs. The **Send yours** link opens an email to your music address.

## Founding Fans

The first **1,000** people to join the mailing list are Founding Fans, for life. The Google Sheet gives each signup a **Fan #** in the order they joined and marks the first 1,000 **Founding: Yes**. That never changes, even if the list grows to millions.

- **To email fans in a city you booked:** dashboard, "Cities asking for you", *Copy emails* (or the Sheet's **City requests** tab). Nothing is sent automatically.
- **To email only Founding Fans:** in the Sheet's Subscribers tab, filter the **Founding** column to *Yes* and copy the emails.
- **What they get** is listed on the pass in `fans.html` (search for "What Founding Fans get"). Change those lines to match what you'll really do for them.

## Invite links and the Inner Circle

Every fan on the list gets a **Pull a friend in** button on `fans.html`. Each press makes a **new link** (`yoursite/in/?i=<16-character code>`); it's never shown on the page. The code is signed by the backend, so it can't be guessed, edited or pointed at another fan. When **3 friends join the list** through a fan's links, the ring is full and the private demo opens for them.

- **Set the demo:** Google Sheet, **Inner Circle** tab, row 2: *Demo title* and *Private link* (`https://`, e.g. a private SoundCloud). Letters of the title uncover with each friend; the link stays in the Sheet until a fan has all 3, and only opens in the browser they joined with. Empty row = no title shown.
- **See who really joined:** the **Shares** tab has one row per new person. *listen* = opened a link, *join* = joined the list (with the friend's name). **Counts** unticks itself when a join looks faked (same inbox, same browser, throwaway email, same device minutes apart, an old `?ref=42` link) and **Why not** says why. Tick or untick it to overrule.
- The 3 is `CIRCLE` in `backend/Code.gs` (and `js/fans.js`, for before the numbers load). Test: `sh backend/test-circle.sh`.
- The preview friends see in their messages is in `in/index.html`.

## Break open the demo

The Founding Fans page has a demo card. In the Google Sheet's **Unlock** tab, fill row 2:
*Song*, *Goal* (new people fans' links must bring in), *Full track link* (private SoundCloud / unlisted YouTube, or an `https://` mp3), *Preview clip* (optional: a short mp3, e.g. upload `music/demo-preview.mp3` and type that path), *Counting from* (optional date).
Everyone hears the preview; the full link stays in the Sheet until the goal is hit. Clear row 2 and the card goes back to "Next demo soon".

## The back wall

Behind the Founding Fans page, fans' names run in moving lines, and some letters light up into a spinning record, his name, the New York skyline and a guitar (`js/backwall.js`). Names come from the **Wall name** column (everyone gives one when they join). **Show on wall** is a checkbox: untick it to hide a name, tick it to show it (the site updates right away). It ticks itself for normal names; names that look rude start unticked.

## The listener globe

On the Music page, the top of a globe sits faintly behind everything. Put your real listener numbers (Spotify for Artists, DistroKid) in `listeners` in `content/config.js` and it gets a light wherever people are listening. The **Where people are listening** button opens the whole globe. Site visitors are never counted. While the list is empty there are no lights, but the button and globe stay.

## Industry contact

Messages sent from `contact.html` are saved to the Sheet's **Inquiries** tab and emailed to the Google account that owns the Sheet, with Reply set to the sender. They also show on your dashboard. To send them to another address, add a Script Property named `NOTIFY_EMAIL` in Apps Script (⚙ Project Settings → Script Properties). The "Prefer email?" address on the page is `industryEmail` in `content/config.js` (blank uses `contactEmail`). If the Sheet can't take a message, the sender's email app opens with it already written.

## Songs on Spotify

Paste your Spotify link into `content/config.js` under `spotify` (your artist page, an album or a playlist of the songs; in Spotify: **Share → Copy link**). Spotify's player then shows on the home page next to the record, with the track list. Whatever song is playing, the record is labelled with its name. The same link fills the Spotify button on the side.

## Publishing

**GitHub Pages (simplest):** repo → Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`. The site will be at `https://xanderhudson.com/`.

**Firebase Hosting (custom domain friendly):** with the Firebase CLI, run `firebase deploy` from this folder. `firebase.json` is already set up.
