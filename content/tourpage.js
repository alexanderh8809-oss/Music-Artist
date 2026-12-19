/* ============================================================
   TOUR PAGE: the photos that fan out of the camera.
   Easiest: change it on your dashboard (admin.html, "Tour page"), no code needed.
   This file is only used until you save there once.

   line:   the words beside the camera
   stops:  up to 8, left to right. title is the city, and goes on the tag;
           its shows come from the dashboard by themselves. sub and text are optional.
           fx, fy: the point of the photo to keep in view, 0 to 1 (0.5, 0.5 is the middle).
   ============================================================ */
/* City photos are from Unsplash (free to use): Los Angeles Jake Blucker, Mexico City Angel Maldonado, New York Luke Stackpoole,
   London Lachlan Gowen, Paris Diogo Fagundes, Seoul Bakhodirjon Abduraimov, Tokyo Alex Knight. */
window.TOUR_PAGE = {
  line: "Pick a city. These are the places I want to play.",
  stops: [
    { image: "images/tour/los-angeles.jpg", fx: 0.5, fy: 0.55, title: "Los Angeles", sub: "", text: "" },
    { image: "images/tour/mexico-city.jpg", fx: 0.55, fy: 0.3, title: "Mexico City", sub: "", text: "" },
    { image: "images/tour/new-york.jpg", fx: 0.5, fy: 0.7, title: "New York", sub: "", text: "" },
    { image: "images/tour/london.jpg", fx: 0.45, fy: 0.42, title: "London", sub: "", text: "" },
    { image: "images/tour/paris.jpg", fx: 0.52, fy: 0.3, title: "Paris", sub: "", text: "" },
    { image: "images/tour/seoul.jpg", fx: 0.5, fy: 0.5, title: "Seoul", sub: "", text: "" },
    { image: "images/tour/tokyo.jpg", fx: 0.4, fy: 0.45, title: "Tokyo", sub: "", text: "" }
  ]
};
/* A stop's picture: a file on this site, or a photo uploaded from the dashboard (its Google Drive id). */
window.tourPhoto = (v) => (!v || v.includes("/") ? v || "" : "https://lh3.googleusercontent.com/d/" + v + "=w1600");
