// Fluid Type Engine: Variable-font fluid magnetism (wght 340..700), optical chromatic prism fringe,
// and hold-charge resonance across ALL 3 Hero Keynote acts.

interface CharState {
  el: HTMLElement;
  x: number;
  y: number;
  scale: number;
  wght: number;
  prism: number;
  vx: number;
  vy: number;
  baseCx: number;
  baseCy: number;
}

interface ActGroup {
  actEl: HTMLElement;
  headingEl: HTMLElement;
  chars: CharState[];
  isLead: boolean;
}

export function initFluidType(): void {
  const track = document.getElementById('keynote-track');
  if (!track) return;

  const actEls = Array.from(track.querySelectorAll<HTMLElement>('[data-keynote-act]'));
  const groups: ActGroup[] = actEls
    .map((actEl, idx) => {
      const headingEl = actEl.querySelector<HTMLElement>('[data-fluid-heading]');
      if (!headingEl) return null;
      const charEls = Array.from(headingEl.querySelectorAll<HTMLElement>('[data-hero-char]'));
      return {
        actEl,
        headingEl,
        isLead: idx === 0,
        chars: charEls.map((el) => ({
          el,
          x: 0,
          y: 0,
          scale: 1,
          wght: 500,
          prism: 0,
          vx: 0,
          vy: 0,
          baseCx: 0,
          baseCy: 0,
        })),
      };
    })
    .filter((g): g is ActGroup => Boolean(g));

  if (groups.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  let activeIdx = 0;
  let charge = 0;
  let inViewport = true;
  let paused = reducedMotion || document.documentElement.dataset.motionPaused === 'true';

  let ptrX = -9999;
  let ptrY = -9999;
  let ptrInside = false;
  let rafId = 0;
  let lastTs = performance.now();
  let remeasureTimer = 0;

  const resetGroup = (g: ActGroup) => {
    g.headingEl.style.letterSpacing = '';
    for (const c of g.chars) {
      c.x = 0;
      c.y = 0;
      c.scale = 1;
      c.wght = 500;
      c.prism = 0;
      c.vx = 0;
      c.vy = 0;
      c.el.style.transform = '';
      c.el.style.fontVariationSettings = '';
      c.el.style.textShadow = '';
    }
  };

  const measureGroup = (g: ActGroup) => {
    for (const c of g.chars) {
      const prev = c.el.style.transform;
      c.el.style.transform = 'none';
      const r = c.el.getBoundingClientRect();
      c.baseCx = r.left + r.width * 0.5;
      c.baseCy = r.top + r.height * 0.5;
      c.el.style.transform = prev;
    }
  };

  const syncActiveAct = () => {
    const nextIdx = groups.findIndex((g) => g.actEl.dataset.active === 'true');
    const resolved = nextIdx >= 0 ? nextIdx : 0;
    if (resolved !== activeIdx) {
      resetGroup(groups[activeIdx]);
      activeIdx = resolved;
      measureGroup(groups[activeIdx]);
      // Re-measure once the staggered depth-of-field word entry settles at final layout position
      window.clearTimeout(remeasureTimer);
      remeasureTimer = window.setTimeout(() => {
        measureGroup(groups[activeIdx]);
      }, 680);
      ensureLoop();
    }
  };

  const step = (now: number) => {
    const dt = Math.min(0.035, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (paused || !inViewport || document.hidden) {
      rafId = 0;
      return;
    }

    const g = groups[activeIdx];
    if (!g) {
      rafId = 0;
      return;
    }

    const radius = g.isLead ? 175 : 132;
    const pullX = g.isLead ? 8.5 : 2.6;
    const pullY = g.isLead ? 7.5 : 5.8;
    const scaleBoost = g.isLead ? 0.088 : 0.052;
    const baseTracking = g.isLead ? -0.04 : -0.036;

    const chargeSw = Math.min(1, charge);
    let anyActive = false;

    if (chargeSw > 0.005) {
      g.headingEl.style.letterSpacing = `${(baseTracking + chargeSw * 0.024).toFixed(4)}em`;
      anyActive = true;
    } else if (g.headingEl.style.letterSpacing) {
      g.headingEl.style.letterSpacing = '';
    }

    for (const c of g.chars) {
      let tx = 0;
      let ty = 0;
      let tScale = 1 + chargeSw * 0.04;
      let tWght = 500 + chargeSw * 200;
      let tPrism = chargeSw * 2.2;

      if (ptrInside && finePointer) {
        const dx = ptrX - c.baseCx;
        const dy = ptrY - c.baseCy;
        const d = Math.hypot(dx, dy);
        if (d < radius) {
          const inf = Math.pow(1 - d / radius, 1.85);
          tx = (dx / Math.max(22, d)) * inf * pullX;
          ty = (dy / Math.max(22, d)) * inf * pullY;
          tScale += inf * scaleBoost;
          tWght = Math.min(700, 500 + inf * 200 + chargeSw * 140);
          tPrism = Math.max(tPrism, inf * (g.isLead ? 3.1 : 2.6));
        } else if (d < radius * 1.65) {
          const outer = 1 - (d - radius) / (radius * 0.65);
          tWght = Math.max(340, 500 - outer * 85 + chargeSw * 160);
        }
      }

      const omega = 13.5;
      const damp = 2 * omega;
      c.vx += ((tx - c.x) * omega * omega - c.vx * damp) * dt;
      c.vy += ((ty - c.y) * omega * omega - c.vy * damp) * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;

      const blend = 1 - Math.exp(-dt * 11);
      c.scale += (tScale - c.scale) * blend;
      c.wght += (tWght - c.wght) * blend;
      c.prism += (tPrism - c.prism) * blend;

      const moving =
        Math.abs(c.x) > 0.05 ||
        Math.abs(c.y) > 0.05 ||
        Math.abs(c.scale - 1) > 0.001 ||
        Math.abs(c.wght - 500) > 0.6 ||
        c.prism > 0.04;
      if (moving) anyActive = true;

      c.el.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0) scale(${c.scale.toFixed(4)})`;
      c.el.style.fontVariationSettings = `'wght' ${c.wght.toFixed(1)}`;
      c.el.style.textShadow =
        c.prism > 0.08
          ? `${(-c.prism).toFixed(2)}px 0 0 rgba(255, 62, 118, ${Math.min(0.32, c.prism * 0.11).toFixed(3)}), ${c.prism.toFixed(2)}px 0 0 rgba(0, 128, 255, ${Math.min(0.38, c.prism * 0.13).toFixed(3)})`
          : '';
    }

    if (anyActive || ptrInside) {
      rafId = requestAnimationFrame(step);
    } else {
      rafId = 0;
    }
  };

  const ensureLoop = () => {
    if (!rafId && !paused && inViewport && !document.hidden) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(step);
    }
  };

  track.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || paused) return;
    syncActiveAct();
    if (!ptrInside) {
      measureGroup(groups[activeIdx]);
    }
    ptrX = e.clientX;
    ptrY = e.clientY;
    ptrInside = true;
    ensureLoop();
  });

  track.addEventListener('pointerleave', () => {
    ptrInside = false;
    ensureLoop();
  });

  window.addEventListener(
    'scroll',
    () => {
      syncActiveAct();
      measureGroup(groups[activeIdx]);
    },
    { passive: true }
  );

  window.addEventListener(
    'resize',
    () => {
      measureGroup(groups[activeIdx]);
    },
    { passive: true }
  );

  window.addEventListener('hero:charge', ((e: CustomEvent<number>) => {
    const nextCharge = Number(e.detail) || 0;
    if (Math.abs(nextCharge - charge) > 0.002) {
      charge = nextCharge;
      ensureLoop();
    }
  }) as EventListener);

  window.addEventListener('motion:paused', ((e: CustomEvent<boolean>) => {
    paused = Boolean(e.detail);
    if (paused) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      groups.forEach(resetGroup);
    } else {
      measureGroup(groups[activeIdx]);
      ensureLoop();
    }
  }) as EventListener);

  new IntersectionObserver(
    (entries) => {
      inViewport = Boolean(entries[0]?.isIntersecting);
      if (inViewport) measureGroup(groups[activeIdx]);
    },
    { threshold: 0.01 }
  ).observe(track);

  syncActiveAct();
  measureGroup(groups[activeIdx]);
}
