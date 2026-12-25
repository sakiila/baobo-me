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

float mapScene(vec3 p) {
  float t = uTime * 0.52;

  // Sculptural tilted coordinate frame responsive to cursor
  vec3 q = p;
  q.xz *= rot2(t * 0.34 + (uPointer.x - 0.5) * 0.72 * uHover);
  q.yz *= rot2(0.58 + sin(t * 0.45) * 0.16 - (uPointer.y - 0.5) * 0.48 * uHover);
  q.xy *= rot2(0.28 + cos(t * 0.32) * 0.10);

  // Subtle organic liquid ripple traveling along the crystal ring
  float angle = atan(q.z, q.x);
  float wave = 0.036 * sin(angle * 3.0 - t * 1.9) + 0.022 * cos(angle * 5.0 + t * 1.3);
  float majorR = 0.76 + 0.04 * sin(angle * 2.0 + t * 1.1);
  float minorR = 0.275 + wave;

  float ring = sdTorus(q, vec2(majorR, minorR));

  // Inner floating liquid core orb gently orbiting inside the aperture
  vec3 corePos = vec3(
    sin(t * 0.85) * 0.18,
    cos(t * 0.72) * 0.15,
    sin(t * 0.64 + 1.2) * 0.16
  );
  float innerOrb = length(q - corePos) - 0.255;

  // Orbiting satin glass droplet that smoothly fuses near the rim
  vec3 satPos = vec3(
    cos(t * 0.95) * 0.98,
    sin(t * 1.15) * 0.36,
    sin(t * 0.95) * 0.72
  );
  float satellite = length(q - satPos) - 0.165;

  // Cursor-attracted optical droplet
  vec3 cursorPos = vec3(
    (uPointer.x - 0.5) * 1.9,
    (uPointer.y - 0.5) * 1.15,
    0.25
  );
  float cursorR = mix(0.001, 0.19, uHover);

  float d = smin(ring, innerOrb, 0.24);
  d = smin(d, satellite, 0.28);
  d = smin(d, length(p - cursorPos) - cursorR, 0.30 * max(uHover, 0.12));

  return d;
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * mapScene(p + e.xyy) +
    e.yyx * mapScene(p + e.yyx) +
    e.yxy * mapScene(p + e.yxy) +
    e.xxx * mapScene(p + e.xxx)
  );
}

// Commercial glass photography light dome:
// crisp white strip softboxes + chromatic Apple Intelligence silk panels + dark negative-fill flags
vec3 sampleStudioEnv(vec3 dir) {
  vec3 d = normalize(dir);
  float up = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

  // Clean pearl studio base
  vec3 col = mix(vec3(0.84, 0.87, 0.93), vec3(0.995, 0.997, 1.0), smoothstep(0.18, 0.85, up));

  // Negative-fill studio flags (essential in glass photography to sculpt crisp dark contours on white)
  float flagLeft = smoothstep(0.68, 0.95, dot(d, normalize(vec3(-0.92, -0.18, -0.35))));
  float flagBottom = smoothstep(0.55, 0.92, -d.y);
  float flagBand = exp(-pow((d.y + 0.08) * 6.8, 2.0)) * smoothstep(-0.2, 0.7, -d.z);
  col = mix(col, vec3(0.16, 0.20, 0.30), flagLeft * 0.62);
  col = mix(col, vec3(0.24, 0.28, 0.38), flagBottom * 0.48);
  col = mix(col, vec3(0.14, 0.18, 0.28), flagBand * 0.55);

  // Vivid yet refined Apple Intelligence chromatic silk bounce panels
  vec3 cobalt = vec3(0.05, 0.48, 0.98);
  vec3 violet = vec3(0.48, 0.34, 0.96);
  vec3 coral = vec3(0.98, 0.38, 0.62);
  vec3 cyan = vec3(0.12, 0.80, 0.94);

  float wCobalt = pow(max(0.0, dot(d, normalize(vec3(-0.78, 0.42, 0.46)))), 3.0);
  float wViolet = pow(max(0.0, dot(d, normalize(vec3(0.74, 0.46, 0.48)))), 3.0);
  float wCoral = pow(max(0.0, dot(d, normalize(vec3(0.76, -0.32, 0.56)))), 3.4);
  float wCyan = pow(max(0.0, dot(d, normalize(vec3(-0.62, -0.44, 0.64)))), 3.2);

  col = mix(col, cobalt, wCobalt * 0.76);
  col = mix(col, violet, wViolet * 0.72);
  col = mix(col, coral, wCoral * 0.54);
  col = mix(col, cyan, wCyan * 0.60);

  // Sleek curved studio strip-light reflections (no dual circular eye blobs)
  float stripTop = smoothstep(0.92, 0.992, 1.0 - abs(d.y - 0.62)) * smoothstep(-0.1, 0.75, d.z + 0.35);
  float stripEdge = smoothstep(0.94, 0.995, 1.0 - abs(d.x - 0.58 * d.y - 0.15)) * smoothstep(0.1, 0.85, d.y + 0.35);
  col += vec3(1.0) * (stripTop * 0.88 + stripEdge * 0.48);

  return col;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  // Responsive camera pullback on portrait mobile screens so sculpture always breathes cleanly
  float mobileScale = clamp(1.0 / max(aspect, 0.55), 1.0, 1.45);
  vec2 camP = p * mobileScale;

  // Serene Apple pearl-white studio backdrop with gentle chromatic light wash
  vec3 bg = mix(vec3(0.948, 0.953, 0.968), vec3(0.992, 0.994, 0.998), smoothstep(-0.55, 0.65, p.y));
  float washBlue = exp(-dot(p - vec2(-0.42, 0.16), p - vec2(-0.42, 0.16)) * 2.2);
  float washIris = exp(-dot(p - vec2(0.42, -0.05), p - vec2(0.42, -0.05)) * 2.4);
  bg = mix(bg, vec3(0.89, 0.94, 1.0), washBlue * 0.55);
  bg = mix(bg, vec3(0.94, 0.91, 1.0), washIris * 0.48);

  // Subtle floor shadow + blue-violet optical caustic projection below sculpture
  vec2 shadowUv = camP - vec2((uPointer.x - 0.5) * 0.08 * uHover, -0.54);
  float shDist = length(shadowUv * vec2(0.92, 3.8));
  float shadow = exp(-shDist * shDist * 3.8);
  bg -= vec3(0.095, 0.105, 0.145) * shadow * 0.58;
  bg += vec3(0.08, 0.42, 0.92) * exp(-shDist * shDist * 10.5) * 0.10;

  vec3 ro = vec3(0.0, 0.02, 4.25);
  vec3 rd = normalize(vec3(camP, -1.95));

  // Fast bounding sphere early-out
  float b = dot(ro, rd);
  float c = dot(ro, ro) - 1.55 * 1.55;
  float h = b * b - c;

  vec3 col = bg;

  if (h > 0.0) {
    float tMin = max(0.0, -b - sqrt(h));
    float tMax = -b + sqrt(h);
    float t = tMin;
    bool hit = false;

    for (int i = 0; i < 56; i++) {
      vec3 pos = ro + rd * t;
      float d = mapScene(pos);
      if (d < 0.0012) {
        hit = true;
        break;
      }
      t += d * 0.90;
      if (t > tMax) break;
    }

    if (hit) {
      vec3 pos = ro + rd * t;
      vec3 n = calcNormal(pos);
      vec3 v = -rd;
      float ndotv = clamp(dot(n, v), 0.0, 1.0);

      // Physical Fresnel & grazing thickness contour
      float fresnel = 0.06 + 0.94 * pow(1.0 - ndotv, 3.4);
      float rim = pow(1.0 - ndotv, 4.6);

      // Stronger RGB chromatic dispersion through thick optical crystal
      vec3 refrR = refract(rd, n, 1.0 / 1.38);
      vec3 refrG = refract(rd, n, 1.0 / 1.48);
      vec3 refrB = refract(rd, n, 1.0 / 1.60);

      vec3 refrCol = vec3(
        sampleStudioEnv(refrR).r,
        sampleStudioEnv(refrG).g,
        sampleStudioEnv(refrB).b
      );

      // Crisp specular reflection with studio negative-fill definition
      vec3 reflDir = reflect(rd, n);
      vec3 reflCol = sampleStudioEnv(reflDir);

      // Subtle internal Beer-Lambert optical tinting for crystalline depth
      vec3 glassDepthTint = mix(vec3(0.92, 0.95, 1.0), vec3(0.72, 0.80, 0.96), pow(1.0 - ndotv, 1.4));
      vec3 glassCol = mix(refrCol * glassDepthTint, reflCol, fresnel * 0.78);

      // Thin-film iridescent prism fringe on curved grazing bevels
      float phase = (1.0 - ndotv) * 5.6 + dot(n, vec3(0.6, 0.5, 0.3)) * 2.6 + uTime * 0.4;
      vec3 prism = 0.55 + 0.45 * cos(phase + vec3(0.0, 2.094, 4.188));
      glassCol = mix(glassCol, glassCol * 0.85 + prism * 0.58, rim * 0.52);

      // Razor-sharp key highlight (small tight exponent so it gleams like real glass, never a blob)
      vec3 keyDir = normalize(vec3(-0.42, 0.82, 0.58));
      float specTight = pow(max(0.0, dot(n, normalize(keyDir + v))), 220.0);
      vec3 rimKey = normalize(vec3(0.75, 0.45, 0.35));
      float specRim = pow(max(0.0, dot(n, normalize(rimKey + v))), 160.0);
      glassCol += vec3(1.0) * (specTight * 0.95 + specRim * 0.45);

      // Soft anti-aliased edge integration
      float edgeAA = smoothstep(0.0, 0.11, ndotv);
      col = mix(bg, glassCol, edgeAA);
    }
  }

  col = clamp(col, 0.0, 1.0);
  fragColor = vec4(col, 1.0);
}
`;

export function initLiquidGlass(): void {
  const canvas = document.getElementById('liquid-glass-canvas') as HTMLCanvasElement | null;
  const stage = document.getElementById('liquid-glass-stage');
  if (!canvas || !stage) return;

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  });

  if (!gl) {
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

  const vert = compile(gl.VERTEX_SHADER, VERT_SRC);
  const frag = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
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

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const uResolution = gl.getUniformLocation(program, 'uResolution');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uPointer = gl.getUniformLocation(program, 'uPointer');
  const uHover = gl.getUniformLocation(program, 'uHover');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionQuery.matches || document.documentElement.dataset.motionPaused === 'true';

  let width = 1;
  let height = 1;
  let stageRect = stage.getBoundingClientRect();

  const resize = () => {
    stageRect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.floor(stageRect.width * dpr));
    height = Math.max(1, Math.floor(stageRect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  };

  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (paused) renderOnce();
  });
  resizeObserver.observe(stage);
  resize();

  let targetX = 0.5;
  let targetY = 0.5;
  let smoothX = 0.5;
  let smoothY = 0.5;
  let targetHover = 0.0;
  let smoothHover = 0.0;
  let elapsed = 2.4;
  let lastTs = performance.now();
  let rafId = 0;

  stage.addEventListener('pointerenter', () => {
    stageRect = stage.getBoundingClientRect();
    targetHover = 1.0;
  });

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    targetX = Math.min(1, Math.max(0, (e.clientX - stageRect.left) / Math.max(1, stageRect.width)));
    targetY = 1.0 - Math.min(1, Math.max(0, (e.clientY - stageRect.top) / Math.max(1, stageRect.height)));
    targetHover = 1.0;
    if (paused) renderOnce();
  });

  stage.addEventListener('pointerleave', () => {
    targetHover = 0.0;
    targetX = 0.5;
    targetY = 0.5;
  });

  const drawFrame = () => {
    gl.uniform2f(uResolution, width, height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uPointer, smoothX, smoothY);
    gl.uniform1f(uHover, smoothHover);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const renderOnce = () => {
    smoothX = targetX;
    smoothY = targetY;
    smoothHover = targetHover;
    drawFrame();
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    elapsed += dt;

    const ease = 1 - Math.exp(-dt * 5.0);
    smoothX += (targetX - smoothX) * ease;
    smoothY += (targetY - smoothY) * ease;
    smoothHover += (targetHover - smoothHover) * (1 - Math.exp(-dt * 3.8));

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

  window.addEventListener('motion:paused', ((event: CustomEvent<boolean>) => {
    paused = Boolean(event.detail);
    if (paused) {
      stopLoop();
      renderOnce();
    } else {
      startLoop();
    }
  }) as EventListener);

  motionQuery.addEventListener('change', (e) => {
    if (e.matches) {
      paused = true;
      document.documentElement.dataset.motionPaused = 'true';
      stopLoop();
      renderOnce();
    }
  });

  renderOnce();
  if (!paused) {
    startLoop();
  }
}
