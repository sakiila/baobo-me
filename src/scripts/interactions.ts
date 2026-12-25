import { initOpticalCanvas, type OpticalPreset } from './optical-canvas';

interface TelemetryPayload {
  colo: string;
  country: string;
  city: string;
  httpProtocol: string;
  tlsVersion: string;
  asnOrg: string;
  timestamp: string;
  runtime: 'cloudflare-edge' | 'local-dev';
}

interface GithubPayload {
  username: string;
  publicRepos: number;
  followers: number;
  totalStars: number;
  latestPushAt: string | null;
  recentRepos: Array<{
    name: string;
    description: string;
    language: string | null;
    stars: number;
    url: string;
    pushedAt: string;
  }>;
  activityBars: number[];
  cached: boolean;
  fallback?: boolean;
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
  // Smooth cancel (Esc) exit on browsers lacking overlay/discrete display transition
  dialog.addEventListener('cancel', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      void closeDialogSmoothly(dialog);
    }
  });

  // Light-dismiss fallback for browsers without closedby="any" (e.g. Safari)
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

// --- Announcer & subtle visual toast ---
let toastTimer = 0;
function announceStatus(message: string): void {
  const region = document.getElementById('live-status');
  if (region) {
    region.textContent = '';
    requestAnimationFrame(() => {
      region.textContent = message;
    });
  }

  const toast = document.getElementById('optical-toast');
  if (toast) {
    toast.textContent = message;
    toast.dataset.visible = 'true';
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.dataset.visible = 'false';
    }, 2600);
  }
}

// --- Optical preset & WCAG 2.2.2 motion pause controls ---
const PRESET_ORDER: OpticalPreset[] = ['prism', 'infrared', 'monochrome'];
const PRESET_LABELS: Record<OpticalPreset, string> = {
  prism: 'Prism',
  infrared: 'Infrared',
  monochrome: 'Monochrome',
};

function applyPreset(preset: OpticalPreset, notify = true): void {
  document.documentElement.dataset.optics = preset;
  try {
    localStorage.setItem('baobo-optics-preset', preset);
  } catch {
    // ignore storage failures
  }
  window.dispatchEvent(new CustomEvent<OpticalPreset>('optics:preset', { detail: preset }));

  document.querySelectorAll<HTMLElement>('[data-preset-label]').forEach((el) => {
    el.textContent = PRESET_LABELS[preset];
  });
  document.querySelectorAll<HTMLButtonElement>('[data-set-preset]').forEach((btn) => {
    const active = btn.dataset.setPreset === preset;
    btn.dataset.active = String(active);
  });

  if (notify) {
    announceStatus(`Optical mode set to ${PRESET_LABELS[preset]}`);
  }
}

function applyPausedState(paused: boolean, notify = true): void {
  document.documentElement.dataset.opticsPaused = String(paused);
  try {
    localStorage.setItem('baobo-optics-paused', String(paused));
  } catch {
    // ignore storage failures
  }
  window.dispatchEvent(new CustomEvent<boolean>('optics:paused', { detail: paused }));

  document.querySelectorAll<HTMLButtonElement>('[data-toggle-optics]').forEach((btn) => {
    const labelSpan = btn.querySelector<HTMLElement>('[data-toggle-label]');
    const nextText = paused ? 'Resume optics' : 'Pause optics';
    if (labelSpan) {
      labelSpan.textContent = paused ? 'Resume' : 'Pause';
    }
    btn.setAttribute('aria-label', nextText);
  });

  if (notify) {
    announceStatus(paused ? 'Background optical motion paused' : 'Background optical motion resumed');
  }
}

function initOpticalControls(): void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let initialPreset: OpticalPreset = 'prism';
  let initialPaused = reducedMotion;

  try {
    const savedPreset = localStorage.getItem('baobo-optics-preset');
    if (savedPreset === 'prism' || savedPreset === 'infrared' || savedPreset === 'monochrome') {
      initialPreset = savedPreset;
    }
    const savedPaused = localStorage.getItem('baobo-optics-paused');
    if (!reducedMotion && (savedPaused === 'true' || savedPaused === 'false')) {
      initialPaused = savedPaused === 'true';
    }
  } catch {
    // ignore storage failures
  }

  applyPreset(initialPreset, false);
  applyPausedState(initialPaused, false);

  document.querySelectorAll<HTMLButtonElement>('[data-cycle-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = (document.documentElement.dataset.optics as OpticalPreset) || 'prism';
      const next = PRESET_ORDER[(PRESET_ORDER.indexOf(current) + 1) % PRESET_ORDER.length];
      applyPreset(next, true);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-toggle-optics]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const currentlyPaused = document.documentElement.dataset.opticsPaused === 'true';
      applyPausedState(!currentlyPaused, true);
    });
  });
}

// --- Pointer spotlight tracking without layout thrashing ---
function initOpticalCards(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('.optical-card'));
  if (cards.length === 0) return;

  const rects = new WeakMap<HTMLElement, DOMRect>();
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      rects.set(entry.target as HTMLElement, entry.target.getBoundingClientRect());
    }
  });

  const refreshRect = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    rects.set(el, rect);
    return rect;
  };

  for (const card of cards) {
    observer.observe(card);
    card.addEventListener('pointerenter', () => {
      refreshRect(card);
    });
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = rects.get(card) ?? refreshRect(card);
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x.toFixed(1)}px`);
      card.style.setProperty('--mouse-y', `${y.toFixed(1)}px`);
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      for (const card of cards) {
        rects.delete(card);
      }
    },
    { passive: true }
  );
}

// --- Scroll progress fallback only where CSS scroll-timeline is unsupported ---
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

// --- Copy helper ---
async function copyText(text: string, label: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    announceStatus(`${label} copied to clipboard`);
  } catch {
    announceStatus(`Unable to copy ${label}`);
  }
}

// --- Native <dialog> Command Palette (⌘K) ---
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
    if (emptyState) {
      emptyState.hidden = shown > 0;
    }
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
      target?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } else if (action === 'external') {
      window.open(value, '_blank', 'noopener,noreferrer');
    } else if (action === 'preset') {
      if (value === 'prism' || value === 'infrared' || value === 'monochrome') {
        applyPreset(value, true);
      }
    } else if (action === 'toggle-optics') {
      const currentlyPaused = document.documentElement.dataset.opticsPaused === 'true';
      applyPausedState(!currentlyPaused, true);
    } else if (action === 'copy') {
      await copyText(value, item.dataset.cmdCopyLabel || 'Value');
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

  input?.addEventListener('input', () => {
    filterItems(input.value);
  });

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
    } else if (e.key === 'Enter' && visible[activeIndex]) {
      if (document.activeElement === input) {
        e.preventDefault();
        void runAction(visible[activeIndex]);
      }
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

// --- Native <dialog> Photography EXIF Lightbox ---
interface PhotoMeta {
  id: string;
  frameNumber: string;
  title: string;
  caption: string;
  location: string;
  year: string;
  exif: {
    camera: string;
    lens: string;
    focalLength: string;
    aperture: string;
    shutter: string;
    iso: string;
  };
  imageSrc?: string;
  alt: string;
  platePalette: {
    primary: string;
    secondary: string;
    accent: string;
    angle: number;
  };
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
  const frameEl = dialog.querySelector<HTMLElement>('[data-lb-frame]');
  const captionEl = dialog.querySelector<HTMLElement>('[data-lb-caption]');
  const locationEl = dialog.querySelector<HTMLElement>('[data-lb-location]');
  const exifEl = dialog.querySelector<HTMLElement>('[data-lb-exif]');
  const visualEl = dialog.querySelector<HTMLElement>('[data-lb-visual]');
  const imgEl = dialog.querySelector<HTMLImageElement>('[data-lb-img]');
  const plateEl = dialog.querySelector<HTMLElement>('[data-lb-plate]');
  const counterEl = dialog.querySelector<HTMLElement>('[data-lb-counter]');

  const renderPhoto = (index: number) => {
    currentIndex = (index + photos.length) % photos.length;
    const item = photos[currentIndex];
    if (!item) return;

    if (titleEl) titleEl.textContent = item.title;
    if (frameEl) frameEl.textContent = item.frameNumber;
    if (captionEl) captionEl.textContent = item.caption;
    if (locationEl) locationEl.textContent = `${item.location} · ${item.year}`;
    if (counterEl) counterEl.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
    if (exifEl) {
      exifEl.textContent = `${item.exif.camera} · ${item.exif.lens} · ${item.exif.aperture} · ${item.exif.shutter} · ${item.exif.iso}`;
    }

    if (item.imageSrc && imgEl && plateEl) {
      imgEl.src = item.imageSrc;
      imgEl.alt = item.alt;
      imgEl.hidden = false;
      plateEl.hidden = true;
    } else if (plateEl && imgEl) {
      imgEl.hidden = true;
      plateEl.hidden = false;
      plateEl.style.setProperty('--plate-primary', item.platePalette.primary);
      plateEl.style.setProperty('--plate-secondary', item.platePalette.secondary);
      plateEl.style.setProperty('--plate-accent', item.platePalette.accent);
      plateEl.style.setProperty('--plate-angle', `${item.platePalette.angle}deg`);
      if (visualEl) {
        visualEl.setAttribute('aria-label', item.alt);
      }
    }
  };

  document.querySelectorAll<HTMLButtonElement>('[data-photo-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.photoTrigger || '0');
      renderPhoto(idx);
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

// --- Direct copy buttons ---
function initCopyButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.copyText || '';
      const label = btn.dataset.copyLabel || 'Text';
      if (text) void copyText(text, label);
    });
  });
}

// --- Live Cloudflare Edge Telemetry + Cached GitHub Pulse ---
function formatRelativeDay(iso: string | null): string {
  if (!iso) return 'Recently active';
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.max(0, Math.floor(diffMs / 86_400_000));
  if (days === 0) return 'Active today';
  if (days === 1) return 'Active yesterday';
  if (days < 30) return `Active ${days}d ago`;
  const months = Math.floor(days / 30);
  return `Active ${months}mo ago`;
}

async function hydrateEdgeTelemetry(): Promise<void> {
  const start = performance.now();
  try {
    const res = await fetch('/api/telemetry', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return;
    const data = (await res.json()) as TelemetryPayload;
    const rtt = Math.max(1, Math.round(performance.now() - start));

    const summary =
      data.runtime === 'cloudflare-edge'
        ? `EDGE · ${data.colo} · ${data.httpProtocol.toUpperCase()} · ${rtt}ms`
        : `EDGE · ${data.colo} · ${rtt}ms`;

    document.querySelectorAll<HTMLElement>('[data-edge-summary]').forEach((el) => {
      el.textContent = summary;
    });

    const locEl = document.querySelector<HTMLElement>('[data-edge-location]');
    if (locEl) {
      const place = [data.city, data.country].filter((v) => v && v !== 'UNKNOWN').join(', ');
      locEl.textContent = place ? `Served via ${data.colo} (${place})` : `Served via Cloudflare ${data.colo}`;
    }

    const protoEl = document.querySelector<HTMLElement>('[data-edge-proto]');
    if (protoEl) {
      protoEl.textContent = `${data.httpProtocol.toUpperCase()} · ${data.tlsVersion}`;
    }
  } catch {
    // Graceful static state already rendered in HTML
  }
}

async function hydrateGithubPulse(): Promise<void> {
  try {
    const res = await fetch('/api/github', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return;
    const data = (await res.json()) as GithubPayload;

    const reposEl = document.querySelector<HTMLElement>('[data-gh-repos]');
    if (reposEl && data.publicRepos > 0) {
      reposEl.textContent = String(data.publicRepos);
    }

    const starsEl = document.querySelector<HTMLElement>('[data-gh-stars]');
    if (starsEl && data.totalStars >= 0) {
      starsEl.textContent = String(data.totalStars);
    }

    const freshnessEl = document.querySelector<HTMLElement>('[data-gh-freshness]');
    if (freshnessEl) {
      freshnessEl.textContent = formatRelativeDay(data.latestPushAt);
    }

    const barsContainer = document.querySelector<HTMLElement>('[data-gh-bars]');
    if (barsContainer && Array.isArray(data.activityBars) && data.activityBars.length > 0) {
      const bars = barsContainer.querySelectorAll<HTMLElement>('[data-gh-bar]');
      bars.forEach((bar, i) => {
        const val = data.activityBars[i] ?? 0.25;
        const pct = Math.max(18, Math.min(100, Math.round(val * 100)));
        bar.style.height = `${pct}%`;
        bar.style.opacity = String(0.32 + val * 0.68);
      });
    }

    const recentList = document.querySelector<HTMLElement>('[data-gh-recent]');
    if (recentList && Array.isArray(data.recentRepos) && data.recentRepos.length > 0) {
      recentList.replaceChildren();
      for (const repo of data.recentRepos.slice(0, 3)) {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = repo.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className =
          'group flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs transition-colors hover:bg-white/[0.05]';

        const left = document.createElement('span');
        left.className = 'flex items-center gap-2 truncate text-[var(--ink-primary)] group-hover:text-[var(--accent-a)]';
        const dot = document.createElement('span');
        dot.className = 'h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-a)] opacity-75';
        dot.setAttribute('aria-hidden', 'true');
        const name = document.createElement('span');
        name.className = 'truncate font-mono';
        name.textContent = repo.name;
        left.append(dot, name);

        const right = document.createElement('span');
        right.className = 'shrink-0 font-mono text-[11px] text-[var(--ink-muted)] tabular';
        right.textContent = repo.language || 'Code';

        link.append(left, right);
        li.append(link);
        recentList.append(li);
      }
    }
  } catch {
    // Keep server-rendered baseline silently
  }
}

// --- Boot ---
const boot = () => {
  initOpticalControls();
  initOpticalCanvas();
  initOpticalCards();
  initScrollFilamentFallback();
  initCommandPalette();
  initPhotoLightbox();
  initCopyButtons();
  void hydrateEdgeTelemetry();
  void hydrateGithubPulse();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
