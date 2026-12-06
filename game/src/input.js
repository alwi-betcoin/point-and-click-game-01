// The Lanternkeeper's Study — input: mouse and keyboard. Click to walk and
// interact, Tab to cycle hotspots, Enter to use the cycled one, 1–6 to pick
// an inventory item, Esc for help, M to mute, R to restart at the ending.

// The action Wren walks toward: run when she arrives at the target x.
let pendingAction = null;

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (CANVAS_W / rect.width),
    y: (event.clientY - rect.top) * (CANVAS_H / rect.height),
  };
}

function walkToAndDo(targetX, action) {
  state.playerTargetX = clamp(targetX, 60, CANVAS_W - 60);
  pendingAction = action;
  state.walking = true;
}

function arriveCheck() {
  if (!pendingAction) return;
  if (Math.abs(state.playerX - state.playerTargetX) < 6) {
    const action = pendingAction;
    pendingAction = null;
    state.walking = false;
    action();
  }
}

function clickHotspot(h) {
  ensureAudio();
  if (state.selectedItem && h.onUse) {
    // An inventory item is armed: try using it here first.
    const used = h.onUse(state.selectedItem);
    if (used) { state.selectedItem = null; return; }
    sfxDenied();
    say('Wren', 'That does not work on the ' + h.label.toLowerCase() + '.');
    state.selectedItem = null;
    return;
  }
  sfxClick();
  walkToAndDo(h.x + h.w / 2, h.onClick);
}

function handleClick(event) {
  if (state.ending) { restartGame(); return; }
  if (state.helpOpen) { state.helpOpen = false; return; }
  const p = canvasPoint(event);
  if (p.y >= INVENTORY_Y) {
    if (clickInventory(p.x, p.y)) return;
    return;
  }
  if (p.y >= DIALOGUE_Y) return; // dialogue bar is not clickable
  const h = hotspotAtPoint(p.x, p.y);
  if (h) { clickHotspot(h); return; }
  // Empty floor: just walk there.
  pendingAction = null;
  state.playerTargetX = clamp(p.x, 60, CANVAS_W - 60);
  state.walking = true;
  sfxClick();
}

function handleMouseMove(event) {
  const p = canvasPoint(event);
  if (p.y >= INVENTORY_Y) {
    const item = itemAtPoint(p.x, p.y);
    state.hovered = item ? { kind: 'item', id: item.id, label: item.name + ' — ' + item.blurb } : null;
    canvas.style.cursor = item ? 'pointer' : 'default';
    return;
  }
  if (p.y < SCENE_H) {
    const h = hotspotAtPoint(p.x, p.y);
    state.hovered = h ? { kind: 'hotspot', id: h.id, label: h.label } : null;
    canvas.style.cursor = h ? 'pointer' : 'default';
    return;
  }
  state.hovered = null;
  canvas.style.cursor = 'default';
}

function cycleHotspot(dir) {
  const list = SCENES[state.scene].hotspots;
  state.cycledHotspot = (state.cycledHotspot + dir + list.length) % list.length;
  const h = list[state.cycledHotspot];
  state.hovered = { kind: 'hotspot', id: h.id, label: h.label };
  sfxClick();
}

function handleKey(event) {
  if (event.key === 'Escape') {
    if (state.selectedItem) { state.selectedItem = null; return; }
    state.helpOpen = !state.helpOpen;
    return;
  }
  if (state.ending) {
    if (event.key === 'r' || event.key === 'R' || event.key === 'Enter') restartGame();
    return;
  }
  if (event.key === 'Tab') {
    event.preventDefault();
    cycleHotspot(event.shiftKey ? -1 : 1);
    return;
  }
  if (event.key === 'Enter' && state.cycledHotspot >= 0) {
    clickHotspot(SCENES[state.scene].hotspots[state.cycledHotspot]);
    return;
  }
  if (event.key === 'm' || event.key === 'M') {
    state.muted = !state.muted;
    say('Wren', state.muted ? 'The room falls quiet.' : 'Sound returns to the study.');
    return;
  }
  const num = parseInt(event.key, 10);
  if (num >= 1 && num <= state.inventory.length) {
    const item = state.inventory[num - 1];
    state.selectedItem = state.selectedItem === item.id ? null : item.id;
    say('Wren', ITEMS[item.id].blurb);
  }
}

function restartGame() {
  const keepShot = state.shotMode;
  const fresh = freshState();
  Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
  state.shotMode = keepShot;
  state.dialogue = { speaker: 'Bram', text: 'The storm took the light, Wren. The beacon must burn again tonight.' };
  sfxClick();
}

function bindInput() {
  canvas.addEventListener('click', handleClick);
  canvas.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('keydown', handleKey);
}
