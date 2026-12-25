interface Env {
  ASSETS: Fetcher;
  GITHUB_USERNAME?: string;
  SITE_ORIGIN?: string;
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
  fallback?: boolean;
}

const FALLBACK_GITHUB: GithubPulseResponse = {
  username: 'sakiila',
  publicRepos: 30,
  followers: 24,
  totalStars: 48,
  latestPushAt: null,
  recentRepos: [
    {
      name: 'shrimpreel',
      description: 'Open-source AI photo-to-video SaaS template on Cloudflare Workers',
      language: 'TypeScript',
      stars: 0,
      url: 'https://github.com/sakiila/shrimpreel',
      pushedAt: '2026-11-19T00:49:10Z',
    },
    {
      name: 'gengar-bark-next',
      description: 'AI-Powered Slack Bot',
      language: 'TypeScript',
      stars: 0,
      url: 'https://github.com/sakiila/gengar-bark-next',
      pushedAt: '2026-11-12T07:58:17Z',
    },
    {
      name: 'moego-pet-match',
      description: 'Pet match web game',
      language: 'TypeScript',
      stars: 0,
      url: 'https://github.com/sakiila/moego-pet-match',
      pushedAt: '2026-11-02T00:37:57Z',
    },
  ],
  activityBars: [0.32, 0.54, 0.45, 0.78, 0.62, 0.91, 0.74, 0.86, 0.58, 0.94, 0.82, 0.7],
  cached: false,
  fallback: true,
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
        // Dynamic per-visitor telemetry must bypass shared caches
        'cache-control': 'no-store, max-age=0',
      },
    }
  );
}

function buildActivityBars(repos: GithubRepoApi[]): number[] {
  const buckets = new Array<number>(12).fill(0);
  const now = Date.now();
  const spanDays = 360;

  for (const repo of repos) {
    const ageDays = (now - new Date(repo.pushed_at).getTime()) / 86_400_000;
    if (ageDays >= 0 && ageDays < spanDays) {
      const idx = 11 - Math.min(11, Math.floor((ageDays / spanDays) * 12));
      buckets[idx] += 1;
    }
  }

  const maxVal = Math.max(1, ...buckets);
  const hasSignal = buckets.some((v) => v > 0);
  if (!hasSignal) return FALLBACK_GITHUB.activityBars;

  return buckets.map((v, i) => {
    const normalized = v / maxVal;
    const baseline = 0.16 + ((i * 7) % 5) * 0.04;
    return Number(Math.min(1, Math.max(baseline, normalized)).toFixed(2));
  });
}

async function handleGithubPulse(
  env: Env,
  ctx: ExecutionContext
): Promise<Response> {
  const username = (env.GITHUB_USERNAME || 'sakiila').trim();
  const cache = caches.default;
  const cacheKey = new Request(`https://cache.baobo.me/api/github?u=${encodeURIComponent(username)}`, {
    method: 'GET',
  });

  const cachedRes = await cache.match(cacheKey);
  if (cachedRes) {
    const cloned = new Response(cachedRes.body, cachedRes);
    cloned.headers.set('x-edge-cache', 'HIT');
    return cloned;
  }

  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'baobo-me-edge-worker/1.0',
  };

  try {
    const signal = AbortSignal.timeout(4500);
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: ghHeaders,
        signal,
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=18&type=owner`,
        {
          headers: ghHeaders,
          signal,
        }
      ),
    ]);

    if (!userRes.ok || !reposRes.ok) {
      throw new Error(`GitHub upstream status: ${userRes.status}/${reposRes.status}`);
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
      activityBars: buildActivityBars(sourceRepos),
      cached: true,
    };

    const response = jsonResponse(payload, {
      headers: {
        'cache-control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
        'x-edge-cache': 'MISS',
      },
    });

    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch {
    return jsonResponse(FALLBACK_GITHUB, {
      headers: {
        'cache-control': 'public, max-age=120, s-maxage=300',
        'x-edge-cache': 'FALLBACK',
      },
    });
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
      return handleGithubPulse(env, ctx);
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Not found' }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
