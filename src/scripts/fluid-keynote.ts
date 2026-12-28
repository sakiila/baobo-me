// Inner and outer radii of the ribbon in its resting pose, every 7.5 degrees
// counterclockwise from the right. Values are in thousandths of the image radius.
const inner = [
  456, 477, 504, 488, 451, 424, 405, 389, 378, 373, 372, 376, 383, 396, 383, 376, 375, 352, 332, 317, 309,
  309, 313, 322, 341, 364, 399, 447, 509, 507, 483, 469, 459, 427, 373, 337, 311, 295, 285, 281, 279, 284,
  297, 313, 340, 380, 435, 447,
];
const outer = [
  917, 943, 957, 965, 973, 981, 987, 997, 1006, 1011, 994, 946, 858, 748, 691, 670, 668, 679, 703, 738, 780,
  821, 856, 877, 909, 947, 979, 1002, 1008, 992, 938, 946, 973, 987, 979, 947, 890, 833, 807, 809, 823, 844,
  869, 895, 907, 906, 885, 890,
];

// Closed Catmull-Rom spline, including the join at 2π.
function radius(samples: number[], position: number): number {
  const i = Math.floor(position);
  const t = position - i;
  const at = (offset: number) => samples[(i + offset + samples.length) % samples.length];
  const a = at(-1),
    b = at(0),
    c = at(1),
    d = at(2);
  return (2 * b + t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) / 2000;
}

// Three surfaces with the same vertex correspondence. Each stores position
// and two tangents, so the GPU can derive the normal of the *intermediate*
// surface without recomputing the geometry on every scroll event.
function makeGlass() {
  const rings = inner.length * 6;
  const sides = 128;
  const pole = 54;
  const stride = 27;
  const vertices = new Float32Array(rings * sides * stride);
  const indices = new Uint16Array(rings * sides * 6);
  const vertex = (i: number, j: number) => ((i + rings) % rings) * sides + ((j + sides) % sides);
  const power = 24;

  for (let i = 0; i < rings; i++) {
    const angle = (i * 2 * Math.PI) / rings;
    const x = Math.cos(angle),
      y = Math.sin(angle);
    const lo = radius(inner, (i * inner.length) / rings);
    const hi = radius(outer, (i * outer.length) / rings);
    const depth = 0.26 * Math.cos(angle + 0.71) + 0.095 * Math.sin(2 * angle + 0.3);
    const twist = 0.1 * Math.sin(4 * angle + 0.65);
    const thickness = 0.205 + 0.045 * Math.cos(4 * angle + 0.65);

    // Smooth maximum of three half-spaces yields a softly bevelled optical prism.
    const wall = [-y, 0.8660254 * x + 0.5 * y, -0.8660254 * x + 0.5 * y].reduce(
      (sum, d) => sum + Math.max(0, d / 0.555) ** power,
      0,
    );

    for (let j = 0; j < sides; j++) {
      const v = (j * 2 * Math.PI) / sides;
      const r = (lo + hi + (hi - lo) * Math.cos(v)) / 2;
      const a = vertex(i, j);
      const k = stride * a;
      vertices[k] = r * x;
      vertices[k + 1] = r * y;
      vertices[k + 2] = depth + twist * (Math.cos(v) + 0.38) + thickness * Math.sin(v);

      // The inner wall of the ring pinches down onto the axis. Its ends
      // become the two poles, closing the hole without a change of mesh.
      const latitude = Math.min(j, sides - j) / pole;
      const radial = latitude >= 1 ? 0 : Math.cos((latitude * Math.PI) / 2);
      const axial = Math.sin((Math.min(1, latitude) * Math.PI) / 2);
      const sign = Math.max(-1, Math.min(1, (sides / 2 - j) / (sides / 2 - pole)));
      const extent = (wall * radial ** power + (axial / 0.58) ** power) ** (-1 / power);
      const edge = radial * extent;
      vertices[k + 9] = x * edge;
      vertices[k + 10] = y * edge - 0.145;
      vertices[k + 11] = sign * axial * extent * 0.69 * (1 - 0.085 * edge * edge);

      vertices[k + 18] = 0.864 * x * radial;
      vertices[k + 19] = 0.864 * y * radial;
      vertices[k + 20] = 0.864 * sign * axial;
      const b = vertex(i + 1, j),
        c = vertex(i, j + 1),
        d = vertex(i + 1, j + 1);
      indices.set([a, b, c, c, b, d], 6 * a);
    }
  }

  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const a = stride * vertex(i + 1, j),
        b = stride * vertex(i - 1, j);
      const c = stride * vertex(i, j + 1),
        d = stride * vertex(i, j - 1);
      const k = stride * vertex(i, j);
      for (const shape of [0, 9, 18]) {
        for (let axis = shape; axis < shape + 3; axis++) {
          vertices[k + axis + 3] = vertices[a + axis] - vertices[b + axis];
          vertices[k + axis + 6] = vertices[c + axis] - vertices[d + axis];
        }
      }
    }
  }
  return { vertices, indices, stride };
}

const vertexSource = `#version 300 es
precision highp float;
layout(location=0) in mat3 ribbon;
layout(location=3) in mat3 prism;
layout(location=6) in mat3 sphere;
uniform vec3 rotation;
uniform float lift;
uniform float scale;
uniform vec3 weights;
uniform vec3 pointer;
out vec2 uv;
out vec3 world;
out vec3 surface;
out vec3 local;
out vec3 localNormal;
flat out vec3 localEye;

mat2 turn(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}

vec3 orient(vec3 p) {
  p.xz = turn(-rotation.x) * p.xz;
  p.yz = turn(-rotation.y) * p.yz;
  p.xy = turn(rotation.z) * p.xy;
  return p;
}

void main() {
  mat3 mesh = weights.x*ribbon + weights.y*prism + weights.z*sphere;
  local = mesh[0];
  vec3 n = cross(mesh[1], mesh[2]);
  localNormal = dot(n,n) < 1e-18 ? vec3(0.,0.,sign(local.z)) : normalize(n);
  localEye = vec3(0.,0.,1.);
  localEye.yz = turn(rotation.y) * localEye.yz;
  localEye.xz = turn(rotation.x) * localEye.xz;
  uv = vec2(.5) + ribbon[0].xy * vec2(.5, -.5);
  surface = orient(localNormal);
  world = orient(local) + vec3(0., lift, 0.);
  world.xy += (.03*weights.y + .06*weights.z) * pointer.xy;
  gl_Position = vec4(world.xy * scale, -world.z * .65, 1.);
}
`;

const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D caustics;
uniform vec3 pointer;
uniform float time;
uniform vec3 weights;
in vec2 uv;
in vec3 world;
in vec3 surface;
in vec3 local;
in vec3 localNormal;
flat in vec3 localEye;
out vec4 color;

float strip(float x, float width) {
  return exp(-x*x / (width*width));
}

// Three neighbouring samples of a white studio strip split into coloured edges.
vec3 dispersion(float x, float width) {
  vec3 d = x / width + vec3(-.86, 0., .86);
  return exp(-d*d);
}

// Thin sapphire caustic flanked by the white source and its split spectrum.
vec3 caustic(float d, float width) {
  float t = d / max(width, fwidth(d)*.65);
  return .33*dispersion(t-2.9,1.75) + .23*strip(t+1.9,.8)
    - vec3(.66,.54,.07)*strip(t,1.1) - vec3(.26,.23,.012)*strip(t+1.,3.4);
}

// Trace the exit point on the back and side faces. Proximity to a second
// plane gives the fine, refracted interior edges of the prism.
vec3 prismLight(vec3 n) {
  const vec3 planes[5] = vec3[5](
    vec3(0.,-1.,0.), vec3(.8660254,.5,0.), vec3(-.8660254,.5,0.),
    vec3(0.,0.,1.), vec3(0.,0.,-1.)
  );
  vec3 p = local + vec3(0.,.145,0.);
  vec3 ray = refract(-localEye, n, 1./1.48);
  float distance = 3.;
  vec3 exitN = -n;
  for (int i=0; i<5; ++i) {
    float facing = dot(planes[i],ray);
    float t = ((i<3 ? .555 : .40) - dot(p,planes[i])) / max(.0001, facing);
    if (facing > .001 && t >= 0. && t < distance) {
      distance = t;
      exitN = planes[i];
    }
  }
  vec3 hit = p + ray * distance;
  float seam = 1.;
  float face = 1.;
  float edge = 1.;
  for (int i=0; i<5; ++i) {
    float inset = i<3 ? .555 : .40;
    if(dot(planes[i],exitN)<.99) seam = min(seam, inset - dot(hit,planes[i]));
    // Second closest plane stays continuous as the normal rounds a bevel.
    float gap = inset - dot(p,planes[i]);
    edge = min(edge, max(face, gap));
    face = min(face, gap);
  }
  vec3 bounce = reflect(ray,exitN);
  float shadow = .24 + .3 * (.5+.5*exitN.x) + .22*sin(4.*hit.x+2.*hit.y + bounce.x);
  vec3 glass = vec3(.993,.993,1.) - vec3(.22,.20,.065) * shadow * (1. - .4*abs(exitN.z));
  glass += .10*strip(hit.y - hit.x*.52 + bounce.y*.45,.19);
  glass -= vec3(.14,.115,.045)*strip(seam,.075);
  float sweep = .5 + .5*sin(dot(hit,vec3(7.,5.,3.)) + .64*time + pointer.x);
  float detail = smoothstep(.42,1.,weights.y);
  glass += (.24+.40*sweep)*caustic(seam-.006,.005)*detail;
  glass += (.91-.64*sweep)*caustic(edge-.037,.007)*detail;
  glass += .14*dispersion(edge-.071,.013);
  glass += .13*strip(p.y+.6*p.x-.48*bounce.x-.12*cos(.4*time),.085);
  return glass;
}

vec3 ballLight(vec3 n, vec3 transmitted) {
  // A ray in a spherical shell meets the opposite surface after one chord.
  vec3 back = normalize(n - 2.*dot(n,transmitted)*transmitted);
  vec3 exitRay = refract(transmitted, -back, 1.48);
  vec2 lens = exitRay.xy + pointer.xy * .17;
  float horizon = lens.y - .25*lens.x + .08*sin(.36*time);
  float rim = 1. - n.z;
  vec3 glass = vec3(.99,.99,1.) - vec3(.19,.18,.072) *
    (.44 + .40*sin(3.1*horizon) + .36*rim);
  glass += .075*strip(horizon+.44,.22);
  glass -= vec3(.21,.18,.055)*strip(horizon-.78,.11);
  glass += .16*dispersion(horizon-.70,.04);
  // The two sides of the lens catch the same lights at different depths.
  vec2 shift = .085*pointer.xy + .038*vec2(sin(time*.5),cos(time*.43));
  float arc = length(n.xy + vec2(.116,.09) - shift) - .93;
  float reverseArc = length(n.xy - vec2(.21,.16) + shift) - 1.055;
  float side = dot(n.xy,vec2(.82,-.57));
  float gleam = .5+.5*sin(6.*side + time*.42 - pointer.y);
  glass += .17*strip(arc,.042);
  glass += caustic(arc+.027,.008)*smoothstep(.26,.92,side)*(.36+.6*gleam);
  glass += caustic(reverseArc,.006)*smoothstep(-.14,.85,-side)*(.92-.47*gleam);
  glass += caustic(n.z-.18,.028)*(.28+.54*gleam);
  glass += .30*dispersion(rim-.66,.040);
  glass += .24*strip(reverseArc+.023,.014);
  return glass;
}

void main() {
  vec3 n = normalize(surface);
  vec3 eye = vec3(0., 0., 1.);
  float facing = clamp(dot(n, eye), 0., 1.);
  float fresnel = .04 + .96 * pow(1. - facing, 5.);
  vec3 reflected = reflect(-eye, n);
  vec3 transmitted = refract(-eye, n, 1. / 1.48);
  vec3 glass = (texture(caustics, uv, -.35).rgb - .5) * 1.035 + .5;
  glass *= weights.x;
  if (weights.y > 0.) glass += weights.y * prismLight(normalize(localNormal));
  if (weights.z > 0.) glass += weights.z * ballLight(n,transmitted);

  // A shared cool studio, with narrow sapphire reflections at grazing angles.
  float solid = 1.-weights.x;
  float line = dot(reflected,normalize(vec3(.91,.38,.14))) - .28*cos(time*.38) - .34*pointer.x;
  float azimuth = dot(n.xy,vec2(.72,-.69));
  float rim = 1.-facing;
  float glint = .5 + .5*cos(8.*azimuth+.44*time+pointer.x);
  glass -= vec3(.39,.33,.048)*solid*strip(rim-.46,.085)*(.3+.7*glint);
  glass += .21*solid*dispersion(rim-.36,.05);
  glass += solid*.14*strip(line-.19,.115);
  glass -= solid*vec3(.19,.13,.02)*strip(line+.32,.16)*rim;
  // A large softbox and narrow studio strips move across the polished faces.
  vec3 light = normalize(vec3(.65 * sin(.42*time) - .35, .65, .9) + .7*vec3(pointer.xy,0.));
  vec3 halfDir = normalize(eye + light);
  float sheen = pow(max(0., dot(n, halfDir)), 36.);

  float key = strip(line, .088) * smoothstep(-.8,.65,reflected.y);
  float shadow = smoothstep(.15, .95, -reflected.y) * (.6 + .4*reflected.x);
  glass *= 1. - shadow * vec3(.090, .075, .025);
  glass += (.36 * sheen + .36 * key) * (1.07 - glass);

  // Separate wavelengths on the inside of the rim. The base texture stays
  // attached to the glass while the spectral highlights follow the view.
  float band = dot(transmitted, normalize(vec3(-.8,.5,.1))) + .16*sin(.51*time);
  vec3 spectrum = .5 + .5 * cos(48.*band + vec3(0.,2.094,4.188));
  glass += (spectrum - .5) * .17 * strip(band, .18) * (1. - facing);
  glass = mix(glass, vec3(.40,.47,1.), fresnel * (.32 + .24*reflected.x + .32*solid));

  // The cursor acts as a nearby point light, with falloff in all three axes.
  vec3 delta = vec3(pointer.xy, 1.16) - world;
  float glow = pointer.z / (1. + 4.2 * dot(delta, delta));
  float sparkle = pow(max(0., dot(n, normalize(normalize(delta) + eye))), 46.);
  glass += glow * (.4 + 2.8*sparkle) * (vec3(1.12,1.13,1.2) - glass);
  color = vec4(glass, 1.);
}
`;

function uploadMaterial(gl: WebGL2RenderingContext, image: HTMLImageElement) {
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
}

function setup(gl: WebGL2RenderingContext, image: HTMLImageElement) {
  const program = gl.createProgram();
  if (!program) throw new Error('Could not create glass program');
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Could not create glass shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || 'Could not link glass shaders');
  }
  gl.useProgram(program);

  const { vertices, indices, stride } = makeGlass();
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (let attribute = 0; attribute < stride / 3; attribute++) {
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, stride * 4, attribute * 12);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(1, 1, 1, 1);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  uploadMaterial(gl, image);

  const weights = gl.getUniformLocation(program, 'weights');
  const scale = gl.getUniformLocation(program, 'scale');
  const rotation = gl.getUniformLocation(program, 'rotation');
  const lift = gl.getUniformLocation(program, 'lift');
  const pointer = gl.getUniformLocation(program, 'pointer');
  const time = gl.getUniformLocation(program, 'time');
  return (t: number, x: number, y: number, proximity: number, fit: number, morph: number, charge: number) => {
    const ring = Math.max(0, 1 - morph);
    const ball = Math.max(0, morph - 1);
    const prism = 1 - ring - ball;
    gl.uniform3f(weights, ring, prism, ball);
    gl.uniform1f(scale, fit * (1 - 0.1 * prism) * (1 + 0.035 * charge));
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(
      rotation,
      0.105 * Math.sin(t * 0.53) + 0.25 * x + 0.46 * prism,
      0.075 * Math.sin(t * 0.72) + 0.22 * y + 0.28 * prism,
      0.045 * Math.sin(t * 0.4) - 0.055 * x - 0.15 * prism,
    );
    gl.uniform1f(lift, 0.016 * Math.sin(t * 0.64));
    gl.uniform3f(pointer, x, y, proximity + charge * 0.5);
    gl.uniform1f(time, t);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  };
}

// The responsive poster remains visible until the first successful draw.
export function initFluidKeynote(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true });
  if (!gl) return;
  let draw = setup(gl, image);
  let active = false;
  let morph = 0,
    targetMorph = 0;
  let charge = 0,
    holding = false;
  let paused = document.documentElement.dataset.motionPaused === 'true';
  let frame = 0,
    lastTime = 0,
    elapsed = 0,
    fit = 1;
  let x = 0,
    y = 0,
    velocityX = 0,
    velocityY = 0,
    proximity = 0;
  let targetX = 0,
    targetY = 0,
    targetProximity = 0;

  const render = () => draw(elapsed, x, y, proximity, fit, morph, charge);

  function animate(now: number) {
    // Keep the slow idle drift inexpensive. Use the display cadence for interaction.
    frame = requestAnimationFrame(animate);
    const idle =
      !holding && charge === 0 && morph === targetMorph && targetProximity === 0 && proximity < 0.001;
    if (idle && now - lastTime < 31) return;
    const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;
    // Filter wheel steps without starting a time-based animation on each scroll.
    morph += (targetMorph - morph) * (1 - Math.exp(-dt * 13));
    if (Math.abs(targetMorph - morph) < 0.0001) morph = targetMorph;
    if (holding || charge > 0) {
      charge += ((holding ? 1 : 0) - charge) * (1 - Math.exp(-dt * 6));
      if (charge < 0.001 && !holding) charge = 0;
      window.dispatchEvent(new CustomEvent('hero:charge', { detail: charge }));
    }

    // Exact critically damped spring step, stable even on variable refresh displays.
    const omega = targetProximity > 0 ? 10 : 6;
    const decay = Math.exp(-omega * dt);
    const dx = x - targetX,
      dy = y - targetY;
    const ax = velocityX + omega * dx,
      ay = velocityY + omega * dy;
    x = targetX + (dx + ax * dt) * decay;
    y = targetY + (dy + ay * dt) * decay;
    velocityX = (velocityX - omega * ax * dt) * decay;
    velocityY = (velocityY - omega * ay * dt) * decay;
    proximity += (targetProximity - proximity) * (1 - decay);

    render();
  }

  const sync = () => {
    const running = active && !paused && !document.hidden && !gl.isContextLost();
    if (running && !frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    } else if (!running && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const resize = () => {
    const size = Math.min(1600, Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio, 2)));
    if (!size || gl.isContextLost()) return;
    fit = image.clientWidth / canvas.clientWidth;
    canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    render();
    canvas.dataset.ready = 'true';
  };
  const reset = () => {
    targetX = targetY = targetProximity = 0;
    holding = false;
  };
  window.addEventListener(
    'pointermove',
    (event) => {
      if (!frame || event.pointerType === 'touch') return;
      const rect = image.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const u = ((event.clientX - rect.left) * 2) / rect.width - 1;
      const v = 1 - ((event.clientY - rect.top) * 2) / rect.height;
      // Ease back into the idle motion as the pointer leaves the sculpture.
      const weight = Math.min(1, Math.max(0, (1.8 - Math.hypot(u, v)) / 0.85));
      targetProximity = weight * weight * (3 - 2 * weight);
      targetX = u * targetProximity;
      targetY = v * targetProximity;
    },
    { passive: true },
  );
  window.addEventListener('pointerdown', (event) => {
    if (
      frame &&
      event.button === 0 &&
      event.pointerType !== 'touch' &&
      targetProximity > 0.25 &&
      !(event.target as Element).closest('a,button,[data-fluid-heading]')
    )
      holding = true;
  });
  window.addEventListener('pointerup', () => {
    holding = false;
  });
  window.addEventListener('pointercancel', reset);
  document.documentElement.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('motion:paused', (event) => {
    paused = (event as CustomEvent<boolean>).detail;
    reset();
    if (paused && charge > 0) {
      charge = 0;
      window.dispatchEvent(new CustomEvent('hero:charge', { detail: 0 }));
      render();
    }
    sync();
  });
  document.addEventListener('visibilitychange', () => {
    reset();
    sync();
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    delete canvas.dataset.ready;
    sync();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    draw = setup(gl, image);
    resize();
    sync();
  });
  // A responsive srcset may select a sharper source after a resize.
  image.addEventListener('load', () => {
    if (gl.isContextLost()) return;
    uploadMaterial(gl, image);
    render();
  });
  new ResizeObserver(resize).observe(canvas);
  return (progress: number, visible: boolean) => {
    targetMorph = progress;
    if (!active || paused) {
      morph = targetMorph;
      if (visible && !gl.isContextLost()) render();
    }
    active = visible;
    if (!active) reset();
    sync();
  };
}
