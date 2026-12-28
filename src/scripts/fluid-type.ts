// Fluid Type Engine: Variable-font fluid magnetism (wght 340..700), optical chromatic prism fringe,
// and hold-charge resonance across ALL 3 Hero Keynote acts.

interface CharState {
  el: HTMLElement;
  advance: number;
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
  baseWeight: number;
}

export function initFluidType(): void {
  const track = document.getElementById('keynote-track');
  if (!track) return;

  const actEls = Array.from(track.querySelectorAll<HTMLElement>('[data-keynote-act]'));
  const groups: ActGroup[] = actEls
    .map((actEl) => {
      const headingEl = actEl.querySelector<HTMLElement>('[data-fluid-heading]');
      if (!headingEl) return null;
      const style = getComputedStyle(headingEl);
      const baseWeight = Number(style.fontWeight);
      const fontSize = parseFloat(style.fontSize);
      const charEls = Array.from(headingEl.querySelectorAll<HTMLElement>('[data-hero-char]'));
      return {
        actEl,
        headingEl,
        baseWeight,
        chars: charEls.map((el) => ({
          el,
          advance: el.getBoundingClientRect().width / fontSize,
          x: 0,
          y: 0,
          scale: 1,
          wght: baseWeight,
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

  // Preserve each glyph's advance in em as the weight changes. Otherwise a
  // long press can push a word onto an extra line and shift the whole block.
  for (const group of groups) {
    for (const c of group.chars) c.el.style.width = `${c.advance}em`;
  }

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
    g.headingEl.style.scale = '';
    for (const c of g.chars) {
      c.x = 0;
      c.y = 0;
      c.scale = 1;
      c.wght = g.baseWeight;
      c.prism = 0;
      c.vx = 0;
      c.vy = 0;
      c.el.style.transform = '';
      c.el.style.fontVariationSettings = '';
      c.el.style.textShadow = '';
    }
  };

  const measureGroup = (g: ActGroup) => {
    // The transform origin stays at 50% / 60%. Read without forcing a layout per character.
    for (const c of g.chars) {
      const r = c.el.getBoundingClientRect();
      c.baseCx = r.left + r.width * 0.5 - c.x;
      c.baseCy = r.top + r.height * 0.5 - c.y;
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
        if (ptrInside) ensureLoop();
      }, 1150);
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

    const radius = 132;
    const pullX = 2.6;
    const pullY = 5.8;
    const scaleBoost = 0.052;
    const { baseWeight } = g;

    const chargeSw = Math.min(1, charge);
    let anyActive = false;

    g.headingEl.style.scale = chargeSw > 0.005 ? String(1 + chargeSw * 0.035) : '';

    for (const c of g.chars) {
      let tx = 0;
      let ty = 0;
      let tScale = 1;
      let tWght = baseWeight + chargeSw * (700 - baseWeight);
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
          tWght = Math.min(700, baseWeight + inf * 200 + chargeSw * 140);
          tPrism = Math.max(tPrism, inf * 2.6);
        } else if (d < radius * 1.65) {
          const outer = 1 - (d - radius) / (radius * 0.65);
          tWght = Math.max(340, baseWeight - outer * 85 + chargeSw * 160);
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
        Math.abs(c.x - tx) > 0.05 ||
        Math.abs(c.y - ty) > 0.05 ||
        Math.abs(c.scale - tScale) > 0.001 ||
        Math.abs(c.wght - tWght) > 0.6 ||
        Math.abs(c.prism - tPrism) > 0.04;
      if (moving) anyActive = true;

      c.el.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0) scale(${c.scale.toFixed(4)})`;
      c.el.style.fontVariationSettings = `'wght' ${c.wght.toFixed(1)}`;
      c.el.style.textShadow =
        c.prism > 0.08
          ? `${(-c.prism).toFixed(2)}px 0 0 rgba(255, 62, 118, ${Math.min(0.32, c.prism * 0.11).toFixed(3)}), ${c.prism.toFixed(2)}px 0 0 rgba(0, 128, 255, ${Math.min(0.38, c.prism * 0.13).toFixed(3)})`
          : '';
    }

    if (anyActive) {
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

  const updateLayout = () => {
    syncActiveAct();
    if (ptrInside && inViewport && !paused) {
      measureGroup(groups[activeIdx]);
      ensureLoop();
    }
  };
  window.addEventListener('scroll', updateLayout, { passive: true });
  window.addEventListener('resize', updateLayout);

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
