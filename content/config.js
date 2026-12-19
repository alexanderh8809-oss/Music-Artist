/* ============================================================
   SITE SETTINGS — edit the values between the quotes.
   You can edit this file right on GitHub (pencil icon).
   ============================================================ */
window.SITE = {
  // Music-only contact email (shown in the footer)
  contactEmail: "music@xanderhudson.com",

  // Industry page (contact.html): where labels, booking and press can email you.
  // Leave "" to use contactEmail. Messages sent from the page's form go to the
  // Google Sheet's "Inquiries" tab and to the Google account that owns the Sheet.
  industryEmail: "",

  // Link-in-bio links. Leave "" to hide a button.
  // Spotify: your artist page, e.g. "https://open.spotify.com/artist/..."
  // Instagram: e.g. "https://www.instagram.com/yourname"
  links: {
    spotify: "",
    tiktok: "https://www.tiktok.com/@xanderhudsonnyc",
    instagram: "",
    youtube: ""
  },

  // The Journey page. true = locked: it shows as a locked section at the bottom of the
  // About page. Set to false to open it.
  journeyLocked: true,

  // The TikToks shown on the home page, in this order. Update the views whenever you like.
  tiktoks: [
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7652202639958052126", poster: "images/tiktok-delilah.jpg", title: "Hey There Delilah", views: "6.7M" },
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7603024942476659998", poster: "images/tiktok-when-i-grow-up.jpg", title: "When I Grow Up", views: "1.6M" },
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7678908076644207903", poster: "images/tiktok-love-me-not.jpg", title: "Love Me Not", views: "92.9K" },
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7605465655084633374", poster: "images/tiktok-space-song.jpg", title: "Space Song", views: "292.3K" },
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7591370688758402334", poster: "images/tiktok-until-i-found-you.jpg", title: "Until I Found You", views: "1.5M" }
  ],

  // Pre-save: a countdown and a "Pre-save" button in the opening of the home page,
  // where the Spotify player goes. Paste your pre-save link (DistroKid, Feature.fm...)
  // and the release time. It hides itself once the song is out, and the Spotify player
  // comes back. Leave url "" to hide it.
  presave: {
    song: "Lucia",
    url: "",
    release: "2027-01-01T00:00:00-05:00" // year-month-day, then time (-05:00 = New York time)
  },

  // The announcement strip that slides across the top of the home page.
  // Easiest: change it on your dashboard (admin.html), no code needed. These lines
  // are only used until you save it there once.
  // link: where a click goes. Leave "" to use your Spotify link (or the Music section).
  // Set announcements: [] to hide the strip.
  announcements: [
    { text: "Now arriving: Lucia", link: "" },
    { text: "Stream Lucia", link: "" },
    { text: "Next stop: your headphones", link: "" },
    { text: "Live from New York", link: "" }
  ],

  // Google Sheet backend: the "Web app URL" from backend/SETUP.md, step 4.
  // It saves mailing-list emails and visitor analytics to your Google Sheet.
  // While this is "", the Join form opens an email to contactEmail instead.
  backend: "https://script.google.com/macros/s/AKfycbyRYkmyZnllihP7yMUeeLqJTTLR9mB-8S04JWCNj84dXffoLFDKFqSPXdCCKwA3pmDYJw/exec"
};
