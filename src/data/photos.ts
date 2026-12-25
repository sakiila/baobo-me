import type { ImageMetadata } from 'astro';

/**
 * Drop 4–8 curated photographs into `src/assets/photos/`, import them here,
 * and bind `image: yourPhoto` on each item. Astro's Sharp pipeline outputs
 * responsive AVIF + WebP renditions automatically at build time.
 */

export interface PhotoStudy {
  id: string;
  title: string;
  location: string;
  year: string;
  aspect: 'wide' | 'narrow' | 'equal';
  exif: {
    lens: string;
    aperture: string;
    shutter: string;
    iso: string;
  };
  image?: ImageMetadata;
  alt: string;
  /** Cohesive monochrome silver-glass tone matching the hero optical world */
  toneGradient: string;
}

export const PHOTOS: PhotoStudy[] = [
  {
    id: 'frame-01',
    title: 'Morning Mist',
    location: 'Coastal Horizon',
    year: '2026',
    aspect: 'wide',
    exif: {
      lens: '35mm',
      aperture: 'f/1.4',
      shutter: '1/500s',
      iso: 'ISO 100',
    },
    alt: 'Optical study 1 awaiting curated photograph',
    toneGradient: 'linear-gradient(135deg, #f3f5f8 0%, #e7ecf3 55%, #f4f5f7 100%)',
  },
  {
    id: 'frame-02',
    title: 'Architectural Glass',
    location: 'Urban Geometry',
    year: '2026',
    aspect: 'narrow',
    exif: {
      lens: '50mm',
      aperture: 'f/2.0',
      shutter: '1/1000s',
      iso: 'ISO 100',
    },
    alt: 'Optical study 2 awaiting curated photograph',
    toneGradient: 'linear-gradient(155deg, #f5f5f7 0%, #e9ebef 58%, #f2f3f6 100%)',
  },
  {
    id: 'frame-03',
    title: 'Late Light',
    location: 'Quiet Street',
    year: '2026',
    aspect: 'equal',
    exif: {
      lens: '28mm',
      aperture: 'f/2.8',
      shutter: '1/250s',
      iso: 'ISO 200',
    },
    alt: 'Optical study 3 awaiting curated photograph',
    toneGradient: 'linear-gradient(140deg, #f5f4f3 0%, #ebeae8 55%, #f4f4f6 100%)',
  },
  {
    id: 'frame-04',
    title: 'Silver Stillness',
    location: 'Monochrome Study',
    year: '2026',
    aspect: 'equal',
    exif: {
      lens: '85mm',
      aperture: 'f/1.8',
      shutter: '1/800s',
      iso: 'ISO 100',
    },
    alt: 'Optical study 4 awaiting curated photograph',
    toneGradient: 'linear-gradient(145deg, #f4f5f7 0%, #e5e7ec 55%, #f1f2f5 100%)',
  },
];
