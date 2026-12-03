import {
  createGame,
  openCell,
  toggleFlag,
  chordCell,
  getCellView,
  remainingMines,
  BEGINNER,
  INTERMEDIATE,
  EXPERT,
  type Difficulty,
  type Game,
} from "./game.js";

const app = document.querySelector<HTMLDivElement>("#app")!;

const random = (max: number) => Math.floor(Math.random() * max);

let game: Game = createGame(BEGINNER, random);

let timerSeconds = 0;
let timerInterval: ReturnType<typeof setInterval> | null = null;

function startTimer() {
  if (timerInterval !== null) return;
  timerInterval = setInterval(() => {
    timerSeconds++;
    const el = document.getElementById("timer");
    if (el) el.textContent = `Time: ${timerSeconds}`;
    if (timerSeconds >= 999) stopTimer();
  }, 1000);
}

function stopTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function resetTimer() {
  stopTimer();
  timerSeconds = 0;
}

function render() {
  app.innerHTML = "";

  const title = document.createElement("h1");
  title.textContent = "Minesweeper";
  app.appendChild(title);

  const difficulties: { name: string; value: Difficulty }[] = [
    { name: "Beginner", value: BEGINNER },
    { name: "Intermediate", value: INTERMEDIATE },
    { name: "Expert", value: EXPERT },
  ];

  const difficultyBar = document.createElement("div");
  difficultyBar.className = "difficulty-bar";
  for (const d of difficulties) {
    const btn = document.createElement("button");
    btn.className = "difficulty-btn";
    if (game.difficulty === d.value) btn.classList.add("selected");
    btn.textContent = d.name;
    btn.addEventListener("click", () => {
      if (game.difficulty !== d.value) {
        resetTimer();
        game = createGame(d.value, random);
        render();
      }
    });
    difficultyBar.appendChild(btn);
  }
  app.appendChild(difficultyBar);

  const statusBar = document.createElement("div");
  statusBar.className = "status-bar";
  const mineCounter = document.createElement("span");
  mineCounter.textContent = `Mines: ${remainingMines(game)}`;
  statusBar.appendChild(mineCounter);

  const restartBtn = document.createElement("button");
  restartBtn.className = "restart-btn";
  restartBtn.textContent = "Restart";
  restartBtn.addEventListener("click", () => {
    resetTimer();
    game = createGame(game.difficulty, random);
    render();
  });
  statusBar.appendChild(restartBtn);

  const timer = document.createElement("span");
  timer.id = "timer";
  timer.textContent = `Time: ${timerSeconds}`;
  statusBar.appendChild(timer);

  if (game.status === "lost") {
    const indicator = document.createElement("span");
    indicator.className = "status-indicator lost";
    indicator.textContent = "Game Over";
    statusBar.appendChild(indicator);
  }
  if (game.status === "won") {
    const indicator = document.createElement("span");
    indicator.className = "status-indicator won";
    indicator.textContent = "You Win!";
    statusBar.appendChild(indicator);
  }
  app.appendChild(statusBar);

  const board = document.createElement("div");
  board.className = "board";
  board.style.gridTemplateColumns = `repeat(${game.difficulty.cols}, 24px)`;

  board.addEventListener("contextmenu", (e) => e.preventDefault());

  for (let r = 0; r < game.difficulty.rows; r++) {
    for (let c = 0; c < game.difficulty.cols; c++) {
      const view = getCellView(game, r, c);
      const btn = document.createElement("button");
      btn.className = "cell";
      btn.dataset.row = String(r);
      btn.dataset.col = String(c);

      switch (view.kind) {
        case "unopened":
          btn.classList.add("unopened");
          break;
        case "flagged":
          btn.classList.add("flagged");
          btn.textContent = "\u{1F6A9}";
          break;
        case "open":
          btn.classList.add("open");
          if (view.adjacentMines > 0) {
            btn.textContent = String(view.adjacentMines);
            btn.classList.add(`count-${view.adjacentMines}`);
          }
          break;
        case "mine":
          btn.classList.add("mine");
          btn.textContent = "\u{1F4A3}";
          break;
        case "mine-opened":
          btn.classList.add("mine-opened");
          btn.textContent = "\u{1F4A3}";
          break;
        case "wrong-flag":
          btn.classList.add("wrong-flag");
          btn.textContent = "✗";
          break;
      }

      btn.addEventListener("click", () => {
        const prevStatus = game.status;
        const view = getCellView(game, r, c);
        if (view.kind === "open" && view.adjacentMines > 0) {
          game = chordCell(game, r, c);
        } else {
          game = openCell(game, r, c);
        }
        if (prevStatus === "not-started" && game.status === "playing") {
          startTimer();
        }
        if (game.status === "won" || game.status === "lost") {
          stopTimer();
        }
        render();
      });

      btn.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        game = toggleFlag(game, r, c);
        render();
      });

      board.appendChild(btn);
    }
  }

  app.appendChild(board);
}

render();
