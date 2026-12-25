export interface ProjectItem {
  id: string;
  name: string;
  slogan: string;
  url: string;
  domainLabel: string;
  repoUrl?: string;
  repoLabel?: string;
  featured?: boolean;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'unmarky',
    name: 'Unmarky',
    slogan: 'Strip invisible watermarks and humanize AI prose with inline diffs.',
    url: 'https://unmarky.com',
    domainLabel: 'unmarky.com',
    featured: true,
  },
  {
    id: 'viralfacevideo',
    name: 'ViralFaceVideo',
    slogan: 'Turn photos into short-form videos, backed by the open-source ShrimpReel stack.',
    url: 'https://viralfacevideo.com',
    domainLabel: 'viralfacevideo.com',
    repoUrl: 'https://github.com/sakiila/shrimpreel',
    repoLabel: 'ShrimpReel source',
    featured: true,
  },
  {
    id: 'pakki',
    name: 'Pakki',
    slogan: 'Cited buyer intelligence for flexible packaging suppliers.',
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
    slogan: 'Conversational AI summaries and scheduling inside Slack.',
    url: 'https://pearl.baobo.me',
    domainLabel: 'pearl.baobo.me',
    repoUrl: 'https://github.com/sakiila/gengar-bark-next',
    repoLabel: 'GitHub',
  },
  {
    id: 'freearcadegame',
    name: 'Free Arcade Game',
    slogan: 'Zero-download browser classics and quick puzzles.',
    url: 'https://freearcadegame.com',
    domainLabel: 'freearcadegame.com',
  },
];
