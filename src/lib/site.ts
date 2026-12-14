// Launch switches. A page that isn't ready keeps an underscore prefix in
// src/pages (Astro skips those), and stays out of the nav here.
//
// To launch a page: rename src/pages/_<name>.astro to <name>.astro, then set it true.
export const ready = {
  about: false,
};
