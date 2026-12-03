import {mkdirSync, writeFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import chord from "../src/chord.js";
import ribbon from "../src/ribbon.js";

const here = dirname(resolve(process.argv[1]));
const root = resolve(here, "..");
const outputFile = resolve(root, "examples/trio-arc.svg");

const matrix = [
  [4, 2, 0],
  [1, 3, 2],
  [0, 1, 5]
];

const layout = chord()(matrix);
const tau = Math.PI * 2;
const unit = tau / 18;
const segmentAngle = segments => segments * unit;
const fixed4 = angle => angle.toFixed(4);

const width = 960;
const height = 1040;
const centerX = 480;
const centerY = 470;
const ribbonRadius = 280;
const ringRadius = ribbonRadius + 14;
const ringWidth = 26;
const labelRadius = 348;

const groupColors = ["#d9480f", "#1971c2", "#f59f00"];
const ribbonColors = [
  groupColors[0], // 甲 → 甲
  groupColors[0], // 甲 → 乙 (thick head is 甲's 2 segments)
  groupColors[1], // 乙 → 乙
  groupColors[1], // 乙 → 丙 (thick head is 乙's 2 segments)
  groupColors[2]  // 丙 → 丙
];

const outerSegments = [
  {
    text: "甲自留 4 段",
    start: layout[0].source.startAngle,
    end: layout[0].source.endAngle,
    color: "#d9480f"
  },
  {
    text: "甲给乙 2 段",
    start: layout[1].source.startAngle,
    end: layout[1].source.endAngle,
    color: "#f76707"
  },
  {
    text: "乙接甲 1 段",
    start: layout[1].target.startAngle,
    end: layout[1].target.endAngle,
    color: "#74c0fc"
  },
  {
    text: "乙自留 3 段",
    start: layout[2].source.startAngle,
    end: layout[2].source.endAngle,
    color: "#1971c2"
  },
  {
    text: "乙给丙 2 段",
    start: layout[3].source.startAngle,
    end: layout[3].source.endAngle,
    color: "#1c7ed6"
  },
  {
    text: "丙接乙 1 段",
    start: layout[3].target.startAngle,
    end: layout[3].target.endAngle,
    color: "#ffe066"
  },
  {
    text: "丙自留 5 段",
    start: layout[4].source.startAngle,
    end: layout[4].source.endAngle,
    color: "#f59f00"
  }
];

const legendRows = [
  {color: ribbonColors[0], text: "① 甲 → 甲　两头各 4 段　[0.0000, 1.3963]"},
  {color: ribbonColors[1], text: "② 甲 → 乙　甲头 2 段 [1.3963, 2.0944]；乙头 1 段 [2.0944, 2.4435]"},
  {color: ribbonColors[2], text: "③ 乙 → 乙　两头各 3 段　[2.4435, 3.4907]"},
  {color: ribbonColors[3], text: "④ 乙 → 丙　乙头 2 段 [3.4907, 4.1888]；丙头 1 段 [4.1888, 4.5379]"},
  {color: ribbonColors[4], text: "⑤ 丙 → 丙　两头各 5 段　[4.5379, 6.2832]"}
];

const number = value => Number(value.toFixed(2));

function localPoint(angle, radius) {
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

function arcPath(startAngle, endAngle, radius) {
  const [x0, y0] = localPoint(startAngle, radius);
  const [x1, y1] = localPoint(endAngle, radius);
  const largeArc = endAngle - startAngle > Math.PI + 1e-12 ? 1 : 0;
  return `M ${number(x0)} ${number(y0)} A ${radius} ${radius} 0 ${largeArc} 1 ${number(x1)} ${number(y1)}`;
}

function escapeXml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

const drawRibbon = ribbon().radius(ribbonRadius);
const ribbonPaths = layout.map((chord, index) => {
  const path = escapeXml(drawRibbon(chord));
  const opacity = index === 1 || index === 3 ? 0.58 : 0.76;
  return `    <path d="${path}" fill="${ribbonColors[index]}" fill-opacity="${opacity}" stroke="#212529" stroke-opacity="0.22" stroke-width="1.2"/>`;
}).join("\n");

const ringSegments = outerSegments.map(segment => {
  const d = arcPath(segment.start, segment.end, ringRadius);
  return `    <path d="${d}" fill="none" stroke="${segment.color}" stroke-width="${ringWidth}" stroke-linecap="butt"/>`;
}).join("\n");

const labels = outerSegments.map(segment => {
  const middle = (segment.start + segment.end) / 2;
  const [x, y] = localPoint(middle, labelRadius);
  const anchor = x > 24 ? "start" : x < -24 ? "end" : "middle";
  return `    <text x="${number(x)}" y="${number(y)}" text-anchor="${anchor}" dominant-baseline="middle"
      font-size="18" font-weight="600" fill="#212529" stroke="#ffffff" stroke-width="5"
      stroke-linejoin="round" paint-order="stroke">${escapeXml(segment.text)}</text>`;
}).join("\n");

const groupBoundaries = [segmentAngle(6), segmentAngle(12)]
  .map(angle => {
    const [x0, y0] = localPoint(angle, ringRadius + ringWidth / 2 + 2);
    const [x1, y1] = localPoint(angle, ringRadius + ringWidth / 2 + 15);
    return `    <line x1="${number(x0)}" y1="${number(y0)}" x2="${number(x1)}" y2="${number(y1)}" stroke="#343a40" stroke-width="2.5" stroke-linecap="round"/>`;
  })
  .join("\n");

const legend = legendRows.map((row, index) => {
  const y = 900 + index * 25;
  return `  <g>
    <rect x="82" y="${y - 15}" width="18" height="18" rx="4" fill="${row.color}"/>
    <text x="112" y="${y}" font-size="15" fill="#212529">${escapeXml(row.text)}</text>
  </g>`;
}).join("\n");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"
     role="img" aria-labelledby="title description">
  <title id="title">三组乐手递谱的五条带子</title>
  <desc id="description">矩阵为甲行 4、2、0，乙行 1、3、2，丙行 0、1、5。每段对应 2π/18 弧度，五条带子按甲甲、甲乙、乙乙、乙丙、丙丙的次序排列。</desc>
  <rect width="${width}" height="${height}" fill="#ffffff"/>

  <text x="${centerX}" y="42" text-anchor="middle" font-size="28" font-weight="700" fill="#111827">三组乐手围圈递谱</text>
  <text x="${centerX}" y="72" text-anchor="middle" font-size="15" fill="#6b7280">
    甲 [4, 2, 0]  |  乙 [1, 3, 2]  |  丙 [0, 1, 5]  |  1 段 = ${fixed4(unit)} 弧度，整圆 18 段
  </text>

  <g transform="translate(${centerX} ${centerY})" font-family="system-ui, -apple-system, 'Segoe UI', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif">
    <circle r="${ringRadius}" fill="none" stroke="#e9ecef" stroke-width="${ringWidth + 4}"/>
${ribbonPaths}
${ringSegments}
${groupBoundaries}
${labels}
  </g>

  <text x="${centerX}" y="872" text-anchor="middle" font-size="18" font-weight="700" fill="#111827">五条带子按圆上次序</text>
${legend}
  <text x="${centerX}" y="1030" text-anchor="middle" font-size="12.5" fill="#6b7280">
    角度均由未舍入数值计算；题中四位小数逐项相加时，0.3491 + 0.3491 = 0.6982 与实际 0.6981 的差异来自舍入。
  </text>
</svg>
`;

mkdirSync(dirname(outputFile), {recursive: true});
writeFileSync(outputFile, svg, "utf8");
console.log(`Wrote ${outputFile}`);
