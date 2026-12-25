# baobo.me

Personal homepage for **Bob Bao** — Developer, Designer, Photographer.

Built with **Astro 5**, **Tailwind CSS v4**, a zero-dependency **WebGL2 GLSL 300 es** thin-film optical shader engine, native modern Web APIs (CSS Scroll-Driven Animations, `@property` spotlight borders, `linear()` spring easing, top-layer `<dialog>` command palette & EXIF lightbox), and **Cloudflare Workers Static Assets + Edge APIs**.

## Architecture

- **Static-first zero-cost delivery**: `astro build` outputs fully pre-rendered static HTML and content-hashed assets to `./dist`. Cloudflare Workers Static Assets serves 99% of traffic directly without consuming Worker invocations.
- **Lightweight Edge APIs (`worker/index.ts`)**: Only `/api/*` enters the Worker (`assets.run_worker_first: ["/api/*"]`):
  - `GET /api/telemetry` — returns live Cloudflare edge node metadata (`request.cf`: colo, city, country, HTTP protocol, TLS version).
  - `GET /api/github` — fetches `@sakiila` public GitHub profile & recent repos with Cloudflare Edge Cache API (1h TTL + `stale-while-revalidate`) and graceful fallback.
- **Security & Caching (`public/_headers`)**: Content-hashed `/_astro/*` assets get `Cache-Control: public, max-age=31536000, immutable`, alongside strict security headers.

## Editing Your Content

- **Profile, Career, Writing & Contact**: Edit [`src/data/profile.ts`](src/data/profile.ts) — fill in `email` or toggle `socials` entries (`enabled: true`) whenever ready.
- **Projects**: Edit [`src/data/projects.ts`](src/data/projects.ts).
- **Photography**: Drop 4–8 curated images into `src/assets/photos/`, import them in [`src/data/photos.ts`](src/data/photos.ts), and attach `image` to each entry. Astro's Sharp pipeline automatically outputs responsive AVIF + WebP files.

## Commands

```bash
pnpm dev        # Local Astro dev server
pnpm check      # Astro + TypeScript strict typecheck
pnpm build      # Build static site into ./dist
pnpm preview    # Run local Cloudflare Worker + Static Assets via Wrangler
pnpm deploy     # Build and deploy to Cloudflare Workers
```

## Cutting Over `baobo.me` from Cloudflare Pages to Workers

1. Verify the live preview URL (`*.workers.dev`).
2. In the Cloudflare Dashboard, detach the `baobo.me` custom domain from the legacy Pages project (`gadget-page`).
3. Recommended: disable **Rocket Loader** for `baobo.me` (Speed → Optimization, or via a Configuration Rule) so modern ES modules and WebGL2 initialize immediately without script rewriting.
4. Uncomment `routes` in `wrangler.jsonc` (`baobo.me` and `www.baobo.me`) and run `pnpm deploy` (or configure a Cloudflare Redirect Rule for `www.baobo.me` → `https://baobo.me/*` 301).
