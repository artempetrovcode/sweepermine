# PRD: Minesweeper Page

## Problem Statement

sweepermine hosts small static frontends on GitHub Pages, but none of them is a game. A visitor who wants a quick game of Minesweeper in the browser has no page to go to.

## Solution

Add a `minesweeper` frontend at `frontends/minesweeper/`, served at `https://artempetrovcode.github.io/sweepermine/minesweeper/` and listed on the generated frontends index. A visitor picks a **Difficulty** (Beginner, Intermediate or Expert) and plays a classic single-player **Game** in the browser with the mouse:

- Left-click **Opens** a **Cell**.
- Right-click toggles a **Flag**.
- Left-clicking a numbered open **Cell** **Chords** it.

The first **Open** is always safe. A mine counter, a timer and a restart button sit above the **Board**. Winning flags every remaining **Mine**. Losing shows every **Mine** and marks wrong **Flags**. Vocabulary follows `../GLOSSARY.md`.

## User Stories

1. As a visitor, I want to reach the game at its own URL (`/sweepermine/minesweeper/`), so that I can bookmark and share it.
2. As a visitor on the frontends index, I want a link to the Minesweeper app, so that I can find the game.
3. As a player, I want a new **Game** to start on Beginner when the page loads, so that I can play straight away.
4. As a player, I want to choose Beginner (9×9, 10 **Mines**), so that I can play a short, easy **Game**.
5. As a player, I want to choose Intermediate (16×16, 40 **Mines**), so that I can play a medium challenge.
6. As a player, I want to choose Expert (30×16, 99 **Mines**), so that I can play a hard challenge.
7. As a player, I want changing the **Difficulty** to start a new **Game** straight away, so that I don't have to restart separately.
8. As a player, I want to left-click an unopened **Cell** to **Open** it, so that I can see what it holds.
9. As a player, I want my first **Open** never to hit a **Mine**, so that I never lose on the first click.
10. As a player, I want the **Cells** around my first **Open** to be free of **Mines** too, so that the **Game** starts with a useful open area.
11. As a player, I want an open **Cell** to show its **Adjacent mine count**, so that I can work out where the **Mines** are.
12. As a player, I want opening a **Cell** with zero adjacent **Mines** to open its neighbours automatically, spreading further from any other zero **Cells**, so that I don't have to click every obviously safe **Cell**.
13. As a player, I want the automatic spread to skip **Flagged** **Cells**, so that my **Flags** are respected.
14. As a player, I want to right-click an unopened **Cell** to place a **Flag**, so that I can mark where I think a **Mine** is.
15. As a player, I want to right-click a **Flagged** **Cell** to remove the **Flag**, so that I can fix a mistake.
16. As a player, I want right-clicking an open **Cell** to do nothing, so that I can't **Flag** something already revealed.
17. As a player, I want left-clicking a **Flagged** **Cell** to do nothing, so that a misclick can't **Open** a **Cell** I've protected.
18. As a player, I want right-clicking the **Board** not to open the browser's context menu, so that placing **Flags** works smoothly.
19. As a player, I want to left-click a numbered open **Cell** to **Chord** it once the number of **Flags** around it matches its **Adjacent mine count**, so that I can clear its neighbours in one action.
20. As a player, I want a **Chord** to do nothing when the number of **Flags** around the **Cell** doesn't match, so that I don't open **Cells** by accident.
21. As a player, I want a **Chord** with a wrongly placed **Flag** to open the **Mine** it misses and lose the **Game**, so that the rules match classic Minesweeper.
22. As a player, I want a mine counter showing **Mines** minus **Flags**, so that I know how many **Mines** I haven't **Flagged** yet.
23. As a player, I want the mine counter to go negative when I place too many **Flags**, so that I can tell I've over-flagged.
24. As a player, I want the timer to start on my first **Open**, so that time spent picking a **Difficulty** doesn't count.
25. As a player, I want the timer to count whole seconds and stop at 999, so that the display stays short.
26. As a player, I want the timer to stop when the **Game** ends, so that I can see how long I took.
27. As a player, I want to win when every safe **Cell** is open, so that the goal is clear.
28. As a player, I want all remaining **Mines** **Flagged** automatically when I win, so that the finished **Board** looks complete.
29. As a player, I want to lose when I **Open** a **Mine**, so that there is risk in each **Open**.
30. As a player who lost, I want to see every **Mine**, so that I can see where I went wrong.
31. As a player who lost, I want the **Mine** I opened highlighted, so that I can see which move ended the **Game**.
32. As a player who lost, I want my wrong **Flags** marked, so that I can learn from my mistakes.
33. As a player, I want the **Board** to ignore clicks after a win or loss, so that the final state stays as it was.
34. As a player, I want a clear win or loss indicator, so that I know the outcome at a glance.
35. As a player, I want a restart button that starts a new **Game** on the current **Difficulty**, so that I can play again quickly.
36. As a player, I want the restart button to reset the timer and the mine counter, so that each **Game** starts fresh.
37. As a player, I want a clean, readable look with obvious **Mine** and **Flag** symbols, so that I can play without squinting.
38. As a player, I want unopened, open and **Flagged** **Cells** to look clearly different, so that I can read the **Board** quickly.
39. As a player, I want each **Adjacent mine count** in its own colour, so that I can tell the numbers apart quickly.
40. As a player on Expert, I want the whole 30×16 **Board** to fit a normal desktop window, so that I don't have to scroll while playing.
41. As a developer, I want the rules in a pure module with no DOM code, so that I can unit-test them without a browser.
42. As a developer, I want the game module to take a random-number source as a parameter, so that tests can place **Mines** predictably.
43. As a developer, I want the app to be TypeScript that `pnpm run typecheck` checks, so that bugs are caught the same way as in the other frontends.
44. As a developer, I want the app to work with the existing frontends workflow (`pnpm run dev`, `pnpm run build`, the GitHub Pages deploy) with no extra setup, so that it ships like any other frontend.

## Implementation Decisions

- **Game engine module (new, pure, deep):** a framework-free TypeScript module that contains all the rules and has no DOM code. Its interface:
  - A **Difficulty** type with the three presets (Beginner 9×9/10, Intermediate 16×16/40, Expert 30×16/99).
  - A function that creates a new **Game** from a **Difficulty** and a random-number source. **Mines** are not placed until the first **Open**.
  - Action functions: open a **Cell**, toggle a **Flag**, chord a **Cell**. Each takes a **Game** and a **Cell** coordinate and returns the updated **Game** (immutable updates). An action that isn't allowed (on a **Flagged** **Cell**, on an open **Cell**, after the **Game** has ended, or a **Chord** with a mismatched **Flag** count) returns the **Game** unchanged.
  - Derived queries: the state of each **Cell** (unopened, flagged, open with an **Adjacent mine count**, plus what to show on a loss: the opened **Mine**, other **Mines**, wrong **Flags**), the **Game** status (not started, playing, won, lost), and the remaining-mine count (**Mines** minus **Flags**, can go negative).
- **First-click safety:** **Mines** are placed on the first **Open**, never on the opened **Cell** or its neighbours. Every **Difficulty** leaves enough free **Cells** for this.
- **Flood open:** opening a zero **Cell** spreads through its neighbours (iteratively, so large areas don't overflow the stack), stops at numbered **Cells**, and never opens **Flagged** **Cells**.
- **Win/loss:** a win happens the moment every non-**Mine** **Cell** is open, and the remaining **Mines** are then **Flagged** automatically. A loss happens when a **Mine** is opened, either directly or through a **Chord**.
- **Timer:** handled in the UI layer, not the engine. It starts on the transition from not started to playing, stops on a win or loss, and stops at 999 seconds.
- **UI module (new, `main.ts`):** plain DOM code with no framework. It renders the **Board** as a CSS grid of buttons, the **Difficulty** selector, the mine counter, the timer, the restart button and a win/loss indicator. It redraws from the engine state after each action and blocks the context menu on the **Board**. Mouse only: left-click opens or chords, right-click flags.
- **Visual style:** original, plain CSS with Unicode/emoji symbols for **Mines** and **Flags** and no image assets. It deliberately does not imitate the classic Windows Minesweeper look.
- **App layout:** follows `frontends/CLAUDE.md`:
  - `frontends/minesweeper/index.html` is the entry; it loads `./main.ts`, which imports the engine (e.g. `./game.ts`). Styles live in the HTML or a sibling CSS file.
  - All paths stay relative so the app works under `/sweepermine/`.
  - Vite discovers the app automatically, so `vite.config.ts`, the build and the deploy workflow need no changes, and the generated frontends index links to it.
- **No server changes:** the Express server (`src/`) is not touched.
- **TypeScript config:** no change; `tsconfig.json` already includes `DOM` and type-checks `frontends/**/*.ts`.
- **Test config:** `vitest.config.ts` currently only includes `src/**/*.test.ts`. It gets `frontends/**/*.test.ts` added so the engine tests, which sit next to the engine, run with `pnpm run test`.
- **No persistence and no backend:** all **Game** state lives in the browser tab, and a page reload starts a new **Game**.

## Testing Decisions

- Good tests check only external behaviour through the module's public interface: the actions and the derived queries. They don't check internal data structures. With a fixed random-number source or fixed **Mine** layouts, outcomes are predictable.
- **Game engine (vitest, thorough):**
  - The first **Open** never hits a **Mine**, and its neighbours are free of **Mines**, including at corners and edges.
  - Each **Difficulty** places the correct number of **Mines**.
  - **Adjacent mine counts** are correct, including at edges and corners.
  - Flood open spreads through zero **Cells**, stops at numbered **Cells** and skips **Flagged** **Cells**.
  - Toggling a **Flag**, and **Flag** actions on open **Cells** doing nothing.
  - Opening a **Flagged** **Cell** does nothing.
  - **Chord** with matching **Flags** opens neighbours. With mismatched **Flags** it does nothing. With a wrong **Flag** it loses.
  - Win detection and automatic **Flags** on the remaining **Mines**.
  - On a loss: the opened **Mine**, all other **Mines** and wrong **Flags** are reported.
  - All actions are ignored after a win or loss.
  - The remaining-mine count goes negative.
- **Not tested automatically:** DOM rendering, the timer and the built page. These are checked by hand in the browser for v1.

## Out of Scope

- Any backend: server-side game logic, preventing cheating, Express routes
- Saving best times, statistics or games to resume after a reload
- Custom **Board** sizes or **Mine** counts
- "?" question marks
- Undo
- Touch and mobile input (long-press, flag-mode toggle)
- Playing with the keyboard and accessibility work beyond semantic buttons
- Browser end-to-end tests
- Sound, animations, themes

## Further Notes

- The domain vocabulary (**Game**, **Difficulty**, **Board**, **Cell**, **Mine**, **Adjacent mine count**, **Open**, **Flag**, **Chord**) is defined in `frontends/minesweeper/GLOSSARY.md`, and code names should follow it. Use "open" rather than "reveal", and "mine" rather than "bomb".
- Keeping the engine pure keeps it easy to test and leaves room to reuse it elsewhere later without rewriting the rules.
