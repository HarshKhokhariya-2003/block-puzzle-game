import { createTutorialGame, placeTutorialBlock, tutorialTarget } from '../tutorial';

describe('first-game tutorial', () => {
  it('teaches a real line clear with one piece and leaves the practice input immutable', () => {
    const practice = createTutorialGame();
    const { slot, row, col } = tutorialTarget;
    const result = placeTutorialBlock(practice, slot, row, col);
    expect(result).toMatchObject({ ok: true, linesCleared: 1, clearedRows: [row] });
    expect(practice.board[row]?.[col]).toBeNull();
    expect(practice.tray.filter(Boolean)).toHaveLength(1);
    if (result.ok) {
      expect(result.state.board[row]?.every(cell => cell === null)).toBe(true);
      expect(result.state.moveCount).toBe(1);
    }
  });

  it('rejects other squares without taking the practice piece', () => {
    const practice = createTutorialGame();
    expect(placeTutorialBlock(practice, tutorialTarget.slot, 0, 0))
      .toEqual({ ok: false, state: practice, reason: 'collision' });
  });
});
