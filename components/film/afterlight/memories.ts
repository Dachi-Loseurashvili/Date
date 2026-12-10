import { clamp, cue, mix, randomFrom, visits, type Stage } from "../timeline";
import { memoryCenter } from "../garden/garden";
import type { Camera } from "../garden/path";
import { cross, image, pixel, surface } from "./pixels";

const shots = [
  {
    name: "flowers",
    description: "Ninutsi and Dachi with their bouquet",
    crop: [0.02, 0.025, 0.98, 0.88],
    colors: ["#c98dce", "#fac1c8"],
  },
  {
    name: "hands",
    description: "Their hands together in matching bracelets",
    crop: [0.02, 0.04, 0.98, 0.94],
    colors: ["#9da9ed", "#ebb88d"],
  },
  {
    name: "sofa",
    description: "A kiss on the cheek on the sofa",
    crop: [0.12, 0.16, 0.96, 0.89],
    colors: ["#98d2c5", "#efd5ac"],
  },
  {
    name: "cheek",
    description: "Ninutsi smiling as Dachi kisses her cheek",
    crop: [0.018, 0.044, 0.98, 0.91],
    colors: ["#bfb4f3", "#f2b6c5"],
  },
  {
    name: "kiss",
    description: "A kiss with the bouquet in their hands",
    crop: [0.058, 0.045, 0.952, 0.9],
    colors: ["#f0bd95", "#ffcfb7"],
  },
] as const;

const fonts = [
  [".", ":", "˙"],
  ["-", "'", "·"],
  ["+", "x", "="],
  ["o", "c", "s"],
  ["O", "u", "S"],
  ["D", "a", "Q"],
  ["8", "B", "@"],
];
const vignette = (x: number, y: number) =>
  (1 - cue(Math.abs(x), 0.63, 1.01)) * (1 - cue(Math.abs(y), 0.69, 1.01));

interface Tile {
  x: number;
  y: number;
  clip: number;
  dx: number;
  dy: number;
  alpha: number;
  char: string;
  ink: string;
}

export interface MemoryPlate {
  index: number;
  aspect: number;
  fine: HTMLCanvasElement;
  tiles: Tile[];
}
export type Memories = Array<MemoryPlate | undefined>;

function poster(src: HTMLImageElement, index: number): MemoryPlate {
  const [l, t, r, b] = shots[index].crop;
  const w = (r - l) * src.width,
    h = (b - t) * src.height;
  const aspect = w / h;
  const cols = aspect > 1 ? 136 : 112;
  const rows = Math.ceil(cols / aspect / 1.45);
  const sample = surface(cols, rows, true);
  sample.drawImage(src, l * src.width, t * src.height, w, h, 0, 0, cols, rows);
  const data = sample.getImageData(0, 0, cols, rows).data;
  const atlas = surface(cols * 7, rows * 10);
  atlas.font = '700 10px "Film Mono", monospace';
  atlas.textBaseline = "top";
  atlas.textAlign = "left";
  const rng = randomFrom(43825 + index * 540);
  const tiles: Tile[] = [];
  for (let row = 0, k = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++, k += 4) {
      const x = (col + 0.5) / cols,
        y = (row + 0.5) / rows;
      const red = data[k],
        green = data[k + 1],
        blue = data[k + 2];
      const lum = red * 0.36 + green * 0.48 + blue * 0.16;
      const v = vignette(x * 2 - 1, y * 2 - 1);
      if (lum < 18 || v <= 0.035) continue;
      const pick = rng();
      const ramp = Math.floor(Math.min(6, lum / 31 + pick * 1.45));
      const char = fonts[ramp][Math.floor((pick * 9) % 3)];
      const channel = (c: number, warmth: number) =>
        Math.max(
          0,
          Math.min(
            255,
            Math.round(((c + 12) / 267) ** 0.77 * 15) * 17 + warmth,
          ),
        );
      const ink = `rgb(${channel(red, 10)} ${channel(green, 0)} ${channel(blue, 6)})`;
      const alpha = Math.min(1, (0.47 + lum / 143) * v);
      atlas.fillStyle = ink;
      atlas.globalAlpha = alpha * (0.12 + (0.1 * lum) / 255);
      atlas.fillRect(col * 7, row * 10, 7, 10);
      atlas.globalAlpha = alpha;
      atlas.fillText(char, col * 7, row * 10);
      if (col % 2 === 0 && row % 2 === 0) {
        const drift = rng() * Math.PI * 2;
        tiles.push({
          x,
          y,
          clip: 0.18 + pick * 0.8,
          dx: Math.cos(drift),
          dy: Math.sin(drift),
          alpha,
          char,
          ink,
        });
      }
    }
  }
  return { index, aspect, fine: atlas.canvas, tiles };
}

export function loadMemories(onReady: (photo: MemoryPlate) => void) {
  for (const [index, shot] of shots.entries()) {
    void image(`/assets/universe/${shot.name}.webp`)
      .then(
        (source) => onReady(poster(source, index)),
        () => undefined,
      )
      .catch((error) =>
        console.error("Could not prepare a memory image", error),
      );
  }
}

export function memoryStops() {
  return shots.map((shot, index) => ({
    photo: index,
    from: visits[index].approach,
    time: (visits[index].near + visits[index].release) / 2,
    description: `${shot.description}, drawn in colored characters`,
  }));
}

const random = randomFrom(64577);
const spores = Array.from({ length: 138 }, (_, i) => ({
  angle: random() * Math.PI * 2,
  r: random() ** 0.6,
  h: random() - 0.5,
  light: 0.25 + random() * 0.75,
  bright: i % 17 === 0,
}));

type Occluded = (x: number, y: number, z: number) => boolean;

function veil(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha: number,
) {
  ctx.fillStyle = "#090613";
  for (let i = 0; i < 6; i++) {
    const r = 1.17 - i * 0.108;
    ctx.globalAlpha = alpha * (0.15 + i * 0.031);
    ctx.beginPath();
    ctx.ellipse(x, y, w * r * 0.57, h * r * 0.68, 0, 0, 2 * Math.PI);
    ctx.fill();
  }
}

function constellation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  spread: number,
  t: number,
  index: number,
  fade: number,
) {
  const phi = 2.399963;
  const nodes = Array.from({ length: 9 }, (_, i) => {
    const angle = (i / 9) * Math.PI * 2 + index * phi + t * 0.14;
    const r = radius * (0.42 + 0.34 * Math.sin(i * phi + index) ** 2);
    return {
      x: x + Math.cos(angle) * r * spread,
      y: y + Math.sin(angle) * r * spread * 0.84,
    };
  });
  const [cold, warm] = shots[index].colors;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i],
      b = nodes[(i + 1 + (i % 4 === 0 ? 2 : 0)) % nodes.length];
    ctx.fillStyle = cold;
    ctx.globalAlpha = fade * 0.52;
    for (let j = 0; j <= 16; j++) {
      const p = j / 16;
      pixel(ctx, mix(a.x, b.x, p), mix(a.y, b.y, p), 1);
    }
    ctx.fillStyle = i % 3 === 0 ? warm : "#e8dcff";
    ctx.globalAlpha = fade * (0.7 + 0.3 * Math.cos(t * 2 + i));
    cross(ctx, a.x, a.y, i % 3 === 0 ? 4 : 2);
  }
}

export function memoryView(
  stage: Stage,
  camera: Camera,
  time: number,
  photos: Memories,
) {
  const index = visits.findIndex((v) => time >= v.approach && time < v.depart);
  if (index < 0) return null;
  const visit = visits[index];
  const inFlight = cue(time, visit.near - 1.53, visit.near - 0.055);
  const retreat = cue(time, visit.release, visit.depart - 0.071);
  const visible = cue(time, visit.near - 1.6, visit.near - 1.1) * (1 - retreat);
  if (visible < 0.005) return null;

  const origin = memoryCenter(camera, time, index);
  if (origin.depth <= 0.19) return null;
  const photo = photos[index];
  const { width, height, unit } = stage;
  const aspect = photo?.aspect ?? 1;
  const spread = inFlight * (1 - retreat);
  const full =
    cue(time, visit.near - 0.58, visit.near + 0.065) *
    (1 - cue(time, visit.release, visit.release + 0.61));
  const scale = mix(0.85, 1.04, clamp(origin.scale / (camera.zoom / 1.34)));
  const frame =
    Math.min(
      width - 20,
      (height - 30) * aspect,
      unit * (aspect > 1 ? 1.28 : 1.045),
    ) * scale;
  const w = frame,
    h = frame / aspect;
  const cx = mix(
    origin.x,
    Math.max(w / 2 + 6, Math.min(width - w / 2 - 6, origin.x)),
    spread * 0.89,
  );
  const cy = mix(
    origin.y,
    Math.max(h / 2 + 7, Math.min(height - h / 2 - 7, origin.y - unit * 0.018)),
    spread * 0.89,
  );
  return {
    index,
    visit,
    time,
    inFlight,
    retreat,
    visible,
    origin,
    photo,
    spread,
    full,
    cx,
    cy,
    w,
    h,
  };
}

export function drawMemories(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  view: NonNullable<ReturnType<typeof memoryView>>,
  low: boolean,
  occluded?: Occluded,
) {
  const {
    index,
    visit,
    time,
    inFlight,
    retreat,
    visible,
    origin,
    photo,
    spread,
    full,
    cx,
    cy,
    w,
    h,
  } = view;
  const { unit } = stage;
  const left = cx - w / 2,
    top = cy - h / 2;
  const [cold, warm] = shots[index].colors;

  if (photo && full > 0.005) {
    veil(ctx, cx, cy, w, h, full * 0.63);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = full;
    ctx.drawImage(
      photo.fine,
      Math.round(left),
      Math.round(top),
      Math.round(w),
      Math.round(h),
    );
    ctx.imageSmoothingEnabled = true;
  }

  const fragment = (1 - full) * visible;
  if (photo && fragment > 0.025) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.round(Math.max(5, Math.min(10, w / 71)))}px "Film Mono", monospace`;
    const spin = (index % 2 ? -1 : 1) * (0.8 + index * 0.21);
    const stride = low ? 2 : 1;
    for (let i = 0; i < photo.tiles.length; i += stride) {
      const p = photo.tiles[i];
      const move =
        cue(inFlight, p.clip * 0.48, 0.81 + p.clip * 0.19) *
        (1 - cue(retreat, (1 - p.clip) * 0.41, 0.85 + p.clip * 0.15));
      if (move < 0.015) continue;
      const arc = Math.sin(Math.PI * move);
      const a = spin * arc * mix(1, -0.59, cue(retreat, 0, 0.35));
      const dx = left + p.x * w - origin.x,
        dy = top + p.y * h - origin.y;
      const c = Math.cos(a),
        s = Math.sin(a);
      const px = origin.x + (dx * c - dy * s + p.dx * unit * arc * 0.13) * move;
      const py = origin.y + (dx * s + dy * c + p.dy * unit * arc * 0.2) * move;
      if (move < 0.77 && occluded?.(px, py, origin.depth - move * 0.3))
        continue;
      ctx.globalAlpha = fragment * (0.38 + move * 0.62) * p.alpha;
      ctx.fillStyle = move > 0.7 ? p.ink : p.clip > 0.78 ? warm : cold;
      ctx.fillText(p.char, Math.round(px), Math.round(py));
    }
  } else if (!photo) {
    constellation(
      ctx,
      origin.x,
      origin.y,
      w * 0.66,
      spread,
      time,
      index,
      visible,
    );
  }

  for (let i = 0; i < spores.length; i += low ? 2 : 1) {
    const p = spores[i];
    const a = p.angle + (time - visit.approach) * (0.26 + p.r * 0.52);
    const movement = cue(spread, p.r * 0.38, 1);
    const radius =
      origin.scale * (0.047 + p.r * 0.64) + w * p.r * movement * 0.56;
    const px = origin.x + Math.cos(a) * radius;
    const py =
      origin.y + Math.sin(a) * radius * 0.68 - (p.h + 0.5) * radius * 0.3;
    if (occluded?.(px, py, origin.depth + p.h * 0.62)) continue;
    if (
      full > 0.28 &&
      px > left + w * 0.1 &&
      px < left + w * 0.9 &&
      py > top + h * 0.12 &&
      py < top + h * 0.88
    )
      continue;
    ctx.globalAlpha = visible * p.light * (p.bright ? 0.84 : 0.48);
    ctx.fillStyle = p.bright ? "#ecd1ff" : cold;
    if (p.bright) cross(ctx, px, py, stage.width > 700 ? 3 : 2);
    else pixel(ctx, px, py, p.r > 0.81 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
}
