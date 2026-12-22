# BlockPuzzleGame

BlockPuzzleGame is a mobile block puzzle for Android and iOS. Drag colorful shapes from the tray onto a grid, fill complete rows or columns to clear them, and keep space open for the next set of pieces. Clear lines on consecutive moves to build a combo and chase a higher score.

## Game modes

| Mode | How it plays |
| --- | --- |
| Classic | Play on an 8×8 grid at your own pace and try to beat your best score. |
| Daily | Play a puzzle whose piece sequence is fixed for the same local calendar date. |
| Timed | Score as many points as you can in two minutes. |
| Custom | Choose an 8×8, 9×9, or 10×10 grid and Easy, Medium, or Hard piece generation. |

## How to play

1. Drag a piece from the tray and watch the placement preview as you move it over the board.
2. Release it over open cells to place it. A completed row or column clears and makes room for more pieces.
3. Clear lines on successive placements to build your combo. Leave room for larger shapes as the board fills up.

## Common questions

### Does BlockPuzzleGame have a tutorial?

Yes. The first new Classic game offers a skippable, one-move tutorial. You drag a piece into a highlighted gap and see the row clear. The practice move does not count toward your scores or statistics.

### Can I reduce motion or turn off sound?

Yes. Settings include reduced motion, low effects mode, sound effects, background music, and haptics. These options are also available from the pause menu.

### Can I resume a Classic game later?

Yes. If a Classic game is saved, **Continue** on the home screen reopens it. Starting a new Classic game from Home asks for confirmation before replacing the saved run.

## Build from source

This project uses React Native CLI and TypeScript. Set up the Android or iOS tooling using the [React Native environment guide](https://reactnative.dev/docs/set-up-your-environment), then install the JavaScript dependencies and start Metro.

```sh
npm ci
npm start
```

In another terminal, run the Android app with `npm run android`. On macOS, install the iOS dependencies with `bundle install` followed by `bundle exec pod install --project-directory=ios`, then run `npm run ios`.

Run the development checks with:

```sh
npm run lint
npm test -- --runInBand
npx tsc --noEmit
```
