# Minesweeper

A single-player puzzle where the player opens every safe **Cell** on a **Board** without opening a **Mine**.

## Language

**Game**:
One round of play, from the first **Open** until it is won or lost.
_Avoid_: Round, session, match

**Difficulty**:
A preset combining **Board** dimensions and **Mine** count: Beginner (9×9, 10), Intermediate (16×16, 40) or Expert (30×16, 99).
_Avoid_: Level, mode

**Board**:
The rectangular arrangement of **Cells** that a **Game** is played on.
_Avoid_: Grid, field, minefield

**Cell**:
One position on the **Board**. It may hold a **Mine** and can be open, flagged or unopened.
_Avoid_: Tile, square

**Mine**:
A hazard hidden in a **Cell**. Opening it loses the **Game**.
_Avoid_: Bomb

**Adjacent mine count**:
The number of **Mines** in the up to eight **Cells** around a **Cell**, shown once that **Cell** is open.
_Avoid_: Number, hint

## Actions

**Open**:
The player action that reveals a **Cell**. Opening a **Cell** whose **Adjacent mine count** is zero also opens its unflagged neighbours. A flagged **Cell** cannot be opened. "Open" is also the state of a revealed **Cell**.
_Avoid_: Reveal, uncover, click

**Flag**:
The player's marker on an unopened **Cell** that they believe holds a **Mine**. Toggling it again removes it.
_Avoid_: Mark

**Chord**:
The action on an open **Cell** that opens all its unflagged neighbours. It is only allowed when the number of **Flags** around the **Cell** equals its **Adjacent mine count**.
_Avoid_: Double-click, area open
