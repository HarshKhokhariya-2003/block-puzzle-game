import type { Piece } from '../types/game.types';

const keys = new WeakMap<Piece, number>();
let next = 1;

/**
 * A stable number for one tray piece, by object identity (the engine keeps a piece's object for as
 * long as it sits in the tray). Used to hide exactly that piece in the tray: a different piece in
 * the same slot has a different key, so it can never be hidden by mistake and a used piece can never
 * reappear, whatever the timing of the redraw.
 */
export function pieceKey(piece: Piece | null | undefined): number {
  if (!piece) return -1;
  let k = keys.get(piece);
  if (k === undefined) {
    k = next++;
    keys.set(piece, k);
  }
  return k;
}

export function isHeldPiece(slot: number, key: number, activeSlot: number, heldKeys: readonly number[]): boolean {
  'worklet';
  return slot === activeSlot && key === heldKeys[slot];
}
