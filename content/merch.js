/* ============================================================
   MERCH — postcards for now.
   Each postcard ships with an image, a place and a date.

   price:   number in US dollars
   image:   path to an upright (2:3) photo in images/merch/ (leave "" for a placeholder)
            The seven there now are EXAMPLES from his branding deck: swap for his own before the site opens.
   place / date: what's written on the card
   buy:     a checkout link (Stripe Payment Link, Shopify, Big Cartel…).
            Leave "" and the button opens an order email instead.
   regions: which continents it ships to (see content/tour.js ids),
            or ["all"].

   Which songs show comes from Release Engine (js/site.js, XH.songs). This list only gives them a photo and a story, by title.
   sealed:  true = the photo, story and Spotify link here are drafts, so the site never uses them.
            Put the real ones in, then delete "sealed: true, ".

   The song, shown when someone opens the postcard on the Music page:
   story:   the back story, handwritten on the back of the card (about 120 letters fit)
   audio:   a short clip, e.g. "music/elevator-girl.mp3" (see music/README.txt)
   spotify: the song's Spotify link (plays in the bubble under the card)
   video:   the music video: a YouTube link or an .mp4 path
   ============================================================ */
// true = the postcards themselves aren't for sale: no prices, no Buy buttons, no full set.
// Release day needs nothing here: Lucia follows its date in content/config.js (presave).
window.MUSIC_SOON = true;

// PLACEHOLDERS (2026-12-22): the stories are drafts for Xander to rewrite, and the Spotify links are the EPK's
// stand-ins (Every Breath You Take, Yellow). Swap both before the site opens.
window.MERCH = [
  // Lucia: the photo is a stand-in from his branding folder. After release, put its Spotify link in spotify.
  { id: "lucia", title: "Lucia", number: "01", price: 5, audio: "", spotify: "", video: "", place: "", date: "", image: "images/merch/lucia.webp", buy: "", regions: ["all"],
    story: "This one is about ..." },
  { id: "elevator-girl", sealed: true, title: "Elevator Girl",      number: "02", price: 5,  audio: "", spotify: "https://open.spotify.com/track/1JSTJqkT5qHq8MDJnJbRE1", video: "", place: "", date: "", image: "images/merch/elevator-girl.webp", buy: "", regions: ["all"],
    story: "Eleven floors and I never said hi. I wrote this before the doors closed, so next time I'd have something to say." },
  { id: "macbook", sealed: true, title: "Macbook",            number: "03", price: 5,  audio: "", spotify: "https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg", video: "", place: "", date: "", image: "images/merch/macbook.webp", buy: "", regions: ["all"],
    story: "3 a.m., your name in the search bar, a message I kept deleting. This is the version I should have sent." },
  { id: "more-than-my-love", sealed: true, title: "More Than My Love",  number: "04", price: 5,  audio: "", spotify: "https://open.spotify.com/track/1JSTJqkT5qHq8MDJnJbRE1", video: "", place: "", date: "", image: "images/merch/more-than-my-love.webp", buy: "", regions: ["all"],
    story: "Love felt like too small a word for it. I went looking for a bigger one and came home with a song." },
  { id: "second-place", sealed: true, title: "Second Place",       number: "05", price: 5,  audio: "", spotify: "https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg", video: "", place: "", date: "", image: "images/merch/second-place.webp", buy: "", regions: ["all"],
    story: "I've always kept score. This one is for anyone who came second and still clapped the loudest." },
  { id: "with-you", sealed: true, title: "With You",           number: "06", price: 5,  audio: "", spotify: "https://open.spotify.com/track/1JSTJqkT5qHq8MDJnJbRE1", video: "", place: "", date: "", image: "images/merch/with-you.webp", buy: "", regions: ["all"],
    story: "Nothing big happened that night. We ran for a train we didn't need. I'd do it all again, with you." },
  { id: "if-only-i-was-you", sealed: true, title: "If Only I Was You",  number: "07", price: 5,  audio: "", spotify: "https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg", video: "", place: "", date: "", image: "images/merch/if-only-i-was-you.webp", buy: "", regions: ["all"],
    story: "There's a version of me who gets everything right. I built him a statue. Then I wrote him this." },
  { id: "leave", sealed: true, title: "Leave",              number: "08", price: 5,  audio: "", spotify: "https://open.spotify.com/track/1JSTJqkT5qHq8MDJnJbRE1", video: "", place: "", date: "", image: "images/merch/leave.webp", buy: "", regions: ["all"],
    story: "Last train, empty car. You said it was late. I said stay. No receipts required." },
  { id: "postcard-set",       title: "The First Postcards (set of 7)", number: "01–07", price: 28, place: "", date: "", image: "", buy: "", regions: ["all"], featured: true }
];
