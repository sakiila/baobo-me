// Production Hero & Works Engine (Fluid Keynote)
// - 3D WebGL2 raymarched SDF-morphing optical sculpture across 3 Keynote acts
//   (Liquid Crystal Torus -> Faceted Crystal Octahedron -> Resonant Orbital Array)
// - Real-time 3D SDF ferrofluid metaball cursor attraction + 16-node iridescent optical fluid wake
// - Press & hold anywhere on the stage for spring-coupled chromatic charge burst
// - Critically-damped spring magnetic floating preview card on the Obsidian Works index
// - Progressive View Transitions enhancement for the Photography EXIF lightbox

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
uniform float uMorph;     // 0.0 -> 2.0
uniform float uCharge;    // 0.0 -> 1.0 (press & hold energy swell)
uniform vec3 uTrail[16];  // xy = uv, z = energy (0..1)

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

// Compute cursor 3D attractor in sculpture local space so ferrofluid stretches right toward the pointer
vec3 getAttractorPos() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float desktopShift = smoothstep(0.95, 1.45, aspect) * 0.30;
  vec2 p = (uPointer - 0.5) * vec2(aspect, 1.0) - vec2(desktopShift, 0.0);
  vec2 clamped = clamp(p * 1.95, vec2(-1.45, -1.05), vec2(1.45, 1.05));
  return vec3(clamped.x, clamped.y, 0.36 + uCharge * 0.25);
}

float mapScene(vec3 p) {
  float t = uTime * 0.55;
  vec3 q = p;
  q.xz *= rot2(t * 0.34 + uMorph * 1.65 + (uPointer.x - 0.5) * 0.55 * uHover);
  q.yz *= rot2(0.45 + uMorph * 0.52 + sin(t * 0.42) * 0.14 - (uPointer.y - 0.5) * 0.38 * uHover);

  float ripple = (0.025 + 0.055 * uCharge) * sin(p.x * 7.0 + t * 4.0) * cos(p.y * 6.5 - t * 3.2);

  // Act 1: Liquid Mercury Crystal Torus
  float angle = atan(q.z, q.x);
  float dTorus = sdTorus(q, vec2(0.75 + uCharge * 0.08, 0.26 + 0.032 * sin(angle * 3.0 - t * 2.0)));
  dTorus = smin(dTorus, length(q - vec3(sin(t * 1.1) * 0.22, cos(t * 0.9) * 0.16, 0.0)) - 0.24, 0.28);

  // Act 2: Beveled Liquid-Crystal Octahedron Prism + orbiting mercury drops
  vec3 qp = q;
  qp.xy *= rot2(0.35 + t * 0.25);
  float dPrism = sdOctahedron(qp, 1.16 + uCharge * 0.09) - 0.085;
  vec3 dropA = vec3(cos(t * 1.3) * 0.85, sin(t * 1.1) * 0.52, sin(t * 1.3) * 0.65);
  dPrism = smin(dPrism, length(q - dropA) - 0.19, 0.34);

  // Act 3: 4-Node Liquid Orbital Constellation
  vec3 o1 = vec3(cos(t * 0.95) * 0.74, sin(t * 0.75) * 0.36, sin(t * 0.95) * 0.58);
  vec3 o2 = vec3(cos(t * 0.95 + 2.094) * 0.74, sin(t * 0.75 + 2.094) * 0.36, sin(t * 0.95 + 2.094) * 0.58);
  vec3 o3 = vec3(cos(t * 0.95 + 4.188) * 0.74, sin(t * 0.75 + 4.188) * 0.36, sin(t * 0.95 + 4.188) * 0.58);
  float dOrbs = smin(length(q) - (0.36 + uCharge * 0.08), length(q - o1) - 0.29, 0.34);
  dOrbs = smin(dOrbs, length(q - o2) - 0.27, 0.34);
  dOrbs = smin(dOrbs, length(q - o3) - 0.26, 0.34);

  float m1 = smoothstep(0.0, 1.0, clamp(uMorph, 0.0, 1.0));
  float m2 = smoothstep(0.0, 1.0, clamp(uMorph - 1.0, 0.0, 1.0));
  float d = mix(mix(dTorus, dPrism, m1), dOrbs, m2) + ripple;

  // Live 3D ferrofluid metaball attraction — activates only in the right-hand sculpture zone so all 3 Hero acts stay spotless
  if (uHover > 0.02) {
    vec3 attr = getAttractorPos();
    float rightZone = smoothstep(0.47, 0.57, uPointer.x);
    float prox = smoothstep(1.32, 0.72, length(attr.xy)) * rightZone;
    float strength = uHover * prox;
    if (strength > 0.01) {
      float cursorR = mix(0.01, 0.24 + uCharge * 0.12, strength);
      float dCursor = length(p - attr) - cursorR;
      d = smin(d, dCursor, 0.48 * strength);
    }
  }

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

vec3 sampleOpalStudio(vec3 dir) {
  vec3 d = normalize(dir);
  float up = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(vec3(0.84, 0.87, 0.94), vec3(1.0), smoothstep(0.14, 0.86, up));

  float flagL = smoothstep(0.60, 0.94, dot(d, normalize(vec3(-0.92, -0.16, -0.34))));
  float flagB = exp(-pow((d.y + 0.06) * 7.5, 2.0)) * smoothstep(-0.2, 0.72, -d.z);
  col = mix(col, vec3(0.07, 0.09, 0.16), flagL * 0.78);
  col = mix(col, vec3(0.07, 0.09, 0.15), flagB * 0.68);

  float w1 = pow(max(0.0, dot(d, normalize(vec3(-0.76, 0.44, 0.48)))), 2.8);
  float w2 = pow(max(0.0, dot(d, normalize(vec3(0.75, 0.40, 0.52)))), 3.0);
  float w3 = pow(max(0.0, dot(d, normalize(vec3(0.18, -0.68, 0.70)))), 3.2);
  col = mix(col, vec3(0.04, 0.46, 1.0), w1 * 0.76);
  col = mix(col, vec3(0.24, 0.82, 0.96), w2 * 0.64);
  col = mix(col, vec3(0.56, 0.42, 1.0), w3 * (0.48 + 0.36 * uCharge));

  float stripTop = smoothstep(0.92, 0.992, 1.0 - abs(d.y - 0.60)) * smoothstep(-0.1, 0.75, d.z + 0.35);
  float stripEdge = smoothstep(0.94, 0.995, 1.0 - abs(d.x - 0.55 * d.y - 0.15)) * smoothstep(0.1, 0.85, d.y + 0.35);
  col += vec3(1.0) * (stripTop * 0.98 + stripEdge * 0.62);
  return col;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float fitScale = clamp(1.0 / max(aspect, 0.64), 1.0, 1.44);
  float desktopShift = smoothstep(0.95, 1.45, aspect) * 0.30;
  // On portrait mobile viewports, gently offset the sculpture slightly lower so Hero text stays unobstructed
  float mobileYShift = (1.0 - smoothstep(0.72, 0.95, aspect)) * -0.18;
  vec2 camP = (p - vec2(desktopShift, mobileYShift)) * fitScale;

  // 16-node iridescent optical fluid wake field
  float wake = 0.0;
  vec2 wakeGrad = vec2(0.0);
  for (int i = 0; i < 16; i++) {
    vec3 node = uTrail[i];
    if (node.z > 0.005) {
      vec2 diff = (uv - node.xy) * vec2(aspect, 1.0);
      float r2 = dot(diff, diff);
      float rad = 0.012 + float(i) * 0.0022;
      float g = exp(-r2 / rad) * node.z;
      wake += g;
      wakeGrad += diff * g * 10.0;
    }
  }

  float actShift = sin(clamp(uMorph, 0.0, 2.0) * 1.5707963);
  vec3 bg = mix(vec3(1.0), vec3(0.958, 0.966, 0.988), actShift * 0.75);

  // Subtle ambient iridescent caustic ribbon behind sculpture
  float caustic = sin(camP.x * 3.8 + uTime * 0.6 + sin(camP.y * 3.2 - uTime * 0.45)) * 0.5 + 0.5;
  float causticMask = exp(-length(camP) * 1.4) * 0.075;
  vec3 causticTint = 0.55 + 0.45 * cos(caustic * 3.2 + uTime * 0.5 + vec3(0.0, 2.0, 4.0));
  bg = mix(bg, mix(vec3(0.92, 0.96, 1.0), causticTint, 0.55), causticMask);

  if (wake > 0.005) {
    float wakeClamped = clamp(wake * 0.65, 0.0, 1.0);
    float phaseW = wake * 4.2 + length(wakeGrad) * 1.8 - uTime * 1.4;
    vec3 opal = 0.62 + 0.38 * cos(phaseW + vec3(0.2, 1.8, 3.6));
    float specW = pow(clamp(length(wakeGrad) * 0.85, 0.0, 1.0), 2.5);
    bg = mix(bg, mix(vec3(0.86, 0.92, 1.0), opal, 0.72), wakeClamped * 0.52);
    bg += vec3(1.0) * specW * wakeClamped * 0.35;
  }

  float mobilePullBack = (1.0 - smoothstep(0.72, 0.95, aspect)) * 0.55;
  vec3 ro = vec3(0.0, 0.0, 4.22 + mobilePullBack - uCharge * 0.24);
  vec3 rd = normalize(vec3(camP + wakeGrad * 0.015, -1.92));

  float b = dot(ro, rd);
  float c = dot(ro, ro) - 2.15 * 2.15;
  float h = b * b - c;

  vec3 col = bg;

  if (h > 0.0) {
    float tMin = max(0.0, -b - sqrt(h));
    float tMax = -b + sqrt(h);
    float t = tMin;
    bool hit = false;

    for (int i = 0; i < 64; i++) {
      vec3 pos = ro + rd * t;
      float d = mapScene(pos);
      if (d < 0.0012) {
        hit = true;
        break;
      }
      t += d * 0.85;
      if (t > tMax) break;
    }

    if (hit) {
      vec3 pos = ro + rd * t;
      vec3 n = calcNormal(pos);
      vec3 v = -rd;
      float ndotv = clamp(dot(n, v), 0.0, 1.0);
      float fresnel = 0.07 + 0.93 * pow(1.0 - ndotv, 2.7);
      float rim = pow(1.0 - ndotv, 3.8);

      vec3 refrR = refract(rd, n, 1.0 / 1.36);
      vec3 refrG = refract(rd, n, 1.0 / 1.48);
      vec3 refrB = refract(rd, n, 1.0 / 1.62);
      vec3 refrCol = vec3(sampleOpalStudio(refrR).r, sampleOpalStudio(refrG).g, sampleOpalStudio(refrB).b);
      vec3 reflCol = sampleOpalStudio(reflect(rd, n));

      vec3 glassCol = mix(refrCol * vec3(0.94, 0.96, 1.0), reflCol, fresnel * 0.86);

      float phase = (1.0 - ndotv) * (6.8 + uCharge * 4.5) + dot(n, vec3(0.5, 0.7, 0.4)) * 3.0 + uTime * 0.6;
      vec3 soap = 0.56 + 0.44 * cos(phase + vec3(0.0, 2.094, 4.188));
      glassCol = mix(glassCol, glassCol * 0.80 + soap * 0.58, rim * (0.58 + uCharge * 0.34));

      vec3 keyDir = normalize(vec3(-0.42, 0.82, 0.58));
      float spec = pow(max(0.0, dot(n, normalize(keyDir + v))), 240.0);
      glassCol += vec3(1.0) * spec * (1.05 + uCharge * 0.45);

      col = mix(bg, glassCol, smoothstep(0.0, 0.09, ndotv));
    }
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function initFluidKeynote(): void {
  const track = document.getElementById('keynote-track');
  const canvas = document.getElementById('keynote-canvas') as HTMLCanvasElement | null;
  if (!track || !canvas) return;

  const acts = Array.from(track.querySelectorAll<HTMLElement>('[data-keynote-act]'));
  const dots = Array.from(track.querySelectorAll<HTMLElement>('[data-keynote-dot]'));

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionQuery.matches || document.documentElement.dataset.motionPaused === 'true';
  let inViewport = true;

  const TRAIL_LEN = 16;
  const trailData = new Float32Array(TRAIL_LEN * 3);
  for (let i = 0; i < TRAIL_LEN; i++) {
    trailData[i * 3] = 0.65;
    trailData[i * 3 + 1] = 0.5;
    trailData[i * 3 + 2] = 0;
  }

  let targetMorph = 0;
  let smoothMorph = 0;
  let targetX = 0.68;
  let targetY = 0.5;
  let smoothX = 0.68;
  let smoothY = 0.5;
  let targetHover = 0;
  let smoothHover = 0;
  let holding = false;
  let charge = 0;
  let chargeVel = 0;
  let elapsed = 2.0;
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

  if (gl) {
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
    const program = gl.createProgram();
    if (vert && frag && program) {
      gl.attachShader(program, vert);
      gl.attachShader(program, frag);
      gl.linkProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);

      if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.useProgram(program);
        gl.bindVertexArray(gl.createVertexArray());

        const uRes = gl.getUniformLocation(program, 'uResolution');
        const uTime = gl.getUniformLocation(program, 'uTime');
        const uPointer = gl.getUniformLocation(program, 'uPointer');
        const uHover = gl.getUniformLocation(program, 'uHover');
        const uMorph = gl.getUniformLocation(program, 'uMorph');
        const uCharge = gl.getUniformLocation(program, 'uCharge');
        const uTrail = gl.getUniformLocation(program, 'uTrail[0]');

        let width = 1;
        let height = 1;
        const resize = () => {
          const rect = canvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          width = Math.max(1, Math.floor(rect.width * dpr));
          height = Math.max(1, Math.floor(rect.height * dpr));
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
        };
        new ResizeObserver(resize).observe(canvas);
        resize();

        const drawFrame = () => {
          gl.uniform2f(uRes, width, height);
          gl.uniform1f(uTime, elapsed);
          gl.uniform2f(uPointer, smoothX, smoothY);
          gl.uniform1f(uHover, smoothHover);
          gl.uniform1f(uMorph, smoothMorph);
          gl.uniform1f(uCharge, Math.max(0, charge));
          gl.uniform3fv(uTrail, trailData);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        let trailTick = 0;
        const tick = (now: number) => {
          const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
          lastTs = now;
          elapsed += dt;
          trailTick += dt;

          smoothMorph += (targetMorph - smoothMorph) * (1 - Math.exp(-dt * 7.5));
          smoothX += (targetX - smoothX) * (1 - Math.exp(-dt * 9.0));
          smoothY += (targetY - smoothY) * (1 - Math.exp(-dt * 9.0));
          smoothHover += (targetHover - smoothHover) * (1 - Math.exp(-dt * 4.5));

          const chargeTarget = holding ? 1.0 : 0.0;
          const omega = holding ? 6.5 : 14.0;
          const damp = holding ? 1.8 * omega : 1.15 * omega;
          chargeVel += ((chargeTarget - charge) * omega * omega - chargeVel * damp) * dt;
          charge += chargeVel * dt;

          window.dispatchEvent(new CustomEvent('hero:charge', { detail: Math.max(0, charge) }));

          if (trailTick >= 0.022) {
            trailTick = 0;
            for (let i = TRAIL_LEN - 1; i > 0; i--) {
              trailData[i * 3] = trailData[(i - 1) * 3];
              trailData[i * 3 + 1] = trailData[(i - 1) * 3 + 1];
              trailData[i * 3 + 2] = trailData[(i - 1) * 3 + 2] * 0.87;
            }
            const speed = Math.hypot(targetX - smoothX, targetY - smoothY);
            trailData[0] = smoothX;
            trailData[1] = smoothY;
            trailData[2] = targetHover > 0.5 ? Math.min(1, 0.25 + speed * 8.5 + (holding ? 0.55 : 0)) : 0;
          } else {
            for (let i = 0; i < TRAIL_LEN; i++) {
              trailData[i * 3 + 2] *= Math.exp(-dt * 1.4);
            }
          }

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
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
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

        track.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch') return;
          const rect = canvas.getBoundingClientRect();
          targetX = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
          targetY = 1.0 - Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
          targetHover = 1;
        });

        track.addEventListener('pointerleave', () => {
          targetHover = 0;
          holding = false;
        });

        track.addEventListener('pointerdown', (e) => {
          if ((e.target as HTMLElement)?.closest('a, button, h1, p')) return;
          holding = true;
        });

        window.addEventListener('pointerup', () => {
          holding = false;
        });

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

        drawFrame();
        startLoop();
      }
    }
  }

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

  // Critically-damped spring magnetic preview window on the Obsidian Works stage
  const list = document.getElementById('works-list');
  const floater = document.getElementById('works-floating-preview');
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  if (!list || !floater || !isFinePointer || motionQuery.matches) return;

  const nameEl = floater.querySelector<HTMLElement>('[data-fp-name]');
  const domainEl = floater.querySelector<HTMLElement>('[data-fp-domain]');
  const sloganEl = floater.querySelector<HTMLElement>('[data-fp-slogan]');
  const tagEl = floater.querySelector<HTMLElement>('[data-fp-tag]');
  const glowEl = floater.querySelector<HTMLElement>('[data-fp-glow]');

  let active = false;
  let targetFX = 0;
  let targetFY = 0;
  let curFX = 0;
  let curFY = 0;
  let velFX = 0;
  let velFY = 0;
  let fRaf = 0;
  let fLast = performance.now();

  const computePos = (clientX: number, clientY: number) => {
    const cardW = 288;
    const cardH = 212;
    const x = Math.min(window.innerWidth - cardW - 24, Math.max(24, clientX + 44));
    const preferAbove = clientY > cardH + 96;
    const y = preferAbove
      ? Math.max(76, clientY - cardH - 26)
      : Math.min(window.innerHeight - cardH - 24, clientY + 34);
    return { x, y };
  };

  const stepFloat = (now: number) => {
    const dt = Math.min(0.04, Math.max(0.001, (now - fLast) / 1000));
    fLast = now;
    const omega = 12.5;
    const damp = 2 * omega;
    velFX += ((targetFX - curFX) * omega * omega - velFX * damp) * dt;
    velFY += ((targetFY - curFY) * omega * omega - velFY * damp) * dt;
    curFX += velFX * dt;
    curFY += velFY * dt;
    const tilt = Math.max(-7, Math.min(7, velFX * 0.015));
    floater.style.transform = `translate3d(${curFX.toFixed(1)}px, ${curFY.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg)`;

    if (active || Math.hypot(targetFX - curFX, targetFY - curFY) > 0.3) {
      fRaf = requestAnimationFrame(stepFloat);
    } else {
      fRaf = 0;
    }
  };

  list.querySelectorAll<HTMLElement>('[data-work-row]').forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      if (nameEl) nameEl.textContent = row.dataset.name || '';
      if (domainEl) domainEl.textContent = row.dataset.domain || '';
      if (sloganEl) sloganEl.textContent = row.dataset.slogan || '';
      if (tagEl) tagEl.textContent = row.dataset.tag || '';
      if (glowEl) glowEl.style.background = row.dataset.glow || '';
      const pos = computePos(e.clientX, e.clientY);
      if (!active) {
        curFX = pos.x;
        curFY = pos.y;
        velFX = 0;
        velFY = 0;
      }
      targetFX = pos.x;
      targetFY = pos.y;
      active = true;
      floater.dataset.visible = 'true';
      if (!fRaf) {
        fLast = performance.now();
        fRaf = requestAnimationFrame(stepFloat);
      }
    });
  });

  list.addEventListener('pointermove', (e) => {
    if (!active) return;
    const pos = computePos(e.clientX, e.clientY);
    targetFX = pos.x;
    targetFY = pos.y;
    if (!fRaf) {
      fLast = performance.now();
      fRaf = requestAnimationFrame(stepFloat);
    }
  });

  list.addEventListener('pointerleave', () => {
    active = false;
    floater.dataset.visible = 'false';
  });
}
