# trio-arc-lab

Three musicians pass five score ribbons around a circle. The score matrix is:

```js
const matrix = [
  [4, 2, 0], // 甲: self 4, to 乙 2, to 丙 0
  [1, 3, 2], // 乙: to 甲 1, self 3, to 丙 2
  [0, 1, 5]  // 丙: to 甲 0, to 乙 1, self 5
];
```

The default `chord(matrix)` layout divides the circle into 18 equal segments
(`2π / 18` radians each) and produces the five ribbons in the story order:
甲→甲, 甲→乙, 乙→乙, 乙→丙, 丙→丙.

## Scripts

- `npm test` — run the Vitest suite, including the exact trio-arc angle and endpoint checks.
- `npm run render:trio` — generate `examples/trio-arc.svg` from the layout and `ribbon()` paths.
- `npm run lint` — run ESLint.
- `npm run build` — build the distributable bundles with Rollup.
