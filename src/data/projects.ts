export interface ProjectItem {
  id: string;
  name: string;
  /** Keep strictly 4–7 words in classic Apple Product Tile rhythm */
  slogan: string;
  url: string;
  domainLabel: string;
  repoUrl?: string;
  repoLabel?: string;
  /** Soft tinted Apple-style tile backdrop */
  surfaceGradient: string;
  accentColor: string;
  motif: 'unmarky' | 'viralface' | 'pakki' | 'giftclawer' | 'gengar' | 'arcade';
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'unmarky',
    name: 'Unmarky',
    slogan: 'Clean and humanize AI text.',
    url: 'https://unmarky.com',
    domainLabel: 'unmarky.com',
    surfaceGradient: 'linear-gradient(180deg, #f3f7fd 0%, #eaf2fc 100%)',
    accentColor: '#0071e3',
    motif: 'unmarky',
  },
  {
    id: 'viralfacevideo',
    name: 'ViralFaceVideo',
    slogan: 'Turn photos into viral short videos.',
    url: 'https://viralfacevideo.com',
    domainLabel: 'viralfacevideo.com',
    repoUrl: 'https://github.com/sakiila/shrimpreel',
    repoLabel: 'ShrimpReel OSS',
    surfaceGradient: 'linear-gradient(180deg, #f7f4fe 0%, #efe9fc 100%)',
    accentColor: '#7c3aed',
    motif: 'viralface',
  },
  {
    id: 'pakki',
    name: 'Pakki',
    slogan: 'Packaging buyer intelligence, cited.',
    url: 'https://pakki.ai',
    domainLabel: 'pakki.ai',
    surfaceGradient: 'linear-gradient(180deg, #f2faf7 0%, #e7f5ef 100%)',
    accentColor: '#0d9488',
    motif: 'pakki',
  },
  {
    id: 'giftclawer',
    name: 'GiftClawer',
    slogan: 'Online birthday claw machine.',
    url: 'https://giftclawer.com',
    domainLabel: 'giftclawer.com',
    surfaceGradient: 'linear-gradient(180deg, #fef4f7 0%, #fceaf0 100%)',
    accentColor: '#e11d48',
    motif: 'giftclawer',
  },
  {
    id: 'gengar-bark',
    name: 'Gengar Bark',
    slogan: 'AI assistant built for Slack.',
    url: 'https://pearl.baobo.me',
    domainLabel: 'pearl.baobo.me',
    repoUrl: 'https://github.com/sakiila/gengar-bark-next',
    repoLabel: 'GitHub',
    surfaceGradient: 'linear-gradient(180deg, #f4f5fc 0%, #eaeefa 100%)',
    accentColor: '#4f46e5',
    motif: 'gengar',
  },
  {
    id: 'freearcadegame',
    name: 'Free Arcade Game',
    slogan: 'Instant browser arcade classics.',
    url: 'https://freearcadegame.com',
    domainLabel: 'freearcadegame.com',
    surfaceGradient: 'linear-gradient(180deg, #fbf8f1 0%, #f5efe2 100%)',
    accentColor: '#d97706',
    motif: 'arcade',
  },
];
