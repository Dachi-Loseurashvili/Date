import { cue, cut, mix, randomFrom, visits, type Stage } from "../timeline";

export type Vec3 = readonly [number, number, number];
type Family = "lotus" | "iris" | "anemone";

export interface Plant {
  x: number;
  z: number;
  height: number;
  radius: number;
  family: Family;
  tint: number;
  pitch: number;
  yaw: number;
  lean: number;
  delay: number;
  seed: number;
  landing?: number;
}

export const heroes: readonly Plant[] = [
  {
    x: -0.4,
    z: 0.12,
    height: 1.39,
    radius: 0.565,
    family: "lotus",
    tint: 2,
    pitch: -0.82,
    yaw: -0.24,
    lean: 0.12,
    delay: 0.08,
    seed: 317,
  },
  {
    x: -1.92,
    z: 1.24,
    height: 1.13,
    radius: 0.445,
    family: "anemone",
    tint: 1,
    pitch: -0.83,
    yaw: -0.29,
    lean: -0.16,
    delay: 1.06,
    seed: 836,
  },
  {
    x: -0.28,
    z: 2.27,
    height: 1.67,
    radius: 0.6,
    family: "lotus",
    tint: 0,
    pitch: -0.92,
    yaw: 0.24,
    lean: 0.17,
    delay: 1.23,
    seed: 455,
  },
  {
    x: 1.43,
    z: 1.82,
    height: 1.73,
    radius: 0.485,
    family: "iris",
    tint: 0,
    pitch: -0.81,
    yaw: -0.1,
    lean: -0.13,
    delay: 1.44,
    seed: 1200,
  },
  {
    x: 2.43,
    z: 0.29,
    height: 1.29,
    radius: 0.49,
    family: "anemone",
    tint: 2,
    pitch: -0.91,
    yaw: 0.18,
    lean: 0.15,
    delay: 1.83,
    seed: 744,
  },
];

const random = randomFrom(280193);
const families: readonly Family[] = ["lotus", "iris", "anemone"];
const rows: readonly [number, number, number][] = [
  [-0.57, 7, 0.66],
  [0.85, 11, 0.7],
  [2.48, 14, 0.86],
  [4.03, 15, 0.82],
];

export const bed: Plant[] = rows
  .flatMap(([z, count, base], row) =>
    Array.from({ length: count }, (_, i) => {
      const r = random(),
        type = families[Math.floor(random() * families.length)];
      return {
        x: (i - (count - 1) / 2) * 0.78 + (r - 0.5) * 0.45,
        z: z + (random() - 0.5) * 0.79,
        height: base + random() * (0.67 + row * 0.075),
        radius: 0.207 + random() * 0.132 + (row === 0 ? 0.047 : 0),
        family: type,
        tint: Math.floor(random() * 3),
        pitch: -0.66 - random() * 0.64,
        yaw: (random() - 0.5) * 1.3,
        lean: (random() - 0.5) * 0.47,
        delay: 1.44 + random() * 3.2 + row * 0.23,
        seed: 213 + (row * 41 + i) * 71,
      };
    }),
  )
  .filter((p) => heroes.every((h) => Math.hypot(p.x - h.x, p.z - h.z) > 0.46));

const scatter = randomFrom(381971);

// Small understory flowers fill gaps between the taller plants. Their
// staggered landings are shared by the falling seeds and the growth clock.
export const understory: Plant[] = Array.from({ length: 72 }, (_, i) => {
  const bands = 6;
  const count = 12;
  const row = Math.floor(i / count);
  const col = i % count;
  const x =
    (col - (count - 1) / 2) * 0.65 +
    (row % 2 ? 0.21 : -0.12) +
    (scatter() - 0.5) * 0.34;
  const z = -1.05 + row * 0.93 + (scatter() - 0.5) * 0.56;
  const radius = mix(0.115, 0.245, scatter());
  const height = 0.23 + scatter() * 0.36 + (row / bands) * 0.32;
  return {
    x,
    z,
    height,
    radius,
    family: families[scatter() < 0.52 ? 2 : scatter() < 0.43 ? 0 : 1],
    tint: Math.floor(scatter() * 3),
    pitch: -0.65 - scatter() * 0.74,
    yaw: (scatter() - 0.5) * 1.7,
    lean: (scatter() - 0.5) * 0.33,
    delay: 0,
    seed: 6149 + i * 87,
    landing:
      cut.garden + 0.42 + Math.abs(x) * 0.11 + row * 0.22 + scatter() * 0.52,
  };
}).filter(
  (p): p is Plant & { landing: number } =>
    heroes.every((h) => Math.hypot(p.x - h.x, p.z - h.z) > 0.42) &&
    bed.every((h) => Math.hypot(p.x - h.x, p.z - h.z) > 0.28),
);

export const gardenPlants: readonly Plant[] = [
  ...heroes,
  ...bed,
  ...understory,
];

export function seedLanding(plant: Plant) {
  return plant.landing ?? cut.garden - 0.3 + plant.delay;
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Vec3, b: Vec3): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const norm = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};

interface Key {
  t: number;
  eye: Vec3;
  aim: Vec3;
  still?: boolean;
}

export function rootRise(time: number, plant: Plant) {
  const landed = seedLanding(plant);
  return cue(
    time,
    landed,
    landed + (plant.landing === undefined ? 4.21 : 2.55),
  );
}

export function pulseAt(time: number, i: number) {
  const v = visits[i];
  return (
    cue(time, v.near - 1.28, v.near + 0.45) *
    (1 - cue(time, v.release - 0.3, v.depart - 0.14))
  );
}

export function bloomPosition(plant: Plant, time: number): Vec3 {
  const rise = rootRise(time, plant);
  const sway =
    Math.sin(time * 0.94 + plant.seed * 0.102) * (0.022 + plant.radius * 0.05);
  return [
    plant.x + (plant.lean + sway) * rise,
    plant.height * rise,
    plant.z + Math.cos(time * 0.79 + plant.seed) * rise * 0.034,
  ];
}

const keys: Key[] = [
  {
    t: cut.garden - 2,
    eye: [-0.32, 2.48, -4.92],
    aim: [-0.48, 1.3, 0.32],
    still: true,
  },
  { t: cut.garden + 1.3, eye: [-0.51, 1.65, -5.16], aim: [-0.28, 0.99, 0.41] },
  { t: cut.garden + 4.6, eye: [-1.04, 1.48, -4.44], aim: [-0.15, 0.84, 1.27] },
  { t: 24.5, eye: [-0.31, 1.39, -3.87], aim: [0.13, 0.94, 1.45] },
];

for (const [i, v] of visits.entries()) {
  const p = heroes[i];
  const side = i % 2 === 0 ? 1 : -1;
  const x = p.x + p.lean;
  const y = p.height + p.radius * 0.28;
  keys.push(
    {
      t: v.approach,
      eye: [x + side * 0.72, y + 0.13, p.z - 3.32],
      aim: [x, y - 0.39, p.z + 0.15],
    },
    {
      t: v.near - 0.64,
      eye: [x + side * 0.34, y + 0.16, p.z - 1.61],
      aim: [x, y, p.z],
    },
    {
      t: v.near + 0.33,
      eye: [x + side * 0.13, y + 0.14, p.z - 1.32],
      aim: [x, y, p.z],
    },
    {
      t: v.release - 0.34,
      eye: [x - side * 0.06, y + 0.17, p.z - 1.39],
      aim: [x, y, p.z],
    },
    {
      t: v.depart - 0.58,
      eye: [x - side * 0.61, y + 0.38, p.z - 2.57],
      aim: [x - side * 0.13, y - 0.25, p.z + 0.17],
    },
  );
}

keys.push(
  { t: 54.0, eye: [1.76, 3.76, -2.22], aim: [1.16, 0.2, 0.58] },
  { t: 55.9, eye: [1.27, 8.8, -1.94], aim: [0.51, 0.07, 0.94] },
  { t: 58.9, eye: [0.76, 32, -2.74], aim: [0.08, 0.0, 1.11], still: true },
);

function along(
  a: Vec3,
  b: Vec3,
  before: Vec3,
  after: Vec3,
  f: number,
  left: number,
  right: number,
) {
  const f2 = f * f,
    f3 = f2 * f;
  return a.map(
    (v, i) =>
      mix(v, b[i], 3 * f2 - 2 * f3) +
      (b[i] - before[i]) * left * (f3 - 2 * f2 + f) +
      (after[i] - v) * right * (f3 - f2),
  ) as [number, number, number];
}

function path(t: number) {
  const index = keys.findIndex((k) => t < k.t);
  if (index === -1) return keys[keys.length - 1];
  if (index === 0) return keys[0];
  const a = keys[index - 1],
    b = keys[index];
  const before = keys[Math.max(0, index - 2)],
    after = keys[Math.min(keys.length - 1, index + 1)];
  const span = b.t - a.t;
  const f = (t - a.t) / span;
  const left = a.still ? 0 : span / (b.t - before.t);
  const right = b.still ? 0 : span / (after.t - a.t);
  return {
    eye: along(a.eye, b.eye, before.eye, after.eye, f, left, right),
    aim: along(a.aim, b.aim, before.aim, after.aim, f, left, right),
  };
}

export interface Camera {
  eye: Vec3;
  right: Vec3;
  up: Vec3;
  front: Vec3;
  zoom: number;
  x: number;
  y: number;
}

export function cameraAt(stage: Stage, time: number): Camera {
  const { eye, aim } = path(time);
  const front = norm(minus(aim, eye));
  const right = norm([front[2], 0, -front[0]]);
  const up: Vec3 = [
    front[1] * right[2],
    front[2] * right[0] - front[0] * right[2],
    -front[1] * right[0],
  ];
  const film = Math.min(stage.width * 1.19, stage.height * 1.05);
  return {
    eye,
    right,
    up,
    front,
    zoom: film,
    x: stage.width / 2,
    y: stage.height * 0.49,
  };
}

export function project(camera: Camera, point: Vec3) {
  const p = minus(point, camera.eye);
  const depth = dot(p, camera.front);
  const scale = camera.zoom / Math.max(0.19, depth);
  return {
    x: camera.x + scale * dot(p, camera.right),
    y: camera.y - scale * dot(p, camera.up),
    depth,
    scale,
  };
}
