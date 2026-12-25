export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  href: string;
  external?: boolean;
  /** Set to false to hide unfinished placeholders until you add your real handle */
  enabled?: boolean;
}

export interface ExperienceItem {
  period: string;
  role: string;
  organization: string;
  organizationUrl?: string;
  location?: string;
  summary: string;
  highlights: string[];
  current?: boolean;
}

export interface WritingArchive {
  title: string;
  nativeTitle: string;
  url: string;
  description: string;
  highlights: Array<{
    title: string;
    year: string;
    topic: string;
    url: string;
  }>;
}

export const PROFILE = {
  name: 'Bob Bao',
  monogram: 'BB',
  handle: 'sakiila',
  domain: 'baobo.me',
  siteUrl: 'https://baobo.me',
  tagline: 'Developer · Designer · Photographer',
  availability: 'Building software & optical interfaces',
  location: 'Earth · UTC+8',
  headlineLead: 'Engineering systems, tactile interfaces, and',
  headlineAccent: 'quiet digital products.',
  bio:
    'Software engineer at MoeGo and independent product builder. I design and ship AI tools, edge-native web apps on Cloudflare Workers, and visual experiments where engineering rigor meets photographic craft.',
  /**
   * Optional public email. Fill this in when ready (e.g. 'hi@baobo.me') to activate
   * the copy-email button and mailto action across the Contact section and ⌘K palette.
   */
  email: '' as string,
  githubUsername: 'sakiila',
  githubUrl: 'https://github.com/sakiila',
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: '@sakiila',
      href: 'https://github.com/sakiila',
      external: true,
      enabled: true,
    },
    {
      id: 'blog',
      label: 'Writing Archive',
      handle: 'blog.baobo.me',
      href: 'https://blog.baobo.me',
      external: true,
      enabled: true,
    },
    {
      id: 'x',
      label: 'X / Twitter',
      handle: '@yourhandle',
      href: 'https://x.com/yourhandle',
      external: true,
      enabled: false,
    },
    {
      id: 'instagram',
      label: 'Instagram',
      handle: '@yourhandle',
      href: 'https://instagram.com/yourhandle',
      external: true,
      enabled: false,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: 'Bob Bao',
      href: 'https://linkedin.com/in/yourhandle',
      external: true,
      enabled: false,
    },
  ] satisfies SocialLink[],
  craftPillars: [
    {
      index: '01',
      title: 'Full-Stack & Edge Systems',
      detail: 'TypeScript, Go, Java, Python, and globally distributed Cloudflare Workers architectures.',
    },
    {
      index: '02',
      title: 'Product & Interface Design',
      detail: 'High-contrast typography, zero-jank micro-interactions, and opinionated consumer UX.',
    },
    {
      index: '03',
      title: 'Photography & Optics',
      detail: 'Light, framing, and tonal restraint — translating physical lens intuition into digital surfaces.',
    },
  ],
  experiences: [
    {
      period: 'Present',
      role: 'Software Engineer',
      organization: 'MoeGo',
      organizationUrl: 'https://www.moego.pet',
      summary:
        'Building reliable full-stack product architecture, developer tooling, and AI-assisted engineering workflows at scale.',
      highlights: ['Full-Stack Systems', 'Platform Architecture', 'AI Tooling'],
      current: true,
    },
    {
      period: 'Ongoing',
      role: 'Independent Maker & Designer',
      organization: 'baobo.me Studio',
      organizationUrl: 'https://baobo.me',
      summary:
        'Conceiving, designing, and shipping solo internet products across AI text refinement, photo-to-video creation, B2B buyer intelligence, and interactive browser games.',
      highlights: ['Cloudflare Workers', 'Product Design', '0 → 1 Shipping'],
      current: true,
    },
  ] satisfies ExperienceItem[],
  writing: {
    title: 'Selected Engineering Notes',
    nativeTitle: '树洞',
    url: 'https://blog.baobo.me',
    description:
      'Long-form technical essays, tooling notes, and early reflections archived at blog.baobo.me.',
    highlights: [
      {
        title: 'Batch Git Checkout & Update Automation',
        year: '2022',
        topic: 'Tooling',
        url: 'https://blog.baobo.me/1177415153/',
      },
      {
        title: 'Code Generation with Gradle & MyBatis Generator',
        year: '2022',
        topic: 'Java',
        url: 'https://blog.baobo.me/680024629/',
      },
      {
        title: 'Timestamp Conversion Alfred Workflow',
        year: '2022',
        topic: 'Workflow',
        url: 'https://blog.baobo.me/393446932/',
      },
    ],
  } satisfies WritingArchive,
} as const;
