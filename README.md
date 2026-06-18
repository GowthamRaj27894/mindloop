# Mindloop (HTML / CSS / JS)

A dark monochrome landing page for Mindloop, a newsletter/content platform — same design as the React version, rebuilt with plain HTML, CSS, and vanilla JavaScript. No build step, no framework.

## Running it

Just open `index.html` directly in a browser, or serve the folder so the relative asset paths resolve cleanly:

```bash
npx serve .
# or
python3 -m http.server 8080
```

## Structure

```
index.html        all markup, top to bottom matching the design spec
css/style.css     design tokens (CSS custom properties), the .liquid-glass
                  effect, and styles for every section
js/script.js      scroll-reveal (IntersectionObserver), the Mission section's
                  scroll-driven word-by-word reveal, hls.js setup for the CTA
                  video, and the subscribe form
assets/           placeholder avatar + platform icon images (see below)
```

## How the animations were ported from the React version

- **fadeUp on scroll** — the React version used Framer Motion's `whileInView`. Here, any element with a `data-reveal` attribute starts at `opacity: 0` / `translateY(20px)` and gets an `.is-visible` class (added once, via `IntersectionObserver`, matching `viewport: { once: true }`) that transitions it in. Stagger is just an inline `transition-delay`.
- **Hero entrance** — runs immediately on page load via a CSS `@keyframes` animation with a `--delay` custom property per element, rather than being scroll-triggered.
- **Mission word-by-word reveal** — `script.js` splits both paragraphs into `<span>` words, gives each one a `[start, end]` slice of the section's scroll progress, and on every scroll/resize (throttled with `requestAnimationFrame`) computes that progress from the section's `getBoundingClientRect()` and fades each word's opacity from `0.15` to `1` accordingly — the same math as the `useScroll`/`useTransform` setup in the React build.
- **CTA background video** — `hls.js` (loaded from a CDN) streams the Mux `.m3u8` URL; Safari falls back to native HLS playback.

## Fonts & third-party scripts

Inter and Instrument Serif load from Google Fonts, and hls.js loads from jsDelivr — both via `<link>`/`<script>` tags in `index.html`, since this version has no bundler to self-host them. Swap these for self-hosted copies if you'd rather not depend on the CDNs.

## About the image assets

`assets/avatar-1.png`–`avatar-3.png` and the three `icon-*.png` files are original placeholder graphics (simple silhouette avatars and abstract monochrome marks — a chat bubble, a compass, a node graph), not real photos or third-party logos. Replace them with real assets whenever you have the rights to use them; everything just references the filename.

## Notes

- Respects `prefers-reduced-motion`.
- The email field is presentational only — wire up the `submit` handler in `js/script.js` to your actual subscribe endpoint.
- All video URLs (including the CTA's HLS stream) are the exact ones from the original design spec — confirm they're still live before shipping.
