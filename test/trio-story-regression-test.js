import assert from "node:assert";
import {it} from "vitest";
import {chord, ribbon} from "d3-chord";
import {assertInDelta} from "./asserts.js";

// The score-passing story from the trio-arc specification.
const matrix = [
  [4, 2, 0], // 甲: self 4, to 乙 2, to 丙 0
  [1, 3, 2], // 乙: to 甲 1, self 3, to 丙 2
  [0, 1, 5]  // 丙: to 甲 0, to 乙 1, self 5
];

const tau = Math.PI * 2;
const unit = tau / 18; // One score segment is 2π / 18 radians.
const at = segments => segments * unit;
const fixed4 = angle => Number(angle.toFixed(4));

it("trio story lays the three equal group arcs end to end", () => {
  const layout = chord()(matrix);

  assert.strictEqual(layout.length, 5);
  assertInDelta(layout.groups, [
    {index: 0, startAngle: 0, endAngle: at(6), value: 6},
    {index: 1, startAngle: at(6), endAngle: at(12), value: 6},
    {index: 2, startAngle: at(12), endAngle: at(18), value: 6}
  ], 1e-12);

  assert.deepStrictEqual(layout.groups.map(g => fixed4(g.startAngle)), [0, 2.0944, 4.1888]);
  assert.deepStrictEqual(layout.groups.map(g => fixed4(g.endAngle)), [2.0944, 4.1888, 6.2832]);
});

it("trio story produces the five ribbons with their independent endpoint widths", () => {
  const layout = chord()(matrix);

  assertInDelta(layout, [
    {
      source: {index: 0, startAngle: at(0), endAngle: at(4), value: 4},
      target: {index: 0, startAngle: at(0), endAngle: at(4), value: 4}
    },
    {
      source: {index: 0, startAngle: at(4), endAngle: at(6), value: 2},
      target: {index: 1, startAngle: at(6), endAngle: at(7), value: 1}
    },
    {
      source: {index: 1, startAngle: at(7), endAngle: at(10), value: 3},
      target: {index: 1, startAngle: at(7), endAngle: at(10), value: 3}
    },
    {
      source: {index: 1, startAngle: at(10), endAngle: at(12), value: 2},
      target: {index: 2, startAngle: at(12), endAngle: at(13), value: 1}
    },
    {
      source: {index: 2, startAngle: at(13), endAngle: at(18), value: 5},
      target: {index: 2, startAngle: at(13), endAngle: at(18), value: 5}
    }
  ], 1e-12);

  // The rounded coordinates quoted in the story must match the unrounded layout.
  const roundedCoordinates = [
    [layout[0].source.startAngle, 0],
    [layout[0].source.endAngle, 1.3963],
    [layout[1].source.startAngle, 1.3963],
    [layout[1].source.endAngle, 2.0944],
    [layout[1].target.startAngle, 2.0944],
    [layout[1].target.endAngle, 2.4435],
    [layout[2].source.startAngle, 2.4435],
    [layout[2].source.endAngle, 3.4907],
    [layout[3].source.startAngle, 3.4907],
    [layout[3].source.endAngle, 4.1888],
    [layout[3].target.startAngle, 4.1888],
    [layout[3].target.endAngle, 4.5379],
    [layout[4].source.startAngle, 4.5379],
    [layout[4].source.endAngle, 6.2832]
  ];
  for (const [actual, expected] of roundedCoordinates) {
    assert.strictEqual(fixed4(actual), expected);
  }
});

it("trio story reconciles thick and thin endpoint totals", () => {
  const layout = chord()(matrix);

  const thickHeads = layout.map(d => d.source.value);
  assert.deepStrictEqual(thickHeads, [4, 2, 3, 2, 5]);
  assert.strictEqual(thickHeads.reduce((sum, value) => sum + value, 0), 16);
  assert.strictEqual(layout[1].target.value + layout[3].target.value, 2);

  // The seven outer-arc pieces, in circular order, account for all 18 segments.
  const outerPieces = [
    layout[0].source.value,
    layout[1].source.value,
    layout[1].target.value,
    layout[2].source.value,
    layout[3].source.value,
    layout[3].target.value,
    layout[4].source.value
  ];
  assert.deepStrictEqual(outerPieces, [4, 2, 1, 3, 2, 1, 5]);
  assert.strictEqual(outerPieces.reduce((sum, value) => sum + value, 0), 18);
  assert.strictEqual(matrix.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0), 18);

  // No 甲↔丙 ribbon exists in either direction.
  const pairs = layout.map(d => [d.source.index, d.target.index].sort((a, b) => a - b).join("-"));
  assert.deepStrictEqual(pairs, ["0-0", "0-1", "1-1", "1-2", "2-2"]);
});

it("trio ribbons render as finite SVG paths with unequal endpoint arcs", () => {
  const layout = chord()(matrix);
  const drawRibbon = ribbon().radius(300);

  for (const chord of layout) {
    const path = drawRibbon(chord);
    assert.strictEqual(typeof path, "string");
    assert.match(path, /^M[-0-9.e]+,-?[0-9.e]+A/);
    assert.doesNotMatch(path, /NaN|Infinity/);
  }

  const asymmetricAB = drawRibbon(layout[1]);
  assert.match(asymmetricAB, /A300,300,0,0,1,259\.8076211353316,149\.99999999999994/);
  const asymmetricBC = drawRibbon(layout[3]);
  assert.match(asymmetricBC, /A300,300,0,0,1,-259\.80762113533154,150\.0000000000001/);
});
