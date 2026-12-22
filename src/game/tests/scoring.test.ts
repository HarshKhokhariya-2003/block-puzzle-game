import { DEFAULT_SCORING, comboMultiplier, lineClearBonus, scoreMove } from '../engine';

describe('scoring', () => {
  it('line bonuses: 10 / 30 / 60 and scalable beyond', () => {
    expect(lineClearBonus(0)).toBe(0);
    expect(lineClearBonus(1)).toBe(10);
    expect(lineClearBonus(2)).toBe(30);
    expect(lineClearBonus(3)).toBe(60);
    expect(lineClearBonus(4)).toBe(100);
    expect(lineClearBonus(5)).toBe(140);
    expect(lineClearBonus(6)).toBeGreaterThan(lineClearBonus(5));
  });

  it('combo multiplier follows the consecutive-clear count and is capped', () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(2)).toBe(2);
    expect(comboMultiplier(3)).toBe(3);
    expect(comboMultiplier(4)).toBe(4);
    expect(comboMultiplier(99)).toBe(DEFAULT_SCORING.maxMultiplier);
  });

  it('no clear: cell points only, combo stays 0', () => {
    const r = scoreMove(5, 0, 0);
    expect(r.points).toEqual({ cellPoints: 5, lineBonus: 0, multiplier: 1, total: 5 });
    expect(r.combo).toMatchObject({ before: 0, after: 0, increased: false, reset: false });
  });

  it('first clear is x1', () => {
    const r = scoreMove(4, 1, 0);
    expect(r.combo).toMatchObject({ after: 1, multiplier: 1, increased: true });
    expect(r.points.total).toBe(4 + 10);
  });

  it('the combo grows by the lines cleared, and the multiplier follows it on the line bonus', () => {
    expect(scoreMove(4, 1, 1).points.total).toBe(4 + 10 * 2);
    expect(scoreMove(4, 2, 2).combo.after).toBe(4);
    expect(scoreMove(4, 2, 2).points.total).toBe(4 + 30 * 4);
    expect(scoreMove(1, 1, 3).points.total).toBe(1 + 10 * 4);
    expect(scoreMove(1, 1, 3).combo.after).toBe(4);
  });

  it('a non-clearing placement resets the combo', () => {
    const r = scoreMove(3, 0, 3);
    expect(r.combo).toMatchObject({ before: 3, after: 0, reset: true, increased: false });
    expect(r.points.total).toBe(3);
  });

  it('is configurable', () => {
    const cfg = { cellPoints: 2, lineBonus: [0, 5], extraLineBonus: 1, maxMultiplier: 2 };
    expect(scoreMove(3, 1, 0, cfg).points.total).toBe(6 + 5);
    expect(scoreMove(3, 3, 5, cfg).points).toMatchObject({ multiplier: 2, lineBonus: 7, total: 6 + 14 });
  });
});
