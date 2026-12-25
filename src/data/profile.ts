export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  href: string;
  external?: boolean;
  /** Flip to true after adding your real handle */
  enabled?: boolean;
}

export interface ExperienceItem {
  period: string;
  role: string;
  organization: string;
  organizationUrl?: string;
}

export const PROFILE = {
  name: 'Bob Bao',
  handle: 'sakiila',
  domain: 'baobo.me',
  siteUrl: 'https://baobo.me',
  /** Ultra-clean Apple-style one-line positioning */
  heroTitle: 'Bob Bao',
  heroSubtitle: 'Software, design, and photography.',
  seoDescription:
    'Bob Bao — Software engineer at MoeGo, independent product builder, designer, and photographer.',
  /**
   * Optional public email. Fill in (e.g. 'hi@baobo.me') to enable direct mailto & copy email.
   */
  email: '' as string,
  githubUsername: 'sakiila',
  githubUrl: 'https://github.com/sakiila',
  blogUrl: 'https://blog.baobo.me',
  blogNativeName: '树洞',
  experiences: [
    {
      period: 'Present',
      role: 'Software Engineer',
      organization: 'MoeGo',
      organizationUrl: 'https://www.moego.pet',
    },
    {
      period: 'Ongoing',
      role: 'Independent Maker',
      organization: 'baobo.me',
      organizationUrl: 'https://baobo.me',
    },
  ] satisfies ExperienceItem[],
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
      label: 'Writing',
      handle: 'blog.baobo.me',
      href: 'https://blog.baobo.me',
      external: true,
      enabled: true,
    },
    {
      id: 'x',
      label: 'X',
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
} as const;
