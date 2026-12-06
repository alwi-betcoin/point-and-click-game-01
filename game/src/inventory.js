// The Lanternkeeper's Study — inventory: the strip at the bottom of the
// screen, its painted item icons, selection, and using an item on a hotspot.

const INVENTORY_SLOTS = 6;
const SLOT_SIZE = 60;
const SLOT_GAP = 12;
const STRIP_X0 = 36;

function inventorySlotRect(i) {
  return {
    x: STRIP_X0 + i * (SLOT_SIZE + SLOT_GAP),
    y: INVENTORY_Y + 22,
    w: SLOT_SIZE,
    h: SLOT_SIZE,
  };
}

function itemAtPoint(x, y) {
  for (let i = 0; i < state.inventory.length; i++) {
    const r = inventorySlotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return state.inventory[i];
  }
  return null;
}

// Draw one item's icon, painted with canvas shapes — no image files.
function drawItemIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'key') {
    ctx.strokeStyle = PALETTE.goldBright; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.02); ctx.lineTo(0, s * 0.32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, s * 0.32); ctx.lineTo(s * 0.14, s * 0.32); ctx.moveTo(0, s * 0.2); ctx.lineTo(s * 0.12, s * 0.2); ctx.stroke();
  } else if (id === 'matches') {
    ctx.fillStyle = '#7a2f22'; roundRect(ctx, -s * 0.28, -s * 0.2, s * 0.56, s * 0.4, s * 0.05); ctx.fill();
    ctx.fillStyle = PALETTE.parchment; ctx.fillRect(-s * 0.28, -s * 0.08, s * 0.56, s * 0.16);
    ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = s * 0.05;
    ctx.beginPath(); ctx.moveTo(-s * 0.12, s * 0.05); ctx.lineTo(s * 0.12, -s * 0.28); ctx.stroke();
    ctx.fillStyle = PALETTE.ember; ctx.beginPath(); ctx.arc(s * 0.14, -s * 0.3, s * 0.05, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'lens') {
    ctx.strokeStyle = '#cfe8e2'; ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(180,220,215,0.35)';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = s * 0.04;
    ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.12); ctx.lineTo(s * 0.05, s * 0.14); ctx.stroke();
  } else if (id === 'lantern') {
    ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = s * 0.06;
    ctx.beginPath(); ctx.arc(0, -s * 0.34, s * 0.07, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = state.flags.lanternLit ? 'rgba(255,210,110,0.95)' : 'rgba(210,190,150,0.4)';
    ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.26); ctx.lineTo(s * 0.2, -s * 0.26); ctx.lineTo(s * 0.26, s * 0.3); ctx.lineTo(-s * 0.26, s * 0.3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4d1f'; ctx.beginPath(); ctx.moveTo(-s * 0.26, s * 0.3); ctx.lineTo(s * 0.26, s * 0.3); ctx.stroke();
    if (state.flags.lanternLit) {
      ctx.fillStyle = 'rgba(255,200,90,0.35)';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Draw the inventory strip: label, slots, items, selection ring, hint.
function drawInventoryStrip(ctx) {
  ctx.save();
  ctx.fillStyle = '#241708';
  ctx.fillRect(0, INVENTORY_Y, CANVAS_W, INVENTORY_H);
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(0, INVENTORY_Y, CANVAS_W, 3);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('INVENTORY', STRIP_X0, INVENTORY_Y + 11);
  for (let i = 0; i < INVENTORY_SLOTS; i++) {
    const r = inventorySlotRect(i);
    ctx.fillStyle = i < state.inventory.length ? '#3a2716' : '#2c1e10';
    ctx.strokeStyle = '#6b4d2c'; ctx.lineWidth = 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill(); ctx.stroke();
    const item = state.inventory[i];
    if (item) {
      drawItemIcon(ctx, item.id, r.x + r.w / 2, r.y + r.h / 2 - 6, 44);
      ctx.fillStyle = PALETTE.parchment;
      ctx.font = '12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.name, r.x + r.w / 2, r.y + r.h - 9);
      if (state.selectedItem === item.id) {
        ctx.strokeStyle = PALETTE.goldBright; ctx.lineWidth = 3;
        roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.stroke();
      }
    }
  }
  ctx.fillStyle = '#a8875c';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'left';
  const hint = state.selectedItem
    ? 'Using ' + ITEMS[state.selectedItem].name + ' — click something in the scene, or press Esc to put it away.'
    : 'Click an item to use it · 1–6 select · Tab cycles hotspots · Esc help';
  ctx.fillText(hint, STRIP_X0 + INVENTORY_SLOTS * (SLOT_SIZE + SLOT_GAP) + 16, INVENTORY_Y + INVENTORY_H / 2 + 4);
  ctx.restore();
}

// Clicking an inventory slot selects (or deselects) that item for use.
function clickInventory(x, y) {
  const item = itemAtPoint(x, y);
  if (!item) return false;
  ensureAudio();
  if (state.selectedItem === item.id) {
    state.selectedItem = null;
    say('Wren', ITEMS[item.id].blurb);
  } else {
    state.selectedItem = item.id;
    sfxClick();
    say('Wren', ITEMS[item.id].blurb);
  }
  return true;
}
