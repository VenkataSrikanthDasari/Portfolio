# Srikanth Dasari · profile page

A one-page, interactive profile site built with Bootstrap 5.3 (loaded from a CDN). No build step: upload the folder as it is.

## Files

- `index.html` – the page layout
- `css/style.css` – colors, spacing and animations (colors are the variables at the top)
- `js/data.js` – **all the content** (summary, jobs, projects, skills, education, contact). Edit this file to change what the page says.
- `js/main.js` – renders the content and runs the interactive parts
- `img/favicon.svg` – browser tab icon
- `img/profile.jpg` – your photo

## What's interactive

- Sticky navigation that highlights the section you're in (scrollspy) and collapses into a menu on phones
- Light/dark theme toggle that remembers the visitor's choice
- Typed focus line and animated counters in the header
- Experience timeline with expandable jobs; each project opens a details dialog
- Project cards with category filters and a search box
- Widget gallery in tabs (Experience Builder and Angular 17)
- Skill cloud with category filters and search; selecting a skill lists the projects that used it
- Copy-email button, back-to-top button
- Direct links to a project, for example `index.html#project-earthquake`

## Optional settings (in `js/data.js`)

- **Contact links:** `email`, `phone`, `github` and `linkedin` at the top of the file. Comment out or empty a line to hide it.
- **Resume download:** put a PDF in an `assets/` folder and uncomment `resumeUrl:`.
- **Header background:** set `heroBackground` to `"network"`, `"panel"`, `"waves"` or `"glow"`.
- **Photo:** `img/profile.jpg` is used in the header and the menu bar. Replace that file (square, about 520 × 520) to change it.

## Hosting

Any static host works: GitHub Pages, Netlify, Azure Static Web Apps, AWS S3, or your existing web server. Upload the contents of this folder so that `index.html` sits at the site root (or in a subfolder such as `/profile/`).

To preview locally, open `index.html` in a browser, or run `python -m http.server` in this folder and visit http://localhost:8000.
