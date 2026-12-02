(() => {
  const ROWS = 6;
  const COLS = 7;
  const EMPTY = 0;
  const PLAYER = 1;
  const AI = 2;

  const boardEl = document.getElementById("board");
  const hoverRowEl = document.getElementById("hover-row");
  const statusTextEl = document.getElementById("status-text");
  const difficultyEl = document.getElementById("difficulty");
  const firstTurnBtn = document.getElementById("first-turn-btn");
  const newGameBtn = document.getElementById("new-game-btn");
  const playerScoreEl = document.getElementById("player-score");
  const drawScoreEl = document.getElementById("draw-score");
  const aiScoreEl = document.getElementById("ai-score");

  let grid = [];
  let gameOver = false;
  let isPlayerTurn = true;
  let playerStarts = true;
  let hoveredCol = null;
  let scores = { player: 0, draw: 0, ai: 0 };

  function initUI() {
    hoverRowEl.innerHTML = "";
    for (let c = 0; c < COLS; c++) {
      const slot = document.createElement("div");
      slot.className = "hover-slot";
      slot.dataset.col = c;
      const disc = document.createElement("div");
      disc.className = "hover-disc";
      slot.appendChild(disc);
      hoverRowEl.appendChild(slot);
    }

    boardEl.innerHTML = "";
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("aria-label", `Row ${r + 1}, Column ${c + 1}`);

        cell.addEventListener("mouseenter", () => setHoveredCol(c));
        cell.addEventListener("mouseleave", () => setHoveredCol(null));
        cell.addEventListener("click", () => handleColumnSelect(c));

        boardEl.appendChild(cell);
      }
    }
  }

  function setHoveredCol(col) {
    hoveredCol = col;
    const slots = hoverRowEl.querySelectorAll(".hover-slot");
    slots.forEach((slot, idx) => {
      const canShow =
        !gameOver &&
        isPlayerTurn &&
        col !== null &&
        idx === col &&
        getNextOpenRow(grid, col) !== -1;
      slot.classList.toggle("active", canShow);
    });
  }

  function resetGame() {
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
    gameOver = false;
    isPlayerTurn = playerStarts;
    boardEl.classList.remove("disabled");

    const cells = boardEl.querySelectorAll(".cell");
    cells.forEach((cell) => {
      cell.innerHTML = "";
    });

    if (isPlayerTurn) {
      statusTextEl.textContent = "Your turn — tap or click a column";
      setHoveredCol(hoveredCol);
    } else {
      statusTextEl.textContent = "CPU is thinking...";
      setHoveredCol(null);
      boardEl.classList.add("disabled");
      setTimeout(runAIMove, 360);
    }
  }

  function handleColumnSelect(col) {
    if (gameOver || !isPlayerTurn) return;
    const row = getNextOpenRow(grid, col);
    if (row === -1) return;

    placeDisc(row, col, PLAYER);

    const winCells = findWinningCells(grid, PLAYER);
    if (winCells) {
      finishGame("You win! 🎉", winCells, "player");
      return;
    }

    if (isBoardFull(grid)) {
      finishGame("It's a draw!", null, "draw");
      return;
    }

    isPlayerTurn = false;
    setHoveredCol(null);
    boardEl.classList.add("disabled");
    statusTextEl.textContent = "CPU is thinking...";
    setTimeout(runAIMove, 340);
  }

  function runAIMove() {
    if (gameOver) return;
    const col = chooseAIMove();
    const row = getNextOpenRow(grid, col);
    if (row === -1) return;

    placeDisc(row, col, AI);

    const winCells = findWinningCells(grid, AI);
    if (winCells) {
      finishGame("CPU wins!", winCells, "ai");
      return;
    }

    if (isBoardFull(grid)) {
      finishGame("It's a draw!", null, "draw");
      return;
    }

    isPlayerTurn = true;
    boardEl.classList.remove("disabled");
    statusTextEl.textContent = "Your turn — tap or click a column";
    setHoveredCol(hoveredCol);
  }

  function placeDisc(row, col, piece) {
    grid[row][col] = piece;
    const index = row * COLS + col;
    const cell = boardEl.children[index];
    const disc = document.createElement("div");
    disc.className = `disc ${piece === PLAYER ? "player" : "ai"}`;
    cell.appendChild(disc);
  }

  function finishGame(message, winCells, winnerKey) {
    gameOver = true;
    boardEl.classList.add("disabled");
    setHoveredCol(null);
    statusTextEl.textContent = message;

    if (winCells) {
      winCells.forEach(([r, c]) => {
        const index = r * COLS + c;
        const disc = boardEl.children[index].querySelector(".disc");
        if (disc) disc.classList.add("win");
      });
    }

    scores[winnerKey] += 1;
    playerScoreEl.textContent = scores.player;
    drawScoreEl.textContent = scores.draw;
    aiScoreEl.textContent = scores.ai;
  }

  function getNextOpenRow(board, col) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r][col] === EMPTY) return r;
    }
    return -1;
  }

  function getValidColumns(board) {
    const valid = [];
    // Order center-out for stronger move ordering in minimax
    const order = [3, 2, 4, 1, 5, 0, 6];
    for (const c of order) {
      if (board[0][c] === EMPTY) valid.push(c);
    }
    return valid;
  }

  function isBoardFull(board) {
    for (let c = 0; c < COLS; c++) {
      if (board[0][c] === EMPTY) return false;
    }
    return true;
  }

  function findWinningCells(board, piece) {
    // Horizontal
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        if (
          board[r][c] === piece &&
          board[r][c + 1] === piece &&
          board[r][c + 2] === piece &&
          board[r][c + 3] === piece
        ) {
          return [[r, c], [r, c + 1], [r, c + 2], [r, c + 3]];
        }
      }
    }
    // Vertical
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c < COLS; c++) {
        if (
          board[r][c] === piece &&
          board[r + 1][c] === piece &&
          board[r + 2][c] === piece &&
          board[r + 3][c] === piece
        ) {
          return [[r, c], [r + 1, c], [r + 2, c], [r + 3, c]];
        }
      }
    }
    // Diagonal down-right
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        if (
          board[r][c] === piece &&
          board[r + 1][c + 1] === piece &&
          board[r + 2][c + 2] === piece &&
          board[r + 3][c + 3] === piece
        ) {
          return [[r, c], [r + 1, c + 1], [r + 2, c + 2], [r + 3, c + 3]];
        }
      }
    }
    // Diagonal up-right
    for (let r = 3; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        if (
          board[r][c] === piece &&
          board[r - 1][c + 1] === piece &&
          board[r - 2][c + 2] === piece &&
          board[r - 3][c + 3] === piece
        ) {
          return [[r, c], [r - 1, c + 1], [r - 2, c + 2], [r - 3, c + 3]];
        }
      }
    }
    return null;
  }

  function hasWon(board, piece) {
    return findWinningCells(board, piece) !== null;
  }

  // --- AI Logic (Minimax with Alpha-Beta Pruning) ---
  function chooseAIMove() {
    const validCols = getValidColumns(grid);
    if (validCols.length === 1) return validCols[0];

    const difficulty = difficultyEl.value;
    if (difficulty === "easy") {
      // 65% random move, 35% shallow smart move
      if (Math.random() < 0.65) {
        return validCols[Math.floor(Math.random() * validCols.length)];
      }
      return minimax(grid, 2, -Infinity, Infinity, true).col;
    }

    if (difficulty === "medium") {
      // 20% occasional slip, otherwise depth 4
      if (Math.random() < 0.18) {
        return validCols[Math.floor(Math.random() * validCols.length)];
      }
      return minimax(grid, 4, -Infinity, Infinity, true).col;
    }

    // Hard: depth 6 alpha-beta search
    return minimax(grid, 6, -Infinity, Infinity, true).col;
  }

  function evaluateWindow(windowArr) {
    let score = 0;
    let aiCount = 0;
    let playerCount = 0;
    let emptyCount = 0;

    for (const cell of windowArr) {
      if (cell === AI) aiCount++;
      else if (cell === PLAYER) playerCount++;
      else emptyCount++;
    }

    if (aiCount === 4) score += 1000;
    else if (aiCount === 3 && emptyCount === 1) score += 8;
    else if (aiCount === 2 && emptyCount === 2) score += 3;

    if (playerCount === 3 && emptyCount === 1) score -= 12;
    else if (playerCount === 2 && emptyCount === 2) score -= 3;

    return score;
  }

  function scorePosition(board) {
    let score = 0;

    // Center column preference
    const centerCol = Math.floor(COLS / 2);
    let centerCount = 0;
    for (let r = 0; r < ROWS; r++) {
      if (board[r][centerCol] === AI) centerCount++;
    }
    score += centerCount * 4;

    // Horizontal windows
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        score += evaluateWindow([
          board[r][c],
          board[r][c + 1],
          board[r][c + 2],
          board[r][c + 3],
        ]);
      }
    }

    // Vertical windows
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r <= ROWS - 4; r++) {
        score += evaluateWindow([
          board[r][c],
          board[r + 1][c],
          board[r + 2][c],
          board[r + 3][c],
        ]);
      }
    }

    // Positive slope diagonal
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        score += evaluateWindow([
          board[r][c],
          board[r + 1][c + 1],
          board[r + 2][c + 2],
          board[r + 3][c + 3],
        ]);
      }
    }

    // Negative slope diagonal
    for (let r = 3; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        score += evaluateWindow([
          board[r][c],
          board[r - 1][c + 1],
          board[r - 2][c + 2],
          board[r - 3][c + 3],
        ]);
      }
    }

    return score;
  }

  function minimax(board, depth, alpha, beta, maximizingPlayer) {
    const validCols = getValidColumns(board);
    const aiWon = hasWon(board, AI);
    const playerWon = hasWon(board, PLAYER);
    const full = validCols.length === 0;

    if (depth === 0 || aiWon || playerWon || full) {
      if (aiWon) return { col: null, score: 100000 + depth * 100 };
      if (playerWon) return { col: null, score: -100000 - depth * 100 };
      if (full) return { col: null, score: 0 };
      return { col: null, score: scorePosition(board) };
    }

    if (maximizingPlayer) {
      let bestScore = -Infinity;
      let bestCol = validCols[0];

      for (const col of validCols) {
        const row = getNextOpenRow(board, col);
        board[row][col] = AI;
        const result = minimax(board, depth - 1, alpha, beta, false);
        board[row][col] = EMPTY;

        if (result.score > bestScore) {
          bestScore = result.score;
          bestCol = col;
        }
        alpha = Math.max(alpha, bestScore);
        if (alpha >= beta) break;
      }
      return { col: bestCol, score: bestScore };
    } else {
      let bestScore = Infinity;
      let bestCol = validCols[0];

      for (const col of validCols) {
        const row = getNextOpenRow(board, col);
        board[row][col] = PLAYER;
        const result = minimax(board, depth - 1, alpha, beta, true);
        board[row][col] = EMPTY;

        if (result.score < bestScore) {
          bestScore = result.score;
          bestCol = col;
        }
        beta = Math.min(beta, bestScore);
        if (alpha >= beta) break;
      }
      return { col: bestCol, score: bestScore };
    }
  }

  firstTurnBtn.addEventListener("click", () => {
    playerStarts = !playerStarts;
    firstTurnBtn.textContent = playerStarts ? "You Start" : "CPU Starts";
    resetGame();
  });

  newGameBtn.addEventListener("click", resetGame);

  initUI();
  resetGame();
})();
