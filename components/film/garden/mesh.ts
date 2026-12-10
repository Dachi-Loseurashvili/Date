import { mix, randomFrom } from "../timeline";
import type { Plant } from "./path";

export type Material =
  "indigo" | "violet" | "lilac" | "leaf" | "sepal" | "pollen";
export type Mesh = {
  closed: Float32Array;
  open: Float32Array;
  closedNormals: Float32Array;
  openNormals: Float32Array;
  shade: Float32Array;
  indices: Uint16Array;
  material: Material;
  edge: number;
};

type Point = readonly [number, number, number, number];

function normals(vertices: Float32Array, rows: number, cols: number) {
  const result = new Float32Array(vertices.length);
  const rowSize = (cols + 1) * 3;
  for (let v = 0, i = 0; v <= rows; v++) {
    for (let u = 0; u <= cols; u++, i += 3) {
      const down = i - (v > 0 ? rowSize : 0),
        up = i + (v < rows ? rowSize : 0);
      const left = i - (u > 0 ? 3 : 0),
        right = i + (u < cols ? 3 : 0);
      const vx = vertices[up] - vertices[down];
      const vy = vertices[up + 1] - vertices[down + 1];
      const vz = vertices[up + 2] - vertices[down + 2];
      const ux = vertices[right] - vertices[left];
      const uy = vertices[right + 1] - vertices[left + 1];
      const uz = vertices[right + 2] - vertices[left + 2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const length = Math.hypot(nx, ny, nz) || 1;
      result[i] = nx / length;
      result[i + 1] = ny / length;
      result[i + 2] = nz / length;
    }
  }
  return result;
}

function patch(
  rows: number,
  columns: number,
  material: Material,
  edge: number,
  point: (v: number, u: number, open: number) => Point,
): Mesh {
  const count = (rows + 1) * (columns + 1);
  const closed = new Float32Array(count * 3);
  const open = new Float32Array(count * 3);
  const shade = new Float32Array(count);
  const indices: number[] = [];
  for (let v = 0, i = 0; v <= rows; v++) {
    for (let u = 0; u <= columns; u++, i++) {
      const a = point(v / rows, (u / columns) * 2 - 1, 0);
      const b = point(v / rows, (u / columns) * 2 - 1, 1);
      for (let n = 0; n < 3; n++) {
        closed[i * 3 + n] = a[n];
        open[i * 3 + n] = b[n];
      }
      shade[i] = b[3];
      if (v === rows || u === columns) continue;
      const next = i + columns + 1;
      indices.push(i, next, i + 1, i + 1, next, next + 1);
    }
  }
  return {
    closed,
    open,
    closedNormals: normals(closed, rows, columns),
    openNormals: normals(open, rows, columns),
    shade,
    indices: Uint16Array.from(indices),
    material,
    edge,
  };
}

const tiers = {
  lotus: [
    [8, 1.0, 0.4, 0.38, 0.035],
    [8, 0.81, 0.41, 0.57, 0.1],
    [7, 0.59, 0.43, 0.79, 0.17],
    [5, 0.37, 0.35, 0.89, 0.14],
  ],
  iris: [
    [3, 1.0, 0.44, 0.23, 0.48],
    [3, 0.76, 0.44, 1.38, -0.23],
    [3, 0.67, 0.32, 0.92, 0.1],
  ],
  anemone: [
    [8, 1.0, 0.31, 0.29, 0.035],
    [7, 0.79, 0.34, 0.46, 0.058],
    [6, 0.62, 0.33, 0.55, 0.09],
  ],
} as const;

const colors: readonly Material[] = ["indigo", "violet", "lilac"];
const PI = Math.PI,
  tau = PI * 2;

const cache = new Map<string, readonly Mesh[]>();

export function bloomMeshes(plant: Plant, close: boolean) {
  const key = `${plant.family}:${plant.tint}:${plant.seed}:${close}`;
  const existing = cache.get(key);
  if (existing) return existing;
  const result: Mesh[] = [];
  const rng = randomFrom(plant.seed);
  const detail = plant.landing !== undefined ? [3, 3] : [5, 4];
  const levels = tiers[plant.family];
  for (const [
    layer,
    [number, reach, breadth, cup, drape],
  ] of levels.entries()) {
    for (let i = 0; i < number; i++) {
      const angle = (tau * (i + layer * 0.49)) / number + (rng() - 0.5) * 0.23;
      const length = reach * mix(0.88, 1.12, rng());
      const lean = (rng() - 0.5) * 0.26;
      const phase = rng() * tau;
      const tint =
        layer > 1 && plant.family === "iris"
          ? 2
          : (plant.tint + (layer === 0 ? 0 : i % 3 === 0 ? 2 : 0)) % 3;
      const material = colors[tint];
      const co = Math.cos(angle),
        si = Math.sin(angle);
      result.push(
        patch(
          close ? 14 : detail[0],
          close ? 10 : detail[1],
          material,
          layer * 0.12,
          (t, around, open) => {
            const abs = Math.abs(around);
            const shape =
              Math.sin(PI * (t * 0.935 + 0.026)) **
              (plant.family === "iris" ? 0.58 : 0.61);
            const ruffle =
              (Math.sin(phase + around * 7.4) * 0.044 +
                Math.sin(phase * 0.48 + around * 14.0) * 0.027) *
              t ** 2.56;
            // Each surface wraps around the bud first, then opens at its root and flares at the tip.
            const reach = mix(0.27, 1, open);
            const scallop =
              (0.095 * abs ** 1.7 - 0.02 * Math.cos(around * 11)) * t ** 3.2;
            const radius =
              length *
              ((0.075 + t * 0.93 + ruffle - scallop) * reach +
                (1 - open) * shape * 0.078);
            const side =
              length *
              (breadth * around * shape * mix(0.59, 1, open) +
                lean * Math.sin(t * PI));
            const lift =
              length *
                (0.075 +
                  t ** 0.87 * mix(1.1, cup, open) -
                  t ** 3.16 * (drape * open + 0.14 * (1 - open)) +
                  abs ** 1.9 * shape * (0.13 + 0.18 * (1 - open)) +
                  ruffle * 0.83) +
              layer * 0.047;
            const vein =
              Math.cos(around * 27 + Math.sin(t * 6.3 + phase)) * t * 0.067;
            const rim = Math.max(abs ** 9, t ** 17);
            const shine =
              0.04 + 0.23 * t + vein - 0.205 * (1 - t) ** 3 + rim * 0.215;
            return [
              co * radius - si * side,
              lift,
              si * radius + co * side,
              shine,
            ];
          },
        ),
      );
    }
  }
  for (let calyx = 0; calyx < (close ? 5 : 3); calyx++) {
    const a = (calyx * tau) / (close ? 5 : 3) + 0.16;
    const co = Math.cos(a),
      si = Math.sin(a);
    result.push(
      patch(4, 2, "sepal", 0.08, (t, u, open) => {
        const w = u * 0.092 * Math.sin(t * PI);
        const r = 0.08 + t * mix(0.18, 0.36, open);
        return [
          co * r - si * w,
          -0.096 + t * t * 0.2,
          si * r + co * w,
          0.16 + t * 0.24,
        ];
      }),
    );
  }
  cache.set(key, result);
  return result;
}

export const leafMesh = patch(10, 6, "leaf", 0.06, (t, u) => {
  const r = Math.sin(PI * t) ** 0.84;
  const frill = 1 - Math.sin(t * 57) ** 6 * 0.085 * Math.abs(u) ** 5;
  const v = r * u * 0.223 * frill;
  const veins = Math.max(0, Math.cos(t * 44 - Math.abs(u) * 2.3)) ** 12;
  return [
    t,
    t * 0.22 + Math.sin(t * PI) * 0.22 - Math.abs(u) ** 1.4 * r * 0.21,
    v,
    0.015 +
      veins * 0.125 +
      (1 - Math.abs(u)) ** 18 * 0.32 +
      Math.abs(u) ** 11 * 0.11,
  ];
});
