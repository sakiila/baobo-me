export type OpticalPreset = 'prism' | 'infrared' | 'monochrome';

interface PresetColors {
  a: [number, number, number];
  b: [number, number, number];
  c: [number, number, number];
  base: [number, number, number];
}

const PRESETS: Record<OpticalPreset, PresetColors> = {
  prism: {
    a: [0.36, 0.78, 0.96],
    b: [0.46, 0.45, 0.96],
    c: [0.82, 0.42, 0.92],
    base: [0.02, 0.025, 0.042],
  },
  infrared: {
    a: [0.98, 0.68, 0.36],
    b: [0.95, 0.34, 0.46],
    c: [0.68, 0.38, 0.92],
    base: [0.032, 0.018, 0.028],
  },
  monochrome: {
    a: [0.92, 0.94, 0.98],
    b: [0.58, 0.63, 0.72],
    c: [0.34, 0.38, 0.46],
    base: [0.02, 0.022, 0.028],
  },
};

const VERT_SRC_2 = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC_2 = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerEnergy;
uniform float uScroll;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uBase;

// Compact 2D Simplex-like gradient noise
vec2 hash22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = dot(hash22(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0));
  float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

float grain(vec2 uv, float t) {
  return fract(sin(dot(uv + fract(t * 0.07), vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  // Subtle gravitational lens distortion around the pointer
  vec2 mousePos = (uPointer - 0.5) * vec2(aspect, 1.0);
  vec2 delta = p - mousePos;
  float dist = length(delta);
  float lens = exp(-dist * dist * 5.2) * (0.14 + 0.16 * uPointerEnergy);
  vec2 warpedP = p - delta * lens;

  float t = uTime * 0.11;
  float scrollPhase = uScroll * 1.15;

  // Two-stage domain warping for fluid thin-film interference ribbons
  vec2 q = vec2(
    fbm(warpedP * 1.45 + vec2(t * 0.7, scrollPhase * 0.45)),
    fbm(warpedP * 1.45 + vec2(-t * 0.55 + 4.1, -scrollPhase * 0.35 + 1.8))
  );

  vec2 r = vec2(
    fbm(warpedP * 1.9 + 1.85 * q + vec2(1.3, 6.4) + t * 0.42),
    fbm(warpedP * 1.9 + 1.85 * q + vec2(7.9, 2.3) - t * 0.38)
  );

  float field = fbm(warpedP * 1.65 + 1.6 * r);

  // Thin-film optical caustics (resembles coated camera optics catching darkroom light)
  float caustic = sin((field * 5.4 + length(q) * 3.1 - t * 1.4) * 3.14159);
  float filament = pow(max(0.0, 1.0 - abs(caustic)), 5.5);

  // Top-left and right-mid optical light anchors with richer darkroom depth
  float topGlow = exp(-dot(warpedP - vec2(-0.34 * aspect, 0.26), warpedP - vec2(-0.34 * aspect, 0.26)) * 1.18);
  float midGlow = exp(-dot(warpedP - vec2(0.32 * aspect, -0.04), warpedP - vec2(0.32 * aspect, -0.04)) * 1.32);
  float lowGlow = exp(-dot(warpedP - vec2(0.02 * aspect, -0.42), warpedP - vec2(0.02 * aspect, -0.42)) * 1.65);
  float pointerHalo = exp(-dist * dist * 6.2) * (0.34 + 0.42 * uPointerEnergy);

  vec3 col = uBase;
  col += uColorA * (0.28 * topGlow + 0.21 * smoothstep(-0.22, 0.65, field) * (0.45 + 0.55 * topGlow));
  col += uColorB * (0.26 * midGlow + 0.19 * smoothstep(-0.15, 0.72, q.x));
  col += uColorC * (0.18 * smoothstep(0.02, 0.82, r.y) * (0.45 + 0.55 * (midGlow + lowGlow)));

  // Specular thin-film optical ribbon highlights
  vec3 ribbonTint = mix(uColorA, uColorC, clamp(uv.x * 0.8 + r.x * 0.4, 0.0, 1.0));
  col += ribbonTint * filament * (0.26 + 0.26 * pointerHalo + 0.14 * topGlow);

  // Delicate cursor optical bloom
  col += mix(uColorA, uColorB, 0.45) * pointerHalo * 0.34;

  // Deep radial vignette so foreground typography always stays effortlessly legible
  float vignette = 1.0 - smoothstep(0.36, 1.44, length(p * vec2(0.84, 1.0)));
  col = mix(uBase * 0.9, col, 0.46 + 0.54 * vignette);

  // Anti-banding micro film grain
  col += (grain(gl_FragCoord.xy, uTime) - 0.5) * 0.014;

  fragColor = vec4(max(col, 0.0), 1.0);
}
`;

export function initOpticalCanvas(): void {
  const canvas = document.getElementById('optical-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  });

  if (!gl) {
    // Graceful fallback: the CSS .void-backdrop handles visual aesthetics cleanly
    canvas.style.display = 'none';
    return;
  }

  const compile = (type: number, source: string): WebGLShader | null => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const vert = compile(gl.VERTEX_SHADER, VERT_SRC_2);
  const frag = compile(gl.FRAGMENT_SHADER, FRAG_SRC_2);
  if (!vert || !frag) {
    canvas.style.display = 'none';
    return;
  }

  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    canvas.style.display = 'none';
    return;
  }

  gl.deleteShader(vert);
  gl.deleteShader(frag);
  gl.useProgram(program);

  // Empty VAO is required in WebGL2 even for procedural gl_VertexID fullscreen triangle
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const uResolution = gl.getUniformLocation(program, 'uResolution');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uPointer = gl.getUniformLocation(program, 'uPointer');
  const uPointerEnergy = gl.getUniformLocation(program, 'uPointerEnergy');
  const uScroll = gl.getUniformLocation(program, 'uScroll');
  const uColorA = gl.getUniformLocation(program, 'uColorA');
  const uColorB = gl.getUniformLocation(program, 'uColorB');
  const uColorC = gl.getUniformLocation(program, 'uColorC');
  const uBase = gl.getUniformLocation(program, 'uBase');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionQuery.matches || document.documentElement.dataset.opticsPaused === 'true';

  const getInitialPreset = (): OpticalPreset => {
    const attr = document.documentElement.dataset.optics;
    if (attr === 'infrared' || attr === 'monochrome' || attr === 'prism') return attr;
    return 'prism';
  };

  let targetPreset = PRESETS[getInitialPreset()];
  const currentColors = {
    a: [...targetPreset.a] as [number, number, number],
    b: [...targetPreset.b] as [number, number, number],
    c: [...targetPreset.c] as [number, number, number],
    base: [...targetPreset.base] as [number, number, number],
  };

  let width = 1;
  let height = 1;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.floor(window.innerWidth * dpr));
    height = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  };
  resize();

  let pointerX = 0.56;
  let pointerY = 0.68;
  let smoothX = pointerX;
  let smoothY = pointerY;
  let pointerEnergy = 0.0;
  let scrollProgress = 0.0;
  let smoothScroll = 0.0;
  let elapsed = 14.0;
  let lastTs = performance.now();
  let rafId = 0;

  const updateScroll = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  };
  updateScroll();

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = 1.0 - e.clientY / Math.max(1, window.innerHeight);
      const moveDelta = Math.hypot(nx - pointerX, ny - pointerY);
      pointerX = nx;
      pointerY = ny;
      pointerEnergy = Math.min(1.0, pointerEnergy + moveDelta * 4.2);
      if (paused) renderSingleFrame();
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      updateScroll();
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    resize();
    if (paused) renderSingleFrame();
  });

  const lerp3 = (
    cur: [number, number, number],
    tgt: [number, number, number],
    factor: number
  ) => {
    cur[0] += (tgt[0] - cur[0]) * factor;
    cur[1] += (tgt[1] - cur[1]) * factor;
    cur[2] += (tgt[2] - cur[2]) * factor;
  };

  const drawFrame = () => {
    gl.uniform2f(uResolution, width, height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uPointer, smoothX, smoothY);
    gl.uniform1f(uPointerEnergy, pointerEnergy);
    gl.uniform1f(uScroll, smoothScroll);
    gl.uniform3fv(uColorA, currentColors.a);
    gl.uniform3fv(uColorB, currentColors.b);
    gl.uniform3fv(uColorC, currentColors.c);
    gl.uniform3fv(uBase, currentColors.base);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const renderSingleFrame = () => {
    lerp3(currentColors.a, targetPreset.a, 1);
    lerp3(currentColors.b, targetPreset.b, 1);
    lerp3(currentColors.c, targetPreset.c, 1);
    lerp3(currentColors.base, targetPreset.base, 1);
    smoothX = pointerX;
    smoothY = pointerY;
    smoothScroll = scrollProgress;
    drawFrame();
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    elapsed += dt;

    const pointerEase = 1 - Math.exp(-dt * 5.2);
    smoothX += (pointerX - smoothX) * pointerEase;
    smoothY += (pointerY - smoothY) * pointerEase;
    pointerEnergy *= Math.exp(-dt * 2.8);
    smoothScroll += (scrollProgress - smoothScroll) * (1 - Math.exp(-dt * 6.0));

    const colorEase = 1 - Math.exp(-dt * 4.5);
    lerp3(currentColors.a, targetPreset.a, colorEase);
    lerp3(currentColors.b, targetPreset.b, colorEase);
    lerp3(currentColors.c, targetPreset.c, colorEase);
    lerp3(currentColors.base, targetPreset.base, colorEase);

    drawFrame();

    if (!paused && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (rafId || paused || document.hidden) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const stopLoop = () => {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    } else if (!paused) {
      startLoop();
    }
  });

  window.addEventListener('optics:preset', ((event: CustomEvent<OpticalPreset>) => {
    const next = event.detail;
    if (next && PRESETS[next]) {
      targetPreset = PRESETS[next];
      if (paused) renderSingleFrame();
    }
  }) as EventListener);

  window.addEventListener('optics:paused', ((event: CustomEvent<boolean>) => {
    paused = Boolean(event.detail);
    if (paused) {
      stopLoop();
      renderSingleFrame();
    } else {
      startLoop();
    }
  }) as EventListener);

  motionQuery.addEventListener('change', (e) => {
    if (e.matches) {
      paused = true;
      document.documentElement.dataset.opticsPaused = 'true';
      stopLoop();
      renderSingleFrame();
    }
  });

  // Always paint an immediate initial frame so zero blank flash occurs
  renderSingleFrame();
  if (!paused) {
    startLoop();
  }
}
