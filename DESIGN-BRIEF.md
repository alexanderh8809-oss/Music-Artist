# Xander Hudson website: design brief

*October 28, 2026. The rules behind this brief are in `.claude/skills/xander-web-aesthetic/SKILL.md`.*

> **Update, December 12, 2026 (later):** the site now follows band sites like wearejyt.com and truebloodtheband.com: full-screen photo hero, Anton headings, plain labelled sections, cover grid, plain show list, plain nav. The elevator/floors concept below is retired. See "Current direction" in the design skill.
>
> **Update, December 12, 2026:** the generated paper look (torn edges, grain, stains, tape, tilts, ticket buttons, curved chrome name, fake tickets/receipts/calendars on Journey) was removed site-wide because it read as AI-made. Panels are now flat and square; texture comes only from real photos and scans. Where this brief describes torn paper or drawn props, that part is retired. See "Real or nothing" in the design skill.

## The idea in one line

**One New York building at golden hour, and you ride the elevator through it.** Each page is a floor. Each floor is a real room full of his real objects. It's grounded and specific, a little cinematic, and never fully happy or fully sad, like the songs.

Why this concept:
- His brand says **real places by default**. The elevator is a real place, and "Elevator Girl" is one of his songs.
- No other artist we studied owns it. McCartney is collage, Laufey is a starry clock, Mitski is lilac letters, Billie is a store grid.
- It gives the site motion that *means* something. Moving between pages is the elevator moving. That makes the 3D purposeful instead of decorative.
- It stays light. Doors, floor numbers and layered skyline depth are all cheap CSS.

## Where the site is now (honest read)

- **Journey is the strongest page.** It already has a world: a corkboard, string, torn paper and photos that fade by age. Keep it and refine it.
- **Home is the weakest.** A dark screen with a centered name and buttons is the template look. It has no photo of him and no object from his world above the fold.
- **The colors are right and the contrast is good.** All main text pairs pass, and the orange button already uses dark text, which is correct.
- **Fonts were 5; the brand allows 3.** Done: now Young Serif, Mynerve (the handwriting, swapped in from Homemade Apple for readability) and Archivo.
- **The photos are heavy.** `MORETHANWORDS .png` is 1.9MB and `TikToks.png` is 1.3MB. Several JPGs are over 600KB. On phones, that's the main source of lag.

## The floors

### Lobby: Home (`index.html`)
- **First screen:** a real photo of him, warm and single-source lit, cropped off one edge. The heavy serif wordmark is huge and overlaps the photo edge. "Join my mailing list" stays the one orange button, with Spotify and TikTok beside it.
- **Behind the photo:** a sunset sky (a CSS gradient) and a cut-paper NYC skyline in 3 layers. On scroll, and on tilt for desktop, the layers separate slightly in depth (CSS 3D, ±6° at most).
- **The quiet double, used once on the whole site:** his reflection in a window pane on the hero, drifting a beat behind as you scroll.
- **The elevator panel:** a small brass floor indicator fixed in the corner (L · 1 · 2 · 3 · 4) that lights the current floor. It works as the menu. On phones it opens like an elevator button panel.
- **Bio:** stays right under the hero, set like a lyric sheet on bone paper with one script line.
- **Songs:** the 7 early songs as **postcards you flip in 3D.** The front is the image, the back has the place, date and a handwritten line. Tap to flip.

**The fan wall** ("Made by you.", replaced the Moments board on Oct 29, 2026): two belts of fan selfies, fan art and copied-out comments drifting opposite ways, about 35px a second, paused on hover and offscreen, a still scrollable row with reduced motion. Prints, taped drawings and paper notes, never cards. Empty dashed frames invite fans until real pieces arrive. Filled from `content/fanwall.js`.

### Floor 1: Journey (`journey.html`)
- Keep everything that's built.
- Done: the year is now in Young Serif, the notes and "to be continued" in the handwriting font, and the labels in condensed Archivo.
- Done (stage 2): the years run down the left like a lift shaft, with his age under each and the current one lit; tap one to jump there. The front-page newspaper is his to write (headline, standfirst and a two-column story, in `?edit`). Hovering any photo lifts it off the board at full size; on phones, tap it.
- **The ox appears at "to be continued…"**, holding the note. Clicking it opens the mailing list.
- Compress all journey photos to 300KB or less.

### Floor 2: Postcards and merch (`merch.html`)
- A **postcard spinner rack**, like the one by a bodega register: a CSS 3D carousel you drag or swipe to rotate. Tap a card to flip it and see the price on its back, written like a receipt.
- "The First Postcards (set of 7)" sits up front, in a paper sleeve.

### Floor 3: Shows (part of the home page today)
- Continent selection stays, restyled as a **subway map on the wall**: verdigris lines with each continent as a stop. Dates are **printed tickets**. An empty region shows a ticket stub reading "Not in Asia yet, join to hear first".

### Rooftop: Mailing list
- The sign-up confirmation is the ox tucking your note into its pocket, as a short CSS animation. It's the one playful "share it" moment, in the spirit of brat's fan tool.

### Floor 4: Founding Fans (`fans.html`)
- The building's sign-in register. A bone **pass** with a punched hole (what Founding Fans get, spots left, the sign-up) beside a **ledger page** with a red margin rule: one numbered line per fan, names in pen. The first 1,000 signups are numbered for life by the Google Sheet. Linked from the home page ("The first 1,000."), the sign-up dialog and pop-up, and the footer directory.

### Floor 5: Industry (`contact.html`)
- The office upstairs. The form is a **"While you were out" phone-message slip** printed in marker red, with ruled lines to write on and the topic as tick boxes. Beside it, an "At a glance" fact sheet filled from `content/config.js`. In the header as floor 4 and in the footer. On phones the floors fold into one **Floors** button (lit with the floor you're on) that drops the panel open; the side dock, the hero's record and mini TikTok are hidden, the fan wall runs one belt, and empty show stops say nothing. Desktop is unchanged.

### Basement: 404 page
- "Stuck between floors." Elevator doors are slightly open, with a button back to the lobby.

## Motion plan

| Moment | Technique | Cost |
|---|---|---|
| Page to page | Cross-document View Transition styled as elevator doors (Chrome and Safari; Firefox just loads normally) | Free |
| Floor indicator | CSS transition on the lit number | Free |
| Hero skyline depth | 3 layers, CSS 3D, transform only | Very low |
| Bio and section reveals | IntersectionObserver, fires once | Very low |
| Postcard flip and spinner rack | CSS 3D `rotateY` with `backface-visibility` | Low |
| Journey camera | Already built (one camera container, rAF) | Low |
| Optional: living sunset sky | One small WebGL shader, lazy-loaded, paused offscreen, with a CSS gradient fallback | Only if phones stay smooth |

Reduced motion turns all of it off, and the page still reads completely.

## Build order (each phase is publishable on its own)

1. **Clean-up (fast, no visual risk):** compress every photo, merge down to 3 fonts, fix any contrast gaps. *This removes most of the lag.*
2. **Lobby:** new hero with photo, skyline and reflection, plus the postcard flip songs.
3. **Elevator:** floor indicator nav, door page transitions and the 404 page.
4. **Floor 2:** postcard spinner rack merch.
5. **Floor 3:** subway-map shows and ticket dates.
6. **Ox moments:** the Journey ending and sign-up confirmation, once his ox artwork is ready.
7. **Optional:** WebGL sunset sky, only if phase 2 feels like it needs more life.

## What's needed from Xander

- **A hero photo:** him in a real place, warm light, not overproduced. Vertical works best for phones.
- **Ox artwork:** a PNG with a transparent background, if it exists yet. If not, the ox moments wait.
- **A yes or no on the elevator concept** before phase 3. Phases 1–2 stand on their own either way.
- **A yes on dropping the two extra fonts** (this changes the Journey year and note style a little).

## Research sources

- Visited directly: paulmccartney.com, billieeilish.com (redirects to its store), laufeymusic.com, mitski.com, clairo.com, danielcaesar.com
- [Chrome: View Transition API](https://developer.chrome.com/docs/web-platform/view-transitions) · [Chrome: scroll-triggered animations](https://developer.chrome.com/blog/scroll-triggered-animations) · [ICS: scroll-driven animations](https://ics.media/en/entry/230718/)
- [web.dev: Merry Pixmas CSS 3D case study](https://web.dev/case-studies/merry-pixmas) · [CSS 3D DOOM write-up (camera container technique)](https://www.kunalganglani.com/blog/css-3d-transforms-doom-browser.md)
- [Core Web Vitals thresholds](https://corewebvitals.io/core-web-vitals) · [Vision Australia: 60-30-10 and accessible palettes](https://visionaustralia.org/business-consulting/digital-access/Creating-accessible-digital-colour-palettes-60-30-10-design-rule)
- [SVG noise vs image grain (120KB saved)](https://www.jeantinland.com/blog/120kb-less/) · [Charli XCX brat rollout (Billboard)](https://ca.billboard.com/music/pop/charli-xcx-brat-album-rollout-remix-strategy-1235854293) · [Awwwards: brat microsite](https://www.awwwards.com/sites/charli-xcx)
- Contrast ratios were calculated from the site's actual color values with the WCAG 2.x formula.

## Status (October 28, 2026)

Built:
- Phase 1: photos compressed (about 6.9 MB down to 2 MB, each under 300 KB) and fonts cut to 3.
- Phase 2: the lobby hero with the studio photo, sunset sky, three skyline layers with water towers and lit windows, scroll and pointer depth, and the window reflection. Also the bio as a lyric sheet and the flip postcards.
- Phase 3: the elevator floor buttons as the menu, door-opening page transitions (Chrome and Safari) and the 404 page.
- Phase 4: the postcard spinner rack and the set in a paper sleeve.
- Phase 5: shows as the X line, with stops, ticket stubs and an empty-stop ticket that offers Join.

Still open:
- Phase 6: ox moments, waiting on the artwork.
- Phase 7: an optional WebGL sky.
- Real postcard photos in `content/merch.js`.
