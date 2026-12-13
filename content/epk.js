/* ============================================================
   EPK page (contact.html): your Canva design, with click spots on top.
   The design itself is images/epk/epk.jpg. To change it, export a new PNG
   from Canva and save it over that file (same layout = spots still line up).

   songs:     spotify = the song's Spotify link (plays in the side player), or
              audio = a clip in music/ (plays with no player).
              The record on the design spins while it plays.
   video:     a YouTube link (pops up in the side player) or an .mp4 path
              (plays inside the gray box).
   playlists: the three playlist covers, left to right: a link, a name and
              a line about it (shows when someone points at the cover).
   words:     links for the words that pop out of the bio.
   socials:   only while testing: stand-in links for the social icons.
              Leave empty to use your real ones from content/config.js.
   Social links come from content/config.js (links).
   ============================================================ */
// PLACEHOLDERS (2026-12-13): other artists' songs and links, just to see it working. Swap in yours.
window.EPK = {
  songs: {
    lucia: { spotify: "https://open.spotify.com/track/1JSTJqkT5qHq8MDJnJbRE1", audio: "" }, // stand-in: Every Breath You Take
    leave: { spotify: "https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg", audio: "" }  // stand-in: Yellow
  },
  video: "https://www.youtube.com/watch?v=fJ9rUzIMcZQ", // stand-in music video
  playlists: [
    { url: "https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn", name: "lofi beats", about: "Beats to relax, study and nap to. Lucia sits between the slow ones." },
    { url: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M", name: "Today's Top Hits", about: "Spotify's biggest pop playlist, updated every week." },
    { url: "https://open.spotify.com/playlist/37i9dQZEVXbMDoHDwVN2tF", name: "Top 50 Global", about: "The 50 most-played songs in the world right now." }
  ],
  words: {
    people: "https://people.com/music/",
    ep: "https://open.spotify.com/search/Postcards",
    freshFinds: "https://open.spotify.com/playlist/37i9dQZF1DWWjGdmeTyeJ6"
  },
  socials: {
    spotify: "https://open.spotify.com/artist/5NGO30tJxFlKixkPSgXcFE",
    instagram: "https://www.instagram.com/instagram/",
    youtube: "https://www.youtube.com/@YouTube"
  },
  manager: "marcusvance@gmail.com"
};
