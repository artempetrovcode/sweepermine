export type Difficulty = {
  readonly cols: number;
  readonly rows: number;
  readonly mines: number;
};

export const BEGINNER: Difficulty = { cols: 9, rows: 9, mines: 10 };
export const INTERMEDIATE: Difficulty = { cols: 16, rows: 16, mines: 40 };
export const EXPERT: Difficulty = { cols: 30, rows: 16, mines: 99 };

export type GameStatus = "not-started" | "playing" | "won" | "lost";

export type CellView =
  | { kind: "unopened" }
  | { kind: "flagged" }
  | { kind: "open"; adjacentMines: number }
  | { kind: "mine" }
  | { kind: "mine-opened" }
  | { kind: "wrong-flag" };

export type RandomSource = (max: number) => number;

type CellState = {
  readonly opened: boolean;
  readonly flagged: boolean;
  readonly mine: boolean;
  readonly adjacentMines: number;
};

export type Game = {
  readonly difficulty: Difficulty;
  readonly status: GameStatus;
  readonly cells: ReadonlyArray<ReadonlyArray<CellState>>;
  readonly minesPlaced: boolean;
  readonly flagCount: number;
  readonly random: RandomSource;
};

function createEmptyGrid(d: Difficulty): CellState[][] {
  return Array.from({ length: d.rows }, () =>
    Array.from({ length: d.cols }, () => ({
      opened: false,
      flagged: false,
      mine: false,
      adjacentMines: 0,
    }))
  );
}

export function createGame(difficulty: Difficulty, random: RandomSource): Game {
  return {
    difficulty,
    status: "not-started",
    cells: createEmptyGrid(difficulty),
    minesPlaced: false,
    flagCount: 0,
    random,
  };
}

function neighbours(
  row: number,
  col: number,
  rows: number,
  cols: number
): [number, number][] {
  const result: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        result.push([nr, nc]);
      }
    }
  }
  return result;
}

function placeMines(
  game: Game,
  firstRow: number,
  firstCol: number
): CellState[][] {
  const { difficulty, random } = game;
  const { rows, cols, mines } = difficulty;

  const excluded = new Set<string>();
  excluded.add(`${firstRow},${firstCol}`);
  for (const [nr, nc] of neighbours(firstRow, firstCol, rows, cols)) {
    excluded.add(`${nr},${nc}`);
  }

  const candidates: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!excluded.has(`${r},${c}`)) {
        candidates.push([r, c]);
      }
    }
  }

  // Fisher-Yates shuffle to pick mine positions
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const grid: CellState[][] = game.cells.map((row) =>
    row.map((cell) => ({ ...cell }))
  );

  for (let i = 0; i < mines; i++) {
    const [r, c] = candidates[i];
    grid[r][c] = { ...grid[r][c], mine: true };
  }

  // Compute adjacent mine counts
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let count = 0;
      for (const [nr, nc] of neighbours(r, c, rows, cols)) {
        if (grid[nr][nc].mine) count++;
      }
      grid[r][c] = { ...grid[r][c], adjacentMines: count };
    }
  }

  return grid;
}

function floodOpen(
  grid: CellState[][],
  startRow: number,
  startCol: number,
  rows: number,
  cols: number
): CellState[][] {
  const result = grid.map((row) => row.map((cell) => ({ ...cell })));
  const queue: [number, number][] = [[startRow, startCol]];
  result[startRow][startCol] = { ...result[startRow][startCol], opened: true };

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    if (result[r][c].adjacentMines === 0) {
      for (const [nr, nc] of neighbours(r, c, rows, cols)) {
        if (!result[nr][nc].opened && !result[nr][nc].flagged) {
          result[nr][nc] = { ...result[nr][nc], opened: true };
          queue.push([nr, nc]);
        }
      }
    }
  }

  return result;
}

function checkWin(grid: CellState[][]): boolean {
  for (const row of grid) {
    for (const cell of row) {
      if (!cell.mine && !cell.opened) return false;
    }
  }
  return true;
}

export function openCell(game: Game, row: number, col: number): Game {
  if (game.status === "won" || game.status === "lost") return game;

  const { difficulty } = game;
  if (row < 0 || row >= difficulty.rows || col < 0 || col >= difficulty.cols)
    return game;

  let cells = game.cells.map((r) => r.map((c) => ({ ...c })));
  let minesPlaced = game.minesPlaced;
  let status: GameStatus = game.status;

  if (!minesPlaced) {
    cells = placeMines(game, row, col);
    minesPlaced = true;
    status = "playing";
  }

  const cell = cells[row][col];
  if (cell.opened || cell.flagged) return game;

  if (cell.mine) {
    cells[row][col] = { ...cells[row][col], opened: true };
    return { ...game, cells, minesPlaced, status: "lost" };
  }

  cells = floodOpen(cells, row, col, difficulty.rows, difficulty.cols);

  if (checkWin(cells)) {
    // Auto-flag remaining mines
    for (let r = 0; r < difficulty.rows; r++) {
      for (let c = 0; c < difficulty.cols; c++) {
        if (cells[r][c].mine && !cells[r][c].flagged) {
          cells[r][c] = { ...cells[r][c], flagged: true };
        }
      }
    }
    return {
      ...game,
      cells,
      minesPlaced,
      status: "won",
      flagCount: difficulty.mines,
    };
  }

  return { ...game, cells, minesPlaced, status };
}

export function toggleFlag(game: Game, row: number, col: number): Game {
  if (game.status === "won" || game.status === "lost") return game;
  if (game.status === "not-started") return game;

  const { difficulty } = game;
  if (row < 0 || row >= difficulty.rows || col < 0 || col >= difficulty.cols)
    return game;

  const cell = game.cells[row][col];
  if (cell.opened) return game;

  const cells = game.cells.map((r) => r.map((c) => ({ ...c })));
  cells[row][col] = { ...cells[row][col], flagged: !cell.flagged };
  const flagCount = game.flagCount + (cell.flagged ? -1 : 1);

  return { ...game, cells, flagCount };
}

export function chordCell(game: Game, row: number, col: number): Game {
  if (game.status === "won" || game.status === "lost") return game;

  const { difficulty } = game;
  if (row < 0 || row >= difficulty.rows || col < 0 || col >= difficulty.cols)
    return game;

  const cell = game.cells[row][col];
  if (!cell.opened || cell.adjacentMines === 0) return game;

  const nbrs = neighbours(row, col, difficulty.rows, difficulty.cols);
  let flagCount = 0;
  for (const [nr, nc] of nbrs) {
    if (game.cells[nr][nc].flagged) flagCount++;
  }

  if (flagCount !== cell.adjacentMines) return game;

  let result = game;
  for (const [nr, nc] of nbrs) {
    if (!game.cells[nr][nc].flagged && !game.cells[nr][nc].opened) {
      result = openCell(result, nr, nc);
      if (result.status === "lost" || result.status === "won") return result;
    }
  }
  return result;
}

export function getCellView(game: Game, row: number, col: number): CellView {
  const cell = game.cells[row][col];

  if (game.status === "lost") {
    if (cell.opened && cell.mine) return { kind: "mine-opened" };
    if (cell.mine && !cell.flagged) return { kind: "mine" };
    if (cell.flagged && !cell.mine) return { kind: "wrong-flag" };
    if (cell.flagged && cell.mine) return { kind: "flagged" };
    if (cell.opened) return { kind: "open", adjacentMines: cell.adjacentMines };
    return { kind: "unopened" };
  }

  if (cell.flagged) return { kind: "flagged" };
  if (!cell.opened) return { kind: "unopened" };
  return { kind: "open", adjacentMines: cell.adjacentMines };
}

export function remainingMines(game: Game): number {
  return game.difficulty.mines - game.flagCount;
}
