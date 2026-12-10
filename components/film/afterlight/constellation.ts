import { clamp, message, randomFrom, type Stage } from "../timeline";

type Stroke = readonly number[];
type Letter = readonly [width: number, ...strokes: Stroke[]];

// Single paths for the visible strokes, with open counters and descenders.
// Values are coordinates in an em. The baseline is at 0.82.
const alphabet = {
  I: [
    0.35,
    [0.04, 0.11, 0.31, 0.11],
    [0.175, 0.11, 0.175, 0.82],
    [0.04, 0.82, 0.31, 0.82],
  ],
  a: [
    0.51,
    [
      0.399, 0.45, 0.31, 0.35, 0.18, 0.36, 0.079, 0.45, 0.055, 0.62, 0.11, 0.76,
      0.21, 0.82, 0.34, 0.75, 0.401, 0.65,
    ],
    [0.408, 0.36, 0.398, 0.65, 0.415, 0.82, 0.48, 0.79],
  ],
  c: [
    0.46,
    [
      0.4, 0.42, 0.31, 0.351, 0.18, 0.36, 0.083, 0.45, 0.055, 0.582, 0.1, 0.722,
      0.21, 0.801, 0.32, 0.809, 0.414, 0.746,
    ],
  ],
  d: [
    0.52,
    [
      0.417, 0.46, 0.318, 0.354, 0.188, 0.366, 0.085, 0.459, 0.065, 0.609,
      0.113, 0.746, 0.217, 0.815, 0.339, 0.765, 0.42, 0.633,
    ],
    [0.429, 0.08, 0.418, 0.47, 0.42, 0.82, 0.485, 0.8],
  ],
  e: [
    0.47,
    [
      0.07, 0.58, 0.404, 0.548, 0.388, 0.435, 0.301, 0.361, 0.178, 0.373, 0.084,
      0.473, 0.063, 0.62, 0.119, 0.749, 0.231, 0.813, 0.348, 0.798, 0.429,
      0.728,
    ],
  ],
  g: [
    0.53,
    [
      0.412, 0.462, 0.313, 0.352, 0.169, 0.36, 0.075, 0.467, 0.071, 0.61, 0.13,
      0.742, 0.243, 0.786, 0.357, 0.72, 0.421, 0.61,
    ],
    [
      0.425, 0.36, 0.419, 0.83, 0.384, 0.963, 0.28, 1.041, 0.15, 1.038, 0.066,
      0.981,
    ],
  ],
  h: [
    0.53,
    [0.069, 0.093, 0.066, 0.478, 0.066, 0.82],
    [
      0.068, 0.52, 0.156, 0.413, 0.279, 0.355, 0.378, 0.389, 0.423, 0.515, 0.43,
      0.817,
    ],
  ],
  i: [
    0.24,
    [0.107, 0.381, 0.104, 0.691, 0.127, 0.813, 0.195, 0.788],
    [0.109, 0.193],
  ],
  l: [
    0.26,
    [0.105, 0.095, 0.1, 0.637, 0.12, 0.783, 0.178, 0.825, 0.215, 0.788],
  ],
  m: [
    0.76,
    [0.065, 0.37, 0.065, 0.82],
    [
      0.067, 0.516, 0.161, 0.397, 0.258, 0.359, 0.344, 0.405, 0.371, 0.544,
      0.371, 0.818,
    ],
    [
      0.371, 0.512, 0.463, 0.402, 0.573, 0.362, 0.658, 0.411, 0.692, 0.555,
      0.694, 0.82,
    ],
  ],
  n: [
    0.53,
    [0.066, 0.371, 0.066, 0.82],
    [
      0.067, 0.511, 0.161, 0.398, 0.275, 0.35, 0.371, 0.395, 0.419, 0.521,
      0.424, 0.82,
    ],
  ],
  o: [
    0.5,
    [
      0.246, 0.35, 0.12, 0.394, 0.057, 0.517, 0.062, 0.664, 0.144, 0.783, 0.259,
      0.818, 0.373, 0.759, 0.437, 0.63, 0.432, 0.486, 0.354, 0.379, 0.246, 0.35,
    ],
  ],
  r: [
    0.4,
    [0.067, 0.371, 0.067, 0.82],
    [0.069, 0.524, 0.143, 0.416, 0.228, 0.373, 0.311, 0.359, 0.358, 0.401],
  ],
  t: [
    0.37,
    [
      0.156, 0.207, 0.15, 0.419, 0.149, 0.665, 0.178, 0.781, 0.235, 0.812,
      0.321, 0.775,
    ],
    [0.035, 0.391, 0.306, 0.377],
  ],
  u: [
    0.53,
    [
      0.077, 0.366, 0.077, 0.648, 0.113, 0.764, 0.21, 0.816, 0.333, 0.752,
      0.419, 0.657,
    ],
    [0.422, 0.365, 0.418, 0.62, 0.44, 0.819, 0.49, 0.783],
  ],
  v: [
    0.51,
    [0.042, 0.369, 0.121, 0.548, 0.25, 0.815, 0.378, 0.568, 0.465, 0.366],
  ],
  y: [
    0.52,
    [0.044, 0.369, 0.147, 0.579, 0.256, 0.804],
    [
      0.459, 0.364, 0.345, 0.626, 0.226, 0.891, 0.171, 0.989, 0.09, 1.02, 0.047,
      0.986,
    ],
  ],
  " ": [0.31],
} satisfies Record<string, Letter>;

type Character<T extends string> = T extends `${infer Head}${infer Tail}`
  ? Head | Character<Tail>
  : never;
const letterPaths: Record<Character<typeof message>, Letter> = alphabet;

function lines(narrow: boolean) {
  const words = message.split(" ");
  const breaks = narrow ? [4, 7] : [5];
  return [0, ...breaks].map((start, i) =>
    words.slice(start, breaks[i]).join(" "),
  );
}

interface Pin {
  x: number;
  y: number;
  order: number;
  light: number;
  accent: boolean;
  ink: number;
}

interface Link {
  from: number;
  to: number;
  light: number;
}

export function letterConstellation(stage: Stage) {
  const { width, x, y, unit } = stage;
  const narrow = width < 570;
  const text = lines(narrow);
  const tracking = 0.115;
  const extents = text.map(
    (line) =>
      [...line].reduce(
        (sum, letter) =>
          sum + letterPaths[letter as keyof typeof letterPaths][0] + tracking,
        0,
      ) - tracking,
  );
  const size = Math.min(
    unit * (narrow ? 0.182 : 0.167),
    Math.min(width * 0.88, unit * (narrow ? 1.06 : 1.62)) /
      Math.max(...extents),
  );
  const leading = 1.31;
  const top = y - ((1 + (text.length - 1) * leading) * size) / 2;
  // Keep the points visibly separate on both mobile and desktop.
  const gap = Math.min(7.3, Math.max(2.5, size * 0.107));
  const rng = randomFrom(375773);
  const points: Pin[] = [];
  const links: Link[] = [];

  for (const [row, line] of text.entries()) {
    let offset = x - (extents[row] * size) / 2;
    for (const letter of line) {
      const [advance, ...strokes] =
        letterPaths[letter as keyof typeof letterPaths];
      const localStart = points.length;
      const tilt = (rng() - 0.5) * 0.052;
      const baseline =
        (rng() - 0.5) * size * 0.048 + top + row * leading * size;
      function pin(u: number, v: number, accent: boolean) {
        const px = offset + (u + tilt * (v - 0.5)) * size;
        const py = baseline + v * size;
        for (let i = points.length - 1; i >= localStart; i--) {
          const placed = points[i];
          if (Math.hypot(px - placed.x, py - placed.y) < gap * 0.61) return i;
        }
        const order =
          0.5 * clamp(px / width) +
          (0.33 * row) / (text.length - 1) +
          rng() * 0.17;
        points.push({
          x: px + (rng() - 0.5) * gap * 0.25,
          y: py + (rng() - 0.5) * gap * 0.26,
          order,
          light: rng(),
          accent: accent || rng() > 0.87,
          ink: rng() > 0.4 ? 4 : rng() > 0.44 ? 3 : 1,
        });
        return points.length - 1;
      }

      for (const stroke of strokes) {
        let previous = pin(
          stroke[0],
          stroke[1],
          stroke.length === 2 || rng() > 0.72,
        );
        const connect = (to: number) => {
          if (previous !== to) {
            const light = rng();
            if (light > 0.24) links.push({ from: previous, to, light });
          }
          previous = to;
        };
        let remainder = gap * (0.86 + rng() * 0.24);
        for (let i = 2; i < stroke.length; i += 2) {
          const u = stroke[i - 2],
            v = stroke[i - 1];
          const du = stroke[i] - u,
            dv = stroke[i + 1] - v;
          const length = Math.hypot(du, dv) * size;
          while (remainder < length) {
            const t = remainder / length;
            connect(pin(u + du * t, v + dv * t, false));
            remainder += gap * (0.78 + rng() * 0.44);
          }
          remainder -= length;
        }
        connect(
          pin(
            stroke[stroke.length - 2],
            stroke[stroke.length - 1],
            rng() > 0.76,
          ),
        );
      }
      offset += (advance + tracking) * size;
    }
  }
  return { points, links, size };
}
