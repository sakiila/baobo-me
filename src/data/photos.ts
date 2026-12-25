import type { ImageMetadata } from 'astro';

/**
 * How to replace the optical frame studies with your real photographs:
 * 1. Drop 4–8 high-resolution JPG/PNG/WebP images into `src/assets/photos/`
 *    (use kebab-case filenames, e.g. `tokyo-rain-35mm.jpg`).
 * 2. Import them below:
 *    `import tokyoRain from '../assets/photos/tokyo-rain-35mm.jpg';`
 * 3. Attach `image: tokyoRain` to the matching entry in `PHOTOS`.
 *
 * Astro's Sharp pipeline will automatically generate responsive AVIF + WebP
 * renditions with explicit width/height attributes for zero CLS.
 */

export interface PhotoStudy {
  id: string;
  frameNumber: string;
  title: string;
  caption: string;
  location: string;
  year: string;
  aspect: 'landscape' | 'portrait' | 'wide';
  exif: {
    camera: string;
    lens: string;
    focalLength: string;
    aperture: string;
    shutter: string;
    iso: string;
  };
  /** Optional real image asset; when omitted, renders a precision optical frame study */
  image?: ImageMetadata;
  alt: string;
  /** Visual signature used by the optical plate when no real image is attached yet */
  platePalette: {
    primary: string;
    secondary: string;
    accent: string;
    angle: number;
  };
}

export const PHOTOS: PhotoStudy[] = [
  {
    id: 'study-01',
    frameNumber: 'FRAME 01A',
    title: 'Blue Hour Refraction',
    caption: 'Awaiting your first curated frame — drop an image into src/assets/photos/ to light up this plate.',
    location: 'Coastal Horizon',
    year: '2026',
    aspect: 'wide',
    exif: {
      camera: 'Slot 01',
      lens: '35mm Prime',
      focalLength: '35mm',
      aperture: 'f/1.4',
      shutter: '1/250s',
      iso: 'ISO 100',
    },
    alt: 'Optical aperture frame study 01 awaiting curated photography',
    platePalette: {
      primary: 'oklch(0.32 0.11 238)',
      secondary: 'oklch(0.22 0.08 275)',
      accent: 'oklch(0.76 0.14 205)',
      angle: 128,
    },
  },
  {
    id: 'study-02',
    frameNumber: 'FRAME 02A',
    title: 'Glass & Shadow Geometry',
    caption: 'Architectural symmetry study slot — automatically converts to AVIF/WebP at build time.',
    location: 'Urban Grid',
    year: '2026',
    aspect: 'portrait',
    exif: {
      camera: 'Slot 02',
      lens: '50mm Prime',
      focalLength: '50mm',
      aperture: 'f/2.0',
      shutter: '1/1000s',
      iso: 'ISO 200',
    },
    alt: 'Optical aperture frame study 02 awaiting curated photography',
    platePalette: {
      primary: 'oklch(0.28 0.09 292)',
      secondary: 'oklch(0.18 0.05 245)',
      accent: 'oklch(0.74 0.15 305)',
      angle: 215,
    },
  },
  {
    id: 'study-03',
    frameNumber: 'FRAME 03A',
    title: 'Nocturne Sodium Glow',
    caption: 'Night street frame slot — open any plate to inspect the EXIF lightbox and keyboard navigation.',
    location: 'After Midnight',
    year: '2026',
    aspect: 'landscape',
    exif: {
      camera: 'Slot 03',
      lens: '28mm Wide',
      focalLength: '28mm',
      aperture: 'f/2.8',
      shutter: '1/60s',
      iso: 'ISO 1600',
    },
    alt: 'Optical aperture frame study 03 awaiting curated photography',
    platePalette: {
      primary: 'oklch(0.31 0.11 38)',
      secondary: 'oklch(0.19 0.06 260)',
      accent: 'oklch(0.78 0.15 55)',
      angle: 310,
    },
  },
  {
    id: 'study-04',
    frameNumber: 'FRAME 04A',
    title: 'Silver Gelatin Silence',
    caption: 'Monochrome portrait or landscape slot — crafted for crisp tonal contrast against dark glass.',
    location: 'Still Frame',
    year: '2026',
    aspect: 'landscape',
    exif: {
      camera: 'Slot 04',
      lens: '85mm Tele',
      focalLength: '85mm',
      aperture: 'f/1.8',
      shutter: '1/500s',
      iso: 'ISO 400',
    },
    alt: 'Optical aperture frame study 04 awaiting curated photography',
    platePalette: {
      primary: 'oklch(0.32 0.02 255)',
      secondary: 'oklch(0.16 0.01 255)',
      accent: 'oklch(0.84 0.02 255)',
      angle: 160,
    },
  },
];
