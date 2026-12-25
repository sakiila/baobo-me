import type { ImageMetadata } from 'astro';

/**
 * Drop 4–8 curated photographs into `src/assets/photos/`, import them here,
 * and bind `image: yourPhoto` on each item. Astro's Sharp pipeline outputs
 * responsive AVIF + WebP renditions automatically at build time.
 */

export interface PhotoStudy {
  id: string;
  frameNumber: string;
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
  /** Light, serene Apple gallery plate palette used until real photos are attached */
  plateGradient: string;
  plateAccent: string;
}

export const PHOTOS: PhotoStudy[] = [
  {
    id: 'frame-01',
    frameNumber: '01',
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
    alt: 'Serene light optical frame 01 awaiting curated photography',
    plateGradient: 'linear-gradient(135deg, #eef5fc 0%, #dceaf9 52%, #e8e5fb 100%)',
    plateAccent: '#0071e3',
  },
  {
    id: 'frame-02',
    frameNumber: '02',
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
    alt: 'Serene light optical frame 02 awaiting curated photography',
    plateGradient: 'linear-gradient(155deg, #f3f2f8 0%, #e4e2f2 55%, #f5f5f7 100%)',
    plateAccent: '#5e5ce6',
  },
  {
    id: 'frame-03',
    frameNumber: '03',
    title: 'Golden Hour',
    location: 'Late Afternoon',
    year: '2026',
    aspect: 'equal',
    exif: {
      lens: '28mm',
      aperture: 'f/2.8',
      shutter: '1/250s',
      iso: 'ISO 200',
    },
    alt: 'Serene light optical frame 03 awaiting curated photography',
    plateGradient: 'linear-gradient(140deg, #fcf4ec 0%, #f6e6da 55%, #f3ebf7 100%)',
    plateAccent: '#e67e22',
  },
  {
    id: 'frame-04',
    frameNumber: '04',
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
    alt: 'Serene light optical frame 04 awaiting curated photography',
    plateGradient: 'linear-gradient(145deg, #f5f5f7 0%, #e6e7ec 58%, #f2f2f5 100%)',
    plateAccent: '#52525b',
  },
];
