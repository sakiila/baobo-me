export interface ProjectItem {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: 'AI Product' | 'AI Video & OSS' | 'B2B Intelligence' | 'Interactive Web' | 'AI Assistant' | 'Browser Games';
  url: string;
  domainLabel: string;
  repoUrl?: string;
  repoLabel?: string;
  year: string;
  stack: string[];
  featured?: boolean;
  /** Visual accent hue in OKLCH degrees for optical card rim highlight */
  accentHue: number;
  motif: 'unmarky' | 'viralface' | 'pakki' | 'giftclawer' | 'gengar' | 'arcade';
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'unmarky',
    name: 'Unmarky',
    tagline: 'AI Text Humanizer & Invisible Character Cleaner',
    description:
      'Strip zero-width watermarks locally in the browser or rewrite prose with protected-term verification and crystal-clear inline diffs across English and Chinese.',
    category: 'AI Product',
    url: 'https://unmarky.com',
    domainLabel: 'unmarky.com',
    year: '2026',
    stack: ['Next.js', 'Cloudflare Workers', 'AI SDK'],
    featured: true,
    accentHue: 205,
    motif: 'unmarky',
  },
  {
    id: 'viralfacevideo',
    name: 'ViralFaceVideo / ShrimpReel',
    tagline: 'Photo-to-Video AI Studio & Open-Source Edge Template',
    description:
      'Turn one or two photos into viral short-form video templates for TikTok, Reels, and Shorts. Powered by ShrimpReel, my open-source TanStack Start + Workers template.',
    category: 'AI Video & OSS',
    url: 'https://viralfacevideo.com',
    domainLabel: 'viralfacevideo.com',
    repoUrl: 'https://github.com/sakiila/shrimpreel',
    repoLabel: 'sakiila/shrimpreel',
    year: '2026',
    stack: ['TanStack Start', 'Hono', 'D1 / R2 / Queues'],
    featured: true,
    accentHue: 288,
    motif: 'viralface',
  },
  {
    id: 'pakki',
    name: 'Pakki',
    tagline: 'Flexible Packaging Buyer Intelligence',
    description:
      'Sales lead discovery and buyer intelligence for pouch converters and film suppliers, backed by cited packaging evidence, factory-fit analysis, and dated signals.',
    category: 'B2B Intelligence',
    url: 'https://pakki.ai',
    domainLabel: 'pakki.ai',
    year: '2026',
    stack: ['TypeScript', 'AI Pipelines', 'Data Intelligence'],
    accentHue: 162,
    motif: 'pakki',
  },
  {
    id: 'giftclawer',
    name: 'GiftClawer',
    tagline: 'Interactive Online Birthday Claw Machine',
    description:
      'Create a shareable claw machine link where friends drop messages and stickers without signing up, letting the birthday recipient play to unwrap every gift.',
    category: 'Interactive Web',
    url: 'https://giftclawer.com',
    domainLabel: 'giftclawer.com',
    year: '2026',
    stack: ['Motion', 'Physics UI', 'Cloudflare Workers'],
    accentHue: 342,
    motif: 'giftclawer',
  },
  {
    id: 'gengar-bark',
    name: 'Gengar Bark',
    tagline: 'AI-Powered Slack Assistant',
    description:
      'Team productivity companion inside Slack featuring conversational AI chat, automatic thread summaries, and smart workflow scheduling.',
    category: 'AI Assistant',
    url: 'https://pearl.baobo.me',
    domainLabel: 'pearl.baobo.me',
    repoUrl: 'https://github.com/sakiila/gengar-bark-next',
    repoLabel: 'sakiila/gengar-bark-next',
    year: '2026',
    stack: ['Next.js', 'Slack API', 'LLM Agents'],
    accentHue: 256,
    motif: 'gengar',
  },
  {
    id: 'freearcadegame',
    name: 'Free Arcade Game',
    tagline: 'Instant Browser Arcade & Puzzle Collection',
    description:
      'Zero-friction classic arcade games, puzzles, and racers engineered for instant play right in the browser with no downloads or accounts.',
    category: 'Browser Games',
    url: 'https://freearcadegame.com',
    domainLabel: 'freearcadegame.com',
    year: '2026',
    stack: ['Canvas / Web', 'Workers Assets', 'Zero-Latency'],
    accentHue: 45,
    motif: 'arcade',
  },
];
