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

function makeFixedGame(
  mines: [number, number][],
  rows: number,
  cols: number
): Game {
  const difficulty: Difficulty = { rows, cols, mines: mines.length };
  const game = createGame(difficulty, seededRandom(0));
  const cells = game.cells.map((r) => r.map((c) => ({ ...c })));
  for (const [r, c] of mines) {
    cells[r][c] = { ...cells[r][c], mine: true };
  }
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

describe("adjacent mine counts", () => {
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
  // 5x5 grid with mines at (1,1) and (3,3):
  //   0: .  .  .  .  .      adj: 1  1  1  0  0
  //   1: .  M  .  .  .           1  M  1  0  0
  //   2: .  .  .  .  .           1  1  2  1  1
  //   3: .  .  .  M  .           0  0  1  M  1
  //   4: .  .  .  .  .           0  0  1  1  1
  const fixedMines: [number, number][] = [
    [1, 1],
    [3, 3],
  ];

  test("opening a zero cell floods through connected zeros and opens boundary numbered cells", () => {
    const game = makeFixedGame(fixedMines, 5, 5);
    const opened = openCell(game, 0, 4);

    const expectedOpen = [
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 2],
      [1, 3],
      [1, 4],
      [2, 2],
      [2, 3],
      [2, 4],
    ];
    for (const [r, c] of expectedOpen) {
      expect(opened.cells[r][c].opened).toBe(true);
    }
  });

  test("flood open stops at numbered cells — cells beyond the boundary stay closed", () => {
    const game = makeFixedGame(fixedMines, 5, 5);
    const opened = openCell(game, 0, 4);

    const expectedClosed = [
      [0, 0],
      [0, 1],
      [1, 0],
      [2, 0],
      [2, 1],
      [3, 0],
      [3, 1],
      [3, 2],
      [3, 4],
      [4, 0],
      [4, 1],
      [4, 2],
      [4, 3],
      [4, 4],
    ];
    for (const [r, c] of expectedClosed) {
      expect(opened.cells[r][c].opened).toBe(false);
    }
  });

  test("a second flood from the other side opens the remaining region", () => {
    const game = makeFixedGame(fixedMines, 5, 5);
    let state = openCell(game, 0, 4);
    state = openCell(state, 4, 0);

    const expectedOpen = [
      [2, 0],
      [2, 1],
      [3, 0],
      [3, 1],
      [3, 2],
      [4, 0],
      [4, 1],
      [4, 2],
    ];
    for (const [r, c] of expectedOpen) {
      expect(state.cells[r][c].opened).toBe(true);
    }

    // Cells behind the numbered boundary around mine (3,3) stay closed
    expect(state.cells[4][3].opened).toBe(false);
    expect(state.cells[4][4].opened).toBe(false);
    expect(state.cells[3][4].opened).toBe(false);
  });

  test("opening a numbered cell opens only that cell, no flood", () => {
    const game = makeFixedGame(fixedMines, 5, 5);
    const opened = openCell(game, 0, 0);

    expect(opened.cells[0][0].opened).toBe(true);
    expect(opened.cells[0][0].adjacentMines).toBe(1);
    expect(opened.cells[0][1].opened).toBe(false);
    expect(opened.cells[1][0].opened).toBe(false);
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

describe("flags", () => {
  test("toggling a flag on an unopened cell marks it flagged", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const flagged = toggleFlag(game, 0, 0);
    expect(flagged.cells[0][0].flagged).toBe(true);
    expect(flagged.flagCount).toBe(1);
  });

  test("toggling a flag twice removes it", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const flagged = toggleFlag(game, 0, 0);
    const unflagged = toggleFlag(flagged, 0, 0);
    expect(unflagged.cells[0][0].flagged).toBe(false);
    expect(unflagged.flagCount).toBe(0);
  });

  test("toggling a flag on an open cell does nothing", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const opened = openCell(game, 0, 0);
    const result = toggleFlag(opened, 0, 0);
    expect(result).toBe(opened);
  });

  test("toggling a flag when not started does nothing", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    const result = toggleFlag(game, 0, 0);
    expect(result).toBe(game);
  });

  test("toggling a flag when won does nothing", () => {
    // 3x3 grid with mine at (2,2), open all safe cells to win
    const game = makeFixedGame([[2, 2]], 3, 3);
    let state = openCell(game, 0, 0);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) continue;
        state = openCell(state, r, c);
      }
    }
    expect(state.status).toBe("won");
    const result = toggleFlag(state, 2, 2);
    expect(result).toBe(state);
  });

  test("toggling a flag when lost does nothing", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const lost = openCell(game, 1, 1);
    expect(lost.status).toBe("lost");
    const result = toggleFlag(lost, 0, 0);
    expect(result).toBe(lost);
  });

  test("left-clicking a flagged cell does nothing", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const flagged = toggleFlag(game, 0, 0);
    const result = openCell(flagged, 0, 0);
    expect(result).toBe(flagged);
  });

  test("flood open skips flagged cells", () => {
    // 5x5 grid, mine at (1,1). Flag (0,2) which is a zero cell.
    // Opening (0,4) should flood but skip (0,2).
    const game = makeFixedGame([[1, 1]], 5, 5);
    const flagged = toggleFlag(game, 0, 2);
    const opened = openCell(flagged, 0, 4);
    expect(opened.cells[0][2].opened).toBe(false);
    expect(opened.cells[0][2].flagged).toBe(true);
    // Other cells in the region should still open
    expect(opened.cells[0][3].opened).toBe(true);
    expect(opened.cells[0][4].opened).toBe(true);
  });

  test("getCellView returns flagged for a flagged cell", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const flagged = toggleFlag(game, 0, 0);
    expect(getCellView(flagged, 0, 0)).toEqual({ kind: "flagged" });
  });
});

describe("losing a game", () => {
  test("opening a mine sets status to lost", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const lost = openCell(game, 1, 1);
    expect(lost.status).toBe("lost");
  });

  test("getCellView reports the opened mine as mine-opened", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const lost = openCell(game, 1, 1);
    expect(getCellView(lost, 1, 1)).toEqual({ kind: "mine-opened" });
  });

  test("getCellView reports other unflagged mines as mine", () => {
    const game = makeFixedGame(
      [
        [0, 0],
        [1, 1],
      ],
      3,
      3
    );
    const lost = openCell(game, 1, 1);
    expect(getCellView(lost, 0, 0)).toEqual({ kind: "mine" });
  });

  test("getCellView reports wrong flags as wrong-flag", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const flagged = toggleFlag(game, 0, 0);
    const lost = openCell(flagged, 1, 1);
    expect(getCellView(lost, 0, 0)).toEqual({ kind: "wrong-flag" });
  });

  test("getCellView reports correct flags as flagged", () => {
    const game = makeFixedGame(
      [
        [0, 0],
        [1, 1],
      ],
      3,
      3
    );
    const flagged = toggleFlag(game, 0, 0);
    const lost = openCell(flagged, 1, 1);
    expect(getCellView(lost, 0, 0)).toEqual({ kind: "flagged" });
  });

  test("getCellView reports opened cells normally on loss", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    let state = openCell(game, 0, 0);
    state = openCell(state, 1, 1);
    const view = getCellView(state, 0, 0);
    expect(view.kind).toBe("open");
  });

  test("getCellView reports unopened non-mine cells as unopened on loss", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const lost = openCell(game, 1, 1);
    expect(getCellView(lost, 2, 2)).toEqual({ kind: "unopened" });
  });

  test("open is ignored after a loss", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const lost = openCell(game, 1, 1);
    const result = openCell(lost, 0, 0);
    expect(result).toBe(lost);
  });

  test("flag is ignored after a loss", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    const lost = openCell(game, 1, 1);
    const result = toggleFlag(lost, 0, 0);
    expect(result).toBe(lost);
  });

  test("chord is ignored after a loss", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    let state = openCell(game, 0, 0);
    state = openCell(state, 1, 1);
    expect(state.status).toBe("lost");
    const result = chordCell(state, 0, 0);
    expect(result).toBe(state);
  });
});

describe("winning a game", () => {
  test("opening the last safe cell sets status to won", () => {
    // 3x3 grid with mine at (2,2), open all safe cells
    const game = makeFixedGame([[2, 2]], 3, 3);
    let state = game;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) continue;
        state = openCell(state, r, c);
      }
    }
    expect(state.status).toBe("won");
  });

  test("on a win every mine is flagged automatically", () => {
    const game = makeFixedGame(
      [
        [0, 0],
        [2, 2],
      ],
      3,
      3
    );
    let state = game;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if ((r === 0 && c === 0) || (r === 2 && c === 2)) continue;
        state = openCell(state, r, c);
      }
    }
    expect(state.status).toBe("won");
    expect(state.cells[0][0].flagged).toBe(true);
    expect(state.cells[2][2].flagged).toBe(true);
  });

  test("on a win the mine counter reads 0", () => {
    const game = makeFixedGame([[2, 2]], 3, 3);
    let state = game;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) continue;
        state = openCell(state, r, c);
      }
    }
    expect(state.status).toBe("won");
    expect(remainingMines(state)).toBe(0);
  });

  test("manually-flagged mine is still flagged after win", () => {
    const game = makeFixedGame([[2, 2]], 3, 3);
    let state = openCell(game, 0, 0);
    state = toggleFlag(state, 2, 2);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) continue;
        state = openCell(state, r, c);
      }
    }
    expect(state.status).toBe("won");
    expect(state.cells[2][2].flagged).toBe(true);
  });

  test("open is ignored after a win", () => {
    const game = makeFixedGame([[2, 2]], 3, 3);
    let state = game;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) continue;
        state = openCell(state, r, c);
      }
    }
    expect(state.status).toBe("won");
    const result = openCell(state, 2, 2);
    expect(result).toBe(state);
  });

  test("flag is ignored after a win", () => {
    const game = makeFixedGame([[2, 2]], 3, 3);
    let state = game;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) continue;
        state = openCell(state, r, c);
      }
    }
    expect(state.status).toBe("won");
    const result = toggleFlag(state, 2, 2);
    expect(result).toBe(state);
  });

  test("chord is ignored after a win", () => {
    const game = makeFixedGame([[2, 2]], 3, 3);
    let state = game;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) continue;
        state = openCell(state, r, c);
      }
    }
    expect(state.status).toBe("won");
    const result = chordCell(state, 1, 1);
    expect(result).toBe(state);
  });

  test("flood open that opens the last safe cell wins the game", () => {
    // 3x3 grid, mine at (0,0). Open cells around it, then flood from far corner.
    const game = makeFixedGame([[0, 0]], 3, 3);
    let state = openCell(game, 1, 0);
    state = openCell(state, 0, 1);
    // Now open (2,2) which is a zero — flood should open all remaining safe cells
    state = openCell(state, 2, 2);
    expect(state.status).toBe("won");
    expect(state.cells[0][0].flagged).toBe(true);
  });
});

describe("chord", () => {
  test("chord with matching flag count opens all unflagged neighbours", () => {
    // 3x3, mine at (0,0):
    //   M  1  0
    //   1  1  0
    //   0  0  0
    const game = makeFixedGame([[0, 0]], 3, 3);
    let state = openCell(game, 0, 1);
    state = toggleFlag(state, 0, 0);
    state = chordCell(state, 0, 1);
    expect(state.cells[1][0].opened).toBe(true);
    expect(state.cells[1][1].opened).toBe(true);
    expect(state.cells[0][2].opened).toBe(true);
    expect(state.cells[1][2].opened).toBe(true);
    expect(state.cells[2][0].opened).toBe(true);
    expect(state.cells[2][1].opened).toBe(true);
    expect(state.cells[2][2].opened).toBe(true);
  });

  test("chord with mismatched flag count does nothing", () => {
    const game = makeFixedGame([[0, 0]], 3, 3);
    const state = openCell(game, 0, 1);
    const result = chordCell(state, 0, 1);
    expect(result).toBe(state);
  });

  test("chord with wrong flag opens a mine and loses", () => {
    // 3x3, mines at (0,0) and (0,2):
    //   M  2  M
    //   1  2  1
    //   0  0  0
    const game = makeFixedGame(
      [
        [0, 0],
        [0, 2],
      ],
      3,
      3
    );
    let state = openCell(game, 0, 1);
    state = toggleFlag(state, 0, 0);
    state = toggleFlag(state, 1, 0);
    state = chordCell(state, 0, 1);
    expect(state.status).toBe("lost");
    expect(getCellView(state, 0, 2)).toEqual({ kind: "mine-opened" });
    expect(getCellView(state, 1, 0)).toEqual({ kind: "wrong-flag" });
    expect(getCellView(state, 0, 0)).toEqual({ kind: "flagged" });
  });

  test("chord that opens the last safe cell wins", () => {
    // 3x3, mines at (0,0) and (2,0):
    //   M  1  0
    //   2  2  0
    //   M  1  0
    const game = makeFixedGame(
      [
        [0, 0],
        [2, 0],
      ],
      3,
      3
    );
    let state = openCell(game, 0, 2);
    state = toggleFlag(state, 0, 0);
    state = toggleFlag(state, 2, 0);
    state = chordCell(state, 1, 1);
    expect(state.status).toBe("won");
  });

  test("chord on unopened cell does nothing", () => {
    const game = makeFixedGame([[0, 0]], 3, 3);
    const result = chordCell(game, 1, 1);
    expect(result).toBe(game);
  });

  test("chord on cell with zero adjacent mines does nothing", () => {
    const game = makeFixedGame([[0, 0]], 3, 3);
    const state = openCell(game, 2, 2);
    const result = chordCell(state, 2, 2);
    expect(result).toBe(state);
  });
});

describe("remainingMines", () => {
  test("starts at the mine count", () => {
    const game = createGame(BEGINNER, seededRandom(42));
    expect(remainingMines(game)).toBe(10);
  });

  test("decreases when a flag is placed", () => {
    const game = makeFixedGame(
      [
        [0, 0],
        [1, 1],
      ],
      3,
      3
    );
    const flagged = toggleFlag(game, 0, 0);
    expect(remainingMines(flagged)).toBe(1);
  });

  test("can go negative when over-flagging", () => {
    const game = makeFixedGame([[1, 1]], 3, 3);
    let state = toggleFlag(game, 0, 0);
    state = toggleFlag(state, 0, 1);
    expect(remainingMines(state)).toBe(-1);
  });
});
