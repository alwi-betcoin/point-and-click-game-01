// The Lanternkeeper's Study — game state: where Wren is, what she carries,
// what she has done, and what Bram the lanternkeeper remembers.

const ITEMS = {
  key:     { id: 'key',     name: 'Brass Key',    blurb: 'Cold, heavy, cut for the oak cabinet.' },
  matches: { id: 'matches', name: 'Matchbox',     blurb: 'Six matches left. Strike one wisely.' },
  lens:    { id: 'lens',    name: 'Glass Lens',   blurb: 'A lighthouse lens, ground to catch a flame.' },
  lantern: { id: 'lantern', name: 'Brass Lantern', blurb: 'Empty of glass and flame — for now.' },
};

// Fresh state for a new game. Flags are the NPC's memory: Bram's lines change
// as each one flips, so the story remembers what the player did.
function freshState() {
  return {
    scene: 'study',
    playerX: 640,
    playerTargetX: 640,
    walking: false,
    facing: 1,
    inventory: [],
    selectedItem: null,      // id of the inventory item armed for use, or null
    flags: {
      drawerOpened: false,
      matchesTaken: false,
      cabinetUnlocked: false,
      lensTaken: false,
      lanternTaken: false,
      lensFitted: false,
      lanternLit: false,
      metBram: false,
      portraitRead: false,
      atticDarkWarned: false,
      mothsFreed: false,
    },
    dialogue: { speaker: 'Wren', text: '' },
    dialogueUntil: 0,        // ms timestamp; 0 = line stays until replaced
    hovered: null,           // { kind: 'hotspot'|'item', id, label }
    cycledHotspot: -1,       // Tab-cycled hotspot index, -1 = none
    ending: false,
    helpOpen: false,
    muted: false,
    time: 0,                 // ms since load (frozen in screenshot mode)
    shotMode: false,         // true when ?shot= stages a fixed scene
  };
}

const state = freshState();

// Inventory helpers used by inventory.js and the puzzle logic.
function hasItem(id) { return state.inventory.some((it) => it.id === id); }
function addItem(id) {
  if (!hasItem(id)) state.inventory.push(ITEMS[id]);
}
function removeItem(id) {
  state.inventory = state.inventory.filter((it) => it.id !== id);
  if (state.selectedItem === id) state.selectedItem = null;
}
function setFlag(name) { state.flags[name] = true; }

// Staged states for screenshots (?shot=start|play|end). Each one stages a
// real, reachable game state — no faked pixels, only the game itself.
function applyShot(shot) {
  state.shotMode = true;
  state.time = 1200; // fixed clock so glows and flames never drift between shots
  if (shot === 'start') {
    state.scene = 'study';
    state.playerX = 620; state.playerTargetX = 620;
    addItem('key'); addItem('matches');
    state.flags.drawerOpened = true; state.flags.matchesTaken = true;
    say('Bram', 'The storm took the light, Wren. The beacon must burn again tonight.');
  } else if (shot === 'play') {
    state.scene = 'attic';
    state.playerX = 700; state.playerTargetX = 700;
    addItem('lens'); addItem('lantern');
    state.flags.drawerOpened = true; state.flags.matchesTaken = true;
    state.flags.cabinetUnlocked = true; state.flags.lensTaken = true;
    state.flags.lanternTaken = true;
    say('Wren', 'The lens fits the lantern — now it only needs a flame.');
  } else if (shot === 'end') {
    state.scene = 'attic';
    state.playerX = 640; state.playerTargetX = 640;
    addItem('key'); addItem('matches'); addItem('lantern');
    state.flags.drawerOpened = true; state.flags.matchesTaken = true;
    state.flags.cabinetUnlocked = true; state.flags.lensTaken = true;
    state.flags.lanternTaken = true; state.flags.lensFitted = true;
    state.flags.lanternLit = true;
    state.ending = true;
    say('Bram', 'There she burns, Wren. The light is home.');
  }
}

// say() lives in dialogue.js; this hoisted reference keeps state.js honest
// about the dependency without importing anything.
