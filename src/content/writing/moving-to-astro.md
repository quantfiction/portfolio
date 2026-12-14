---
title: "Moving this site to Astro"
date: 2026-12-09
summary: "From one hand-written HTML file to a site that can hold write-ups and live charts."
status: draft
---
This site started as a single hand-written HTML file. That works for one page, but not for case studies in Markdown, a build log and live charts that share one layout.

It now builds with [Astro](https://astro.build): pages and write-ups go in, plain HTML comes out, and Cloudflare Pages serves the files. Charts load their JavaScript only when they scroll into view, so text pages stay light on a phone.

The first step changed nothing visible on purpose: the old page was ported as-is and checked against the original before anything new was added.
