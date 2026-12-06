// The Lanternkeeper's Study — scenes: three painted rooms, their hotspots,
// the puzzle chain, and Wren, the walking character. Every background is
// painted with canvas gradients and brush dabs; nothing is an image file.

// A hotspot: a rectangle in the scene, a label, and what happens on click
// (walk first, then act) or when an inventory item is used on it.
function hotspot(id, label, x, y, w, h, onClick, onUse) {
  return { id, label, x, y, w, h, onClick, onUse: onUse || null };
}

const SCENES = {
  study: {
    name: "The Lanternkeeper's Study",
    paint: paintStudy,
    hotspots: [
      hotspot('drawer', 'Desk Drawer', 300, 400, 260, 120,
        function () {
          if (!state.flags.drawerOpened) {
            setFlag('drawerOpened'); addItem('key'); sfxPickup();
            say('Wren', 'A brass key, still warm from the drawer. It must fit the oak cabinet.');
          } else wrenObserves('The drawer is empty now but for dust and one bent nail.');
        }),
      hotspot('mantel', 'Mantelpiece', 760, 325, 140, 55,
        function () {
          if (!state.flags.matchesTaken) {
            setFlag('matchesTaken'); addItem('matches'); sfxPickup();
            say('Wren', 'A matchbox on the mantel — six matches left. Strike one wisely.');
          } else wrenObserves('The mantel holds only a cold candlestick and Bram’s pipe.');
        }),
      hotspot('cabinet', 'Oak Cabinet', 920, 220, 170, 300,
        function () {
          const f = state.flags;
          if (!f.cabinetUnlocked) {
            if (hasItem('key')) {
              setFlag('cabinetUnlocked'); sfxUnlock();
              say('Bram', 'The key turns! The lens sleeps inside — take it, child.');
            } else { sfxDenied(); say('Wren', 'Locked. The key must be somewhere in this room.'); }
          } else if (!f.lensTaken) {
            setFlag('lensTaken'); addItem('lens'); sfxPickup();
            say('Wren', 'A lighthouse lens, ground to catch a flame. The lantern upstairs needs this.');
          } else wrenObserves('The cabinet stands open, its velvet lining empty.');
        },
        function (item) {
          if (item === 'key' && !state.flags.cabinetUnlocked) {
            setFlag('cabinetUnlocked'); sfxUnlock();
            say('Bram', 'The key turns! The lens sleeps inside — take it, child.');
            return true;
          }
          return false;
        }),
      hotspot('bram', 'Bram, the Lanternkeeper', 600, 300, 110, 220,
        function () {
          setFlag('metBram');
          say('Bram', bramLine());
        }),
      hotspot('door', 'Door to the Landing', 1140, 180, 110, 340,
        function () { goScene('landing'); }),
    ],
  },
  landing: {
    name: 'The Landing',
    paint: paintLanding,
    hotspots: [
      hotspot('portrait', 'Portrait of Keeper Anselm', 150, 120, 180, 240,
        function () {
          setFlag('portraitRead');
          say('Wren', '“The lens wakes the lantern; the lantern wakes the beacon.” — Keeper Anselm, 1891.');
        }),
      hotspot('window', 'Round Window', 560, 90, 160, 190,
        function () { wrenObserves('Rain hammers the round window. Somewhere beyond it, ships wait for our light.'); }),
      hotspot('atticdoor', 'Attic Door', 950, 160, 180, 360,
        function () {
          goScene('attic');
          if (!state.flags.atticDarkWarned && !state.flags.lanternLit) {
            setFlag('atticDarkWarned');
            say('Wren', 'Dark up here. The lantern stands somewhere in the gloom — I can just make it out.');
          }
        }),
      hotspot('backdoor', 'Back to the Study', 60, 300, 120, 220,
        function () { goScene('study'); }),
    ],
  },
  attic: {
    name: 'The Attic',
    paint: paintAttic,
    hotspots: [
      hotspot('lantern', 'Brass Lantern', 560, 300, 160, 220,
        function () {
          const f = state.flags;
          if (!f.lanternTaken) {
            setFlag('lanternTaken'); addItem('lantern'); sfxPickup();
            say('Wren', 'The brass lantern — heavy, and empty of glass and flame. It needs the lens first.');
          } else if (!f.lensFitted) {
            say('Wren', 'The lantern has no glass. The lens from the cabinet should fit here.');
          } else if (!f.lanternLit) {
            say('Wren', 'Lens fitted. Now a flame — a match, struck gently.');
          } else {
            say('Wren', 'The lantern burns steady and gold. It is ready for the beacon window.');
          }
        },
        function (item) {
          const f = state.flags;
          if (item === 'lens' && f.lanternTaken && !f.lensFitted) {
            setFlag('lensFitted'); removeItem('lens'); sfxUnlock();
            say('Wren', 'The lens clicks into the lantern like it was always meant to be there.');
            return true;
          }
          if (item === 'matches' && f.lensFitted && !f.lanternLit) {
            setFlag('lanternLit'); sfxLight();
            say('Bram', 'There she burns, Wren. Carry that light to the beacon window.');
            return true;
          }
          return false;
        }),
      hotspot('moths', 'Jar of Moths', 200, 420, 130, 100,
        function () {
          if (!state.flags.mothsFreed) {
            setFlag('mothsFreed'); sfxPickup();
            say('Wren', 'I lift the lid — the moths rise like embers and settle by the window, waiting for light.');
          } else wrenObserves('The jar stands open. The moths keep their patient, dusty vigil.');
        }),
      hotspot('beacon', 'Beacon Window', 900, 100, 200, 220,
        function () {
          if (state.flags.lanternLit) {
            state.ending = true; sfxFanfare();
            say('Bram', 'There she burns, Wren. The light is home.');
          } else {
            sfxDenied();
            say('Wren', 'Dark glass. The beacon only wakes when the lantern burns.');
          }
        }),
      hotspot('stairs', 'Stairs Down', 60, 380, 130, 140,
        function () { goScene('landing'); }),
    ],
  },
};

function goScene(name) {
  state.scene = name;
  state.playerX = 640; state.playerTargetX = 640;
  state.cycledHotspot = -1;
  state.selectedItem = null;
  sfxClick();
}

// ---- Painting: one function per room. Seeded dabs keep every frame identical. ----

function paintWall(ctx, rng, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, SCENE_H);
  for (let i = 0; i < 260; i++) {
    brushDab(ctx, rng, rng() * CANVAS_W, rng() * SCENE_H,
      20 + rng() * 70, 8 + rng() * 26,
      rng() > 0.5 ? 'rgba(255,220,160,0.05)' : 'rgba(20,10,5,0.06)', 1);
  }
}

function paintFloor(ctx, rng, y0, colorA, colorB) {
  ctx.fillStyle = colorA;
  ctx.fillRect(0, y0, CANVAS_W, SCENE_H - y0);
  for (let i = 0; i < 40; i++) {
    brushDab(ctx, rng, rng() * CANVAS_W, y0 + rng() * (SCENE_H - y0),
      30 + rng() * 90, 4 + rng() * 8, colorB, 0.12);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, y0, CANVAS_W, 3);
}

function paintWindow(ctx, x, y, w, h, night) {
  ctx.save();
  ctx.fillStyle = '#1d2733';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#2c3e55'); g.addColorStop(1, '#16202e');
  ctx.fillStyle = g;
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 6); ctx.fill();
  // rain streaks and a far-off lighthouse glimmer
  ctx.strokeStyle = 'rgba(180,200,230,0.35)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) {
    const rx = x + 14 + ((i * 37) % (w - 28));
    const ry = y + 10 + ((i * 53) % (h - 40));
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 16); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,220,130,0.9)';
  ctx.beginPath(); ctx.arc(x + w - 26, y + 26, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,130,0.25)';
  ctx.beginPath(); ctx.arc(x + w - 26, y + 26, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2716'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  ctx.restore();
}

function paintStudy(ctx, t) {
  const rng = mulberry32(4107);
  paintWall(ctx, rng, '#6b4423', '#4a2c15');
  paintFloor(ctx, rng, 500, '#5d3a22', '#7a5230');
  paintWindow(ctx, 70, 100, 160, 200, true);
  // bookshelves
  ctx.fillStyle = '#3f2716';
  ctx.fillRect(250, 90, 370, 300);
  for (let s = 0; s < 3; s++) {
    const sy = 110 + s * 92;
    ctx.fillStyle = '#54341c'; ctx.fillRect(258, sy + 74, 354, 8);
    for (let b = 0; b < 12; b++) {
      const bx = 264 + b * 28 + (rng() - 0.5) * 6;
      ctx.fillStyle = ['#8a4a33', '#6b7d4f', '#3f6f6a', '#a87c3f', '#5d3a6b'][Math.floor(rng() * 5)];
      ctx.fillRect(bx, sy + 8 + rng() * 10, 20, 66 - rng() * 12);
    }
  }
  // fireplace + mantel
  ctx.fillStyle = '#4a2f1a'; ctx.fillRect(640, 330, 260, 190);
  ctx.fillStyle = '#2b1a0e'; ctx.fillRect(690, 400, 160, 120);
  const fg = ctx.createRadialGradient(770, 480, 6, 770, 480, 90);
  fg.addColorStop(0, 'rgba(255,170,60,0.9)'); fg.addColorStop(1, 'rgba(200,80,20,0)');
  ctx.fillStyle = fg; ctx.fillRect(680, 380, 180, 140);
  ctx.fillStyle = '#7a5230'; ctx.fillRect(630, 322, 280, 16);
  // desk with drawer
  ctx.fillStyle = '#4a2c15'; ctx.fillRect(300, 400, 260, 120);
  ctx.fillStyle = '#5d3a22'; ctx.fillRect(300, 400, 260, 14);
  ctx.fillStyle = '#3a2110'; ctx.fillRect(330, 430, 200, 60);
  ctx.fillStyle = PALETTE.gold; ctx.beginPath(); ctx.arc(430, 460, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b1a0e'; ctx.fillRect(320, 360, 60, 40); // inkwell + papers
  ctx.fillStyle = PALETTE.parchment; ctx.fillRect(400, 372, 90, 28);
  // oak cabinet, brass-bound
  ctx.fillStyle = '#3f2716'; ctx.fillRect(920, 220, 170, 300);
  ctx.fillStyle = '#54341c'; ctx.fillRect(932, 232, 146, 276);
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
  ctx.strokeRect(940, 240, 130, 120); ctx.strokeRect(940, 372, 130, 120);
  ctx.fillStyle = PALETTE.goldBright; ctx.beginPath(); ctx.arc(1050, 366, 6, 0, Math.PI * 2); ctx.fill();
  if (state.flags.cabinetUnlocked) {
    ctx.fillStyle = 'rgba(255,220,140,0.85)';
    ctx.beginPath(); ctx.arc(1005, 300, 16, 0, Math.PI * 2); ctx.fill();
  }
  // door to the landing
  ctx.fillStyle = '#2c1a0c'; ctx.fillRect(1140, 180, 110, 340);
  ctx.fillStyle = '#4a2c15'; ctx.fillRect(1150, 190, 90, 320);
  ctx.fillStyle = PALETTE.gold; ctx.beginPath(); ctx.arc(1224, 350, 6, 0, Math.PI * 2); ctx.fill();
  drawBram(ctx, 655, FLOOR_Y, t);
  paintVignette(ctx);
}

function paintLanding(ctx, t) {
  const rng = mulberry32(9021);
  paintWall(ctx, rng, '#3f4a55', '#2c3540');
  paintFloor(ctx, rng, 500, '#4a3423', '#6b4d2c');
  // runner carpet
  ctx.fillStyle = '#7a2f22'; ctx.fillRect(420, 500, 440, 124);
  ctx.fillStyle = PALETTE.gold; ctx.fillRect(420, 500, 440, 5); ctx.fillRect(420, 619, 440, 5);
  // portrait of Keeper Anselm
  ctx.fillStyle = '#6b4d1f'; ctx.fillRect(150, 120, 180, 240);
  ctx.fillStyle = '#2c3540'; ctx.fillRect(162, 132, 156, 216);
  ctx.fillStyle = '#c9a86a'; ctx.beginPath(); ctx.arc(240, 210, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3f6f6a'; ctx.fillRect(196, 252, 88, 80);
  ctx.fillStyle = '#e8d9b0'; ctx.beginPath(); ctx.arc(240, 205, 26, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#1d2733'; ctx.fillRect(228, 196, 7, 5); ctx.fillRect(248, 196, 7, 5);
  ctx.fillStyle = PALETTE.gold; ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Keeper Anselm, 1891', 240, 348);
  // round window
  ctx.save();
  ctx.fillStyle = '#1d2733'; ctx.beginPath(); ctx.arc(640, 185, 95, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(640, 90, 640, 280);
  g.addColorStop(0, '#2c3e55'); g.addColorStop(1, '#16202e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(640, 185, 86, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(180,200,230,0.35)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    const rx = 580 + ((i * 41) % 120), ry = 110 + ((i * 29) % 130);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 15); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,220,130,0.9)';
  ctx.beginPath(); ctx.arc(680, 130, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2716'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(640, 185, 86, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640, 99); ctx.lineTo(640, 271); ctx.moveTo(554, 185); ctx.lineTo(726, 185); ctx.stroke();
  ctx.restore();
  // attic door
  ctx.fillStyle = '#2c1a0c'; ctx.fillRect(950, 160, 180, 360);
  ctx.fillStyle = '#4a2c15'; ctx.fillRect(962, 172, 156, 336);
  ctx.fillStyle = PALETTE.gold; ctx.beginPath(); ctx.arc(1096, 340, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4d1f'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('ATTIC', 1040, 200);
  // back door
  ctx.fillStyle = '#2c1a0c'; ctx.fillRect(60, 300, 120, 220);
  ctx.fillStyle = '#54341c'; ctx.fillRect(70, 310, 100, 200);
  paintVignette(ctx);
}

function paintAttic(ctx, t) {
  const rng = mulberry32(5513);
  paintWall(ctx, rng, '#4a3826', '#2e2115');
  paintFloor(ctx, rng, 500, '#4a3423', '#6b4d2c');
  // roof beams
  ctx.fillStyle = '#2c1e12';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(420, 0); ctx.lineTo(120, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 0); ctx.lineTo(860, 0); ctx.lineTo(1160, 300); ctx.lineTo(1280, 300); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3f2716'; ctx.fillRect(0, 290, 1280, 14);
  // round rug under the lantern stand
  ctx.fillStyle = '#7a2f22';
  ctx.beginPath(); ctx.ellipse(640, 560, 180, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(640, 560, 150, 26, 0, 0, Math.PI * 2); ctx.stroke();
  // crates stacked at the right
  ctx.fillStyle = '#4a2c15'; ctx.fillRect(1150, 430, 110, 90);
  ctx.fillStyle = '#5d3a22'; ctx.fillRect(1162, 360, 86, 70);
  ctx.strokeStyle = '#3a2110'; ctx.lineWidth = 3;
  ctx.strokeRect(1150, 430, 110, 90); ctx.strokeRect(1162, 360, 86, 70);
  // hanging oil lamp: the attic's one warm light before the beacon burns
  ctx.strokeStyle = '#2c1e12'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(480, 0); ctx.lineTo(480, 130); ctx.stroke();
  ctx.fillStyle = 'rgba(255,200,100,0.28)';
  ctx.beginPath(); ctx.arc(480, 160, 70, 0, Math.PI * 2); ctx.fill();
  drawLanternProp(ctx, 480, 160, t);
  // dust motes drifting in the lamplight
  ctx.fillStyle = 'rgba(255,230,180,0.5)';
  for (let i = 0; i < 12; i++) {
    const mx = 420 + ((i * 53) % 260) + Math.sin(t / 700 + i) * 8;
    const my = 120 + ((i * 37) % 200) + Math.cos(t / 900 + i) * 6;
    ctx.beginPath(); ctx.arc(mx, my, 2, 0, Math.PI * 2); ctx.fill();
  }
  // beacon window with the sea beyond
  ctx.fillStyle = '#1d2733'; ctx.fillRect(900, 100, 200, 220);
  const g = ctx.createLinearGradient(900, 100, 900, 320);
  g.addColorStop(0, '#2c3e55'); g.addColorStop(1, '#101a26');
  ctx.fillStyle = g; ctx.fillRect(908, 108, 184, 204);
  ctx.fillStyle = 'rgba(255,220,130,0.9)';
  ctx.beginPath(); ctx.arc(1060, 140, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2716'; ctx.lineWidth = 5;
  ctx.strokeRect(900, 100, 200, 220);
  ctx.beginPath(); ctx.moveTo(1000, 100); ctx.lineTo(1000, 320); ctx.stroke();
  if (state.flags.lanternLit) {
    const bg = ctx.createRadialGradient(1000, 210, 10, 1000, 210, 260);
    bg.addColorStop(0, 'rgba(255,210,110,0.85)'); bg.addColorStop(1, 'rgba(255,210,110,0)');
    ctx.fillStyle = bg; ctx.fillRect(760, 0, 480, 420);
  }
  // lantern stand, with the big brass lantern on it
  ctx.fillStyle = '#3f2716'; ctx.fillRect(600, 480, 80, 40);
  ctx.fillStyle = '#54341c'; ctx.fillRect(620, 300, 40, 180);
  ctx.save();
  ctx.translate(640, 340); ctx.scale(1.6, 1.6);
  drawLanternProp(ctx, 0, 0, t);
  ctx.restore();
  // jar of moths
  ctx.fillStyle = 'rgba(200,220,210,0.35)';
  roundRect(ctx, 200, 420, 130, 100, 12); ctx.fill();
  ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 3;
  roundRect(ctx, 200, 420, 130, 100, 12); ctx.stroke();
  ctx.fillStyle = '#3a2c22';
  for (let i = 0; i < 5; i++) {
    const mx = 220 + i * 22, my = 480 - (i % 2) * 14;
    ctx.beginPath(); ctx.ellipse(mx, my, 7, 4, (i - 2) * 0.3, 0, Math.PI * 2); ctx.fill();
  }
  if (state.flags.mothsFreed) {
    ctx.fillStyle = 'rgba(240,230,200,0.9)';
    for (let i = 0; i < 5; i++) {
      const mx = 700 + i * 46 + Math.sin(t / 500 + i) * 12;
      const my = 180 + (i % 3) * 30 + Math.cos(t / 600 + i) * 8;
      ctx.beginPath(); ctx.ellipse(mx, my, 6, 4, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // old trunk
  ctx.fillStyle = '#4a2c15'; ctx.fillRect(350, 450, 160, 70);
  ctx.fillStyle = '#5d3a22'; ctx.fillRect(350, 450, 160, 14);
  ctx.fillStyle = PALETTE.gold; ctx.fillRect(422, 450, 14, 70);
  // stairs down
  ctx.fillStyle = '#2c1a0c'; ctx.fillRect(60, 380, 130, 140);
  ctx.fillStyle = '#54341c'; ctx.fillRect(70, 390, 110, 120);
  // darkness until the lantern burns: a soft veil, lifted around Wren
  if (!state.flags.lanternLit) {
    const dark = ctx.createRadialGradient(state.playerX, FLOOR_Y - 60, 120, state.playerX, FLOOR_Y - 60, 540);
    dark.addColorStop(0, 'rgba(8,8,16,0)'); dark.addColorStop(1, 'rgba(8,8,16,0.34)');
    ctx.fillStyle = dark; ctx.fillRect(0, 0, CANVAS_W, SCENE_H);
  }
  paintVignette(ctx);
}

function paintVignette(ctx) {
  const v = ctx.createRadialGradient(640, 300, 260, 640, 300, 780);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, CANVAS_W, SCENE_H);
}

// ---- Characters ----

function drawBram(ctx, x, floorY, t) {
  const bob = Math.sin(t / 900) * 2;
  ctx.save();
  ctx.translate(x, floorY + bob);
  // long coat
  ctx.fillStyle = '#3f6f6a';
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-26, -120); ctx.lineTo(26, -120); ctx.lineTo(34, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c4f4b'; ctx.fillRect(-26, -120, 52, 14);
  // beard and face
  ctx.fillStyle = '#e8c9a0'; ctx.beginPath(); ctx.arc(0, -148, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9d9d9';
  ctx.beginPath(); ctx.moveTo(-18, -140); ctx.quadraticCurveTo(0, -108, 18, -140); ctx.quadraticCurveTo(0, -132, -18, -140); ctx.fill();
  ctx.fillStyle = '#1d2733'; ctx.fillRect(-10, -152, 5, 4); ctx.fillRect(5, -152, 5, 4);
  // wide-brimmed keeper's hat
  ctx.fillStyle = '#2c1e12'; ctx.beginPath(); ctx.ellipse(0, -164, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-18, -186, 36, 24);
  // brass lantern in hand
  ctx.fillStyle = 'rgba(255,210,110,0.5)';
  ctx.beginPath(); ctx.arc(44, -70, 26, 0, Math.PI * 2); ctx.fill();
  drawLanternProp(ctx, 44, -70, t);
  ctx.restore();
}

function drawLanternProp(ctx, x, y, t) {
  const flicker = state.flags.lanternLit ? 0.75 + Math.sin(t / 130) * 0.15 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -26, 6, Math.PI, 0); ctx.stroke();
  if (flicker > 0) {
    ctx.fillStyle = 'rgba(255,200,90,' + flicker + ')';
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = state.flags.lanternLit ? 'rgba(255,214,120,0.95)' : 'rgba(210,190,150,0.45)';
  ctx.beginPath(); ctx.moveTo(-16, -20); ctx.lineTo(16, -20); ctx.lineTo(20, 22); ctx.lineTo(-20, 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b4d1f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-20, 22); ctx.lineTo(20, 22); ctx.stroke();
  ctx.restore();
}

// Wren, the apprentice: teal cloak, hood, satchel, quick feet.
function drawWren(ctx, x, floorY, t, walking, facing) {
  const bob = walking ? Math.abs(Math.sin(t / 110)) * 5 : Math.sin(t / 900) * 1.5;
  ctx.save();
  ctx.translate(x, floorY - bob);
  ctx.scale(facing, 1);
  // cloak
  ctx.fillStyle = '#3f6f6a';
  ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-30, -70, -14, -96); ctx.lineTo(14, -96); ctx.quadraticCurveTo(30, -70, 24, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.gold; ctx.fillRect(-24, -6, 48, 4);
  // satchel
  ctx.fillStyle = '#8a4a33'; ctx.fillRect(14, -58, 18, 22);
  // face in the hood
  ctx.fillStyle = '#e8c9a0'; ctx.beginPath(); ctx.arc(0, -108, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c4f4b';
  ctx.beginPath(); ctx.arc(0, -110, 19, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-19, -108); ctx.quadraticCurveTo(0, -136, 19, -108); ctx.quadraticCurveTo(0, -118, -19, -108); ctx.fill();
  ctx.fillStyle = '#1d2733'; ctx.fillRect(-7, -110, 4, 3); ctx.fillRect(3, -110, 4, 3);
  // feet
  if (walking) {
    ctx.fillStyle = '#2c1e12';
    ctx.fillRect(-16, -4, 12, 5); ctx.fillRect(6, -8, 12, 5);
  }
  // soft shadow
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, floorY + 2, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- Hotspot glow and labels: always readable, brighter on hover. ----

function drawHotspots(ctx, t) {
  const scene = SCENES[state.scene];
  const pulse = 0.55 + Math.sin(t / 350) * 0.25;
  scene.hotspots.forEach((h, i) => {
    const isHover = state.hovered && state.hovered.kind === 'hotspot' && state.hovered.id === h.id;
    const isCycled = state.cycledHotspot === i;
    const cx = h.x + h.w / 2, cy = h.y + h.h / 2;
    ctx.save();
    ctx.strokeStyle = isHover || isCycled ? PALETTE.goldBright : 'rgba(255,215,120,' + pulse.toFixed(2) + ')';
    ctx.lineWidth = isHover || isCycled ? 3.5 : 2;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -t / 60;
    roundRect(ctx, h.x, h.y, h.w, h.h, 12); ctx.stroke();
    ctx.setLineDash([]);
    // sparkle dots at the corners so the hotspot reads as usable at a glance
    ctx.fillStyle = 'rgba(255,215,120,0.9)';
    [[h.x + 6, h.y + 6], [h.x + h.w - 6, h.y + 6], [h.x + 6, h.y + h.h - 6], [h.x + h.w - 6, h.y + h.h - 6]].forEach((p) => {
      ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, Math.PI * 2); ctx.fill();
    });
    // label chip
    ctx.font = 'bold 15px Georgia, serif';
    const tw = ctx.measureText(h.label).width;
    const lx = clamp(cx - tw / 2 - 10, 8, CANVAS_W - tw - 28);
    const ly = h.y - 30 < 8 ? h.y + h.h + 8 : h.y - 30;
    ctx.fillStyle = 'rgba(30,18,8,0.88)';
    roundRect(ctx, lx, ly, tw + 20, 24, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,120,0.7)'; ctx.lineWidth = 1;
    roundRect(ctx, lx, ly, tw + 20, 24, 12); ctx.stroke();
    ctx.fillStyle = PALETTE.parchment;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(h.label, lx + 10, ly + 13);
    ctx.restore();
  });
  // scene title, top-left
  ctx.save();
  ctx.fillStyle = 'rgba(30,18,8,0.72)';
  roundRect(ctx, 16, 14, 330, 34, 16); ctx.fill();
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(scene.name, 30, 32);
  ctx.restore();
}

function hotspotAtPoint(x, y) {
  if (y > SCENE_H) return null;
  const list = SCENES[state.scene].hotspots;
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
