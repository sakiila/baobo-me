# Curated Photography Directory

Drop 4–8 high-resolution images (`.jpg`, `.png`, `.webp`, `.avif`) into this directory using kebab-case filenames (for example `kyoto-rain-35mm.jpg`).

Then open `src/data/photos.ts`, import each file, and bind it to the `image` field on any entry in `PHOTOS`.

During `pnpm build`, Astro's Sharp pipeline automatically outputs responsive AVIF + WebP variants with explicit dimensions for zero CLS, served straight from Cloudflare Workers Static Assets with immutable long-term caching.
