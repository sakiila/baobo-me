interface Env {
  ASSETS: Fetcher;
  GITHUB_USERNAME?: string;
  SITE_ORIGIN?: string;
  GITHUB_TOKEN?: string;
}

interface GithubUserApi {
  public_repos?: number;
  followers?: number;
}

interface GithubRepoApi {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  html_url: string;
  pushed_at: string;
  fork: boolean;
}

interface GithubPulseResponse {
  username: string;
  publicRepos: number;
  followers: number;
  totalStars: number;
  latestPushAt: string | null;
  recentRepos: Array<{
    name: string;
    description: string;
    language: string | null;
    stars: number;
    url: string;
    pushedAt: string;
  }>;
  activityBars: number[];
  cached: boolean;
  source: 'api' | 'atom' | 'baseline';
}

const BASELINE_GITHUB: GithubPulseResponse = {
  username: 'sakiila',
  publicRepos: 35,
  followers: 12,
  totalStars: 14,
  latestPushAt: '2026-12-22T14:36:49Z',
  recentRepos: [
    {
      name: 'gengar-bark-next',
      description: 'AI-Powered Slack Bot',
      language: 'TypeScript',
      stars: 0,
      url: 'https://github.com/sakiila/gengar-bark-next',
      pushedAt: '2026-12-22T14:36:49Z',
    },
    {
      name: 'moego-pet-match',
      description: 'Pet match web game',
      language: 'TypeScript',
      stars: 0,
      url: 'https://github.com/sakiila/moego-pet-match',
      pushedAt: '2026-11-26T00:37:57Z',
    },
    {
      name: 'shrimpreel',
      description: 'Open-source AI photo-to-video SaaS template on Cloudflare Workers',
      language: 'TypeScript',
      stars: 0,
      url: 'https://github.com/sakiila/shrimpreel',
      pushedAt: '2026-11-19T00:49:10Z',
    },
  ],
  activityBars: [0.24, 0.36, 0.44, 0.38, 0.42, 0.46, 0.48, 0.52, 0.42, 0.62, 0.96, 0.92],
  cached: false,
  source: 'baseline',
};

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('content-type', 'application/json; charset=utf-8');
  headers.set('x-content-type-options', 'nosniff');
  return new Response(JSON.stringify(body), {
    ...init,
    headers,
  });
}

function handleTelemetry(request: Request): Response {
  const url = new URL(request.url);
  const cf = request.cf as
    | {
        colo?: string;
        country?: string;
        city?: string;
        httpProtocol?: string;
        tlsVersion?: string;
        asOrganization?: string;
      }
    | undefined;

  const isLocalHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  const isEdge = !isLocalHost && Boolean(cf?.colo);

  return jsonResponse(
    {
      colo: isLocalHost ? 'LOCAL' : cf?.colo || 'EDGE',
      country: cf?.country || 'UNKNOWN',
      city: cf?.city || 'UNKNOWN',
      httpProtocol: cf?.httpProtocol || 'HTTP/2',
      tlsVersion: cf?.tlsVersion || 'TLSv1.3',
      asnOrg: cf?.asOrganization || 'Cloudflare Edge',
      timestamp: new Date().toISOString(),
      runtime: isEdge ? 'cloudflare-edge' : 'local-dev',
    },
    {
      headers: {
        // Per-visitor edge telemetry must bypass shared caches
        'cache-control': 'no-store, max-age=0',
      },
    }
  );
}

function buildActivityBarsFromDates(dates: string[]): number[] {
  const buckets = new Array<number>(12).fill(0);
  const now = Date.now();
  const spanDays = 360;

  for (const iso of dates) {
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts)) continue;
    const ageDays = (now - ts) / 86_400_000;
    if (ageDays >= 0 && ageDays < spanDays) {
      const idx = 11 - Math.min(11, Math.floor((ageDays / spanDays) * 12));
      buckets[idx] += 1;
    }
  }

  const maxVal = Math.max(1, ...buckets);
  const hasSignal = buckets.some((v) => v > 0);
  if (!hasSignal) return BASELINE_GITHUB.activityBars;

  return buckets.map((v, i) => {
    const normalized = v / maxVal;
    const baseline = 0.16 + ((i * 7) % 5) * 0.04;
    return Number(Math.min(1, Math.max(baseline, normalized)).toFixed(2));
  });
}

async function fetchFromAtomFallback(username: string): Promise<GithubPulseResponse | null> {
  try {
    const res = await fetch(`https://github.com/${encodeURIComponent(username)}.atom`, {
      headers: {
        'User-Agent': 'baobo-me-edge-worker/1.0',
        Accept: 'application/atom+xml, application/xml, text/xml',
      },
      cf: { cacheTtl: 1800, cacheEverything: true },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) return null;
    const xml = await res.text();
    const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
    if (entries.length === 0) return null;

    const seen = new Set<string>();
    const recentRepos: GithubPulseResponse['recentRepos'] = [];
    const dates: string[] = [];

    for (const entry of entries) {
      const updated = entry.match(/<updated>([^<]+)<\/updated>/)?.[1] || '';
      if (updated) dates.push(updated);

      const href = entry.match(/href="https:\/\/github\.com\/([^"/]+)\/([^"/#?]+)/);
      if (href && href[1].toLowerCase() === username.toLowerCase()) {
        const repoName = href[2];
        if (!seen.has(repoName)) {
          seen.add(repoName);
          recentRepos.push({
            name: repoName,
            description: '',
            language: 'GitHub',
            stars: 0,
            url: `https://github.com/${href[1]}/${repoName}`,
            pushedAt: updated || new Date().toISOString(),
          });
        }
      }
      if (recentRepos.length >= 4 && dates.length >= 12) break;
    }

    return {
      ...BASELINE_GITHUB,
      username,
      latestPushAt: dates[0] || BASELINE_GITHUB.latestPushAt,
      recentRepos: recentRepos.length > 0 ? recentRepos : BASELINE_GITHUB.recentRepos,
      activityBars: buildActivityBarsFromDates(dates),
      cached: true,
      source: 'atom',
    };
  } catch {
    return null;
  }
}

async function handleGithubPulse(
  request: Request,
  env: Env,
  ctx: ExecutionContext
): Promise<Response> {
  const username = (env.GITHUB_USERNAME || 'sakiila').trim();
  const cache = caches.default;
  const cacheKeyUrl = new URL('/api/github', request.url);
  cacheKeyUrl.searchParams.set('u', username);
  const cacheKey = new Request(cacheKeyUrl.toString(), { method: 'GET' });

  try {
    const cachedRes = await cache.match(cacheKey);
    if (cachedRes) {
      const cloned = new Response(cachedRes.body, cachedRes);
      cloned.headers.set('x-edge-cache', 'HIT');
      return cloned;
    }
  } catch {
    // Ignore Cache API lookup errors on dev/unmapped hosts
  }

  const ghHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'baobo-me-edge-worker/1.0',
  };
  if (env.GITHUB_TOKEN) {
    ghHeaders.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  try {
    const signal = AbortSignal.timeout(4500);
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: ghHeaders,
        cf: { cacheTtl: 3600, cacheEverything: true },
        signal,
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=18&type=owner`,
        {
          headers: ghHeaders,
          cf: { cacheTtl: 3600, cacheEverything: true },
          signal,
        }
      ),
    ]);

    if (!userRes.ok || !reposRes.ok) {
      throw new Error(`GitHub API ${userRes.status}/${reposRes.status}`);
    }

    const user = (await userRes.json()) as GithubUserApi;
    const repos = (await reposRes.json()) as GithubRepoApi[];

    const ownRepos = repos.filter((r) => !r.fork);
    const sourceRepos = ownRepos.length > 0 ? ownRepos : repos;
    const totalStars = sourceRepos.reduce((acc, r) => acc + (r.stargazers_count || 0), 0);

    const payload: GithubPulseResponse = {
      username,
      publicRepos: user.public_repos ?? sourceRepos.length,
      followers: user.followers ?? 0,
      totalStars,
      latestPushAt: sourceRepos[0]?.pushed_at ?? null,
      recentRepos: sourceRepos.slice(0, 4).map((r) => ({
        name: r.name,
        description: r.description || '',
        language: r.language,
        stars: r.stargazers_count || 0,
        url: r.html_url,
        pushedAt: r.pushed_at,
      })),
      activityBars: buildActivityBarsFromDates(sourceRepos.map((r) => r.pushed_at)),
      cached: true,
      source: 'api',
    };

    const response = jsonResponse(payload, {
      headers: {
        'cache-control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
        'x-edge-cache': 'MISS',
        'x-github-source': 'api',
      },
    });

    ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
    return response;
  } catch {
    const atomPayload = await fetchFromAtomFallback(username);
    const payload = atomPayload ?? BASELINE_GITHUB;
    const response = jsonResponse(payload, {
      headers: {
        'cache-control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
        'x-edge-cache': atomPayload ? 'ATOM-MISS' : 'BASELINE',
        'x-github-source': payload.source,
      },
    });

    if (atomPayload) {
      ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
    }
    return response;
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Canonical apex redirect when www.baobo.me reaches the Worker
    if (url.hostname === 'www.baobo.me') {
      const target = new URL(url.pathname + url.search, env.SITE_ORIGIN || 'https://baobo.me');
      return Response.redirect(target.toString(), 301);
    }

    if (request.method === 'GET' && url.pathname === '/api/telemetry') {
      return handleTelemetry(request);
    }

    if (request.method === 'GET' && url.pathname === '/api/github') {
      return handleGithubPulse(request, env, ctx);
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Not found' }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
