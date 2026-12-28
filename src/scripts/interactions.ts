interface GithubPayload {
  publicRepos: number;
  totalStars: number;
  latestPushAt: string | null;
}

// --- Top-layer exit transition support probe (MWG compliant) ---
let supportsDisplayTransition: boolean | undefined;
function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

async function closeDialogSmoothly(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function attachDialogFallbacks(dialog: HTMLDialogElement): void {
  dialog.addEventListener('cancel', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      void closeDialogSmoothly(dialog);
    }
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) {
        void closeDialogSmoothly(dialog);
      }
      pressedOutside = false;
    });
  }

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });
}

// --- Status toast & live region ---
let toastTimer = 0;
function announceStatus(message: string): void {
  const region = document.getElementById('live-status');
  if (region) {
    region.textContent = '';
    requestAnimationFrame(() => {
      region.textContent = message;
    });
  }

  const toast = document.getElementById('apple-toast');
  if (toast) {
    toast.textContent = message;
    toast.dataset.visible = 'true';
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.dataset.visible = 'false';
    }, 2400);
  }
}

async function copyText(text: string, label: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    announceStatus(`${label} copied`);
  } catch {
    announceStatus(`Unable to copy ${label}`);
  }
}

// --- Apple-style circular pause / play control (WCAG 2.2.2) ---
function applyPausedState(paused: boolean, notify = true): void {
  document.documentElement.dataset.motionPaused = String(paused);
  if (paused) delete document.documentElement.dataset.intro;
  try {
    localStorage.setItem('baobo-motion-paused', String(paused));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent<boolean>('motion:paused', { detail: paused }));

  document.querySelectorAll<HTMLButtonElement>('[data-toggle-motion]').forEach((btn) => {
    const pauseIcon = btn.querySelector<SVGElement>('[data-icon-pause]');
    const playIcon = btn.querySelector<SVGElement>('[data-icon-play]');
    if (pauseIcon) pauseIcon.style.display = paused ? 'none' : 'block';
    if (playIcon) playIcon.style.display = paused ? 'block' : 'none';
    btn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  });

  if (notify) {
    announceStatus(paused ? 'Animation paused' : 'Animation playing');
  }
}

function initMotionControls(): void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let initialPaused = reducedMotion;

  try {
    const saved = localStorage.getItem('baobo-motion-paused');
    if (!reducedMotion && (saved === 'true' || saved === 'false')) {
      initialPaused = saved === 'true';
    }
  } catch {
    // ignore
  }

  applyPausedState(initialPaused, false);

  document.querySelectorAll<HTMLButtonElement>('[data-toggle-motion]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const currentlyPaused = document.documentElement.dataset.motionPaused === 'true';
      applyPausedState(!currentlyPaused, true);
    });
  });
}

// --- Scroll progress fallback only when CSS scroll-timeline is unsupported ---
function initScrollFilamentFallback(): void {
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    window.CSS?.supports?.('animation-timeline', 'scroll()')
  ) {
    return;
  }
  const filament = document.getElementById('scroll-filament');
  if (!filament) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable));
    filament.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
}

// --- Spotlight Command Palette (<dialog>) ---
function initCommandPalette(): void {
  const dialog = document.getElementById('command-palette') as HTMLDialogElement | null;
  if (!dialog) return;

  attachDialogFallbacks(dialog);

  const input = dialog.querySelector<HTMLInputElement>('#cmd-search');
  const items = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-cmd-item]'));
  const groups = Array.from(dialog.querySelectorAll<HTMLElement>('[data-cmd-group]'));
  const emptyState = dialog.querySelector<HTMLElement>('[data-cmd-empty]');
  let activeIndex = 0;

  const getVisibleItems = () => items.filter((item) => !item.hidden);

  const syncSelection = () => {
    const visible = getVisibleItems();
    if (visible.length === 0) {
      activeIndex = -1;
      return;
    }
    activeIndex = Math.max(0, Math.min(activeIndex, visible.length - 1));
    visible.forEach((item, idx) => {
      item.dataset.selected = String(idx === activeIndex);
      if (idx === activeIndex) {
        item.scrollIntoView({ block: 'nearest' });
      }
    });
  };

  const filterItems = (query: string) => {
    const q = query.trim().toLowerCase();
    let shown = 0;
    for (const item of items) {
      const hay = (item.dataset.cmdKeywords || item.textContent || '').toLowerCase();
      const match = !q || hay.includes(q);
      item.hidden = !match;
      if (match) shown += 1;
    }
    for (const group of groups) {
      const hasVisible = Array.from(group.querySelectorAll<HTMLButtonElement>('[data-cmd-item]')).some(
        (btn) => !btn.hidden
      );
      group.hidden = !hasVisible;
    }
    if (emptyState) emptyState.hidden = shown > 0;
    activeIndex = 0;
    syncSelection();
  };

  const openPalette = () => {
    if (dialog.open) return;
    if (input) {
      input.value = '';
      filterItems('');
    }
    dialog.showModal();
    requestAnimationFrame(() => input?.focus());
  };

  const runAction = async (item: HTMLButtonElement) => {
    const action = item.dataset.cmdAction;
    const value = item.dataset.cmdValue || '';
    await closeDialogSmoothly(dialog);

    if (action === 'scroll') {
      const target = document.querySelector(value);
      target?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    } else if (action === 'external') {
      window.open(value, '_blank', 'noopener,noreferrer');
    } else if (action === 'toggle-motion') {
      const currentlyPaused = document.documentElement.dataset.motionPaused === 'true';
      applyPausedState(!currentlyPaused, true);
    } else if (action === 'copy') {
      await copyText(value, item.dataset.cmdCopyLabel || 'Link');
    }
  };

  document.querySelectorAll<HTMLButtonElement>('[data-open-palette]').forEach((btn) => {
    btn.addEventListener('click', openPalette);
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      void closeDialogSmoothly(dialog);
    });
  });

  items.forEach((item) => {
    item.addEventListener('click', () => {
      void runAction(item);
    });
    item.addEventListener('pointerenter', () => {
      const visible = getVisibleItems();
      const idx = visible.indexOf(item);
      if (idx !== -1) {
        activeIndex = idx;
        syncSelection();
      }
    });
  });

  input?.addEventListener('input', () => filterItems(input.value));

  dialog.addEventListener('keydown', (e) => {
    const visible = getVisibleItems();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (visible.length > 0) {
        activeIndex = (activeIndex + 1) % visible.length;
        syncSelection();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (visible.length > 0) {
        activeIndex = (activeIndex - 1 + visible.length) % visible.length;
        syncSelection();
      }
    } else if (e.key === 'Enter' && visible[activeIndex] && document.activeElement === input) {
      e.preventDefault();
      void runAction(visible[activeIndex]);
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) {
        void closeDialogSmoothly(dialog);
      } else {
        openPalette();
      }
    }
  });
}

// --- Photography Gallery Lightbox (<dialog>) ---
interface PhotoMeta {
  id: string;
  title: string;
  series: string;
  ratioLabel: string;
  exif?: string;
  imageSrc: string;
  width: number;
  height: number;
  alt: string;
}

function initPhotoLightbox(): void {
  const dialog = document.getElementById('photo-lightbox') as HTMLDialogElement | null;
  const dataEl = document.getElementById('photos-metadata');
  if (!dialog || !dataEl?.textContent) return;

  attachDialogFallbacks(dialog);

  let photos: PhotoMeta[] = [];
  try {
    photos = JSON.parse(dataEl.textContent) as PhotoMeta[];
  } catch {
    return;
  }

  let currentIndex = 0;
  const titleEl = dialog.querySelector<HTMLElement>('[data-lb-title]');
  const metaEl = dialog.querySelector<HTMLElement>('[data-lb-meta]');
  const exifEl = dialog.querySelector<HTMLElement>('[data-lb-exif]');
  const imgEl = dialog.querySelector<HTMLImageElement>('[data-lb-img]');
  const counterEl = dialog.querySelector<HTMLElement>('[data-lb-counter]');

  const renderPhoto = (index: number) => {
    currentIndex = (index + photos.length) % photos.length;
    const item = photos[currentIndex];
    if (!item) return;

    if (titleEl) titleEl.textContent = item.title;
    if (metaEl) metaEl.textContent = item.series;
    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${photos.length}`;
    }
    if (exifEl) {
      exifEl.textContent = item.exif ? `${item.exif} · ${item.ratioLabel}` : item.ratioLabel;
    }

    if (imgEl) {
      imgEl.src = item.imageSrc;
      imgEl.alt = item.alt;
      imgEl.width = item.width;
      imgEl.height = item.height;
    }
  };

  document.querySelectorAll<HTMLButtonElement>('[data-photo-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderPhoto(Number(btn.dataset.photoTrigger || '0'));
      dialog.showModal();
    });
  });

  dialog.querySelector<HTMLButtonElement>('[data-lb-prev]')?.addEventListener('click', () => {
    renderPhoto(currentIndex - 1);
  });
  dialog.querySelector<HTMLButtonElement>('[data-lb-next]')?.addEventListener('click', () => {
    renderPhoto(currentIndex + 1);
  });
  dialog.querySelectorAll<HTMLButtonElement>('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      void closeDialogSmoothly(dialog);
    });
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      renderPhoto(currentIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      renderPhoto(currentIndex + 1);
    }
  });
}

function initCopyButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.copyText || '';
      const label = btn.dataset.copyLabel || 'Link';
      if (text) void copyText(text, label);
    });
  });
}

// --- Quiet single-line GitHub activity pulse ---
function formatRelative(iso: string | null): string {
  if (!iso) return 'Active';
  const days = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
  if (days === 0) return 'Active today';
  if (days === 1) return 'Active yesterday';
  if (days < 30) return `Active ${days}d ago`;
  return `Active ${Math.floor(days / 30)}mo ago`;
}

async function hydrateGithubLine(): Promise<void> {
  try {
    const res = await fetch('/api/github', { headers: { Accept: 'application/json' } });
    if (!res.ok) return;
    const data = (await res.json()) as GithubPayload;
    const el = document.querySelector<HTMLElement>('[data-github-line]');
    if (el && data.publicRepos > 0) {
      el.textContent = `${data.publicRepos} public projects, ${formatRelative(data.latestPushAt).toLowerCase()}`;
    }
  } catch {
    // Keep clean static default
  }
}

function initHeaderScrollState(): void {
  const header = document.getElementById('site-header');
  if (!header) return;

  const track = document.getElementById('keynote-track');
  const works = document.getElementById('works');
  const photo = document.getElementById('photography');
  const about = document.getElementById('about');
  const navLinks = Array.from(header.querySelectorAll<HTMLAnchorElement>('[data-nav-target]'));
  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  let lastSurface = '';
  let lastTheme = '';
  let lastSection = '';

  const sync = () => {
    const probeY = 36;
    const worksRect = works?.getBoundingClientRect();
    const trackRect = track?.getBoundingClientRect();
    const photoRect = photo?.getBoundingClientRect();
    const aboutRect = about?.getBoundingClientRect();

    let surface: 'hero' | 'dark' | 'light' = 'hero';
    let themeColor = '#ffffff';

    if (worksRect && worksRect.top <= probeY && worksRect.bottom > probeY) {
      surface = 'dark';
      themeColor = '#08090c';
    } else if (trackRect && trackRect.bottom >= window.innerHeight - 1) {
      surface = 'hero';
      const scrollable = Math.max(1, (track?.offsetHeight || 1) - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -trackRect.top / scrollable));
      const midMist = Math.sin(progress * Math.PI);
      themeColor = midMist > 0.5 ? '#f6f8fc' : '#ffffff';
    } else {
      surface = 'light';
      themeColor = '#ffffff';
    }

    if (surface !== lastSurface) {
      lastSurface = surface;
      header.dataset.surface = surface;
      document.documentElement.dataset.headerSurface = surface;
    }

    if (themeMeta && themeColor !== lastTheme) {
      lastTheme = themeColor;
      themeMeta.content = themeColor;
    }

    let current = '';
    const midY = window.innerHeight * 0.35;
    if (aboutRect && aboutRect.top <= midY) {
      current = 'about';
    } else if (photoRect && photoRect.top <= midY) {
      current = 'photography';
    } else if (worksRect && worksRect.top <= midY) {
      current = 'works';
    }

    if (current !== lastSection) {
      lastSection = current;
      navLinks.forEach((link) => {
        link.dataset.current = String(link.dataset.navTarget === current);
      });
    }
  };

  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  sync();
}

function initHero(): void {
  const track = document.getElementById('keynote-track');
  if (!track) return;
  const acts = Array.from(track.querySelectorAll<HTMLElement>('[data-keynote-act]'));
  const dots = Array.from(track.querySelectorAll<HTMLElement>('[data-keynote-dot]'));

  const ribbon = track.querySelector<HTMLElement>('.hero-glass');
  const image = ribbon?.querySelector('img');
  if (ribbon && image && !image.complete) {
    // Wait for the image on slower connections without delaying the text.
    ribbon.style.animationPlayState = 'paused';
    image.addEventListener('load', () => { ribbon.style.animationPlayState = ''; }, { once: true });
  }

  let updateGlass: ((progress: number, visible: boolean) => void) | undefined;
  let current = -1;
  const syncActs = (activeIdx: number) => {
    if (activeIdx === current) return;
    current = activeIdx;
    acts.forEach((el, idx) => {
      el.inert = idx !== activeIdx;
      el.dataset.active = String(idx === activeIdx);
    });
    dots.forEach((dot, idx) => {
      dot.dataset.active = String(idx === activeIdx);
    });
  };

  // Allow each finished shape to rest around the three page positions.
  const transition = (value: number) => {
    const t = Math.min(1, Math.max(0, (value - .12) / .76));
    return t * t * (3 - 2 * t);
  };
  const sync = () => {
    const rect = track.getBoundingClientRect();
    const range = Math.max(1, rect.height - (track.firstElementChild?.clientHeight ?? window.innerHeight));
    const progress = -2 * rect.top / range;
    const morph = transition(progress) + transition(progress - 1);
    syncActs(Math.round(morph));
    updateGlass?.(morph, rect.top < window.innerHeight && rect.bottom > 0);
  };
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();

  // Give the static content a paint before downloading and compiling effects.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    void Promise.all([import('./fluid-type'), document.fonts.ready])
      .then(([m]) => m.initFluidType())
      .catch(console.warn);
    const canvas = ribbon?.querySelector('canvas');
    if (canvas && image) {
      const start = () => {
        void import('./fluid-keynote').then(({ initFluidKeynote }) => {
          updateGlass = initFluidKeynote(canvas, image);
          sync();
        }).catch(console.warn);
      };
      if (image.complete && image.naturalWidth) start();
      else image.addEventListener('load', start, { once: true });
    }
  }));
}

function initGalleryEffects(): void {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Progressive View Transitions hook for Photography Lightbox
  const lightbox = document.getElementById('photo-lightbox') as HTMLDialogElement | null;
  if (lightbox && 'startViewTransition' in document && !motionQuery.matches) {
    let lastThumb: HTMLElement | null = null;
    document.querySelectorAll<HTMLButtonElement>('[data-photo-trigger]').forEach((btn) => {
      btn.addEventListener(
        'click',
        () => {
          const thumb = btn.querySelector<HTMLElement>('[data-photo-thumb]');
          if (!thumb) return;
          lastThumb = thumb;
          thumb.style.viewTransitionName = 'active-photo-frame';
          requestAnimationFrame(() => {
            thumb.style.viewTransitionName = '';
          });
        },
        { capture: true }
      );
    });
    lightbox.addEventListener('close', () => {
      if (lastThumb) {
        lastThumb.style.viewTransitionName = '';
        lastThumb = null;
      }
    });
  }

  // Cursor-tracked 1px specular hairline beam & optical sheen on the Works directory (no floating popup)
  const list = document.getElementById('works-list');
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  if (!list || !isFinePointer || motionQuery.matches) return;

  list.querySelectorAll<HTMLElement>('[data-work-row]').forEach((row) => {
    row.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        const rect = row.getBoundingClientRect();
        row.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        row.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      },
      { passive: true }
    );
  });
}

function initSections(): void {
  const github = document.querySelector('[data-github-line]');
  if (!('IntersectionObserver' in window)) {
    if (github) void hydrateGithubLine();
    return;
  }
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (target === github) void hydrateGithubLine();
      else target.classList.add('entered');
    }
  }, { rootMargin: '0px 0px 60px' });
  if (github) observer.observe(github);
  document.querySelectorAll('#works h2, [data-work-row], #photography h2, [data-photo-trigger], #about > div > *')
    .forEach(el => observer.observe(el));
}

const boot = () => {
  initMotionControls();
  initHeaderScrollState();
  initHero();
  initSections();
  initGalleryEffects();
  initScrollFilamentFallback();
  initCommandPalette();
  initPhotoLightbox();
  initCopyButtons();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
