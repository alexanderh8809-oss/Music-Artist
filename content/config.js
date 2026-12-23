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

  // The EPK. true = hidden: no links to it, and contact.html shows only the message form.
  // Set to false when the first song is out on Spotify. Preview while hidden: contact.html?epk
  epkHidden: true,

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

  // The next song: a full-screen poster in the opening of the home page, counting down to it.
  // release: year-month-day, then time, e.g. "2027-01-01T00:00:00-05:00" (-05:00 = New York time).
  // While it's "", the poster says "Coming soon". url: your pre-save link (DistroKid, Feature.fm...) turns the button into Pre-save.
  // It says "Out now" for two weeks after the release, then the normal opening comes back. Leave song "" to hide it.
  // Release Engine changes this by itself (Releases > save); these values are only the backup if it can't be reached.
  presave: {
    song: "Lucia",
    url: "",
    release: "2027-01-29T00:00:00-05:00"
  },

  // Where people are listening, for the globe on the Music page. Real listener numbers only
  // (Spotify for Artists, DistroKid...), never site visitors. While it's empty the globe has no lights.
  // { tz: "America/New_York", n: 120 },
  listeners: [],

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
