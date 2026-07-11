const TILE_META = {
  A: { name: 'Rubro Solar', color: '#c32b2b' },
  B: { name: 'Azul Real', color: '#2b4c8c' },
  C: { name: 'Verde Orquídea', color: '#2f6f62' },
  D: { name: 'Estrela Terracota', color: '#8c3b2b' },
};
const TILE_TYPES = ['A','B','C','D'];

const TILE_SVG = {
  A: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="#c32b2b"/><rect x="5" y="5" width="90" height="90" fill="none" stroke="#e8b23a" stroke-width="3"/><circle cx="50" cy="50" r="15" fill="none" stroke="#e8b23a" stroke-width="3"/><circle cx="50" cy="50" r="5" fill="#e8b23a"/><g fill="#e8b23a"><path d="M50 18 Q61 30 50 42 Q39 30 50 18 Z"/><path d="M50 82 Q61 70 50 58 Q39 70 50 82 Z"/><path d="M18 50 Q30 39 42 50 Q30 61 18 50 Z"/><path d="M82 50 Q70 39 58 50 Q70 61 82 50 Z"/></g></svg>`,
  B: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="#fdfaf3"/><rect x="6" y="6" width="88" height="88" fill="none" stroke="#2b4c8c" stroke-width="3"/><g fill="none" stroke="#2b4c8c" stroke-width="3"><path d="M50 24 Q61 36 50 50 Q39 36 50 24 Z"/><path d="M50 76 Q61 64 50 50 Q39 64 50 76 Z"/><path d="M24 50 Q36 39 50 50 Q36 61 24 50 Z"/><path d="M76 50 Q64 39 50 50 Q64 61 76 50 Z"/></g><circle cx="50" cy="50" r="6" fill="#e8b23a"/><g fill="#2b4c8c"><path d="M8 8 q12 0 12 12 q-12 0 -12 -12 Z"/><path d="M92 8 q-12 0 -12 12 q12 0 12 -12 Z"/><path d="M8 92 q12 0 12 -12 q-12 0 -12 12 Z"/><path d="M92 92 q-12 0 -12 -12 q12 0 12 12 Z"/></g></svg>`,
  C: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="#2f6f62"/><g fill="#e8b23a"><ellipse cx="50" cy="34" rx="9" ry="16" transform="rotate(-26 50 34)"/><ellipse cx="50" cy="34" rx="9" ry="16" transform="rotate(26 50 34)"/><ellipse cx="50" cy="28" rx="10" ry="13"/></g><circle cx="50" cy="41" r="5" fill="#6e3b8c"/><path d="M50 46 Q31 55 36 76 Q41 65 50 65 Q59 65 64 76 Q69 55 50 46 Z" fill="none" stroke="#4a2568" stroke-width="3.5"/></svg>`,
  D: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="#8c3b2b"/><polygon points="50,50 50,4 82.5,17.5" fill="#e8b23a"/><polygon points="50,50 82.5,17.5 96,50" fill="#2f6f62"/><polygon points="50,50 96,50 82.5,82.5" fill="#8c3b2b"/><polygon points="50,50 82.5,82.5 50,96" fill="#e8b23a"/><polygon points="50,50 50,96 17.5,82.5" fill="#2f6f62"/><polygon points="50,50 17.5,82.5 4,50" fill="#8c3b2b"/><polygon points="50,50 4,50 17.5,17.5" fill="#e8b23a"/><polygon points="50,50 17.5,17.5 50,4" fill="#2f6f62"/><circle cx="50" cy="50" r="15" fill="#e8b23a"/><circle cx="50" cy="50" r="7" fill="#2f6f62"/></svg>`,
};

const SHAPES = {
  I: [[0,0],[0,1],[0,2],[0,3]], O: [[0,0],[0,1],[1,0],[1,1]],
  T: [[0,0],[0,1],[0,2],[1,1]], S: [[0,1],[0,2],[1,0],[1,1]],
  Z: [[0,0],[0,1],[1,1],[1,2]], J: [[0,0],[1,0],[1,1],[1,2]],
  L: [[0,2],[1,0],[1,1],[1,2]],
};

const BOARD_SIZE = 6, ZONE_COUNT = 9, HAND_SIZE = 5, MAX_STACK = 3, TOTAL_START_PIECES = 20, MAX_UNDOS = 2;
let boardCells, zones, zoneOf, deckCount, hand, roundActive;
let dragIndex = null, isDragging = false, isDestroyMode = false;
let historyStack = [], undosUsed = 0;

let totalScore = 0; // Inicializamos zerado sempre

const bgMusic = document.getElementById('bg-music');
document.body.addEventListener('click', () => {
  if (bgMusic.paused) { bgMusic.volume = 0.4; bgMusic.play().catch(() => {}); }
}, { once: true });

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playTileSound() {
  if(audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(350, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.08);
  gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
  osc.start(); osc.stop(audioCtx.currentTime + 0.08);
}

function rotateShape(cells) {
  const maxR = Math.max(...cells.map(c => c[0]));
  let rot = cells.map(([r,c]) => [c, maxR - r]);
  const minR = Math.min(...rot.map(c => c[0]));
  const minC = Math.min(...rot.map(c => c[1]));
  return rot.map(([r,c]) => [r - minR, c - minC]);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i+1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

let cardIdCounter = 1;
function makeCard() {
  const keys = Object.keys(SHAPES);
  const shapeName = keys[Math.floor(Math.random()*keys.length)];
  return { id: cardIdCounter++, shapeName, cells: SHAPES[shapeName].map(c => [...c]), tiles: shuffle(TILE_TYPES) };
}

const FALLBACK_LAYOUT = (() => { 
  const zc = [];
  for (let br=0; br<BOARD_SIZE; br+=2) for (let bc=0; bc<BOARD_SIZE; bc+=2) zc.push({ cells: [[br,bc],[br,bc+1],[br+1,bc],[br+1,bc+1]] });
  return zc;
})();

function generateRandomLayout() {
  const N = BOARD_SIZE, DIRS = [[-1,0],[1,0],[0,-1],[0,1]];
  for (let attempt = 0; attempt < 800; attempt++) {
    const grid = Array.from({length:N}, () => Array(N).fill(-1));
    let ok = true;
    for (let zoneIdx = 0; zoneIdx < ZONE_COUNT && ok; zoneIdx++) {
      let seed = null;
      for (let r=0; r<N && !seed; r++) for (let c=0; c<N && !seed; c++) if (grid[r][c] === -1) seed = [r,c];
      if (!seed) { ok = false; break; }
      const region = [seed]; grid[seed[0]][seed[1]] = zoneIdx;
      while (region.length < 4) {
        const seen = new Set(), frontier = [];
        for (const [r,c] of region) {
          for (const [dr,dc] of DIRS) {
            const nr = r+dr, nc = c+dc;
            if (nr>=0 && nr<N && nc>=0 && nc<N && grid[nr][nc] === -1) {
              const key = nr+','+nc;
              if (!seen.has(key)) { seen.add(key); frontier.push([nr,nc]); }
            }
          }
        }
        if (frontier.length === 0) { ok = false; break; }
        const [pr,pc] = frontier[Math.floor(Math.random()*frontier.length)];
        region.push([pr,pc]); grid[pr][pc] = zoneIdx;
      }
    }
    if (ok) {
      const zc = Array.from({length:ZONE_COUNT}, () => []);
      for (let r=0; r<N; r++) for (let c=0; c<N; c++) zc[grid[r][c]].push([r,c]);
      return zc.map(cells => ({ cells }));
    }
  }
  return FALLBACK_LAYOUT;
}

function triggerFlash(tileType) {
  const flash = document.getElementById('bg-flash');
  flash.innerHTML = TILE_SVG[tileType];
  flash.classList.remove('active'); void flash.offsetWidth; flash.classList.add('active');
}

/* --- SISTEMA DE ESTADO / DESFAZER --- */
function saveState() {
  historyStack.push(JSON.stringify({ boardCells, hand, zones, totalScore, deckCount }));
  updateUndoBtn();
}

function undo() {
  if (historyStack.length === 0 || undosUsed >= MAX_UNDOS) return;
  const state = JSON.parse(historyStack.pop());
  boardCells = state.boardCells;
  hand = state.hand;
  zones = state.zones;
  totalScore = state.totalScore;
  deckCount = state.deckCount;
  
  undosUsed++;
  updateUndoBtn();
  updateScoreUI();
  render();
}

function updateUndoBtn() {
  const btn = document.getElementById('btn-undo');
  const rem = MAX_UNDOS - undosUsed;
  btn.textContent = `Desfazer (${rem})`;
  btn.disabled = historyStack.length === 0 || rem <= 0;
}
/* ------------------------------------ */

function updateScoreUI() {
  document.getElementById('stat-score').textContent = totalScore;
  
  const btnDestroy = document.getElementById('btn-destroy');
  const btnBuy = document.getElementById('btn-buy');
  
  btnDestroy.disabled = totalScore < 1;
  if(totalScore < 1 && isDestroyMode) toggleDestroyMode();

  btnBuy.disabled = totalScore < 5;
}

function evaluateZones() {
  let flashed = false;
  let allZonesComplete = true;

  zones.forEach(z => {
    const matchCount = z.cells.filter(([zr,zc]) => topOf(zr,zc) === z.tileType).length;
    z.completed = (matchCount === 4);
    
    if (!z.completed) allZonesComplete = false;

    if (z.completed && !z.awarded) {
      totalScore += 10;
      z.awarded = true;
      if (!flashed) { triggerFlash(z.tileType); flashed = true; }
    } else if (!z.completed && z.awarded) {
      totalScore -= 10;
      z.awarded = false;
    }
  });

  updateScoreUI();
  return allZonesComplete;
}

function newRound() {
  boardCells = Array.from({length:BOARD_SIZE}, () => Array.from({length:BOARD_SIZE}, () => []));
  const layout = generateRandomLayout();
  const tilesForZones = shuffle(Array.from({length:ZONE_COUNT}, (_,i) => TILE_TYPES[i % TILE_TYPES.length]));
  zones = layout.map((z, i) => ({ id:i, cells: z.cells, tileType: tilesForZones[i], completed:false, awarded:false }));
  zoneOf = {}; zones.forEach((z, zi) => z.cells.forEach(([r,c]) => zoneOf[r+','+c] = zi));
  
  hand = Array.from({length:HAND_SIZE}, () => makeCard());
  deckCount = TOTAL_START_PIECES - HAND_SIZE;
  
  roundActive = true; 
  isDestroyMode = false;
  historyStack = [];
  undosUsed = 0;

  document.getElementById('board').classList.remove('destroy-mode');
  document.getElementById('btn-destroy').classList.remove('active-danger');
  document.getElementById('modal').style.display = 'none';
  
  updateUndoBtn();
  updateScoreUI();
  render();
}

const topOf = (r,c) => boardCells[r][c].length ? boardCells[r][c][boardCells[r][c].length-1] : null;

function render() {
  renderPreview(); renderBoard(); renderHand(); 
  document.getElementById('stat-deck').textContent = deckCount;
  updateScoreUI();
}

function renderPreview() {
  const el = document.getElementById('preview-board'); el.innerHTML = '';
  for (let r=0; r<BOARD_SIZE; r++) {
    for (let c=0; c<BOARD_SIZE; c++) {
      const zi = zoneOf[r+','+c], zone = zones[zi];
      const cell = document.createElement('div'); cell.className = 'preview-cell';
      if (zone.completed) cell.classList.add('completed');

      const sides = { top:[r-1,c], bottom:[r+1,c], left:[r,c-1], right:[r,c+1] };
      const style = [];
      for (const [side, [nr,nc]] of Object.entries(sides)) {
        if (nr<0||nr>=BOARD_SIZE||nc<0||nc>=BOARD_SIZE || zoneOf[nr+','+nc] !== zi) style.push(`border-${side}: 2px solid #ddd`);
      }
      cell.innerHTML = `<div class="preview-cell-inner" style="${style.join(';')}">${TILE_SVG[zone.tileType]}</div>`;
      el.appendChild(cell);
    }
  }
}

function renderBoard() {
  const board = document.getElementById('board'); board.innerHTML = '';
  for (let r=0; r<BOARD_SIZE; r++) {
    for (let c=0; c<BOARD_SIZE; c++) {
      const zi = zoneOf[r+','+c], zone = zones[zi], stack = boardCells[r][c];
      const cell = document.createElement('div'); cell.className = 'cell';
      cell.dataset.r = r; cell.dataset.c = c;
      
      const sides = { top:[r-1,c], bottom:[r+1,c], left:[r,c-1], right:[r,c+1] };
      const style = [];
      for (const [side, [nr,nc]] of Object.entries(sides)) {
        if (nr<0||nr>=BOARD_SIZE||nc<0||nc>=BOARD_SIZE || zoneOf[nr+','+nc] !== zi) style.push(`border-${side}: 2px solid #ccc`);
      }
      cell.style.cssText = style.join(';');

      const inner = document.createElement('div'); inner.className = 'cell-inner';
      if (stack.length === 0) {
        inner.innerHTML = `<div class="layer ghost-icon">${TILE_SVG[zone.tileType]}</div>`;
      } else {
        stack.forEach((t, idx) => {
          const layer = document.createElement('div'); layer.className = 'layer';
          layer.style.zIndex = idx+1; layer.innerHTML = TILE_SVG[t];
          inner.appendChild(layer);
        });
        if (stack.length > 1) {
          inner.innerHTML += `<div class="stack-badge">×${stack.length}</div>`;
          if (stack.length >= MAX_STACK) cell.classList.add('stack-full');
        }
      }
      
      cell.appendChild(inner);

      cell.addEventListener('dragover', (e) => { if(!isDestroyMode) { e.preventDefault(); previewAt(r, c); }});
      cell.addEventListener('dragleave', clearPreview);
      cell.addEventListener('drop', (e) => { if(!isDestroyMode) { e.preventDefault(); attemptPlace(r, c); }});
      
      cell.addEventListener('click', () => {
        if (isDestroyMode && totalScore >= 1 && stack.length > 0) {
          saveState(); // Salva estado antes de quebrar para permitir desfazer
          boardCells[r][c].pop(); 
          totalScore -= 1;
          playTileSound();
          evaluateZones();
          toggleDestroyMode();
          render();
        }
      });

      board.appendChild(cell);
    }
  }
}

function renderHand() {
  const handEl = document.getElementById('hand'); handEl.innerHTML = '';
  hand.forEach((card, idx) => {
    const maxR = Math.max(...card.cells.map(c=>c[0])) + 1, maxC = Math.max(...card.cells.map(c=>c[1])) + 1;
    const wrap = document.createElement('div'); wrap.className = 'card'; wrap.draggable = !isDestroyMode;
    
    wrap.addEventListener('dragstart', (e) => { dragIndex = idx; isDragging = true; });
    wrap.addEventListener('dragend', () => { clearPreview(); setTimeout(() => isDragging = false, 50); });

    wrap.addEventListener('click', (e) => {
      if (isDragging || isDestroyMode) return;
      card.cells = rotateShape(card.cells); render();
    });

    const shapeEl = document.createElement('div'); shapeEl.className = 'card-shape';
    shapeEl.style.gridTemplateColumns = `repeat(${maxC}, 1fr)`; shapeEl.style.gridTemplateRows = `repeat(${maxR}, 1fr)`;

    for (let r=0; r<maxR; r++) {
      for (let c=0; c<maxC; c++) {
        const foundIdx = card.cells.findIndex(([cr,cc]) => cr===r && cc===c);
        const cellEl = document.createElement('div');
        cellEl.className = foundIdx === -1 ? 'card-cell empty' : 'card-cell';
        if (foundIdx !== -1) cellEl.innerHTML = TILE_SVG[card.tiles[foundIdx]];
        shapeEl.appendChild(cellEl);
      }
    }
    wrap.appendChild(shapeEl);
    handEl.appendChild(wrap);
  });
}

function previewAt(r,c) {
  clearPreview();
  if (dragIndex === null) return;
  const card = hand[dragIndex];
  const targets = card.cells.map(([dr,dc]) => [r+dr, c+dc]);
  const valid = targets.every(([tr,tc]) => tr>=0 && tr<BOARD_SIZE && tc>=0 && tc<BOARD_SIZE && boardCells[tr][tc].length < MAX_STACK);
  
  targets.forEach(([tr,tc]) => {
    if (tr<0||tr>=BOARD_SIZE||tc<0||tc>=BOARD_SIZE) return;
    const el = document.querySelector(`.cell[data-r="${tr}"][data-c="${tc}"]`);
    if (el) el.classList.add(valid ? 'ghost-valid' : 'ghost-invalid');
  });
}

function clearPreview() {
  document.querySelectorAll('.cell.ghost-valid, .cell.ghost-invalid').forEach(el => el.classList.remove('ghost-valid','ghost-invalid'));
}

function attemptPlace(r,c) {
  if (!roundActive || dragIndex === null) return;
  const card = hand[dragIndex];
  const targets = card.cells.map(([dr,dc]) => [r+dr, c+dc]);
  
  const valid = targets.every(([tr,tc]) => tr>=0 && tr<BOARD_SIZE && tc>=0 && tc<BOARD_SIZE && boardCells[tr][tc].length < MAX_STACK);
  if (!valid) { clearPreview(); return; }

  saveState();
  playTileSound();

  targets.forEach(([tr,tc], idx) => {
    boardCells[tr][tc].push(card.tiles[idx]);
  });
  
  hand.splice(dragIndex, 1);
  if (deckCount > 0) {
    hand.push(makeCard());
    deckCount--;
  }

  const allZonesComplete = evaluateZones(); 
  
  dragIndex = null;
  clearPreview();
  render();

  targets.forEach(([tr,tc]) => {
    const el = document.querySelector(`.cell[data-r="${tr}"][data-c="${tc}"] .cell-inner`);
    if(el) { el.classList.remove('drop-anim'); void el.offsetWidth; el.classList.add('drop-anim'); }
  });

  if (allZonesComplete) setTimeout(finishRound, 300);
}

function toggleDestroyMode() {
  if (totalScore < 1 && !isDestroyMode) return;
  isDestroyMode = !isDestroyMode;
  
  const btn = document.getElementById('btn-destroy');
  const board = document.getElementById('board');
  
  if (isDestroyMode) {
    btn.classList.add('active-danger');
    board.classList.add('destroy-mode');
  } else {
    btn.classList.remove('active-danger');
    board.classList.remove('destroy-mode');
  }
  renderHand();
}

document.getElementById('btn-undo').addEventListener('click', undo);

document.getElementById('btn-destroy').addEventListener('click', toggleDestroyMode);

document.getElementById('btn-buy').addEventListener('click', () => {
  if (totalScore >= 5) {
    saveState();
    totalScore -= 5;
    deckCount += 5;
    
    // Se a mão estiver faltando cartas (porque o forno estava vazio), preenche imediatamente
    while (hand.length < HAND_SIZE && deckCount > 0) {
      hand.push(makeCard());
      deckCount--;
    }
    
    updateScoreUI();
    render();
  }
});

document.getElementById('btn-restart').addEventListener('click', () => {
  totalScore = 0; // Reinicia a pontuação permanentemente
  newRound();
});

function finishRound() {
  roundActive = false; 
  document.getElementById('modal-stars').innerHTML = '★★★';
  document.getElementById('modal').style.display = 'flex';
}

document.getElementById('btn-new-round').addEventListener('click', () => {
  totalScore = 0; 
  newRound();
});

newRound();