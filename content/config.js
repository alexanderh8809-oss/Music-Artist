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

  // The TikToks shown on the home page, in this order. Update the views whenever you like.
  tiktoks: [
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7605465655084633374", poster: "images/tiktok-space-song.jpg", title: "Space Song", views: "292.3K" },
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7603024942476659998", poster: "images/tiktok-when-i-grow-up.jpg", title: "When I Grow Up", views: "1.6M" },
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7591370688758402334", poster: "images/tiktok-until-i-found-you.jpg", title: "Until I Found You", views: "1.5M" },
    { video: "https://www.tiktok.com/@xanderhudsonnyc/video/7678908076644207903", poster: "images/tiktok-love-me-not.jpg", title: "Love Me Not", views: "92.9K" }
  ],

  // Google Sheet backend: the "Web app URL" from backend/SETUP.md, step 4.
  // It saves mailing-list emails and visitor analytics to your Google Sheet.
  // While this is "", the Join form opens an email to contactEmail instead.
  backend: "https://script.google.com/macros/s/AKfycbyRYkmyZnllihP7yMUeeLqJTTLR9mB-8S04JWCNj84dXffoLFDKFqSPXdCCKwA3pmDYJw/exec"
};
