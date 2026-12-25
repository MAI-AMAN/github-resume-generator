/**
 * Orbital Rings Hero: a whole hero section (a bar, a headline, a line under it, one button, a foot line) over a still
 * picture of rings in space whose rings turn, each at its own pace and in its own direction, with points of light
 * riding them. Drag across the rings to spin them; "Align the rings" brings them back into line.
 * A free three.js example from Devault: https://devault.design/threejs-examples/orbital-rings
 * Free to use in your own and your clients' projects.
 *
 *   import { createOrbitalRings } from "./orbital-rings.js";
 *   const hero = createOrbitalRings(document.getElementById("hero"), { company: "Acme" });
 *   hero.set({ headline: "Every agent in step." }); // change any option while it runs
 *   hero.align();                                    // bring the rings into line, as the button does
 *   hero.dispose();                                  // remove it and free the GPU memory
 *
 * The container sets the size (a hero is usually 100vh tall); the picture fills it and the words sit over its left
 * side, or along the bottom of a narrow one. Needs three.js r186: npm install three@0.186.1. Annulet is a made-up
 * company: every word here is an option to replace with your own. For the look in the pictures, load the font Space
 * Mono on the page; without it the system's monospace stands in.
 *
 * The rings are one picture, loaded from devault.design by default. How it moves: the rings lie in one tilted plane,
 * measured from the picture (`plane`), and the turning parts' edges were measured round them (`rings`): the inner
 * rings with the core, and the big ring outside them, which swing in opposite directions. A pixel on a ring is read
 * from further back along that same ring, a share of the way across it, so a ring turns as itself while the stars, the
 * gaps and the outermost ring hold still; at time 0 it is the photograph. The far side of the plane, foreshortened
 * into thin bands, turns less than the near side. Points of light ride the rings and flare as they pass one spoke, the
 * core's light breathes, and the frame goes through a bloom built by hand. A picture of your own needs its own `plane`
 * and `rings`.
 */
import * as THREE from "three";

export const defaults = {
  /** The company's name, in the bar. */
  company: "Annulet",
  /** The headline. */
  headline: "Many agents, one steady orbit.",
  /** The line under the headline. */
  sub: "Annulet gives every AI agent its own clock, and one scheduler that keeps them all in step.",
  /** The button under the words. */
  primary: "Start orchestrating →",
  /** The bar's one link, on the right. */
  link: "Read the docs",
  /** A short line along the foot of the section; empty for none. */
  proof: "Agents on their own clocks · one scheduler keeping time",
  /** The page behind it. */
  background: "#03050a",
  /** The words' colour. */
  ink: "#eef3fa",
  /** The points of light, the focus ring and the light that runs out when the rings align. */
  accentColor: "#9cd8ff",
  /** How far the rings swing as they turn. 0 holds them in line. */
  turn: 1,
  /** Time for everything at once. 0 holds it still. */
  speed: 1,
  /** The points of light riding the rings, 0 for none. */
  agents: 1,
  /** The glow round the brightest metal and the core. */
  bloom: 1,
  /** Film grain over the picture, 0 for none. */
  grain: 0.012,
  /** A drag across the rings spins them, and a sweep of the mouse nudges them. */
  followPointer: true,
  /** The scroll's push into the core, 0 to 1, for a page to drive as the hero scrolls away. */
  progress: 0,
  /** The headline's level: 2 when the page already has its h1. */
  headingLevel: 1,
  /** Where the button goes. */
  primaryLink: "#",
  /** Where the bar's link goes. */
  linkHref: "#",
  /** The headline's and the name's typeface. */
  displayFont: "'Space Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
  /** Every other line's typeface. */
  textFont: "'Space Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
  /** The picture: an address it can be loaded from (another site's must allow it, with CORS). */
  image: "https://devault.design/images/threejs-examples/pictures/orbital-rings.webp",
  /**
   * The plane the rings lie in, measured for the default picture: [centre across, centre down (each 0 to 1), how
   * flat the circles look (1 is round), perspective (negative: nearer rings look larger), roll in radians, skew].
   */
  plane: [0.51095, 0.41536, 0.505, -0.51597, -0.12528, -0.00918],
  /**
   * Where the turning rings end, measured for the default picture, in the plane's units (a picture height at the
   * centre): [the inner rings' outer edge, the big ring's inner edge, its outer edge]. Each is a radius, or a radius
   * that varies round the ring: [mean, cos t, sin t, cos 2t, sin 2t, ... up to 4t]. Everything outside holds still.
   */
  rings: [
    [0.4848, -0.0232, 0.0004, -0.0026, 0.012, 0.0009, -0.0241, -0.0039, 0.0047],
    [0.56, -0.0331, 0.0094, 0.044, 0.0234, 0.0006, -0.0114, -0.0048, 0.0091],
    [0.715, -0.0312, -0.0293, 0.0004, 0.0336, 0.0144, -0.0271, -0.0144, 0.0001],
  ],
  /** The angle (radians, in the plane) of the spoke the rings line up along when they align. */
  spoke: 1.45,
};

/** The moment drawn when the visitor prefers reduced motion. */
const STILL_AT = 14;
/** Below this width (CSS pixels) the words move to the bottom and the rings fill the top. */
const NARROW = 760;
/** The most pixels drawn: the picture is 1376 wide, so more only costs time. */
const MOST_PIXELS = 2.4e6;
/**
 * How the inner rings (with the core) and the big ring turn: the angle each swings through (radians, the sign its
 * direction), the seconds a swing takes, and how hard a drag grips it.
 */
const SWINGS = [
  { swing: -0.25, period: 23, grip: 1 },
  { swing: 0.14, period: 37, grip: 0.6 },
];
/** The edges the shader reads: the inner rings' outer edge, the big ring's inner and outer edges. */
const EDGES = 3;
/** How far a drag can wind the rings before they resist (radians). */
const WIND = 0.35;
/** The most a ring turns, its swing and a drag together (radians): the picture holds up to about this far. */
const MOST_TURN = 0.5;
/** How long "Align the rings" holds them in line (seconds). */
const HOLD = 2.6;
/** Coefficients kept for each ring edge: a mean and four harmonics. */
const TERMS = 9;

/* ------------------------------------------------------------------ The rings: shaders ---------------------------- */

/** Shared by the picture and the points of light: the plane the rings lie in, and the rings' edges round it. */
const ringsChunk = /* glsl */ `
  uniform vec4 uPlaneA;          // centre across, centre down, flatness, perspective
  uniform vec2 uPlaneB;          // roll, skew
  uniform float uImageAspect;    // the picture's width over its height
  uniform float uEdges[${TERMS * EDGES}];

  // A point of the picture (0..1, y down) to the plane, in picture heights from the rings' centre.
  vec2 toPlane(vec2 q) {
    vec2 d = vec2((q.x - uPlaneA.x) * uImageAspect, q.y - uPlaneA.y);
    float c = cos(uPlaneB.x);
    float s = sin(uPlaneB.x);
    vec2 xy = vec2(c * d.x + s * d.y, -s * d.x + c * d.y);
    float k = 1.0 / (1.0 - uPlaneA.w * xy.y / uPlaneA.z - uPlaneB.y * xy.x);
    return vec2(xy.x * k, xy.y * k / uPlaneA.z);
  }
  // And back.
  vec2 toPicture(vec2 p) {
    float k = 1.0 + uPlaneA.w * p.y + uPlaneB.y * p.x;
    vec2 xy = vec2(p.x, uPlaneA.z * p.y) / k;
    float c = cos(uPlaneB.x);
    float s = sin(uPlaneB.x);
    vec2 d = vec2(c * xy.x - s * xy.y, s * xy.x + c * xy.y);
    return vec2(uPlaneA.x + d.x / uImageAspect, uPlaneA.y + d.y);
  }
  // One edge's radius at the angle whose cosine and sine are cs.
  float edgeAt(int k, vec2 cs) {
    int b = k * ${TERMS};
    float r = uEdges[b];
    vec2 h = cs;
    for (int n = 0; n < 4; n++) {
      r += uEdges[b + 1 + 2 * n] * h.x + uEdges[b + 2 + 2 * n] * h.y;
      h = vec2(h.x * cs.x - h.y * cs.y, h.x * cs.y + h.y * cs.x);
    }
    return r;
  }
  // The three edges at one angle, kept in order from the centre out.
  vec3 ringEdges(vec2 cs) {
    float a = edgeAt(0, cs);
    float bi = max(edgeAt(1, cs), a + 0.004);
    return vec3(a, bi, max(edgeAt(2, cs), bi + 0.04));
  }
  // A ring's radius at the angle, a share u of the way across it: ring 0 (the inner rings) runs from the centre.
  float acrossRing(int ring, vec2 cs, float u) {
    vec3 e = ringEdges(cs);
    return ring == 0 ? u * e.x : mix(e.y, e.z, u);
  }
  // How much of a turn shows at an angle: all of it on the near side, a fifth on the far side, where the rings are
  // foreshortened into thin bands and the picture's own geometry is least sure.
  float reach(float th) {
    return mix(0.2, 1.0, smoothstep(-0.9, 0.3, sin(th)));
  }
`;

const quadVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const ringsFrag = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec4 uRect;        // the picture on the canvas: centre (xy) and size (zw), in canvas UV
  uniform vec2 uAngle;       // how far the inner rings (with the core) and the big ring have turned
  uniform vec3 uGround;
  uniform vec3 uAccent;
  uniform float uBreath;
  uniform float uSpoke;      // the aligning light's strength
  uniform float uSpokeR;     // how far out along the spoke it has run
  uniform float uSpokeAngle;
  varying vec2 vUv;
  ${ringsChunk}

  // Where this pixel of ring 'ring' is read from once the ring has turned by 'turn'.
  vec2 turnedFrom(int ring, float u, float th, float turn) {
    float t = th - turn * reach(th);
    vec2 cs = vec2(cos(t), sin(t));
    return toPicture(acrossRing(ring, cs, u) * cs);
  }

  void main() {
    vec2 up = (vUv - uRect.xy) / uRect.zw + 0.5;     // this pixel in the picture, y up
    vec2 q = vec2(up.x, 1.0 - up.y);                  // and y down
    vec2 p = toPlane(q);
    float r = length(p);
    float th = atan(p.y, p.x);
    vec3 e = ringEdges(vec2(cos(th), sin(th)));

    // How much of this pixel belongs to each turning part: all of it on a ring, fading out across the dark gaps.
    float u0 = r / e.x;
    float u1 = (r - e.y) / (e.z - e.y);
    float w0 = 1.0 - smoothstep(1.0, 1.1, u0);
    float w1 = smoothstep(-0.14, 0.0, u1) * (1.0 - smoothstep(1.0, 1.12, u1));
    float norm = 1.0 / max(w0 + w1, 1.0);
    vec2 shift = vec2(0.0);
    if (w0 > 0.0) shift += w0 * (turnedFrom(0, u0, th, uAngle.x) - q);
    if (w1 > 0.0) shift += w1 * (turnedFrom(1, u1, th, uAngle.y) - q);
    vec2 from = q + shift * norm;
    vec3 col = texture2D(uTex, vec2(from.x, 1.0 - from.y)).rgb;

    // The core's light breathes.
    float core = exp(-r * r / 0.004);
    col *= 1.0 + uBreath * core;
    col += vec3(0.8, 0.9, 1.0) * max(uBreath, 0.0) * exp(-r * r / 0.02) * 0.06;
    // When the rings align, a light runs out along the spoke they line up on.
    float off = abs(mod(th - uSpokeAngle + 3.14159265, 6.2831853) - 3.14159265);
    // A bright head with a tail back towards the core (squared by hand: pow() of a negative number is undefined).
    float ahead = (r - uSpokeR) * 14.0;
    float trail = ahead < 0.0 ? exp(ahead * 0.3) * 0.45 : 0.0;
    float run = max(exp(-ahead * ahead), trail) * exp(-off * off * 300.0) * smoothstep(0.1, 0.2, r) * step(r, 0.8);
    col += uAccent * uSpoke * run * 3.0;

    // Outside the picture (only when a page asks for more than it covers), the page's ground.
    vec2 inside = step(vec2(0.0), up) * step(up, vec2(1.0));
    gl_FragColor = vec4(mix(uGround, max(col, 0.0), inside.x * inside.y), 1.0);
  }
`;

/** The points of light: each rides one ring, a little way across it, drifting along it at its own pace. */
const agentVert = /* glsl */ `
  uniform vec4 uRect;
  uniform vec2 uAngle;
  uniform float uTime;
  uniform float uScale;
  uniform float uAmount;
  uniform float uSpokeAngle;
  uniform float uUnison;     // all of them flaring at once, as the rings come into line
  attribute vec4 aSeed;      // ring, place across it, starting angle, own pace
  attribute float aSize;
  varying float vAlpha;
  varying float vFlash;
  ${ringsChunk}

  void main() {
    // Two in five ride the big ring, the rest the inner rings, each on its own track across them.
    int ring = aSeed.x < 0.4 ? 1 : 0;
    float turn = ring == 1 ? uAngle.y : uAngle.x;
    float th = aSeed.z * 6.2831853 + (aSeed.w - 0.5) * 0.18 * uTime;
    th += turn * reach(th);
    vec2 cs = vec2(cos(th), sin(th));
    float across = ring == 1 ? mix(0.15, 0.6, aSeed.y) : mix(0.5, 0.96, aSeed.y);
    vec2 p = acrossRing(ring, cs, across) * cs;
    vec2 q = toPicture(p);
    vec2 at = uRect.xy + (vec2(q.x, 1.0 - q.y) - 0.5) * uRect.zw;
    gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
    // Each flares as it passes the spoke: the scheduler's tick.
    float off = abs(mod(th - uSpokeAngle + 3.14159265, 6.2831853) - 3.14159265);
    vFlash = exp(-off * off * 50.0);
    float near = 1.0 / (1.0 + uPlaneA.w * p.y + uPlaneB.y * p.x);
    gl_PointSize = aSize * uScale * near * (1.0 + 0.7 * vFlash);
    vAlpha = uAmount * (0.55 + 0.45 * sin(uTime * (0.7 + aSeed.w) + aSeed.z * 41.0));
    vFlash = max(vFlash, uUnison);
    gl_PointSize *= 1.0 + 0.6 * uUnison;
  }
`;

const agentFrag = /* glsl */ `
  uniform vec3 uAccent;
  varying float vAlpha;
  varying float vFlash;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(smoothstep(0.5, 0.0, d), 2.2) * 0.8 + smoothstep(0.16, 0.0, d);
    if (a < 0.003) discard;
    vec3 c = mix(uAccent, vec3(1.0), 0.35 + 0.5 * vFlash);
    gl_FragColor = vec4(c * a * (vAlpha + 1.6 * vFlash * vAlpha), 1.0);
  }
`;

const brightFrag = /* glsl */ `
  uniform sampler2D tInput;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tInput, vUv).rgb;
    gl_FragColor = vec4(c * smoothstep(0.78, 1.15, dot(c, vec3(0.2126, 0.7152, 0.0722))), 1.0);
  }
`;

const blurFrag = /* glsl */ `
  uniform sampler2D tInput;
  uniform vec2 uTexel;
  uniform vec2 uDirection;
  varying vec2 vUv;
  void main() {
    vec2 o = uTexel * uDirection;
    vec3 c = texture2D(tInput, vUv).rgb * 0.2270270270;
    c += (texture2D(tInput, vUv + o * 1.3846153846).rgb + texture2D(tInput, vUv - o * 1.3846153846).rgb) * 0.3162162162;
    c += (texture2D(tInput, vUv + o * 3.2307692308).rgb + texture2D(tInput, vUv - o * 3.2307692308).rgb) * 0.0702702703;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The glow added, a soft shoulder and grain, then sRGB by hand. */
const compositeFrag = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform sampler2D tBloomWide;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uBloom;
  uniform float uGrain;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  vec3 linearToSRGB(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }

  void main() {
    vec3 col = texture2D(tScene, vUv).rgb + (texture2D(tBloom, vUv).rgb * 0.6 + texture2D(tBloomWide, vUv).rgb * 0.4) * uBloom;
    col = col / (1.0 + max(col, 0.0) * 0.08);
    col += (hash12(vUv * uResolution + fract(uTime) * 173.0) - 0.5) * uGrain;
    gl_FragColor = vec4(linearToSRGB(max(col, 0.0)), 1.0);
  }
`;

/* ------------------------------------------------------------------ The rings: bloom, points, placing ------------- */

/** The bloom chain: scene (HDR) -> bright pass (half) -> two blurs (half) -> a wide halo (quarter) -> composite. */
function makeBloom(renderer) {
  const target = (depthBuffer = false) =>
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer, stencilBuffer: false });
  const targets = { scene: target(), bright: target(), blurA: target(), blurB: target(), wideA: target(), wideB: target() };
  const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: quadVert, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const brightMat = pass(brightFrag, { tInput: { value: null } });
  const blurMat = pass(blurFrag, { tInput: { value: null }, uTexel: { value: new THREE.Vector2() }, uDirection: { value: new THREE.Vector2(1, 0) } });
  const compositeMat = pass(compositeFrag, {
    tScene: { value: null }, tBloom: { value: null }, tBloomWide: { value: null }, uResolution: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 }, uBloom: { value: 0.32 }, uGrain: { value: 0.012 },
  });
  const passScene = new THREE.Scene();
  const passCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compositeMat);
  quad.frustumCulled = false;
  passScene.add(quad);
  const halfTexel = new THREE.Vector2(1, 1);
  const wideStep = new THREE.Vector2(1, 1);

  const run = (material, output) => {
    quad.material = material;
    renderer.setRenderTarget(output);
    renderer.render(passScene, passCamera);
  };
  const blur = (input, a, b, texel, iterations) => {
    let src = input;
    for (let i = 0; i < iterations; i++) {
      blurMat.uniforms.tInput.value = src.texture;
      blurMat.uniforms.uTexel.value.copy(texel);
      blurMat.uniforms.uDirection.value.set(1, 0);
      run(blurMat, a);
      blurMat.uniforms.tInput.value = a.texture;
      blurMat.uniforms.uDirection.value.set(0, 1);
      run(blurMat, b);
      src = b;
    }
  };

  return {
    uniforms: compositeMat.uniforms,
    setSize(width, height) {
      const w = Math.max(1, Math.floor(width));
      const h = Math.max(1, Math.floor(height));
      const [hw, hh, qw, qh] = [w / 2, h / 2, w / 4, h / 4].map((v) => Math.max(1, Math.floor(v)));
      targets.scene.setSize(w, h);
      for (const t of [targets.bright, targets.blurA, targets.blurB]) t.setSize(hw, hh);
      for (const t of [targets.wideA, targets.wideB]) t.setSize(qw, qh);
      halfTexel.set(1 / hw, 1 / hh);
      wideStep.set(1.8 / qw, 1.8 / qh);
      compositeMat.uniforms.uResolution.value.set(w, h);
    },
    render(scene, camera, time) {
      renderer.setRenderTarget(targets.scene);
      renderer.clear();
      renderer.render(scene, camera);
      brightMat.uniforms.tInput.value = targets.scene.texture;
      run(brightMat, targets.bright);
      blur(targets.bright, targets.blurA, targets.blurB, halfTexel, 2);
      blur(targets.bright, targets.wideA, targets.wideB, wideStep, 1);
      compositeMat.uniforms.tScene.value = targets.scene.texture;
      compositeMat.uniforms.tBloom.value = targets.blurB.texture;
      compositeMat.uniforms.tBloomWide.value = targets.wideB.texture;
      compositeMat.uniforms.uTime.value = time;
      run(compositeMat, null);
    },
    dispose() {
      for (const t of Object.values(targets)) t.dispose();
      for (const m of [brightMat, blurMat, compositeMat]) m.dispose();
      quad.geometry.dispose();
    },
  };
}

/** A small seeded generator, so the points of light are the same on every load. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The points of light: four seeded randoms (aSeed) and a size (aSize) each, drawn additively. */
function makeAgents(count, uniforms) {
  const random = mulberry32(20261206);
  const seeds = new Float32Array(count * 4);
  const size = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) seeds[i * 4 + k] = random();
    size[i] = 5 + 10 * Math.pow(random(), 2.2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({
    vertexShader: agentVert, fragmentShader: agentFrag, uniforms, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

/** An edge as its TERMS coefficients: a plain radius is a circle. */
function edgeTerms(edge) {
  const terms = new Array(TERMS).fill(0);
  if (typeof edge === "number") terms[0] = edge;
  else if (Array.isArray(edge)) edge.slice(0, TERMS).forEach((v, i) => (terms[i] = Number(v) || 0));
  return terms;
}

/** The rings' three edges, each as TERMS coefficients, in the order the shader reads them. */
function edgesOf(rings) {
  const [inner = 0.48, bigIn = 0.56, bigOut = 0.72] = Array.isArray(rings) ? rings : [];
  return [inner, bigIn, bigOut].flatMap(edgeTerms);
}

/**
 * Where the rings' centre sits on the canvas, as shares of it across and down: right of the words on a wide one, above
 * them on a narrow one. The picture is scaled as little as it can be to cover the canvas with the centre there.
 */
function placeOf(width) {
  return width < NARROW ? { x: 0.5, y: 0.36 } : { x: 0.62, y: 0.44 };
}

/* ------------------------------------------------------------------ The section: markup and style ---------------- */

let sections = 0;

const ICONS = {
  pause: "M4.5 2.5v11M11.5 2.5v11",
  play: "M4.5 2.5v11l9-5.5Z",
};
const SVG = "http://www.w3.org/2000/svg";

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function icon(name) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

/** The mark beside the name: three tilted rings round a core, drawn in the words' colour. */
function mark() {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("aria-hidden", "true");
  for (const [rx, ry] of [[14, 7], [10, 5], [6, 3]]) {
    const ring = document.createElementNS(SVG, "ellipse");
    for (const [k, v] of Object.entries({ cx: 16, cy: 16, rx, ry, transform: "rotate(-12 16 16)" })) ring.setAttribute(k, String(v));
    svg.append(ring);
  }
  const core = document.createElementNS(SVG, "circle");
  for (const [k, v] of Object.entries({ cx: 16, cy: 16, r: 1.9, class: "core" })) core.setAttribute(k, String(v));
  svg.append(core);
  return svg;
}

function styles(id) {
  const s = `.${id}`;
  const bg = (share) => `color-mix(in srgb, var(--bg) ${share}%, transparent)`;
  return `
${s} { position: relative; width: 100%; height: 100%; overflow: hidden; container-type: size; color: var(--ink); background: var(--bg);
  font-family: var(--text); --gutter: clamp(20px, 6.3cqw, 96px); --bar: 84px; --foot: 96px;
  --ink-2: color-mix(in srgb, var(--ink) 80%, transparent); --line: color-mix(in srgb, var(--ink) 34%, transparent); -webkit-font-smoothing: antialiased; }
${s} *, ${s} *::before, ${s} *::after { box-sizing: border-box; }
${s} :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
${s} .scene { position: absolute; inset: 0; }
${s} .scene canvas { display: block; width: 100%; height: 100%; touch-action: pan-y; cursor: grab; }
${s} .scene canvas:active { cursor: grabbing; }
${s} .shade { position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(90deg, ${bg(90)} 0%, ${bg(80)} 24%, ${bg(44)} 44%, transparent 62%),
    linear-gradient(0deg, ${bg(90)}, ${bg(55)} 9%, transparent 20%), linear-gradient(180deg, ${bg(84)}, ${bg(45)} 7%, transparent 15%); }
${s} .bar { position: absolute; z-index: 3; inset: 0 0 auto; height: var(--bar); display: flex; align-items: center; justify-content: space-between;
  gap: 24px; padding-inline: var(--gutter); }
${s} .brand { display: inline-flex; align-items: center; gap: 12px; min-height: 44px; color: inherit; text-decoration: none;
  font: 700 clamp(18px, 1.6cqw, 23px)/1 var(--display); letter-spacing: -0.01em; }
${s} .brand svg { width: 30px; height: 30px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.4; }
${s} .brand svg .core { fill: var(--accent); stroke: none; }
${s} .link { display: inline-flex; align-items: center; min-height: 44px; color: var(--ink); text-decoration: none; font: 400 15px/1 var(--text); }
${s} .link:hover { text-decoration: underline; text-underline-offset: 5px; }
${s} .copy { position: absolute; z-index: 2; inset: var(--bar) 0 var(--foot); display: flex; flex-direction: column; justify-content: center;
  align-items: flex-start; padding: 0 var(--gutter); pointer-events: none; }
${s} .copy > * { pointer-events: auto; }
${s} .copy::before { content: ""; position: absolute; z-index: -1; top: 8%; bottom: 4%; left: -14%; width: min(1040px, 70cqw);
  background: radial-gradient(closest-side, ${bg(84)}, ${bg(62)} 55%, transparent); pointer-events: none; }
${s} .headline { margin: 0; max-width: 13.5em; font: italic 400 clamp(30px, 4.6cqw, 68px)/1.16 var(--display); letter-spacing: -0.02em;
  text-wrap: balance; }
${s} .sub { margin: clamp(16px, 3.6cqh, 40px) 0 0; max-width: 36em; font: 400 clamp(15px, 1.3cqw, 19px)/1.62 var(--text); color: var(--ink-2);
  text-wrap: pretty; }
${s} .pill { display: inline-flex; align-items: center; min-height: 52px; margin-top: clamp(22px, 4.4cqh, 44px); padding: 0 28px; border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--ink) 20%, transparent); background: color-mix(in srgb, var(--ink) 20%, transparent);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); color: var(--ink); text-decoration: none;
  font: 400 clamp(14px, 1.1cqw, 16px)/1 var(--text); transition: background-color 0.2s ease, transform 0.2s ease; }
${s} .pill:hover { background: color-mix(in srgb, var(--ink) 30%, transparent); transform: translateY(-2px); }
${s} .foot { position: absolute; z-index: 3; inset: auto 0 0; height: var(--foot); display: flex; align-items: center; justify-content: space-between;
  gap: 20px; padding-inline: calc(var(--gutter) + 1.6cqw); }
${s} .proof { margin: 0; font: 400 14px/1.5 var(--text); color: var(--ink-2); }
${s} .proof:empty { visibility: hidden; }
${s} .controls { display: flex; align-items: center; gap: 10px; margin-left: auto; }
${s} .hint { margin-right: 6px; font-size: 13px; color: var(--ink-2); }
${s} .align { min-height: 44px; padding: 0 18px; border-radius: 999px; border: 1px solid var(--line); background: ${bg(55)}; color: var(--ink);
  font: 400 14px/1 var(--text); cursor: pointer; transition: border-color 0.2s ease; }
${s} .align:hover { border-color: var(--accent); }
${s} .round { width: 44px; height: 44px; display: grid; place-items: center; padding: 0; cursor: pointer; border-radius: 999px;
  border: 1px solid var(--line); background: ${bg(55)}; color: var(--ink); }
${s} .round svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
${s} .round[aria-pressed="true"] svg path { fill: currentColor; }
/* A container query styles what is inside the section, never the section itself: the sizes are set on its children. */
@container (max-width: ${NARROW}px) {
  ${s} > * { --bar: 64px; --foot: 132px; }
  ${s} .shade { background: linear-gradient(0deg, ${bg(94)} 0%, ${bg(86)} 44%, ${bg(56)} 62%, transparent 76%),
    linear-gradient(180deg, ${bg(88)}, ${bg(50)} 8%, transparent 16%); }
  ${s} .copy::before { display: none; }
  ${s} .copy { justify-content: flex-end; padding-bottom: 6px; }
  ${s} .headline { font-size: clamp(27px, 8cqw, 40px); max-width: 12em; }
  ${s} .sub { font-size: 15px; line-height: 1.55; }
  ${s} .pill { min-height: 48px; }
  ${s} .foot { flex-direction: column; align-items: stretch; justify-content: center; gap: 10px; padding: 0 var(--gutter) 14px; }
  ${s} .proof { font-size: 12.5px; }
  ${s} .hint { display: none; }
}
/* A phone too short for the proof line leaves it out rather than crowd the words. */
@container (max-width: ${NARROW}px) and (max-height: 640px) { ${s} > * { --foot: 80px; } ${s} .proof { display: none; } }
@media (prefers-reduced-motion: reduce) { ${s} .pill { transition: none; } }
`;
}

/** Builds the section in the container: the picture's layer, the shade over it, the bar, the words and the foot. */
function buildSection(container) {
  sections += 1;
  const id = `dv-rings-hero-${sections}`;
  const root = element("div", id);
  const style = element("style");
  style.textContent = styles(id);
  const scene = element("div", "scene");
  const shade = element("div", "shade");
  shade.setAttribute("aria-hidden", "true");

  const bar = element("header", "bar");
  const brand = element("a", "brand");
  const name = element("span");
  brand.append(mark(), name);
  const link = element("a", "link");
  bar.append(brand, link);

  const copy = element("div", "copy");
  const sub = element("p", "sub");
  const primary = element("a", "pill");

  const foot = element("div", "foot");
  const proof = element("p", "proof");
  const controls = element("div", "controls");
  const hint = element("span", "hint", "Drag across the rings to spin them");
  hint.setAttribute("aria-hidden", "true");
  const align = element("button", "align", "Align the rings");
  align.type = "button";
  const pause = element("button", "round");
  pause.type = "button";
  pause.setAttribute("aria-label", "Pause the animation");
  pause.setAttribute("aria-pressed", "false");
  pause.append(icon("pause"));
  controls.append(hint, align, pause);
  foot.append(proof, controls);

  root.append(style, scene, shade, bar, copy, foot);
  container.append(root);
  return { root, scene, brand, name, link, copy, sub, primary, proof, align, pause, heading: null };
}

/** Puts the options' words, links and colours into the section. */
function fill(section, o) {
  const { root, brand, name, link, copy, sub, primary, proof } = section;
  root.style.setProperty("--bg", o.background);
  root.style.setProperty("--ink", o.ink);
  root.style.setProperty("--accent", o.accentColor);
  root.style.setProperty("--display", o.displayFont);
  root.style.setProperty("--text", o.textFont);
  name.textContent = o.company;
  brand.href = "#";
  link.textContent = o.link;
  link.href = o.linkHref;

  // The heading is remade when its level changes; its words are set every time.
  const level = Math.min(6, Math.max(1, Math.round(o.headingLevel)));
  if (section.heading?.tagName !== `H${level}`) section.heading = element(`h${level}`, "headline");
  section.heading.textContent = o.headline;
  sub.textContent = o.sub;
  primary.textContent = o.primary;
  primary.href = o.primaryLink;
  proof.textContent = o.proof;
  copy.replaceChildren(section.heading, sub, primary);
}

/* ------------------------------------------------------------------ Together ------------------------------------- */

/**
 * At most the pixels the screen shows, with a quarter to spare: a section shrunk into a small box (a preview card,
 * scaled with a CSS transform) draws far fewer than its own layout's size, and at full size this changes nothing.
 */
function shownRatio(el, width) {
  const shown = el.getBoundingClientRect().width;
  if (shown <= 0 || width <= 0) return 2;
  return Math.max(0.2, ((globalThis.devicePixelRatio || 1) * shown * 1.25) / width);
}

export function createOrbitalRings(container, options = {}) {
  let o = { ...defaults, ...options };
  const reduced = globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const section = buildSection(container);
  fill(section, o);

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance", stencil: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the last pass turns the colour to sRGB itself
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  section.scene.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // Uniforms the picture and the points of light share.
  const shared = {
    uPlaneA: { value: new THREE.Vector4() }, uPlaneB: { value: new THREE.Vector2() }, uImageAspect: { value: 1376 / 768 },
    uEdges: { value: edgesOf(defaults.rings) }, uRect: { value: new THREE.Vector4(0.5, 0.5, 1, 1) }, uAngle: { value: new THREE.Vector2() },
    uAccent: { value: new THREE.Color() }, uSpokeAngle: { value: defaults.spoke },
  };
  const uniforms = {
    ...shared, uTex: { value: null }, uGround: { value: new THREE.Color() }, uBreath: { value: 0 }, uSpoke: { value: 0 }, uSpokeR: { value: 0 },
  };
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: quadVert, fragmentShader: ringsFrag, uniforms, depthTest: false, depthWrite: false }));
  picture.frustumCulled = false;
  const agentUniforms = { ...shared, uTime: { value: STILL_AT }, uScale: { value: 1 }, uAmount: { value: 1 }, uUnison: { value: 0 } };
  const agents = makeAgents(96, agentUniforms);
  scene.add(picture, agents);
  const bloom = makeBloom(renderer);

  const view = { width: 1, height: 1, rect: { cx: 0.5, cy: 0.5, w: 1, h: 1 } };
  const spin = { wind: 0, pace: 0, drag: null, last: null };
  const aligning = { amount: 0, until: -1, lit: true, light: 0, run: 0, unison: 0 };
  let elapsed = STILL_AT;
  let playing = !reduced;
  let onScreen = true;
  let loaded = false;
  let frame = 0;
  let last = 0;

  /** The picture covering the canvas with the rings' centre where `placeOf` asks, then grown about it by the scroll (canvas UV, y up). */
  function layout() {
    const { width, height } = view;
    const iw = uniforms.uImageAspect.value;
    const focus = { x: o.plane[0], y: o.plane[1] };
    const place = placeOf(width);
    // The smallest scale (picture heights per canvas height) that covers the canvas with the centre at its place.
    const across = width / height;
    const scale = Math.max(1, across / iw, (place.x * across) / (focus.x * iw), ((1 - place.x) * across) / ((1 - focus.x) * iw), place.y / focus.y, (1 - place.y) / (1 - focus.y));
    const pull = o.progress * o.progress * (3 - 2 * o.progress);
    const grow = 1 + 0.65 * pull;
    const h = scale * grow;
    const w = (h * iw) / across;
    // Canvas UV runs up the canvas; the picture's centre is placed from the top.
    const rect = { cx: place.x - (focus.x - 0.5) * w, cy: 1 - place.y + (focus.y - 0.5) * h, w, h };
    view.rect = rect;
    shared.uRect.value.set(rect.cx, rect.cy, rect.w, rect.h);
    agentUniforms.uScale.value = (renderer.getPixelRatio() * height * h) / 900;
  }

  function applyOptions() {
    const [cx, cy, flat, persp, roll, skew] = o.plane;
    shared.uPlaneA.value.set(cx, cy, flat, persp);
    shared.uPlaneB.value.set(roll, skew);
    shared.uEdges.value = edgesOf(o.rings);
    shared.uAccent.value.set(o.accentColor);
    shared.uSpokeAngle.value = o.spoke;
    uniforms.uGround.value.set(o.background);
    renderer.setClearColor(new THREE.Color(o.background), 1);
    agentUniforms.uAmount.value = o.agents;
    agents.visible = o.agents > 0;
    bloom.uniforms.uBloom.value = 0.32 * o.bloom;
    bloom.uniforms.uGrain.value = o.grain;
    layout();
  }

  /** A canvas point (client pixels) as an angle round the rings, and how far out it is, in the plane. */
  function polarAt(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    const { rect } = view;
    const qx = ((clientX - box.left) / box.width - rect.cx) / rect.w + 0.5;
    const qy = 1 - ((1 - (clientY - box.top) / box.height - rect.cy) / rect.h + 0.5);
    const [cx, cy, flat, persp, roll, skew] = o.plane;
    const dx = (qx - cx) * uniforms.uImageAspect.value;
    const dy = qy - cy;
    const x = Math.cos(roll) * dx + Math.sin(roll) * dy;
    const y = -Math.sin(roll) * dx + Math.cos(roll) * dy;
    const k = 1 / (1 - (persp * y) / flat - skew * x);
    const px = x * k;
    const pz = (y * k) / flat;
    return { angle: Math.atan2(pz, px), radius: Math.hypot(px, pz) };
  }

  /** How far the centre and each ring have turned at this moment. */
  function angles() {
    const wound = WIND * Math.tanh(spin.wind / WIND);
    const free = 1 - aligning.amount;
    const turn = SWINGS.map(({ swing, period, grip }) => {
      const own = o.turn * swing * Math.sin((elapsed * Math.PI * 2) / period) + grip * wound;
      return free * MOST_TURN * Math.tanh(own / MOST_TURN);
    });
    shared.uAngle.value.set(turn[0], turn[1]);
  }

  function update(dt) {
    if (!spin.drag) {
      spin.wind += spin.pace * dt;
      spin.pace *= Math.exp(-dt * 1.4);
      spin.wind *= Math.exp(-dt * 0.4);
    }
    // Aligning eases the rings into line, holds them, then lets them go. Once they are in line, a light runs out along
    // the spoke they line up on and every point of light flares at once.
    const want = elapsed < aligning.until ? 1 : 0;
    aligning.amount += (want - aligning.amount) * (1 - Math.exp(-dt * 2.6));
    if (!aligning.lit && aligning.amount > 0.85) {
      aligning.lit = true;
      aligning.light = 1;
      aligning.run = 0;
      aligning.unison = 1;
    }
    aligning.light *= Math.exp(-dt * 0.8);
    aligning.unison *= Math.exp(-dt * 2.2);
    aligning.run += dt * 0.42;
    uniforms.uSpoke.value = aligning.light;
    uniforms.uSpokeR.value = 0.12 + aligning.run;
    agentUniforms.uUnison.value = aligning.unison;
    uniforms.uBreath.value = 0.28 * Math.sin(elapsed * 0.8);
    agentUniforms.uTime.value = elapsed;
    angles();
  }

  function draw(dt = 0) {
    if (!loaded) return;
    update(dt);
    bloom.render(scene, camera, elapsed);
  }

  function settling() {
    const want = elapsed < aligning.until ? 1 : 0;
    return Math.abs(spin.wind) > 0.002 || Math.abs(spin.pace) > 0.002 || aligning.light > 0.01 || Math.abs(want - aligning.amount) > 0.002;
  }

  function tick(now) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (playing) elapsed += dt * o.speed;
    draw(dt);
    // A spin or an alignment still plays out while time is held.
    if (onScreen && (playing || spin.drag || settling())) frame = requestAnimationFrame(tick);
  }

  function wake() {
    if (frame || !onScreen) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }

  /** Brings the rings into line for HOLD seconds of the hero's time (held still, they stay in line until it plays). */
  function align() {
    aligning.until = elapsed + HOLD;
    aligning.lit = false;
    spin.pace = 0;
    spin.wind = 0;
    wake();
  }

  function onDown(event) {
    if (!o.followPointer || event.button !== 0) return;
    const at = polarAt(event.clientX, event.clientY);
    spin.drag = { id: event.pointerId, angle: at.angle, time: event.timeStamp };
    spin.pace = 0;
    canvas.setPointerCapture?.(event.pointerId);
    wake();
  }
  function onMove(event) {
    if (!o.followPointer) return;
    const at = polarAt(event.clientX, event.clientY);
    // Close to the centre an angle means little: the pointer's sweep counts for more the further out it is.
    const reach = Math.min(1, Math.max(0, (at.radius - 0.08) / 0.14));
    if (spin.drag && spin.drag.id === event.pointerId) {
      // The rings are heavy: they follow a drag at a little over half its pace.
      const step = Math.atan2(Math.sin(at.angle - spin.drag.angle), Math.cos(at.angle - spin.drag.angle)) * reach * 0.6;
      const dt = Math.max(0.008, (event.timeStamp - spin.drag.time) / 1000);
      spin.wind += step;
      spin.pace = spin.pace * 0.6 + (step / dt) * 0.4;
      spin.drag.angle = at.angle;
      spin.drag.time = event.timeStamp;
    } else if (event.pointerType === "mouse" && spin.last) {
      spin.pace += Math.atan2(Math.sin(at.angle - spin.last), Math.cos(at.angle - spin.last)) * reach * 0.8;
    }
    spin.last = at.angle;
    wake();
  }
  function onUp(event) {
    if (spin.drag?.id !== event.pointerId) return;
    spin.drag = null;
    wake();
  }
  function onLeave() {
    spin.last = null;
  }
  function onPause() {
    playing = !playing;
    const paused = !playing;
    section.pause.setAttribute("aria-pressed", String(paused));
    section.pause.setAttribute("aria-label", paused ? "Play the animation" : "Pause the animation");
    section.pause.replaceChildren(icon(paused ? "play" : "pause"));
    if (playing) wake();
  }
  canvas.addEventListener("pointerdown", onDown);
  section.root.addEventListener("pointermove", onMove, { passive: true });
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  section.root.addEventListener("pointerleave", onLeave);
  section.align.addEventListener("click", align);
  section.pause.addEventListener("click", onPause);
  if (reduced) {
    section.pause.setAttribute("aria-pressed", "true");
    section.pause.setAttribute("aria-label", "Play the animation");
    section.pause.replaceChildren(icon("play"));
  }

  function resize() {
    const width = section.root.clientWidth;
    const height = section.root.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2, Math.sqrt(MOST_PIXELS / (width * height)), shownRatio(section.root, width)));
    renderer.setSize(width, height, false);
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    bloom.setSize(size.x, size.y);
    view.width = width;
    view.height = height;
    layout();
    if (!frame) draw();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(section.root);
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && playing) wake();
    if (!onScreen) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  visibility.observe(section.root);

  // The words arrive gently (opacity only), never holding back the button.
  if (!reduced) {
    for (const [i, el] of [section.heading, section.sub].entries()) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: i * 140, easing: "ease-out", fill: "backwards" });
    }
  }

  applyOptions();
  resize();

  const ready = new Promise((resolve) => {
    new THREE.TextureLoader().load(
      o.image,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        uniforms.uTex.value = texture;
        uniforms.uImageAspect.value = texture.image.width / texture.image.height;
        loaded = true;
        layout();
        draw();
        if (playing) wake();
        resolve();
      },
      undefined,
      () => {
        console.error(`Orbital Rings Hero: could not load the picture at ${o.image}`);
        resolve();
      },
    );
  });

  return {
    /** Settles once the picture has loaded and its first frame is drawn (or it could not be loaded). */
    ready,
    /** Brings the rings into line for a moment, as the button does. */
    align,
    /** Change options while it runs (the picture is read once, when it starts). */
    set(next) {
      o = { ...o, ...next };
      fill(section, o);
      applyOptions();
      if (!frame) draw();
    },
    play() {
      if (!playing) onPause();
    },
    pause() {
      if (playing) onPause();
    },
    dispose() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      section.root.removeEventListener("pointermove", onMove);
      section.root.removeEventListener("pointerleave", onLeave);
      uniforms.uTex.value?.dispose();
      for (const mesh of [picture, agents]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      bloom.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      section.root.remove();
    },
  };
}
