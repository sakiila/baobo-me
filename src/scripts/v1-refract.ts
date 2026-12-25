// Direction 1 (Refract): Real-time 3D WebGL2 raymarched Liquid Glass sculpture
// physically refracting & dispersing live high-DPI rendered "Bob Bao" typography behind it.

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
uniform float uScroll;
uniform sampler2D uTextTex;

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
  float t = uTime * 0.48;

  // Center of sculpture drifts gracefully across the typography plane
  vec2 drift = vec2(
    (uPointer.x - 0.5) * 0.98 * uHover + sin(t * 0.55) * 0.34 * (1.0 - 0.6 * uHover),
    (uPointer.y - 0.5) * 0.44 * uHover + cos(t * 0.48) * 0.07
  );

  vec3 q = p - vec3(drift.x, drift.y, 0.0);
  q.xz *= rot2(t * 0.36 + (uPointer.x - 0.5) * 0.85 * uHover + uScroll * 1.1);
  q.yz *= rot2(0.56 + sin(t * 0.42) * 0.16 - (uPointer.y - 0.5) * 0.55 * uHover);
  q.xy *= rot2(0.20 + cos(t * 0.30) * 0.10);

  float angle = atan(q.z, q.x);
  float wave = 0.028 * sin(angle * 3.0 - t * 1.75) + 0.018 * cos(angle * 5.0 + t * 1.2);
  float ring = sdTorus(q, vec2(0.76 + 0.025 * sin(angle * 2.0 + t), 0.215 + wave));

  // Orbiting magnifying crystal droplet offset from torus aperture so center stays crystal-clear
  vec3 corePos = vec3(sin(t * 0.82) * 0.30, cos(t * 0.68) * 0.22, sin(t * 0.60 + 1.1) * 0.20);
  float core = length(q - corePos) - 0.155;

  // Orbiting droplet near rim
  vec3 satPos = vec3(cos(t * 0.88) * 0.96, sin(t * 1.05) * 0.26, sin(t * 0.88) * 0.60);
  float sat = length(q - satPos) - 0.125;

  float d = smin(ring, core, 0.20);
  d = smin(d, sat, 0.24);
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

vec3 sampleBackdrop(vec2 uv) {
  vec2 clamped = clamp(uv, 0.002, 0.998);
  return texture(uTextTex, vec2(clamped.x, 1.0 - clamped.y)).rgb;
}

vec3 sampleEnvReflection(vec3 dir) {
  vec3 d = normalize(dir);
  float up = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(vec3(0.86, 0.89, 0.94), vec3(1.0), smoothstep(0.18, 0.85, up));

  // Studio negative-fill flags
  float flagL = smoothstep(0.65, 0.95, dot(d, normalize(vec3(-0.92, -0.18, -0.35))));
  float flagBand = exp(-pow((d.y + 0.08) * 7.0, 2.0)) * smoothstep(-0.2, 0.7, -d.z);
  col = mix(col, vec3(0.08, 0.10, 0.16), flagL * 0.68);
  col = mix(col, vec3(0.09, 0.11, 0.18), flagBand * 0.55);

  // Subtle cobalt + ice optical coating highlights
  float wBlue = pow(max(0.0, dot(d, normalize(vec3(-0.76, 0.42, 0.48)))), 3.2);
  float wIce = pow(max(0.0, dot(d, normalize(vec3(0.74, 0.46, 0.48)))), 3.4);
  col = mix(col, vec3(0.04, 0.44, 0.96), wBlue * 0.62);
  col = mix(col, vec3(0.42, 0.78, 1.0), wIce * 0.52);

  // Crisp studio strip lights
  float strip = smoothstep(0.92, 0.992, 1.0 - abs(d.y - 0.62)) * smoothstep(-0.1, 0.75, d.z + 0.35);
  col += vec3(1.0) * strip * 0.95;
  return col;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float fitScale = clamp(1.0 / max(aspect, 0.68), 1.0, 1.48);
  vec2 camP = p * fitScale;

  // Background is the real high-DPI giant "Bob Bao" typography plane on pure #ffffff
  vec3 bg = sampleBackdrop(uv);

  // Soft cast shadow on the typography plane underneath the floating glass lens
  vec2 drift = vec2(
    (uPointer.x - 0.5) * 0.36 * uHover,
    -0.36 + (uPointer.y - 0.5) * 0.14 * uHover
  );
  float shDist = length((camP - drift) * vec2(0.85, 4.6));
  bg *= 1.0 - exp(-shDist * shDist * 4.5) * 0.08;

  vec3 ro = vec3(0.0, 0.0, 4.02 + uScroll * 0.4);
  vec3 rd = normalize(vec3(camP, -1.85));

  vec3 col = bg;

  // Bounding sphere wide enough to cover pointer drift range
  float b = dot(ro, rd);
  float c = dot(ro, ro) - 2.35 * 2.35;
  float h = b * b - c;

  if (h > 0.0) {
    float tMin = max(0.0, -b - sqrt(h));
    float tMax = -b + sqrt(h);
    float t = tMin;
    bool hit = false;

    for (int i = 0; i < 60; i++) {
      vec3 pos = ro + rd * t;
      float d = mapScene(pos);
      if (d < 0.0012) {
        hit = true;
        break;
      }
      t += d * 0.9;
      if (t > tMax) break;
    }

    if (hit) {
      vec3 pos = ro + rd * t;
      vec3 n = calcNormal(pos);
      vec3 v = -rd;
      float ndotv = clamp(dot(n, v), 0.0, 1.0);
      float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 2.6);
      float rim = pow(1.0 - ndotv, 4.0);

      // Authentic crown-glass chromatic dispersion (tight Abbe-number spread, crisp optical fringes)
      vec3 refrR = refract(rd, n, 1.0 / 1.44);
      vec3 refrG = refract(rd, n, 1.0 / 1.48);
      vec3 refrB = refract(rd, n, 1.0 / 1.52);

      // Project refracted rays onto the typography plane behind the sculpture
      vec2 offsetR = refrR.xy * (0.145 / max(aspect, 0.7)) * vec2(1.0, aspect);
      vec2 offsetG = refrG.xy * (0.162 / max(aspect, 0.7)) * vec2(1.0, aspect);
      vec2 offsetB = refrB.xy * (0.180 / max(aspect, 0.7)) * vec2(1.0, aspect);

      vec3 refractedText = vec3(
        sampleBackdrop(uv + offsetR).r,
        sampleBackdrop(uv + offsetG).g,
        sampleBackdrop(uv + offsetB).b
      );

      // Crystal-clear front transmission + sculpted liquid-silver studio reflections along curved rims
      vec3 envRefl = sampleEnvReflection(reflect(rd, n));
      vec3 glassTint = mix(vec3(0.97, 0.985, 1.0), vec3(0.76, 0.83, 0.94), pow(1.0 - ndotv, 1.4));
      vec3 glassCol = mix(refractedText * glassTint, envRefl, fresnel * 0.78);

      // Subtle cool studio edge contour so the sculpture silhouette stays crisp against pure white
      glassCol = mix(glassCol, vec3(0.14, 0.18, 0.28), pow(1.0 - ndotv, 5.2) * 0.34);

      // Delicate thin-film prism fringe along sharp curved bevels
      float phase = (1.0 - ndotv) * 5.2 + dot(n, vec3(0.6, 0.5, 0.3)) * 2.2 + uTime * 0.35;
      vec3 prism = 0.55 + 0.45 * cos(phase + vec3(0.0, 2.094, 4.188));
      glassCol = mix(glassCol, glassCol * 0.9 + prism * 0.32, rim * 0.42);

      // Crisp specular highlights
      vec3 keyDir = normalize(vec3(-0.42, 0.82, 0.58));
      float spec1 = pow(max(0.0, dot(n, normalize(keyDir + v))), 220.0);
      vec3 rimKey = normalize(vec3(0.75, 0.45, 0.35));
      float spec2 = pow(max(0.0, dot(n, normalize(rimKey + v))), 160.0);
      glassCol += vec3(1.0) * (spec1 * 0.98 + spec2 * 0.45);

      float edgeAA = smoothstep(0.0, 0.10, ndotv);
      col = mix(bg, glassCol, edgeAA);
    }
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function initV1Refract(): void {
  const canvas = document.getElementById('v1-refract-canvas') as HTMLCanvasElement | null;
  const stage = document.getElementById('v1-refract-stage');
  if (!canvas || !stage) return;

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

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  // Offscreen Canvas2D renders crisp monumental "Bob Bao" typography into WebGL texture
  const textCanvas = document.createElement('canvas');
  const textCtx = textCanvas.getContext('2d');
  const textTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, textTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uResolution = gl.getUniformLocation(program, 'uResolution');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uPointer = gl.getUniformLocation(program, 'uPointer');
  const uHover = gl.getUniformLocation(program, 'uHover');
  const uScroll = gl.getUniformLocation(program, 'uScroll');
  const uTextTex = gl.getUniformLocation(program, 'uTextTex');
  gl.uniform1i(uTextTex, 0);

  let width = 1;
  let height = 1;
  let stageRect = stage.getBoundingClientRect();

  const paintTypographyTexture = () => {
    if (!textCtx) return;
    textCanvas.width = width;
    textCanvas.height = height;

    textCtx.fillStyle = '#ffffff';
    textCtx.fillRect(0, 0, width, height);

    const isMobile = stageRect.width < 640;
    // Scale giant display font to span ~84% of the stage width dramatically
    const fontSize = Math.round(
      isMobile ? Math.min(width * 0.21, height * 0.24) : Math.min(width * 0.175, height * 0.42)
    );

    textCtx.fillStyle = '#111113';
    textCtx.textAlign = 'center';
    textCtx.textBaseline = 'middle';
    textCtx.font = `500 ${fontSize}px "Space Grotesk Variable", -apple-system, BlinkMacSystemFont, sans-serif`;

    // Slight custom letter tightening via manual character draw or letterSpacing where supported
    if ('letterSpacing' in textCtx) {
      (textCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${Math.round(-fontSize * 0.042)}px`;
    }
    textCtx.fillText('Bob Bao', width * 0.5, height * 0.47);

    // Subtle crisp subline directly beneath giant mark
    const subSize = Math.max(18, Math.round(fontSize * 0.115));
    if ('letterSpacing' in textCtx) {
      (textCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '-0.2px';
    }
    textCtx.fillStyle = '#585860';
    textCtx.font = `400 ${subSize}px "Inter Variable", -apple-system, BlinkMacSystemFont, sans-serif`;
    textCtx.fillText(
      'Software engineer, designer, and photographer.',
      width * 0.5,
      height * 0.47 + fontSize * 0.54
    );

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
  };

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
    paintTypographyTexture();
  };

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionQuery.matches || document.documentElement.dataset.motionPaused === 'true';
  let inViewport = true;

  let targetX = 0.5;
  let targetY = 0.5;
  let posX = 0.5;
  let posY = 0.5;
  let velX = 0;
  let velY = 0;
  let targetHover = 0;
  let smoothHover = 0;
  let targetScroll = 0;
  let smoothScroll = 0;
  let elapsed = 2.1;
  let lastTs = performance.now();
  let rafId = 0;

  const drawFrame = () => {
    gl.uniform2f(uResolution, width, height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uPointer, posX, posY);
    gl.uniform1f(uHover, smoothHover);
    gl.uniform1f(uScroll, smoothScroll);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const renderOnce = () => {
    posX = targetX;
    posY = targetY;
    velX = 0;
    velY = 0;
    smoothHover = targetHover;
    smoothScroll = targetScroll;
    drawFrame();
  };

  resize();
  // Re-paint crisp webfont texture once Space Grotesk finishes loading
  document.fonts?.ready.then(() => {
    paintTypographyTexture();
    if (paused) renderOnce();
  });

  const ro = new ResizeObserver(() => {
    resize();
    if (paused) renderOnce();
  });
  ro.observe(stage);

  window.addEventListener(
    'scroll',
    () => {
      targetScroll = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight)));
    },
    { passive: true }
  );

  stage.addEventListener('pointerenter', () => {
    stageRect = stage.getBoundingClientRect();
    targetHover = 1;
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    targetX = Math.min(1, Math.max(0, (e.clientX - stageRect.left) / Math.max(1, stageRect.width)));
    targetY = 1.0 - Math.min(1, Math.max(0, (e.clientY - stageRect.top) / Math.max(1, stageRect.height)));
    targetHover = 1;
    if (paused) renderOnce();
  });
  stage.addEventListener('pointerleave', () => {
    targetHover = 0;
    targetX = 0.5;
    targetY = 0.5;
  });

  const tick = (now: number) => {
    const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    elapsed += dt;

    const omega = 5.8;
    const damp = 2.0 * omega;
    velX += ((targetX - posX) * omega * omega - velX * damp) * dt;
    velY += ((targetY - posY) * omega * omega - velY * damp) * dt;
    posX += velX * dt;
    posY += velY * dt;

    smoothHover += (targetHover - smoothHover) * (1 - Math.exp(-dt * 4.0));
    smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-dt * 5.0));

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
  ).observe(stage);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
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

  renderOnce();
  startLoop();
}
