# baobo.me

Personal homepage for **Bob Bao** — Software, design, and photography.

Designed in an **Apple Liquid Glass** light aesthetic with **Astro 5**, **Tailwind CSS v4**, a **WebGL2 glass sculpture** that morphs from a ribbon into a prism and a sphere as you scroll, native modern Web APIs (CSS Scroll-Driven Animations, `linear()` spring easing, top-layer `<dialog>` Spotlight palette & EXIF lightbox), and **Cloudflare Workers Static Assets + Edge APIs**.

## Architecture

- **Static-first zero-cost delivery**: `astro build` outputs pre-rendered HTML and content-hashed assets to `./dist`. Cloudflare Workers Static Assets serves static files directly without consuming Worker invocations.
- **Lightweight Edge APIs (`worker/index.ts`)**: Only `/api/*` enters the Worker (`assets.run_worker_first: ["/api/*"]`):
  - `GET /api/telemetry` — returns live Cloudflare edge node metadata (`request.cf`).
  - `GET /api/github` — fetches `@sakiila` public GitHub activity with Cloudflare subrequest cache + Edge Cache API (1h TTL) and Atom feed fallback.
- **Security & Caching (`public/_headers`)**: Content-hashed `/_astro/*` assets get `Cache-Control: public, max-age=31536000, immutable` alongside HSTS and CSP headers.

## Editing Your Content

- **Profile, Experience & Contact**: [`src/data/profile.ts`](src/data/profile.ts)
- **Products**: [`src/data/projects.ts`](src/data/projects.ts)
- **Photography**: Drop 4–8 curated photos into `src/assets/photos/` and import them in [`src/data/photos.ts`](src/data/photos.ts) for automatic build-time AVIF/WebP generation.

## Commands

```bash
pnpm dev        # Local Astro dev server
pnpm check      # Astro + TypeScript strict check
pnpm build      # Build static site into ./dist
pnpm preview    # Local Cloudflare Worker + Static Assets preview
pnpm deploy     # Build and deploy to Cloudflare Workers
```
