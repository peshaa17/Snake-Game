/* ============================================================
   SNAKE GAME — script.js
   Pure vanilla JS · no frameworks · no external libraries
   ============================================================ */

/* ----------------------------------------------------------
   1. GRAB DOM REFERENCES
   ---------------------------------------------------------- */
const canvas       = document.getElementById('game-canvas');
const ctx          = canvas.getContext('2d');      // 2-D drawing context
const playBtn      = document.getElementById('play-btn');
const overlay      = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySub   = document.getElementById('overlay-subtitle');
const scoreValue   = document.getElementById('score-value');

/* ----------------------------------------------------------
   2. GAME CONSTANTS
   ---------------------------------------------------------- */
const GRID_SIZE  = 20;   // pixels per grid cell
const COLS       = canvas.width  / GRID_SIZE;  // 20 columns
const ROWS       = canvas.height / GRID_SIZE;  // 20 rows

// Speed settings (milliseconds between frames — lower = faster)
const BASE_SPEED  = 150;   // starting speed
const MIN_SPEED   = 60;    // fastest the snake can go
const SPEED_STEP  = 10;    // ms reduction every 5 points

// Colors (match CSS custom properties for consistency)
const COLOR_BG         = '#0d150d';
const COLOR_SNAKE_HEAD = '#39ff14';
const COLOR_SNAKE_BODY = '#1a7a08';
const COLOR_FOOD       = '#ff3b3b';
const COLOR_GRID       = 'rgba(57,255,20,0.04)';

/* ----------------------------------------------------------
   3. GAME STATE  (reset to these values on every new game)
   ---------------------------------------------------------- */
let snake;        // array of {x, y} objects; index 0 = head
let direction;    // current movement direction: 'UP'|'DOWN'|'LEFT'|'RIGHT'
let nextDir;      // queued direction (prevents 180° turns mid-frame)
let food;         // {x, y} position of the food
let score;        // current score
let gameLoopId;   // setInterval ID (used to stop the loop)
let speed;        // current interval delay in ms
let isRunning;    // true while game loop is active

/* ----------------------------------------------------------
   4. INITIALISE / RESET THE GAME
   ---------------------------------------------------------- */
function initGame() {
  // Place snake in the middle of the board, 3 segments long
  snake = [
    { x: 10, y: 10 },   // head
    { x:  9, y: 10 },   // body
    { x:  8, y: 10 },   // tail
  ];

  direction = 'RIGHT';
  nextDir   = 'RIGHT';
  score     = 0;
  speed     = BASE_SPEED;
  isRunning = true;

  // Reset score display
  scoreValue.textContent = '0';

  // Remove any leftover game-over message from a previous round
  const oldMsg = document.getElementById('game-over-msg');
  if (oldMsg) oldMsg.remove();

  // Place first food
  spawnFood();

  // Clear any old loop before starting a new one
  clearInterval(gameLoopId);
  gameLoopId = setInterval(gameLoop, speed);
}

/* ----------------------------------------------------------
   5. THE GAME LOOP  (called every `speed` milliseconds)
   ---------------------------------------------------------- */
function gameLoop() {
  update();   // move snake, check collisions
  draw();     // render everything on the canvas
}

/* ----------------------------------------------------------
   6. UPDATE — move the snake and handle logic
   ---------------------------------------------------------- */
function update() {
  // Commit the queued direction (prevents instant 180° reversal)
  direction = nextDir;

  // Calculate new head position based on direction
  const head = { ...snake[0] };   // copy current head
  if (direction === 'UP')    head.y -= 1;
  if (direction === 'DOWN')  head.y += 1;
  if (direction === 'LEFT')  head.x -= 1;
  if (direction === 'RIGHT') head.x += 1;

  // --- Collision: walls ---
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
    endGame();
    return;
  }

  // --- Collision: snake body ---
  // (skip the tail segment because it will move away this tick)
  for (let i = 0; i < snake.length - 1; i++) {
    if (snake[i].x === head.x && snake[i].y === head.y) {
      endGame();
      return;
    }
  }

  // Place new head at the front of the array
  snake.unshift(head);

  // --- Did the snake eat the food? ---
  if (head.x === food.x && head.y === food.y) {
    // Grow: don't remove the tail this tick
    score++;
    scoreValue.textContent = score;

    // Speed up every 5 points
    if (score % 5 === 0) {
      speed = Math.max(MIN_SPEED, speed - SPEED_STEP);
      clearInterval(gameLoopId);
      gameLoopId = setInterval(gameLoop, speed);
    }

    spawnFood();
  } else {
    // No food eaten — remove the tail to maintain length
    snake.pop();
  }
}

/* ----------------------------------------------------------
   7. DRAW — render the grid, food, and snake onto the canvas
   ---------------------------------------------------------- */
function draw() {
  // Clear canvas with background colour
  ctx.fillStyle = COLOR_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Optional subtle grid lines
  drawGrid();

  // Draw food
  drawFood();

  // Draw snake
  drawSnake();
}

function drawGrid() {
  ctx.strokeStyle = COLOR_GRID;
  ctx.lineWidth = .5;
  for (let x = 0; x <= canvas.width; x += GRID_SIZE) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += GRID_SIZE) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function drawFood() {
  const px = food.x * GRID_SIZE;
  const py = food.y * GRID_SIZE;
  const half = GRID_SIZE / 2;

  // Glowing circle for the food
  ctx.shadowColor  = COLOR_FOOD;
  ctx.shadowBlur   = 12;
  ctx.fillStyle    = COLOR_FOOD;
  ctx.beginPath();
  ctx.arc(px + half, py + half, half - 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur   = 0;   // reset glow so it doesn't bleed onto snake
}

function drawSnake() {
  snake.forEach((segment, index) => {
    const px = segment.x * GRID_SIZE;
    const py = segment.y * GRID_SIZE;
    const inset = 1;   // 1px inset so segments look slightly separated

    if (index === 0) {
      // HEAD — brighter green with glow
      ctx.shadowColor = COLOR_SNAKE_HEAD;
      ctx.shadowBlur  = 10;
      ctx.fillStyle   = COLOR_SNAKE_HEAD;
    } else {
      // BODY — dimmer green, no glow
      ctx.shadowBlur  = 0;
      ctx.fillStyle   = COLOR_SNAKE_BODY;
    }

    ctx.fillRect(
      px + inset,
      py + inset,
      GRID_SIZE - inset * 2,
      GRID_SIZE - inset * 2
    );
  });

  ctx.shadowBlur = 0;   // always clean up glow after drawing
}

/* ----------------------------------------------------------
   8. SPAWN FOOD at a random position not occupied by the snake
   ---------------------------------------------------------- */
function spawnFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some(seg => seg.x === pos.x && seg.y === pos.y));
  food = pos;
}

/* ----------------------------------------------------------
   9. GAME OVER — stop the loop and show the overlay
   ---------------------------------------------------------- */
function endGame() {
  isRunning = false;
  clearInterval(gameLoopId);

  // Update overlay for "game over" state
  overlayTitle.textContent = 'GAME OVER';
  overlaySub.textContent   = `SCORE: ${score}`;

  // Add a red "try again" hint below the subtitle if not already there
  if (!document.getElementById('game-over-msg')) {
    const msg = document.createElement('p');
    msg.id          = 'game-over-msg';
    msg.textContent = 'BETTER LUCK NEXT TIME';
    overlay.insertBefore(msg, playBtn);
  }

  // Change button label to "PLAY AGAIN"
  playBtn.textContent = 'PLAY AGAIN';

  // Fade the overlay back in
  overlay.classList.remove('hidden');
}

/* ----------------------------------------------------------
   10. KEYBOARD INPUT
   ---------------------------------------------------------- */
document.addEventListener('keydown', (e) => {
  // Ignore input if game is not running
  if (!isRunning) return;

  switch (e.key) {
    case 'ArrowUp':
      // Prevent reversing into itself
      if (direction !== 'DOWN')  nextDir = 'UP';
      e.preventDefault();   // stop page from scrolling
      break;
    case 'ArrowDown':
      if (direction !== 'UP')    nextDir = 'DOWN';
      e.preventDefault();
      break;
    case 'ArrowLeft':
      if (direction !== 'RIGHT') nextDir = 'LEFT';
      e.preventDefault();
      break;
    case 'ArrowRight':
      if (direction !== 'LEFT')  nextDir = 'RIGHT';
      e.preventDefault();
      break;
  }
});

/* ----------------------------------------------------------
   11. PLAY BUTTON — start or restart the game
   ---------------------------------------------------------- */
playBtn.addEventListener('click', () => {
  // Reset overlay to default state for a fresh start
  overlayTitle.textContent = 'SNAKE';
  overlaySub.textContent   = 'USE ARROW KEYS TO MOVE';
  playBtn.textContent      = 'PLAY';

  // Hide the overlay (CSS transition fades it out)
  overlay.classList.add('hidden');

  // Small delay so the fade looks intentional before the game starts
  setTimeout(initGame, 300);
});
