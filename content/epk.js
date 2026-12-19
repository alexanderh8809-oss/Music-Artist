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
   text:      the words printed on the design. Change the words on your dashboard
              (admin.html, "EPK words"), not here: a box that differs from what's
              printed is drawn live over images/epk/epk-blank.jpg (the same design
              with no words). After a new Canva export, update this list and remake
              the blank (~/.claude/skills/xander-website/epk-blank.py).
   ============================================================ */
// PLACEHOLDERS (2026-12-13): other artists' songs and links, just to see it working. Swap in yours.
window.EPK = {
  text: {
    bio: `Xander Hudson writes acoustic soft pop about being a teenager: guilt, family, joy, and grief. His single "Lucia," released in fall 2026, is sung from his father's point of view after losing his wife. It passed 3 million streams in the first two months and earned him a feature in People magazine. Hudson first found an audience covering songs on TikTok, gaining 27M+ views in his first year. He produces and engineers his own tracks, giving them a wide, cinematic sound. On stage, years of jazz guitar and Taekwon-Do show up as stunts, from playing guitar behind his back to backflips mid-set. His debut EP, Postcards, has been added to Spotify Fresh Finds.`,
    highlights: "Featured in People magazine\nCoachella (2027)\nMember of Win, a TikTok collective with 15M+ combined followers",
    song1: "Lucia - 12M streams",
    song2: "Leave - 7.4M streams",
    handle: "@xanderhudson",
    site: "xanderhudson.com",
    email: "music@xanderhudson.com",
    manager: "manager: marcusvance@gmail.com",
    hMusic: "Music", hBio: "Biography", hSocials: "Socials", hLive: "Live Performance", hHighlights: "Highlights", hPlaylists: "Playlists"
  },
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
