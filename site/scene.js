// The sunset behind the player: the scene of Synthwave Postcard 4k (src/postcard.js, v1.0.0), changed
// to take its clock and the sun's place from the page.

const RIDGE_MAX = 0.12, RIDGE_SUN_MAX = 0.25, DPR_MAX = 2, SHOOT_EVERY = 6, SHOOT_LEN = 0.8, SUN_UP = 0.7;
let x;
const M = Math;
const TAU = M.PI * 2;

// A hash of a number into [0, 1): stars, ridge and shooting stars come from it.
const R = (i) => ((M.sin(i * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1;

// Value noise: the hash, eased between whole numbers (the ridge's long slopes).
const N = (a) => {
  const i = M.floor(a);
  const f = a - i;
  return R(i) + (R(i + 1) - R(i)) * f * f * (3 - 2 * f);
};

// A vertical linear gradient from y0 to y1 with evenly spaced colour stops.
const grad = (y0, y1, stops) => {
  const g = x.createLinearGradient(0, y0, 0, y1);
  stops.map((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};

// Strokes the current path twice: a wide soft pass under a thin bright one, both at
// opacity a (1 unless given; the shooting star fades with it).
const glowStroke = (wide, thin, soft, a = 1) => {
  x.globalAlpha = soft * a;
  x.lineWidth = wide;
  x.stroke();
  x.globalAlpha = a;
  x.lineWidth = thin;
  x.stroke();
};

// Draws the picture at `ms` on canvas `c`, with the sun's centre at (sunX, sunY) and radius sunR,
// in CSS pixels. The horizon follows the sun.
export const drawScene = (c, ms, sunX, sunY, sunR) => {
  x ??= c.getContext('2d', { alpha: false });

  // The backing store: displayed size times min(devicePixelRatio, DPR_MAX), rounded down.
  const d = M.min(devicePixelRatio, DPR_MAX);
  const W = M.floor(c.clientWidth * d);
  const H = M.floor(c.clientHeight * d);
  if (c.width != W || c.height != H) {
    c.width = W;
    c.height = H;
  }

  const u = M.min(W, H);
  // No width or no height: nothing can be seen, and u = 0 would divide by zero below
  // (a NaN gradient throws). The next frame with a size draws the picture again.
  if (!u) return;
  const cx = sunX * d;
  const r = sunR * d; // the sun's radius
  const cy = sunY * d; // the sun's centre
  const hz = M.min(H - 1, M.max(1, cy + SUN_UP * r)); // the horizon, kept on the canvas when the page scrolls
  const gh = H - hz; // the ground's height

  x.globalCompositeOperation = 'source-over';
  x.globalAlpha = 1;
  x.lineJoin = 'round';

  // Sky: deep violet at the top to dusky magenta at the horizon.
  x.fillStyle = grad(0, hz, ['#04010d', '#12052c', '#330b55', '#5a1260']);
  x.fillRect(0, 0, W, hz);

  // Stars: 150, thinning toward the horizon. Each twinkles at a whole number of cycles per
  // 12 s with its own phase, so the twinkle repeats every 12 s without a jump.
  const tw = ((ms % 12e3) / 12e3) * TAU;
  x.fillStyle = '#fff';
  for (let i = 0; i < 150; i++) {
    x.globalAlpha = 0.12 + 0.88 * M.sin(tw * (1 + (i % 7)) + i * 2.4) ** 2;
    const s = M.ceil((0.8 + R(i + 0.3)) * d);
    x.fillRect(M.floor(R(i + 0.1) * W), M.floor(R(i + 0.2) ** 1.4 * cy), s, s);
  }

  // Shooting star: during the first SHOOT_LEN s of every SHOOT_EVERY s from timestamp 0.
  // It stays in the top quarter of the sky (above the sun's top at any aspect). Its length
  // runs from 0.4 up to 1 and back to 0.35 of its full length, so it is never as small as a
  // star; its opacity rises from 0 over the window's first tenth and falls to 0 over the
  // last, so it neither appears nor vanishes whole in one frame.
  const p = (ms % (SHOOT_EVERY * 1e3)) / (SHOOT_LEN * 1e3);
  if (p < 1) {
    const k = M.floor(ms / (SHOOT_EVERY * 1e3));
    const s = k % 2 ? 1 : -1; // alternate the direction
    const dx = s * 0.3 * u;
    const dy = 0.1 * hz;
    const hx = W * (0.5 - s * (0.12 + 0.25 * R(k + 0.6))) + p * dx;
    const hy = hz * (0.05 + 0.08 * R(k + 0.9)) + p * dy;
    const L = (0.16 * u * M.min(1, 0.4 + p * 6, 0.35 + (1 - p) * 8)) / M.hypot(dx, dy);
    const g = x.createLinearGradient(hx - dx * L, hy - dy * L, hx, hy);
    g.addColorStop(0, '#fff0');
    g.addColorStop(1, '#fff');
    x.strokeStyle = g;
    x.beginPath();
    x.moveTo(hx - dx * L, hy - dy * L);
    x.lineTo(hx, hy);
    glowStroke(4 * d, 1.5 * d, 0.3, M.min(1, p * 10, (1 - p) * 10));
  }

  // Sun glow: a soft rose halo around the sun.
  let g = x.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 2.6);
  g.addColorStop(0, '#ff3d9a40');
  g.addColorStop(1, '#ff3d9a00');
  x.globalAlpha = 1;
  x.fillStyle = g;
  x.fillRect(0, 0, W, hz);

  // Sun: a disc clipped (even-odd) by ten horizontal gaps. Gap i sits at q = (i + f) / 10
  // sun radii below the centre and is 0.13 q radii thick: born at the centre with no
  // thickness, wider as it drifts down, and gone below the horizon (q > 0.7) before the
  // drift repeats, so the repeat is seamless.
  const f = (ms % 2400) / 2400;
  x.save();
  x.beginPath();
  x.rect(cx - r, cy - r, 2 * r, 2 * r);
  for (let i = 0; i < 10; i++) {
    const q = (i + f) / 10;
    x.rect(cx - r, cy + q * r, 2 * r, 0.13 * q * r);
  }
  x.clip('evenodd');
  x.fillStyle = grad(cy - r, hz, ['#fff47a', '#ffc845', '#ff7a5c', '#ff4b8f']);
  x.beginPath();
  x.arc(cx, cy, r, 0, TAU);
  x.fill();
  x.restore();

  // Ridge: two dark silhouettes on the horizon, a hazy far one and a near one with a neon
  // rim, one vertex every v = 0.025 u from the centre out. The envelope is 0.7 RIDGE_SUN_MAX
  // sun radii across the sun (and a little beyond, so no segment rises above the cap inside
  // the sun's width), easing up to 0.95 RIDGE_MAX u toward the sides. On a canvas more than
  // 80 times as wide as it is tall the step is W / 2000 instead, so a layer never has more
  // than about 2,000 vertices whatever the shape (at 3840x1 the plain step would need
  // 300,000).
  const v = M.max(0.025 * u, W / 2e3);
  const n = M.ceil(W / v / 2) + 1;
  for (let l = 0; l < 2; l++) {
    x.beginPath();
    x.moveTo(0, hz + d);
    for (let i = -n; i <= n; i++) {
      const e = M.min(1, M.max(0, (M.abs(i * v) / r - 1.15) / 0.7));
      const top = 0.7 * RIDGE_SUN_MAX * r * (1 - e) + 0.95 * RIDGE_MAX * u * e;
      const j = i + l * 50;
      x.lineTo(cx + i * v, hz - top * (l ? 0.1 + 0.65 * N(j / 4) + 0.15 * R(j) : 0.55 + 0.45 * N(j / 9)));
    }
    x.lineTo(W, hz + d);
    x.fillStyle = l ? '#0b0219' : '#28093f';
    x.fill();
  }
  x.strokeStyle = '#ff4fd8';
  glowStroke(3 * d, d, 0.15);

  // Ground.
  x.fillStyle = grad(hz, H, ['#1d0638', '#0c0220', '#05010c']);
  x.fillRect(0, hz, W, gh);

  // Grid: 160 lines across at perspective depths 1 - g ... 160 - g, moving one depth step
  // per second, and 121 lines converging on (cx, hz). One path, stroked twice, with a
  // gradient that fades it out toward the horizon over 2.5 sqrt(gh d), about the depth at
  // which lines across come closer than their soft width and would merge into a solid band;
  // the farthest line enters unseen, 0.0075 gh below the horizon, under the horizon glow.
  const gs = (ms % 1000) / 1000;
  x.beginPath();
  for (let i = 0; i < 160; i++) {
    const y = hz + (gh * 1.2) / (i + 1 - gs);
    x.moveTo(0, y);
    x.lineTo(W, y);
  }
  for (let i = -60; i <= 60; i++) {
    x.moveTo(cx, hz);
    x.lineTo(cx + i * u * 0.3, H);
  }
  x.strokeStyle = grad(hz, hz + 2.5 * M.sqrt(gh * d), ['#ff2fd000', '#ff2fd040', '#ff2fd0']);
  glowStroke(5 * d, 1.3 * d, 0.22);

  // Horizon glow: a narrow band of light where sky meets ground, added on top, and a hot
  // line at the horizon itself. It reaches e up and e down: the ridge above it stays dark
  // and the far grid plain.
  const e = 0.018 * u;
  x.globalCompositeOperation = 'lighter';
  x.fillStyle = grad(hz - e, hz + e, ['#ff4fa000', '#ff60c0aa', '#ff4fa000']);
  x.fillRect(0, hz - e, W, 2 * e);
  x.fillStyle = '#ffb0e080';
  x.fillRect(0, hz - d, W, 2 * d);
};
