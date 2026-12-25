import type { ImageMetadata } from 'astro';
import helixBridge from '../assets/photos/helix-bridge.jpg';
import atriumDome from '../assets/photos/atrium-dome.jpg';
import filamentStudy from '../assets/photos/filament-study.jpg';
import afterHours from '../assets/photos/after-hours.jpg';

export interface PhotoStudy {
  id: string;
  title: string;
  series: string;
  span: 'wide' | 'narrow';
  mobileAspect: 'aspect-[16/9]' | 'aspect-[4/3]';
  objectPosition: string;
  ratioLabel: string;
  image: ImageMetadata;
  alt: string;
  /** Optional camera EXIF line if you want to display lens/exposure metadata later */
  exif?: string;
}

export const PHOTOS: PhotoStudy[] = [
  {
    id: 'helix-bridge',
    title: 'Helix Bridge',
    series: 'Night Architecture',
    span: 'wide',
    mobileAspect: 'aspect-[16/9]',
    objectPosition: '50% 52%',
    ratioLabel: '16:9 · 1920 × 1080',
    image: helixBridge,
    alt: 'Illuminated spiral pedestrian skybridge curving through the dark night with white rail lighting and cool blue underglow',
  },
  {
    id: 'atrium-dome',
    title: 'Atrium Dome',
    series: 'Monochrome',
    span: 'narrow',
    mobileAspect: 'aspect-[4/3]',
    objectPosition: '46% 42%',
    ratioLabel: '4:3 · 1440 × 1080',
    image: atriumDome,
    alt: 'Black-and-white upward view of a circular glass-domed architectural atrium with concentric balconies and tall columns',
  },
  {
    id: 'filament-study',
    title: 'Filament',
    series: 'Light Study',
    span: 'narrow',
    mobileAspect: 'aspect-[4/3]',
    objectPosition: '36% 45%',
    ratioLabel: '4:3 · 1440 × 1080',
    image: filamentStudy,
    alt: 'Minimalist chiaroscuro close-up of a warm glowing incandescent bulb inside a dark matte shade against pure black',
  },
  {
    id: 'after-hours',
    title: 'After Hours',
    series: 'Night Street',
    span: 'wide',
    mobileAspect: 'aspect-[4/3]',
    objectPosition: '50% 53%',
    ratioLabel: '4:3 · 1440 × 1080',
    image: afterHours,
    alt: 'Warmly lit ramen dining room viewed through dark symmetrical street windows with hanging woven paper lanterns',
  },
];
