/* ========================================
   FLASHCARD ARENA — script.js
======================================== */

// ── DEFAULT DECKS ──────────────────────────────────────────────
const DEFAULT_DECKS = [
  {
    id: 'science',
    name: 'Science',
    emoji: '🔬',
    cards: [
      { q: 'What is the speed of light?', a: '299,792,458 m/s' },
      { q: 'What is the chemical symbol for Gold?', a: 'Au' },
      { q: 'What planet is closest to the Sun?', a: 'Mercury' },
      { q: 'What gas do plants absorb from the air?', a: 'Carbon Dioxide (CO₂)' },
      { q: 'What is the powerhouse of the cell?', a: 'Mitochondria' },
      { q: 'How many bones are in the adult human body?', a: '206' },
      { q: 'What is H₂O commonly known as?', a: 'Water' },
    ]
  },
  {
    id: 'history',
    name: 'History',
    emoji: '🏛️',
    cards: [
      { q: 'In what year did World War II end?', a: '1945' },
      { q: 'Who was the first President of the United States?', a: 'George Washington' },
      { q: 'Where did the Renaissance begin?', a: 'Italy' },
      { q: 'What ancient wonder stood in Alexandria?', a: 'The Great Library / Lighthouse of Alexandria' },
      { q: 'Who wrote the Declaration of Independence?', a: 'Thomas Jefferson' },
    ]
  },
  {
    id: 'math',
    name: 'Math',
    emoji: '🧮',
    cards: [
      { q: 'What is π (pi) approximately equal to?', a: '3.14159…' },
      { q: 'What is the square root of 144?', a: '12' },
      { q: 'How many sides does a hexagon have?', a: '6' },
      { q: 'What is 12 × 12?', a: '144' },
      { q: 'What is the value of 2¹⁰?', a: '1024' },
      { q: 'Sum of angles in a triangle?', a: '180°' },
    ]
  },
  {
    id: 'geography',
    name: 'Geography',
    emoji: '🌍',
    cards: [
      { q: 'What is the capital of Japan?', a: 'Tokyo' },
      { q: 'Which is the largest ocean?', a: 'Pacific Ocean' },
      { q: 'What is the longest river in the world?', a: 'The Nile' },
      { q: 'Which country has the most natural lakes?', a: 'Canada' },
      { q: 'What is the capital of Australia?', a: 'Canberra' },
    ]
  }
];

// ── STATE ──────────────────────────────────────────────────────
let decks = [];
let currentDeckId = null;
let currentCards = [];
let currentIndex = 0;
let score = 0;
let correctCount = 0;
let wrongCount = 0;
let isFlipped = false;
let isAnimating = false;
let selectedEmoji = '📚';

// Swipe / drag state
let touchStartX = 0;
let isDragging = false;

// ── INIT ───────────────────────────────────────────────────────
function init() {
  loadDecks();
  renderDeckGrid();
  bindHomeEvents();
  bindBattleEvents();
  bindResultsEvents();
  bindModalEvents();
}

// ── STORAGE ────────────────────────────────────────────────────
function loadDecks() {
  const saved = localStorage.getItem('fa_decks');
  if (saved) {
    decks = JSON.parse(saved);
  } else {
    decks = JSON.parse(JSON.stringify(DEFAULT_DECKS));
    saveDecks();
  }
  if (!currentDeckId || !decks.find(d => d.id === currentDeckId)) {
    currentDeckId = decks[0]?.id || null;
  }
}

function saveDecks() {
  localStorage.setItem('fa_decks', JSON.stringify(decks));
}

// ── SCREEN NAVIGATION ─────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

// ── HOME SCREEN ───────────────────────────────────────────────
function renderDeckGrid() {
  const grid = document.getElementById('deck-grid');
  grid.innerHTML = '';

  decks.forEach(deck => {
    const tile = document.createElement('div');
    tile.className = 'deck-tile' + (deck.id === currentDeckId ? ' active' : '');
    tile.dataset.id = deck.id;
    tile.innerHTML = `
      <button class="tile-del" data-id="${deck.id}" title="Delete deck">✕</button>
      <span class="tile-emoji">${deck.emoji}</span>
      <span class="tile-name">${deck.name}</span>
      <span class="tile-count">${deck.cards.length} cards</span>
    `;
    tile.addEventListener('click', (e) => {
      if (e.target.classList.contains('tile-del')) return;
      selectDeck(deck.id);
    });
    const delBtn = tile.querySelector('.tile-del');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteDeck(deck.id);
    });
    grid.appendChild(tile);
  });
}

function selectDeck(id) {
  currentDeckId = id;
  renderDeckGrid();
}

function deleteDeck(id) {
  if (decks.length <= 1) { showToast('Need at least one deck!'); return; }
  decks = decks.filter(d => d.id !== id);
  if (currentDeckId === id) currentDeckId = decks[0].id;
  saveDecks();
  renderDeckGrid();
  showToast('Deck deleted');
}

function bindHomeEvents() {
  document.getElementById('btn-start').addEventListener('click', startBattle);
  document.getElementById('btn-create').addEventListener('click', openModal);
}

// ── BATTLE SCREEN ─────────────────────────────────────────────
function startBattle() {
  const deck = decks.find(d => d.id === currentDeckId);
  if (!deck || deck.cards.length === 0) {
    showToast('Pick a deck with cards first!');
    return;
  }

  // Shuffle cards
  currentCards = shuffle([...deck.cards]);
  currentIndex = 0;
  score = 0;
  correctCount = 0;
  wrongCount = 0;
  isFlipped = false;
  isAnimating = false;

  document.getElementById('battle-deck-name').textContent = deck.emoji + ' ' + deck.name;
  updateBattleUI();
  showScreen('screen-battle');
}

function updateBattleUI() {
  const total = currentCards.length;
  const card = currentCards[currentIndex];

  // Reset card flip
  const flashCard = document.getElementById('flash-card');
  flashCard.classList.remove('flipped', 'swipe-right', 'swipe-left');
  isFlipped = false;

  document.getElementById('card-question').textContent = card.q;
  document.getElementById('card-answer').textContent = card.a;
  document.getElementById('progress-text').textContent = `${currentIndex + 1} / ${total}`;
  document.getElementById('score-display').textContent = `⚡ ${score}`;
  document.getElementById('progress-bar').style.width = `${(currentIndex / total) * 100}%`;
}

function flipCard() {
  if (isAnimating) return;
  const flashCard = document.getElementById('flash-card');
  isFlipped = !isFlipped;
  flashCard.classList.toggle('flipped', isFlipped);
}

function markAnswer(correct) {
  if (isAnimating) return;
  isAnimating = true;

  const flashCard = document.getElementById('flash-card');
  const hintL = document.getElementById('hint-wrong');
  const hintR = document.getElementById('hint-correct');

  if (correct) {
    score += 10;
    correctCount++;
    hintR.classList.add('visible');
    flashCard.classList.add('swipe-right');
  } else {
    wrongCount++;
    hintL.classList.add('visible');
    flashCard.classList.add('swipe-left');
  }

  setTimeout(() => {
    hintL.classList.remove('visible');
    hintR.classList.remove('visible');
    currentIndex++;
    if (currentIndex >= currentCards.length) {
      showResults();
    } else {
      updateBattleUI();
    }
    isAnimating = false;
  }, 480);
}

function bindBattleEvents() {
  document.getElementById('btn-back').addEventListener('click', () => showScreen('screen-home'));
  document.getElementById('btn-flip').addEventListener('click', flipCard);
  document.getElementById('flash-card').addEventListener('click', flipCard);
  document.getElementById('btn-correct').addEventListener('click', () => markAnswer(true));
  document.getElementById('btn-wrong').addEventListener('click', () => markAnswer(false));

  // Touch swipe support
  const flashCard = document.getElementById('flash-card');
  flashCard.addEventListener('touchstart', onTouchStart, { passive: true });
  flashCard.addEventListener('touchend', onTouchEnd, { passive: true });
  flashCard.addEventListener('mousedown', onMouseDown);
  document.addEventListener('mouseup', onMouseUp);
}

function onTouchStart(e) { touchStartX = e.touches[0].clientX; isDragging = false; }
function onTouchEnd(e) {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 60) {
    markAnswer(dx > 0);
  }
}
function onMouseDown(e) { touchStartX = e.clientX; isDragging = true; }
function onMouseUp(e) {
  if (!isDragging) return;
  isDragging = false;
  const dx = e.clientX - touchStartX;
  if (Math.abs(dx) > 80) {
    markAnswer(dx > 0);
  }
}

// ── RESULTS SCREEN ────────────────────────────────────────────
function showResults() {
  const total = currentCards.length;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  document.getElementById('stat-correct').textContent = correctCount;
  document.getElementById('stat-wrong').textContent = wrongCount;
  document.getElementById('stat-score').textContent = score;
  document.getElementById('stat-accuracy').textContent = accuracy + '%';

  let icon = '🏆', title = 'ARENA CLEARED!', sub = 'Perfect score — you\'re unstoppable!';
  if (accuracy < 50) { icon = '💀'; title = 'DEFEATED!'; sub = 'Keep grinding, warrior.'; }
  else if (accuracy < 80) { icon = '⚔️'; title = 'BATTLE DONE!'; sub = `${accuracy}% accuracy — room to grow!`; }
  else if (accuracy < 100) { icon = '🥇'; title = 'GREAT RUN!'; sub = `${accuracy}% — almost flawless!`; }

  document.getElementById('trophy-icon').textContent = icon;
  document.getElementById('results-title').textContent = title;
  document.getElementById('results-sub').textContent = sub;

  showScreen('screen-results');
}

function bindResultsEvents() {
  document.getElementById('btn-retry').addEventListener('click', startBattle);
  document.getElementById('btn-home').addEventListener('click', () => {
    renderDeckGrid();
    showScreen('screen-home');
  });
}

// ── CREATE DECK MODAL ─────────────────────────────────────────
function openModal() {
  document.getElementById('new-deck-name').value = '';
  document.getElementById('new-deck-cards').value = '';
  selectedEmoji = '📚';
  document.querySelectorAll('.emoji-opt').forEach(el => {
    el.classList.toggle('selected', el.dataset.emoji === selectedEmoji);
  });
  document.getElementById('modal-create').classList.add('open');
}

function closeModal() {
  document.getElementById('modal-create').classList.remove('open');
}

function bindModalEvents() {
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-create').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-create')) closeModal();
  });

  document.querySelectorAll('.emoji-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.emoji-opt').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      selectedEmoji = opt.dataset.emoji;
    });
  });

  document.getElementById('btn-save-deck').addEventListener('click', saveDeck);
}

function saveDeck() {
  const name = document.getElementById('new-deck-name').value.trim();
  const raw  = document.getElementById('new-deck-cards').value.trim();

  if (!name) { showToast('Give the deck a name!'); return; }
  if (!raw)  { showToast('Add some cards!'); return; }

  const cards = raw.split('\n')
    .map(line => {
      const [q, a] = line.split('|').map(s => s.trim());
      return q && a ? { q, a } : null;
    })
    .filter(Boolean);

  if (cards.length === 0) {
    showToast('Use "Question | Answer" format!');
    return;
  }

  const newDeck = {
    id: 'deck_' + Date.now(),
    name,
    emoji: selectedEmoji,
    cards
  };

  decks.push(newDeck);
  currentDeckId = newDeck.id;
  saveDecks();
  renderDeckGrid();
  closeModal();
  showToast(`"${name}" deck created! (${cards.length} cards)`);
}

// ── UTILITIES ─────────────────────────────────────────────────
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

// ── KEYBOARD SHORTCUTS ────────────────────────────────────────
document.addEventListener('keydown', e => {
  const battle = document.getElementById('screen-battle');
  if (!battle.classList.contains('active')) return;
  if (e.key === ' ' || e.key === 'f') flipCard();
  if (e.key === 'ArrowRight' || e.key === 'Enter') markAnswer(true);
  if (e.key === 'ArrowLeft' || e.key === 'Backspace') markAnswer(false);
});

// ── START ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);
