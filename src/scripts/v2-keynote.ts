// Direction 2 (Keynote): Apple Keynote-style Sticky Scroll-Morphing 3D Sculpture
// Smoothly SDF-morphs from Liquid Torus -> Faceted Crystal Octahedron -> Orbital Lens Cluster
// across a 280vh sticky scroll choreography, plus native View Transitions for Photography lightbox.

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
uniform float uMorph; // 0.0 (Torus) -> 1.0 (Faceted Prism) -> 2.0 (Orbital Lens Array)

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdOctahedron(vec3 p, float s) {
  p = abs(p);
  float m = p.x + p.y + p.z - s;
  vec3 q;
  if (3.0 * p.x < m) q = p.xyz;
  else if (3.0 * p.y < m) q = p.yzx;
  else if (3.0 * p.z < m) q = p.zxy;
  else return m * 0.57735027;
  float k = clamp(0.5 * (q.z - q.y + s), 0.0, s);
  return length(vec3(q.x, q.y - s + k, q.z - k));
}

float mapScene(vec3 p) {
  float t = uTime * 0.45;
  vec3 q = p;
  q.xz *= rot2(t * 0.32 + uMorph * 1.65 + (uPointer.x - 0.5) * 0.65 * uHover);
  q.yz *= rot2(0.45 + uMorph * 0.55 + sin(t * 0.38) * 0.14 - (uPointer.y - 0.5) * 0.42 * uHover);

  // Act 1: Liquid Crystal Torus
  float angle = atan(q.z, q.x);
  float dTorus = sdTorus(q, vec2(0.74, 0.27 + 0.03 * sin(angle * 3.0 - t * 1.7)));
  dTorus = smin(dTorus, length(q - vec3(sin(t) * 0.14, cos(t * 0.8) * 0.12, 0.0)) - 0.24, 0.24);

  // Act 2: Sharp Beveled Crystal Octahedron Prism
  vec3 qp = q;
  qp.xy *= rot2(0.35 + t * 0.25);
  float dPrism = sdOctahedron(qp, 1.18) - 0.075; // beveled optical edges

  // Act 3: Resonant 3-Sphere Orbital Optical Lens Array
  vec3 o1 = vec3(cos(t * 0.9) * 0.72, sin(t * 0.7) * 0.34, sin(t * 0.9) * 0.58);
  vec3 o2 = vec3(cos(t * 0.9 + 2.094) * 0.72, sin(t * 0.7 + 2.094) * 0.34, sin(t * 0.9 + 2.094) * 0.58);
  vec3 o3 = vec3(cos(t * 0.9 + 4.188) * 0.72, sin(t * 0.7 + 4.188) * 0.34, sin(t * 0.9 + 4.188) * 0.58);
  float dOrbs = min(length(q) - 0.34, length(q - o1) - 0.30);
  dOrbs = smin(dOrbs, length(q - o2) - 0.28, 0.26);
  dOrbs = smin(dOrbs, length(q - o3) - 0.26, 0.26);

  // Smooth morphological transition across the 3 Keynote acts
  float m1 = smoothstep(0.0, 1.0, clamp(uMorph, 0.0, 1.0));
  float m2 = smoothstep(0.0, 1.0, clamp(uMorph - 1.0, 0.0, 1.0));
  float d = mix(dTorus, dPrism, m1);
  d = mix(d, dOrbs, m2);
  return d;
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(0.0014, -0.0014);
  return normalize(
    e.xyy * mapScene(p + e.xyy) +
    e.yyx * mapScene(p + e.yyx) +
    e.yxy * mapScene(p + e.yxy) +
    e.xxx * mapScene(p + e.xxx)
  );
}

vec3 sampleStudioEnv(vec3 dir) {
  vec3 d = normalize(dir);
  float up = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(vec3(0.84, 0.86, 0.91), vec3(1.0), smoothstep(0.15, 0.85, up));

  float flagL = smoothstep(0.62, 0.94, dot(d, normalize(vec3(-0.92, -0.18, -0.35))));
  float flagB = exp(-pow((d.y + 0.08) * 7.0, 2.0)) * smoothstep(-0.2, 0.7, -d.z);
  col = mix(col, vec3(0.08, 0.10, 0.16), flagL * 0.76);
  col = mix(col, vec3(0.08, 0.10, 0.15), flagB * 0.66);

  // Subtle shift in reflection palette across acts (Cobalt -> Violet-Ice -> Titanium)
  vec3 tintA = mix(vec3(0.04, 0.44, 0.96), vec3(0.38, 0.34, 0.96), clamp(uMorph, 0.0, 1.0));
  vec3 tintB = mix(vec3(0.42, 0.78, 0.99), vec3(0.14, 0.74, 0.86), clamp(uMorph - 1.0, 0.0, 1.0));

  float wA = pow(max(0.0, dot(d, normalize(vec3(-0.78, 0.42, 0.46)))), 3.2);
  float wB = pow(max(0.0, dot(d, normalize(vec3(0.74, 0.46, 0.48)))), 3.4);
  col = mix(col, tintA, wA * 0.74);
  col = mix(col, tintB, wB * 0.58);

  float stripTop = smoothstep(0.92, 0.992, 1.0 - abs(d.y - 0.62)) * smoothstep(-0.1, 0.75, d.z + 0.35);
  float stripEdge = smoothstep(0.94, 0.995, 1.0 - abs(d.x - 0.58 * d.y - 0.15)) * smoothstep(0.1, 0.85, d.y + 0.35);
  col += vec3(1.0) * (stripTop * 0.94 + stripEdge * 0.52);
  return col;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float fitScale = clamp(1.0 / max(aspect, 0.64), 1.0, 1.44);
  // On wide desktop viewports, shift the morphing sculpture cleanly to the right stage
  // so left-aligned Keynote typography always stands on spotless uncluttered white
  float desktopShift = smoothstep(0.95, 1.45, aspect) * 0.30;
  vec2 camP = (p - vec2(desktopShift, 0.0)) * fitScale;

  // Background smoothly shifts to cool optical mist during Act 2 Prism, then returns pure white
  float act2Drama = sin(clamp(uMorph, 0.0, 2.0) * 1.5707963);
  vec3 bg = mix(vec3(1.0), vec3(0.955, 0.962, 0.978), act2Drama * 0.7);

  vec3 ro = vec3(0.0, 0.0, 4.22 - act2Drama * 0.22);
  vec3 rd = normalize(vec3(camP, -1.92));

  float b = dot(ro, rd);
  float c = dot(ro, ro) - 1.65 * 1.65;
  float h = b * b - c;

  vec3 col = bg;

  if (h > 0.0) {
    float tMin = max(0.0, -b - sqrt(h));
    float tMax = -b + sqrt(h);
    float t = tMin;
    bool hit = false;

    for (int i = 0; i < 60; i++) {
      vec3 pos = ro + rd * t;
      float d = mapScene(pos);
      if (d < 0.0011) {
        hit = true;
        break;
      }
      t += d * 0.88;
      if (t > tMax) break;
    }

    if (hit) {
      vec3 pos = ro + rd * t;
      vec3 n = calcNormal(pos);
      vec3 v = -rd;
      float ndotv = clamp(dot(n, v), 0.0, 1.0);

      float fresnel = 0.08 + 0.92 * pow(1.0 - ndotv, 3.0);
      float rim = pow(1.0 - ndotv, 4.6);

      vec3 refrR = refract(rd, n, 1.0 / 1.38);
      vec3 refrG = refract(rd, n, 1.0 / 1.48);
      vec3 refrB = refract(rd, n, 1.0 / 1.60);
      vec3 refrCol = vec3(sampleStudioEnv(refrR).r, sampleStudioEnv(refrG).g, sampleStudioEnv(refrB).b);
      vec3 reflCol = sampleStudioEnv(reflect(rd, n));

      vec3 glassCol = mix(refrCol * vec3(0.93, 0.95, 0.99), reflCol, fresnel * 0.82);

      float phase = (1.0 - ndotv) * 5.6 + dot(n, vec3(0.6, 0.5, 0.3)) * 2.5 + uTime * 0.38;
      vec3 prism = 0.55 + 0.45 * cos(phase + vec3(0.0, 2.094, 4.188));
      glassCol = mix(glassCol, glassCol * 0.86 + prism * 0.46, rim * 0.5);

      vec3 keyDir = normalize(vec3(-0.42, 0.82, 0.58));
      float spec1 = pow(max(0.0, dot(n, normalize(keyDir + v))), 230.0);
      glassCol += vec3(1.0) * spec1 * 0.98;

      col = mix(bg, glassCol, smoothstep(0.0, 0.10, ndotv));
    }
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function initV2Keynote(): void {
  const track = document.getElementById('v2-keynote-track');
  const canvas = document.getElementById('v2-keynote-canvas') as HTMLCanvasElement | null;
  const acts = Array.from(document.querySelectorAll<HTMLElement>('[data-keynote-act]'));
  const dots = Array.from(document.querySelectorAll<HTMLElement>('[data-keynote-dot]'));
  if (!track || !canvas) return;

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return;

  const compile = (type: number, source: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  };

  const vert = compile(gl.VERTEX_SHADER, VERT_SRC);
  const frag = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vert || !frag) return;
  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());

  const uResolution = gl.getUniformLocation(program, 'uResolution');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uPointer = gl.getUniformLocation(program, 'uPointer');
  const uHover = gl.getUniformLocation(program, 'uHover');
  const uMorph = gl.getUniformLocation(program, 'uMorph');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionQuery.matches || document.documentElement.dataset.motionPaused === 'true';
  let inViewport = true;

  let width = 1;
  let height = 1;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.floor(rect.width * dpr));
    height = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let targetMorph = 0;
  let smoothMorph = 0;
  let targetX = 0.5;
  let targetY = 0.5;
  let smoothX = 0.5;
  let smoothY = 0.5;
  let targetHover = 0;
  let smoothHover = 0;
  let elapsed = 1.8;
  let lastTs = performance.now();
  let rafId = 0;

  const syncActs = (morphValue: number) => {
    const activeIdx = morphValue < 0.65 ? 0 : morphValue < 1.38 ? 1 : 2;
    acts.forEach((el, idx) => {
      el.dataset.active = String(idx === activeIdx);
    });
    dots.forEach((dot, idx) => {
      dot.dataset.active = String(idx === activeIdx);
    });
  };

  const updateScroll = () => {
    const rect = track.getBoundingClientRect();
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
    targetMorph = progress * 2.0;
    syncActs(targetMorph);
    if (paused) {
      smoothMorph = targetMorph;
      drawFrame();
    }
  };
  updateScroll();
  window.addEventListener('scroll', updateScroll, { passive: true });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX / Math.max(1, window.innerWidth);
      targetY = 1.0 - e.clientY / Math.max(1, window.innerHeight);
      targetHover = 1;
    },
    { passive: true }
  );

  const drawFrame = () => {
    gl.uniform2f(uResolution, width, height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uPointer, smoothX, smoothY);
    gl.uniform1f(uHover, smoothHover);
    gl.uniform1f(uMorph, smoothMorph);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now: number) => {
    const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    elapsed += dt;

    smoothMorph += (targetMorph - smoothMorph) * (1 - Math.exp(-dt * 7.0));
    smoothX += (targetX - smoothX) * (1 - Math.exp(-dt * 5.0));
    smoothY += (targetY - smoothY) * (1 - Math.exp(-dt * 5.0));
    smoothHover += (targetHover - smoothHover) * (1 - Math.exp(-dt * 4.0));

    drawFrame();
    if (!paused && inViewport && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (rafId || paused || !inViewport || document.hidden) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  };
  const stopLoop = () => {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  };

  new IntersectionObserver(
    (entries) => {
      inViewport = Boolean(entries[0]?.isIntersecting);
      if (inViewport) startLoop();
      else stopLoop();
    },
    { threshold: 0.01 }
  ).observe(track);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  window.addEventListener('motion:paused', ((event: CustomEvent<boolean>) => {
    paused = Boolean(event.detail);
    if (paused) {
      stopLoop();
      smoothMorph = targetMorph;
      drawFrame();
    } else {
      startLoop();
    }
  }) as EventListener);

  // Enhance Photography Lightbox with native same-document View Transitions morphing when supported
  const lightbox = document.getElementById('photo-lightbox') as HTMLDialogElement | null;
  const lightboxMedia = lightbox?.querySelector<HTMLElement>('[data-lb-media-frame]');
  if (lightbox && lightboxMedia && 'startViewTransition' in document && !motionQuery.matches) {
    let lastTriggerEl: HTMLElement | null = null;
    document.querySelectorAll<HTMLButtonElement>('[data-photo-trigger]').forEach((btn) => {
      btn.addEventListener(
        'click',
        () => {
          const thumb = btn.querySelector<HTMLElement>('[data-photo-thumb]');
          if (!thumb) return;
          lastTriggerEl = thumb;
          thumb.style.viewTransitionName = 'active-photo-frame';
          requestAnimationFrame(() => {
            thumb.style.viewTransitionName = '';
          });
        },
        { capture: true }
      );
    });

    lightbox.addEventListener('close', () => {
      if (lastTriggerEl) {
        lastTriggerEl.style.viewTransitionName = '';
        lastTriggerEl = null;
      }
    });
  }

  drawFrame();
  startLoop();
}
