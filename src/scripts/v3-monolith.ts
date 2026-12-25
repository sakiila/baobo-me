// Direction 3 (Monolith): Wide architectural liquid ribbon WebGL2 shader
// + Critically-damped spring magnetic floating preview card on the Obsidian Black Works index.

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform float uHover;

// Sculpted architectural silk-metal wave heightfield for analytical 3D studio lighting
float ribbonHeight(vec2 p, float t, vec2 ptr) {
  // Smooth C-infinity radial distance so pointer ripple never creates a center singularity
  vec2 delta = p - ptr;
  float r2 = dot(delta, delta);
  float smoothR = sqrt(r2 + 0.045);
  float ptrWave = cos(smoothR * 9.5 - t * 3.2) * exp(-r2 * 4.8) * 0.11 * uHover;

  // Domain-warped crisp silk folds inspired by Pro Display XDR anodized titanium waves
  vec2 w = p;
  w.y += 0.16 * sin(p.x * 1.45 - t * 0.42);
  w.x += 0.12 * cos(p.y * 2.15 + t * 0.34);

  float f1 = sin(w.x * 2.1 + w.y * 2.8 - t * 0.52);
  float f2 = sin(w.x * 3.8 - w.y * 1.9 + f1 * 0.85 + t * 0.38);
  float f3 = cos(w.x * 6.2 + w.y * 4.4 - f2 * 0.65 - t * 0.28);

  return f1 * 0.48 + f2 * 0.30 + f3 * 0.12 + ptrWave;
}

vec3 sampleMetalStudio(vec3 r) {
  vec3 d = normalize(r);
  // Deep obsidian base transitioning into crisp titanium silver and sapphire-cobalt
  vec3 obsidian = vec3(0.035, 0.04, 0.058);
  vec3 graphite = vec3(0.16, 0.19, 0.25);
  vec3 titanium = vec3(0.76, 0.80, 0.87);
  vec3 cobalt = vec3(0.03, 0.40, 0.96);
  vec3 iceBlue = vec3(0.54, 0.80, 1.0);

  float horizon = smoothstep(-0.35, 0.45, d.y);
  vec3 col = mix(obsidian, graphite, horizon);

  // Sharp overhead studio softbox strips for razor-sharp metallic ridges
  float strip1 = exp(-pow((d.y - 0.42) * 9.5, 2.0));
  float strip2 = exp(-pow((d.y + 0.18 - d.x * 0.35) * 12.0, 2.0));
  col = mix(col, titanium, strip1 * 0.92);
  col = mix(col, vec3(0.96, 0.98, 1.0), pow(strip1, 3.0) * 0.95);

  // Pure sapphire & cool cyan optical reflections (no muddy green or neon)
  float cobaltBand = exp(-pow((d.x + 0.48 - d.y * 0.4) * 3.6, 2.0)) * smoothstep(-0.5, 0.7, d.z);
  float iceBand = exp(-pow((d.x - 0.56 + d.y * 0.3) * 4.4, 2.0)) * smoothstep(-0.4, 0.8, d.z);
  col = mix(col, cobalt, cobaltBand * 0.62);
  col = mix(col, iceBlue, iceBand * 0.42);
  col += vec3(0.95, 0.97, 1.0) * strip2 * 0.45;
  return col;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  vec2 ptr = vec2((uPointer.x - 0.5) * aspect, uPointer.y - 0.5);

  float t = uTime * 0.65;
  float eps = 0.004;
  float hC = ribbonHeight(p, t, ptr);
  float hX = ribbonHeight(p + vec2(eps, 0.0), t, ptr);
  float hY = ribbonHeight(p + vec2(0.0, eps), t, ptr);

  // Compute crisp analytical 3D normal from heightfield gradient
  vec3 n = normalize(vec3((hC - hX) / eps * 0.34, (hC - hY) / eps * 0.34, 1.0));
  vec3 v = normalize(vec3(-p * 0.28, 1.0));
  vec3 r = reflect(-v, n);

  vec3 col = sampleMetalStudio(r);

  // Anisotropic-feeling specular key highlights + deep shadow troughs
  vec3 keyDir = normalize(vec3(-0.35, 0.78, 0.62));
  float spec = pow(max(0.0, dot(n, normalize(keyDir + v))), 140.0);
  float fresnel = pow(1.0 - max(0.0, dot(n, v)), 3.2);

  col *= mix(0.68, 1.08, smoothstep(-0.75, 0.75, hC));
  col += vec3(1.0) * spec * 0.72 + vec3(0.45, 0.72, 1.0) * fresnel * 0.24;

  // Subtle architectural edge vignette so the wide band frames cleanly on white
  float vig = smoothstep(1.35, 0.25, length((uv - 0.5) * vec2(1.05, 1.25)));
  col *= mix(0.84, 1.0, vig);

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function initV3Monolith(): void {
  // 1. Wide sculpted chrome-liquid banner shader
  const canvas = document.getElementById('v3-ribbon-canvas') as HTMLCanvasElement | null;
  if (canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    if (gl) {
      const compile = (type: number, source: string) => {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
        return s;
      };
      const vert = compile(gl.VERTEX_SHADER, VERT_SRC);
      const frag = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      const program = gl.createProgram();
      if (vert && frag && program) {
        gl.attachShader(program, vert);
        gl.attachShader(program, frag);
        gl.linkProgram(program);
        gl.useProgram(program);
        gl.bindVertexArray(gl.createVertexArray());

        const uRes = gl.getUniformLocation(program, 'uResolution');
        const uTime = gl.getUniformLocation(program, 'uTime');
        const uPointer = gl.getUniformLocation(program, 'uPointer');
        const uHover = gl.getUniformLocation(program, 'uHover');

        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        let paused = motionQuery.matches || document.documentElement.dataset.motionPaused === 'true';
        let inViewport = true;
        let width = 1;
        let height = 1;
        let rect = canvas.getBoundingClientRect();

        const resize = () => {
          rect = canvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          width = Math.max(1, Math.floor(rect.width * dpr));
          height = Math.max(1, Math.floor(rect.height * dpr));
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
        };
        new ResizeObserver(resize).observe(canvas);
        resize();

        let px = 0.5;
        let py = 0.5;
        let tx = 0.5;
        let ty = 0.5;
        let hover = 0;
        let targetHover = 0;
        let elapsed = 2.5;
        let last = performance.now();
        let raf = 0;

        canvas.addEventListener('pointerenter', () => {
          rect = canvas.getBoundingClientRect();
          targetHover = 1;
        });
        canvas.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch') return;
          rect = canvas.getBoundingClientRect();
          tx = (e.clientX - rect.left) / Math.max(1, rect.width);
          ty = 1.0 - (e.clientY - rect.top) / Math.max(1, rect.height);
          targetHover = 1;
        });
        canvas.addEventListener('pointerleave', () => {
          targetHover = 0;
        });

        const draw = () => {
          gl.uniform2f(uRes, width, height);
          gl.uniform1f(uTime, elapsed);
          gl.uniform2f(uPointer, px, py);
          gl.uniform1f(uHover, hover);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        const tick = (now: number) => {
          const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
          last = now;
          elapsed += dt;
          px += (tx - px) * (1 - Math.exp(-dt * 6));
          py += (ty - py) * (1 - Math.exp(-dt * 6));
          hover += (targetHover - hover) * (1 - Math.exp(-dt * 4.5));
          draw();
          if (!paused && inViewport && !document.hidden) raf = requestAnimationFrame(tick);
          else raf = 0;
        };

        const start = () => {
          if (raf || paused || !inViewport || document.hidden) return;
          last = performance.now();
          raf = requestAnimationFrame(tick);
        };
        const stop = () => {
          if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        };

        new IntersectionObserver(
          (entries) => {
            inViewport = Boolean(entries[0]?.isIntersecting);
            if (inViewport) start();
            else stop();
          },
          { threshold: 0.01 }
        ).observe(canvas);

        window.addEventListener('motion:paused', ((event: CustomEvent<boolean>) => {
          paused = Boolean(event.detail);
          if (paused) {
            stop();
            draw();
          } else {
            start();
          }
        }) as EventListener);

        draw();
        start();
      }
    }
  }

  // 2. Critically-damped spring magnetic floating preview window for the Obsidian Black Works index
  const list = document.getElementById('v3-works-list');
  const floater = document.getElementById('v3-floating-preview');
  if (!list || !floater) return;

  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isFinePointer || reducedMotion) return;

  const nameEl = floater.querySelector<HTMLElement>('[data-fp-name]');
  const domainEl = floater.querySelector<HTMLElement>('[data-fp-domain]');
  const sloganEl = floater.querySelector<HTMLElement>('[data-fp-slogan]');
  const tagEl = floater.querySelector<HTMLElement>('[data-fp-tag]');
  const glowEl = floater.querySelector<HTMLElement>('[data-fp-glow]');

  let active = false;
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let velX = 0;
  let velY = 0;
  let rafId = 0;
  let lastTs = performance.now();

  const step = (now: number) => {
    const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    const omega = 12.0;
    const damp = 2.0 * omega;
    velX += ((targetX - curX) * omega * omega - velX * damp) * dt;
    velY += ((targetY - curY) * omega * omega - velY * damp) * dt;
    curX += velX * dt;
    curY += velY * dt;

    // Velocity-coupled subtle physical tilt
    const tiltDeg = Math.max(-7, Math.min(7, velX * 0.014));
    floater.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) rotate(${tiltDeg.toFixed(2)}deg)`;

    const settled = Math.hypot(targetX - curX, targetY - curY) < 0.3 && Math.hypot(velX, velY) < 1;
    if (active || !settled) {
      rafId = requestAnimationFrame(step);
    } else {
      rafId = 0;
    }
  };

  const ensureLoop = () => {
    if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(step);
    }
  };

  const computeFloaterPos = (clientX: number, clientY: number) => {
    const cardW = 288;
    const cardH = 212;
    const maxW = window.innerWidth - cardW - 24;
    const x = Math.min(maxW, Math.max(24, clientX + 44));
    // Float cleanly above the pointer when there is space so the hovered row stays unobstructed
    const preferAbove = clientY > cardH + 96;
    const y = preferAbove
      ? Math.max(76, clientY - cardH - 26)
      : Math.min(window.innerHeight - cardH - 24, clientY + 34);
    return { x, y };
  };

  const rows = list.querySelectorAll<HTMLElement>('[data-v3-row]');
  rows.forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      if (nameEl) nameEl.textContent = row.dataset.name || '';
      if (domainEl) domainEl.textContent = row.dataset.domain || '';
      if (sloganEl) sloganEl.textContent = row.dataset.slogan || '';
      if (tagEl) tagEl.textContent = row.dataset.tag || '';
      if (glowEl) glowEl.style.background = row.dataset.glow || '';

      const { x: nextX, y: nextY } = computeFloaterPos(e.clientX, e.clientY);
      if (!active) {
        curX = nextX;
        curY = nextY;
        velX = 0;
        velY = 0;
      }
      targetX = nextX;
      targetY = nextY;
      active = true;
      floater.dataset.visible = 'true';
      ensureLoop();
    });
  });

  list.addEventListener('pointermove', (e) => {
    if (!active) return;
    const { x, y } = computeFloaterPos(e.clientX, e.clientY);
    targetX = x;
    targetY = y;
    ensureLoop();
  });

  list.addEventListener('pointerleave', () => {
    active = false;
    floater.dataset.visible = 'false';
  });
}
