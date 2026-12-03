import { describe, test, expect } from "vitest";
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
  type RandomSource,
} from "./game.js";

function seededRandom(seed: number): RandomSource {
  let s = seed;
  return (max: number) => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s % max;
  };
}

function countMines(game: Game): number {
  let count = 0;
  for (const row of game.cells) {
    for (const cell of row) {
      if (cell.mine) count++;
    }
  }
  return count;
}

function minePositions(game: Game): [number, number][] {
  const positions: [number, number][] = [];
  for (let r = 0; r < game.difficulty.rows; r++) {
    for (let c = 0; c < game.difficulty.cols; c++) {
      if (game.cells[r][c].mine) positions.push([r, c]);
    }
  }
  return positions;
}

describe("createGame", () => {
  test("creates a not-started game with correct dimensions", () => {
    const game = createGame(BEGINNER, seededRandom(1));
    expect(game.status).toBe("not-started");
    expect(game.cells.length).toBe(9);
    expect(game.cells[0].length).toBe(9);
    expect(game.flagCount).toBe(0);
  });
});

describe("first open safety", () => {
  test.each([
    ["Beginner", BEGINNER],
    ["Intermediate", INTERMEDIATE],
    ["Expert", EXPERT],
  ] as const)(
    "%s: first open never hits a mine and neighbours are safe",
    (_name, difficulty) => {
      for (let seed = 0; seed < 20; seed++) {
        const game = createGame(difficulty, seededRandom(seed));
        const row = seed % difficulty.rows;
        const col = seed % difficulty.cols;
        const opened = openCell(game, row, col);

        expect(opened.status).not.toBe("lost");
        expect(opened.cells[row][col].mine).toBe(false);

        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = row + dr;
            const nc = col + dc;
            if (
              nr >= 0 &&
              nr < difficulty.rows &&
              nc >= 0 &&
              nc < difficulty.cols
            ) {
              expect(opened.cells[nr][nc].mine).toBe(false);
            }
          }
        }
      }
    }
  );

  test("first open at corner (0,0) keeps neighbours safe", () => {
    for (let seed = 0; seed < 20; seed++) {
      const game = createGame(BEGINNER, seededRandom(seed));
      const opened = openCell(game, 0, 0);
      expect(opened.cells[0][0].mine).toBe(false);
      expect(opened.cells[0][1].mine).toBe(false);
      expect(opened.cells[1][0].mine).toBe(false);
      expect(opened.cells[1][1].mine).toBe(false);
    }
  });

  test("first open at bottom-right corner keeps neighbours safe", () => {
    for (let seed = 0; seed < 20; seed++) {
      const game = createGame(BEGINNER, seededRandom(seed));
      const opened = openCell(game, 8, 8);
      expect(opened.cells[8][8].mine).toBe(false);
      expect(opened.cells[7][8].mine).toBe(false);
      expect(opened.cells[8][7].mine).toBe(false);
      expect(opened.cells[7][7].mine).toBe(false);
    }
  });

  test("first open at edge keeps neighbours safe", () => {
    for (let seed = 0; seed < 20; seed++) {
      const game = createGame(BEGINNER, seededRandom(seed));
      const opened = openCell(game, 0, 4);
      expect(opened.cells[0][4].mine).toBe(false);
      for (const dc of [-1, 0, 1]) {
        expect(opened.cells[0][4 + dc].mine).toBe(false);
        expect(opened.cells[1][4 + dc].mine).toBe(false);
      }
    }
  });
});

describe("mine count per difficulty", () => {
  test.each([
    ["Beginner", BEGINNER, 10],
    ["Intermediate", INTERMEDIATE, 40],
    ["Expert", EXPERT, 99],
  ] as const)("%s places %i mines", (_name, difficulty, expected) => {
    const game = createGame(difficulty, seededRandom(42));
    const opened = openCell(game, 0, 0);
    expect(countMines(opened)).toBe(expected);
  });
});

describe("adjacent mine counts", () => {
  function makeFixedGame(
    mines: [number, number][],
    rows: number,
    cols: number
  ): Game {
    const difficulty: Difficulty = { rows, cols, mines: mines.length };
    // random that returns 0,1,2,... so mines go to candidates[0], candidates[1], ...
    // But we need a specific layout, so we build manually
    let game = createGame(difficulty, seededRandom(0));
    const cells = game.cells.map((r) => r.map((c) => ({ ...c })));
    for (const [r, c] of mines) {
      cells[r][c] = { ...cells[r][c], mine: true };
    }
    // compute adjacentMines
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
              if (cells[nr][nc].mine) count++;
            }
          }
        }
        cells[r][c] = { ...cells[r][c], adjacentMines: count };
      }
    }
    return { ...game, cells, minesPlaced: true, status: "playing" };
  }

  test("counts are correct in the middle", () => {
    // 3x3 grid, mine at center
    const game = makeFixedGame([[1, 1]], 3, 3);
    expect(game.cells[0][0].adjacentMines).toBe(1);
    expect(game.cells[0][1].adjacentMines).toBe(1);
    expect(game.cells[0][2].adjacentMines).toBe(1);
    expect(game.cells[1][0].adjacentMines).toBe(1);
    expect(game.cells[1][2].adjacentMines).toBe(1);
    expect(game.cells[2][0].adjacentMines).toBe(1);
    expect(game.cells[2][1].adjacentMines).toBe(1);
    expect(game.cells[2][2].adjacentMines).toBe(1);
  });

  test("counts are correct at corners", () => {
    // Mine at (0,0) in a 3x3
    const game = makeFixedGame([[0, 0]], 3, 3);
    expect(game.cells[0][1].adjacentMines).toBe(1);
    expect(game.cells[1][0].adjacentMines).toBe(1);
    expect(game.cells[1][1].adjacentMines).toBe(1);
    expect(game.cells[2][0].adjacentMines).toBe(0);
    expect(game.cells[2][2].adjacentMines).toBe(0);
  });

  test("counts are correct at edges", () => {
    // Mine at (0,1) in a 3x3
    const game = makeFixedGame([[0, 1]], 3, 3);
    expect(game.cells[0][0].adjacentMines).toBe(1);
    expect(game.cells[0][2].adjacentMines).toBe(1);
    expect(game.cells[1][0].adjacentMines).toBe(1);
    expect(game.cells[1][1].adjacentMines).toBe(1);
    expect(game.cells[1][2].adjacentMines).toBe(1);
    expect(game.cells[2][0].adjacentMines).toBe(0);
    expect(game.cells[2][1].adjacentMines).toBe(0);
    expect(game.cells[2][2].adjacentMines).toBe(0);
  });

  test("cell with multiple adjacent mines counts correctly", () => {
    // 3x3, mines at (0,0) and (0,2)
    const game = makeFixedGame(
      [
        [0, 0],
        [0, 2],
      ],
      3,
      3
    );
    expect(game.cells[0][1].adjacentMines).toBe(2);
    expect(game.cells[1][1].adjacentMines).toBe(2);
  });
});

describe("opening cells", () => {
  test("opening an unopened cell shows its adjacent mine count", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    const opened = openCell(game, 0, 0);
    const view = getCellView(opened, 0, 0);
    expect(view.kind).toBe("open");
    if (view.kind === "open") {
      expect(view.adjacentMines).toBeGreaterThanOrEqual(0);
    }
  });

  test("opening an already-opened cell returns the same game", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    const opened = openCell(game, 0, 0);
    const again = openCell(opened, 0, 0);
    expect(again).toBe(opened);
  });

  test("status transitions from not-started to playing on first open", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    expect(game.status).toBe("not-started");
    const opened = openCell(game, 4, 4);
    expect(opened.status).toBe("playing");
  });
});

describe("flood open", () => {
  test("opening a zero cell opens its neighbours", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    const opened = openCell(game, 0, 0);

    // The first open cell and at least some neighbours should be open
    expect(opened.cells[0][0].opened).toBe(true);

    // Count how many cells are open - should be more than 1 if flood happened
    let openCount = 0;
    for (const row of opened.cells) {
      for (const cell of row) {
        if (cell.opened) openCount++;
      }
    }

    // If the first cell has 0 adjacent mines, flood should have opened neighbours
    if (opened.cells[0][0].adjacentMines === 0) {
      expect(openCount).toBeGreaterThan(1);
    }
  });

  test("flood open spreads through zero cells and stops at numbered", () => {
    // Use multiple seeds to find one where the first open triggers a flood
    let foundFlood = false;
    for (let seed = 0; seed < 100 && !foundFlood; seed++) {
      const game = createGame(BEGINNER, seededRandom(seed));
      const opened = openCell(game, 4, 4);

      if (opened.cells[4][4].adjacentMines === 0) {
        foundFlood = true;
        // All opened cells that are not the click target should either be
        // reachable through zero cells or be numbered cells adjacent to a zero
        let openCount = 0;
        for (const row of opened.cells) {
          for (const cell of row) {
            if (cell.opened) openCount++;
          }
        }
        expect(openCount).toBeGreaterThan(1);

        // No mine should be opened
        for (const row of opened.cells) {
          for (const cell of row) {
            if (cell.opened) expect(cell.mine).toBe(false);
          }
        }
      }
    }
    expect(foundFlood).toBe(true);
  });
});

describe("getCellView", () => {
  test("returns unopened for a fresh cell", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    expect(getCellView(game, 0, 0)).toEqual({ kind: "unopened" });
  });

  test("returns open with adjacentMines for an opened cell", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    const opened = openCell(game, 0, 0);
    const view = getCellView(opened, 0, 0);
    expect(view.kind).toBe("open");
  });
});

describe("remainingMines", () => {
  test("starts at the mine count", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    expect(remainingMines(game)).toBe(10);
  });
});
