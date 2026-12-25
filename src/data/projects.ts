export interface ProjectItem {
  id: string;
  name: string;
  slogan: string;
  url: string;
  domainLabel: string;
  featured?: boolean;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'unmarky',
    name: 'Unmarky',
    slogan: 'Remove invisible text marks and refine writing side by side.',
    url: 'https://unmarky.com',
    domainLabel: 'unmarky.com',
    featured: true,
  },
  {
    id: 'viralfacevideo',
    name: 'ViralFaceVideo',
    slogan: 'Turn still portraits into expressive short-form videos.',
    url: 'https://viralfacevideo.com',
    domainLabel: 'viralfacevideo.com',
    featured: true,
  },
  {
    id: 'pakki',
    name: 'Pakki',
    slogan: 'Buyer research and supplier insights for flexible packaging.',
    url: 'https://pakki.ai',
    domainLabel: 'pakki.ai',
  },
  {
    id: 'giftclawer',
    name: 'GiftClawer',
    slogan: 'Shareable online birthday claw machine with friend notes.',
    url: 'https://giftclawer.com',
    domainLabel: 'giftclawer.com',
  },
  {
    id: 'gengar-bark',
    name: 'Gengar Bark',
    slogan: 'Smart summaries and effortless scheduling inside Slack.',
    url: 'https://pearl.baobo.me',
    domainLabel: 'pearl.baobo.me',
  },
  {
    id: 'freearcadegame',
    name: 'Free Arcade Game',
    slogan: 'Instant browser classics and quick daily puzzles.',
    url: 'https://freearcadegame.com',
    domainLabel: 'freearcadegame.com',
  },
];
