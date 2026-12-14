# Lighthouse / performance checklist

Run locally after `npx serve .` or your static host (not `file://`).

1. **Chrome DevTools → Lighthouse** (Mobile + Desktop), categories: Performance, Accessibility, Best practices, SEO.
2. **Targets (guidance, not guarantees)**
   - Performance: push toward **≥ 90**. Keep third-party scripts minimal.
   - Accessibility: fix any contrast or name/role issues the report flags (especially custom controls).
   - SEO: ensure one `<h1>` per page, valid meta description, and canonical URL when you deploy.

## What was optimized (Dec 2026)

- **Images → WebP.** `node scripts/optimize-images.cjs` (`npm i -D sharp` once) rewrites
  every referenced image as WebP, sized for its slot (portfolio 1100 px, certificates 900 px,
  icons 400 px). Re-run it after you add or replace screenshots.
  `--rewrite` also points the HTML/JSON/JS at the new files; `--cleanup` deletes the replaced
  PNG/JPG originals.
- **Hero + waving hand** are animated WebP inside `<picture>`, with the GIF as fallback.
  The hero WebP is preloaded, because it is the largest above-the-fold image.
- **Portfolio cards** are `loading="lazy"`, so the 23 screenshots no longer load at once.
- **Preloader** hides on `DOMContentLoaded` instead of `load`: it used to wait for every image.
- **Fonts**: Google Fonts now loads only Jost, Cairo and Open Sans, in the weights the CSS uses.
  Poppins was removed (unused).
- **Boxicons** removed: one icon (`bx-link`) moved to Bootstrap Icons. Saves 67 kB CSS and a
  314 kB font, and two font files that returned 404.
- **Scroll handler**: one passive, rAF-throttled listener. Section positions are measured once
  and re-measured on resize, on language change, and when the page height changes (lazy images),
  so the handler no longer forces a re-layout on every scroll tick.
- **Fixed path**: the Sallate card pointed at `portfolio/Sallate/`; the folder is `portfolio/salla/`.
  GitHub Pages is case-sensitive, so that image was broken on the live site.

3. **Known tradeoffs**
   - `og:image` / `twitter:image` use **relative** paths; set absolute URLs when you have a final
     domain so social crawlers resolve images correctly.
   - Logo PNGs stay PNG: they are favicons and `og:image`.

Re-run Lighthouse after large asset or script changes.
