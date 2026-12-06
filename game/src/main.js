// The Lanternkeeper's Study — main loop: render the scene, walk Wren,
// draw the dialogue bar and inventory, and stage screenshot states.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let lastFrame = 0;
let lastStepSound = 0;

function update(dt) {
  if (state.shotMode) return; // frozen clock: staged screenshots never drift
  state.time += dt;
  if (state.walking) {
    const dx = state.playerTargetX - state.playerX;
    const speed = 0.24 * dt; // px per ms
    if (Math.abs(dx) <= speed) {
      state.playerX = state.playerTargetX;
    } else {
      state.playerX += Math.sign(dx) * speed;
      state.facing = Math.sign(dx);
      if (state.time - lastStepSound > 320) { lastStepSound = state.time; sfxStep(); }
    }
    if (Math.abs(state.playerX - state.playerTargetX) < 6) state.walking = false;
  }
  arriveCheck();
}

function render() {
  const t = state.time;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  const scene = SCENES[state.scene];
  scene.paint(ctx, t);
  drawHotspots(ctx, t);
  drawWren(ctx, state.playerX, FLOOR_Y, t, state.walking, state.facing);
  drawDialogueBar(ctx);
  drawInventoryStrip(ctx);
  if (state.ending) drawEnding(ctx, t);
  if (state.helpOpen) drawHelp(ctx);
  drawHoverTip(ctx);
}

function drawHoverTip(ctx) {
  if (!state.hovered || state.helpOpen) return;
  ctx.save();
  ctx.font = 'italic 16px Georgia, serif';
  const label = state.hovered.label;
  const tw = ctx.measureText(label).width;
  const x = clamp(mouseX, 12, CANVAS_W - tw - 28);
  const y = clamp(mouseY - 34, SCENE_H + 8, CANVAS_H - 30);
  ctx.fillStyle = 'rgba(20,12,6,0.9)';
  roundRect(ctx, x, y, tw + 20, 26, 13); ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 10, y + 14);
  ctx.restore();
}

let mouseX = 640, mouseY = 300;

function drawEnding(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,4,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, SCENE_H);
  const glow = ctx.createRadialGradient(640, 260, 20, 640, 260, 420);
  glow.addColorStop(0, 'rgba(255,210,110,0.85)');
  glow.addColorStop(1, 'rgba(255,210,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(140, 0, 1000, SCENE_H);
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('The light is home.', 640, 210);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '24px Georgia, serif';
  ctx.fillText('The beacon burns again. Ships find the shore,', 640, 290);
  ctx.fillText('and the moths come home to the lantern.', 640, 326);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Thank you for playing The Lanternkeeper’s Study.', 640, 400);
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Click anywhere — or press R — to play again.', 640, 470);
  ctx.restore();
}

function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(15,10,5,0.85)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#2a1c10';
  roundRect(ctx, 340, 130, 600, 480, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2;
  roundRect(ctx, 340, 130, 600, 480, 16); ctx.stroke();
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to play', 640, 180);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '20px Georgia, serif';
  const lines = [
    'Click anywhere — Wren walks there.',
    'Click a glowing hotspot to look, take, or talk.',
    'Click an inventory item, then a hotspot, to use it.',
    '',
    'Tab — cycle hotspots · Enter — use the cycled one',
    '1–6 — select an inventory item',
    'M — mute · Esc — close this help',
    '',
    'Your task: find the key, free the lens,',
    'fit it to the lantern, and light the beacon.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 226 + i * 32));
  ctx.restore();
}

function frame(now) {
  const dt = lastFrame ? Math.min(now - lastFrame, 50) : 16;
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

function init() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(shot);
  } else {
    say('Bram', 'The storm took the light, Wren. The beacon must burn again tonight.');
  }
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) * (CANVAS_W / rect.width);
    mouseY = (e.clientY - rect.top) * (CANVAS_H / rect.height);
  });
  bindInput();
  render();
  // A staged screenshot (?shot=...) is a frozen frame: one render is the
  // whole picture, so there is no loop to run and no glow left to drift.
  if (state.shotMode) return;
  requestAnimationFrame(frame);
}

init();
