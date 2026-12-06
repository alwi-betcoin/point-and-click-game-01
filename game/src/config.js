// The Lanternkeeper's Study — configuration, palette and small helpers.
// A point-and-click adventure painted on one canvas. No libraries, no network:
// every pixel is drawn here, every sound is synthesized in audio.js.

const CANVAS_W = 1280;
const CANVAS_H = 800;
const SCENE_H = 624;          // painted scene occupies the top of the canvas
const DIALOGUE_Y = 624;       // dialogue bar
const DIALOGUE_H = 84;
const INVENTORY_Y = 708;      // inventory strip at the bottom
const INVENTORY_H = 92;
const FLOOR_Y = 560;          // where the character's feet walk in the scene

// Warm lamplight palette: the whole game is painted in these tones.
const PALETTE = {
  ink: '#2b1d12',
  parchment: '#f3e3c2',
  parchmentDim: '#d9c49a',
  gold: '#e8b64c',
  goldBright: '#ffd97a',
  ember: '#c96f2e',
  teal: '#3f6f6a',
  night: '#1d2733',
  moss: '#6b7d4f',
  brick: '#8a4a33',
  wood: '#5d3a22',
  woodDark: '#3f2716',
  cream: '#f7ecd2',
};

// Deterministic pseudo-random: same seed, same brush strokes every run,
// so screenshots are reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

// A soft painterly dab: many translucent ellipses read as brushwork.
function brushDab(ctx, rng, x, y, rx, ry, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, (rng() - 0.5) * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
