# Keystone Power Holdings website (preview)

A multi-page static site for Keystone Power Holdings, LLC, a solar developer, financier and owner. It has no framework and runs on any static host (Netlify, Vercel, GitHub Pages, cPanel). Live preview: https://keystoneph.codebunny.net

## Pages
| Page | File |
| --- | --- |
| Home: hero, client strip, manifesto, what-we-do grid, model band, sector deck, savings estimator, sideways process, featured projects, footprint map, founders, quotes, news | `index.html` |
| Solutions: sector index, sectors, financing models, PPA vs. buying comparison, estimator, FAQ | `solutions.html` |
| Utility-scale: full-bleed hero, utilities and landowners, three phases, land check tool, process, FAQ | `utility-scale.html` |
| Projects: 19 projects as a filterable report table with live summary, case studies, footprint map | `projects.html` |
| About: arcade hero, story, values, founder profiles, milestones, offices | `about.html` |
| News: masthead, press archive | `news.html` |
| Start a project: 4-step qualifying enquiry with routing, lead tag, source tracking and autosave | `contact.html` |
| Preview pack (pitch page, `noindex`, not in the nav or sitemap) | `preview-pack.html` |
| Not found | `404.html` |

Add `?notes=1` to any URL to show short explanation notes on the key features (`?notes=0` turns them off).

## Editing
The HTML pages in this folder are **generated**. Edit the source, then rebuild:

```bash
python3 _src/build.py
```

- `_src/pages/*.html`: the body of each page (the meta block at the top sets the title, description and robots)
- `_src/partials/*.html`: layout, header, footer, CTA, estimator, tile map, founder cards, project rows
- `assets/css/main.css`: design tokens at the top (colors, type scale, spacing), then components and breakpoints
- `assets/js/site.js`: in-place page swaps, menu, header, notes mode, then per-page features (estimator, live counter, project list and filters, map tooltips, enquiry wizard, land check). Per-page code runs again after every swap.
- `assets/js/motion.js`: GSAP, ScrollTrigger and Lenis animations, labelled cursor and magnetic buttons (mouse only). Respects `prefers-reduced-motion`.
- The build also writes `sitemap.xml`, `robots.txt` and FAQ schema from the FAQ accordions.

### Page transitions
Internal links swap pages in place: a curtain covers the screen, the next page is fetched and swapped in underneath, then the curtain lifts. The address bar, back/forward and `#section` links all work. It falls back to a normal page load on any error, after a new deploy (each build stamps `kph-build`), and with reduced motion.

## Connecting the enquiry flow
Everything is in **`assets/js/config.js`**:

- `formEndpoint`: any URL that accepts a JSON POST (HubSpot/Salesforce web-to-lead, Formspree, a Make.com or Zapier webhook). Each enquiry includes sector, site, scale, state, timeline, contact details, `lead_tag` (Hot / Warm / Nurture), `priority_score`, `routed_to` office, `indicative_size`, `tool_inputs` (from the estimator or land check), `landing_page`, `referrer` and any `utm_*` tags.
- `email`: used when `formEndpoint` is empty. The enquiry opens a pre-filled email instead, with the lead tag in the subject line.
- `bookingUrl`: optional scheduling link offered on the thank-you screen.
- `replyPromise`: the reply time shown after sending.
- `offices`: names and phone numbers used for routing by state.

## Content for the client to confirm
- **Savings ranges:** the estimator uses the 12% to 20%+ year-one savings from Keystone's press releases and is labelled illustrative. Minimum project size is shown as roughly 200 kW.
- **Featured project names:** the 19-project list keeps clients anonymous where the current site does (e.g. "Private College"); named clients appear only where Keystone's press releases name them.
- **Inferred locations:** Augustana College is shown as Rock Island, IL (where the college is); confirm it's the right site.
- **Live counter:** energy since the page opened uses 23.9 MW × ~16% capacity factor; confirm or remove.
- **Drafted copy:** short lines such as the founder headlines and section intros were written for the preview from Keystone's own material.
- **Reply promise:** "within one business day".
- **Photos:** licensed stock placeholders (Unsplash / Pexels); swap in Keystone's own project and team photos.

## Preview locally
```bash
python3 -m http.server 8080
```
Then open http://localhost:8080.

## Credits
Photography: Unsplash and Pexels (free commercial license). Fonts: Bricolage Grotesque, Instrument Serif, Geist and Geist Mono (SIL Open Font License), self-hosted.
