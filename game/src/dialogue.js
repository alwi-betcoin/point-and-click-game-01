// The Lanternkeeper's Study — dialogue. Bram the lanternkeeper remembers
// what Wren has done: his lines change as the flags in state.js flip, and
// Wren answers back. One line shows at a time in the dialogue bar.

// Bram's greeting, chosen by how far the quest has come — he remembers.
function bramLine() {
  const f = state.flags;
  if (f.lanternLit) return 'There she burns, Wren. The light is home.';
  if (f.lensFitted) return 'A flame now, child. Strike a match — gently, gently.';
  if (f.lensTaken) return 'The lens! Fit it to the lantern upstairs, then give it fire.';
  if (f.cabinetUnlocked) return 'The cabinet gave up its lens? Good hands, Wren. Good hands.';
  if (f.drawerOpened) return 'The key opens the oak cabinet. The lens sleeps inside it.';
  if (!f.metBram) return 'The storm took the light, Wren. The beacon must burn again tonight.';
  return 'Key first, then lens, then flame. That is the whole of it.';
}

function say(speaker, text) {
  state.dialogue = { speaker, text };
  state.dialogueUntil = 0; // line stays until the next one replaces it
}

// Wren's own observations, spoken when she examines things.
function wrenObserves(text) { say('Wren', text); }

// Draw the dialogue bar: speaker name in gold, line in cream, on dark wood.
function drawDialogueBar(ctx) {
  ctx.save();
  ctx.fillStyle = '#2a1c10';
  ctx.fillRect(0, DIALOGUE_Y, CANVAS_W, DIALOGUE_H);
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(0, DIALOGUE_Y, CANVAS_W, 3);
  const d = state.dialogue;
  if (d.text) {
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(d.speaker + ':', 36, DIALOGUE_Y + 24);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '21px Georgia, serif';
    wrapText(ctx, d.text, 36, DIALOGUE_Y + 52, CANVAS_W - 72, 26);
  } else {
    ctx.fillStyle = '#8a6f4d';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('Click something in the scene — or press Tab to cycle the hotspots.', 36, DIALOGUE_Y + 42);
  }
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}
