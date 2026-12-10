// Launch switches. A page that isn't ready keeps an underscore prefix in
// src/pages (Astro skips those), and stays out of the nav here.
//
// To launch a page: rename src/pages/_<name>.astro to <name>.astro, then set it true.
// To launch the new home: rename index.astro to record.astro and _home.astro
// to index.astro, set newHome true, and remove the /record redirect in astro.config.mjs.
export const ready = {
  newHome: false,
  about: false,
  lab: false,
};

// Where the one-page record lives right now.
export const recordPath = ready.newHome ? '/record' : '/';
