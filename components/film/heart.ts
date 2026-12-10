import { cross, pixel, surface } from "./afterlight/pixels";
import { between, cue, cut, mix, randomFrom, type Stage } from "./timeline";
import { cameraAt, gardenPlants, project, seedLanding } from "./garden/path";

const vocabulary = [
  "love",
  "adore",
  "cherish",
  "beloved",
  "devotion",
  "forever",
  "darling",
  "tenderness",
  "affection",
  "dearest",
  "always",
  "together",
  "sweetheart",
  "amour",
  "warmth",
  "devoted",
  "romance",
  "darling",
  "love",
  "home",
  "embrace",
  "treasure",
  "beloved",
  "always",
  "yours",
  "forever",
];
const lamps = [
  "#f7ddff",
  "#e3bafe",
  "#cf9bf4",
  "#b17be2",
  "#9d73cc",
  "#ceacf9",
];

interface Word {
  spriteX: number;
  spriteY: number;
  spriteWidth: number;
  width: number;
  x: number;
  y: number;
  z: number;
  size: number;
  depth: number;
  shine: number;
  phase: number;
}

const font = (size: number) =>
  `500 ${size.toFixed(2)}px "Film Mono", monospace`;

function inHeart(x: number, y: number) {
  return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
}

export interface HeartView {
  x: number;
  y: number;
  magnification: number;
  alpha: number;
}

export function createHeart(stage: Stage) {
  const rad = Math.min(stage.unit * 0.379, (stage.width - 35) * 0.408);
  const tall = Math.min(stage.height * 0.353, stage.unit * 0.355);
  const small = stage.width < 550;
  const size = Math.max(8, Math.min(17, Math.round(stage.unit * 0.0244)));
  const random = randomFrom(1661);
  const words: Word[] = [];
  // A single atlas keeps each word crisp without re-shaping a new scaled font
  // for every word on every frame. All words remain individually positioned.
  const spriteSize = 28;
  const spriteHeight = spriteSize + 4;
  const spriteWidth = 236;
  const spriteColumns = 4;
  const spriteCount = vocabulary.length * lamps.length;
  const atlas = surface(
    spriteWidth * spriteColumns,
    Math.ceil(spriteCount / spriteColumns) * spriteHeight,
  );
  atlas.font = font(spriteSize);
  atlas.textAlign = "left";
  atlas.textBaseline = "middle";
  const widths = vocabulary.map((value) => atlas.measureText(value).width);
  for (let i = 0; i < spriteCount; i++) {
    atlas.fillStyle = lamps[i % lamps.length];
    atlas.fillText(
      vocabulary[Math.floor(i / lamps.length)],
      (i % spriteColumns) * spriteWidth + 2,
      Math.floor(i / spriteColumns) * spriteHeight + spriteHeight * 0.5,
    );
  }

  function row(y: number, rowsize: number, depth: number) {
    const limits: [number, number][] = [];
    let start: number | undefined;
    const bound = rad * 1.19;
    const step = 0.58;
    for (let x = -bound; x < bound + step; x += step) {
      const a = (y + rowsize * 0.47) / tall,
        b = (y - rowsize * 0.46) / tall;
      const okay = inHeart(x / rad, a) && inHeart(x / rad, b);
      if (okay && start === undefined) start = x;
      if (!okay && start !== undefined) {
        limits.push([start, x - step]);
        start = undefined;
      }
    }
    const tokens = widths.map(
      (width, id) => [id, (width * rowsize) / spriteSize] as const,
    );
    const short = tokens[0][1];
    const gap = rowsize * (0.56 + random() * 0.13);
    for (const [left, right] of limits) {
      let remain = right - left + gap;
      const chosen: (typeof tokens)[number][] = [];
      while (remain >= short + gap) {
        const fit = tokens.filter((token) => token[1] + gap <= remain);
        if (!fit.length) break;
        const word = fit[Math.floor(random() * fit.length)];
        chosen.push(word);
        remain -= word[1] + gap;
      }
      let offset = left + remain / 2;
      for (const [id, w] of chosen) {
        const x = offset + w / 2;
        const v = 0.049 * stage.unit - y;
        offset += w + gap;
        const bend =
          Math.sqrt(Math.max(0, 1 - (x / (rad * 1.2)) ** 2)) * stage.unit;
        const z =
          depth === 0 ? bend * 0.2 - y * 0.17 : -bend * 0.135 - y * 0.15;
        const shine = random();
        const phase = random() * 2 * Math.PI;
        const tint =
          depth === 1
            ? 3 + Math.floor(random() * 2)
            : Math.floor(random() * lamps.length);
        const slot = id * lamps.length + tint;
        words.push({
          x,
          y: v,
          z,
          size: rowsize,
          spriteX: (slot % spriteColumns) * spriteWidth,
          spriteY: Math.floor(slot / spriteColumns) * spriteHeight,
          spriteWidth: Math.ceil(widths[id]) + 4,
          width: w,
          depth,
          shine,
          phase,
        });
      }
    }
  }

  let line = 0;
  for (let y = tall * 1.18; y > -tall * 1.01;) {
    const hero = line === 5 || line === 8 || line === 12;
    const px = hero
      ? Math.round(size * 1.28)
      : size + (line % 3 === 1 ? -1 : 0);
    if (line % (small ? 3 : 2) === 0) row(y + size * 0.33, size * 0.8, 1);
    row(y, px, 0);
    y -= px * 1.11;
    line++;
  }

  const sortedWords = words
    .filter((word) => word.depth === 0)
    .sort((a, b) => a.x - b.x);
  const roots = [...gardenPlants].sort((a, b) => a.x - b.x);
  const departures = new Map<Word, number>();
  const seeds = roots.map((root, i) => {
    const word =
      sortedWords[
        Math.round((i * (sortedWords.length - 1)) / (roots.length - 1))
      ];
    const landing = seedLanding(root);
    const launch = Math.min(
      landing - 0.81,
      cut.heartRelease + 0.27 + word.shine * 0.88,
    );
    departures.set(word, Math.min(departures.get(word) ?? launch, launch));
    return { root, word, landing, launch, tint: lamps[i % lamps.length] };
  });
  const lastSeed = Math.max(...seeds.map((seed) => seed.landing)) + 1.02;
  const lastWord = cut.heartRelease + 1.58;

  function pose(t: number, scale: number) {
    const age = t - cut.portal;
    const yaw =
      Math.sin(age * 0.76) * 0.23 * cue(t, cut.heart - 0.62, cut.heart + 2.6);
    return {
      sine: Math.sin(yaw),
      cosine: Math.cos(yaw),
      age,
      scale:
        scale *
        (1 + 0.027 * Math.sin(age * 2.18) + 0.013 * Math.sin(age * 3.35)),
      sway: 1 - cue(t, cut.heartRelease, cut.garden),
    };
  }

  function wordPosition(word: Word, form: ReturnType<typeof pose>) {
    const { cosine, sine, age, scale, sway } = form;
    const z = word.z * cosine - word.x * sine;
    const distance = (stage.unit * 1.45) / (stage.unit * 1.45 - z);
    const motion = distance * scale;
    return {
      x:
        (word.x * cosine +
          word.z * sine +
          Math.sin(word.phase + age * 1.7) * 1.5) *
        motion,
      y: (word.y + Math.cos(word.phase + age * 0.91) * 2.65 * sway) * motion,
      z,
      motion,
    };
  }

  function draw(ctx: CanvasRenderingContext2D, t: number, view: HeartView) {
    const drawnScale = view.magnification;
    const form = pose(t, drawnScale);
    const reveal = cue(t, cut.portal + 0.38, cut.portal + 1.94);
    if (view.alpha <= 0.002 || reveal <= 0 || t > lastWord) return;
    ctx.imageSmoothingEnabled = true;
    // Back band first. The words stay upright while their planes turn.
    for (const depth of [1, 0]) {
      if (depth && drawnScale < 0.3) continue;
      for (const word of words) {
        if (word.depth !== depth) continue;
        const local = cue(reveal, word.shine * 0.29, 0.6 + word.shine * 0.37);
        const begin =
          departures.get(word) ?? cut.heartRelease + 0.15 + word.shine * 0.88;
        const leaving = cue(t, begin, begin + 0.45);
        if (!local || leaving >= 1) continue;
        const { x, y, z, motion } = wordPosition(word, form);
        const pointX = view.x + x + x * leaving * 0.13;
        const pointY = view.y + y + leaving * stage.unit * 0.026;
        const alpha =
          view.alpha *
          local *
          (1 - leaving) ** 1.13 *
          (depth
            ? 0.17 + (z / stage.unit + 0.14) * 0.25
            : 0.8 + word.shine * 0.2);
        ctx.globalAlpha = alpha;
        const textSize = word.size * motion * (1 - leaving * 0.91);
        if (textSize < 3.1) {
          // At portal scale the same words are subpixel. Retain their position as light.
          const width = Math.min(
            4,
            Math.max(
              1,
              Math.round(word.width * motion * (1 - leaving * 0.91) * 0.53),
            ),
          );
          ctx.fillStyle = lamps[word.depth > 0 ? 3 : 1];
          pixel(ctx, pointX - width / 2, pointY, width, 1);
        } else {
          const scale = textSize / spriteSize;
          const w = word.spriteWidth * scale,
            h = spriteHeight * scale;
          ctx.drawImage(
            atlas.canvas,
            word.spriteX,
            word.spriteY,
            word.spriteWidth,
            spriteHeight,
            Math.round(pointX - w / 2),
            Math.round(pointY - h / 2),
            w,
            h,
          );
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function scatter(ctx: CanvasRenderingContext2D, t: number, low: boolean) {
    if (t < cut.heartRelease || t > lastSeed) return;
    const camera = cameraAt(stage, t);
    const form = pose(t, 1);
    const { width, height, unit } = stage;
    for (const [index, seed] of seeds.entries()) {
      const { word, root, landing, launch, tint } = seed;
      if (
        t <= launch ||
        t >= landing + 1.02 ||
        (low && index % 4 === 2 && root.landing !== undefined)
      )
        continue;
      const bed = project(camera, [root.x, 0.012, root.z]);
      if (bed.depth < 0.25) continue;
      const current = wordPosition(word, form);
      const startX = stage.x + current.x;
      const startY = stage.y + current.y;
      const progress = between(t, launch, landing);
      const span = Math.sin(progress * Math.PI);
      if (progress < 1) {
        const horizontal = (p: number) =>
          mix(startX, bed.x, p ** 0.81) +
          Math.sin(p * Math.PI) *
            (root.x * unit * 0.049 +
              Math.sin(word.phase + p * 5) * unit * 0.052);
        const vertical = (p: number) =>
          mix(startY, bed.y, p ** 1.38) -
          Math.sin(p * Math.PI) * unit * (0.024 + word.shine * 0.055);
        const sx = horizontal(progress),
          sy = vertical(progress);
        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20)
          continue;
        const charge = cue(t, launch, launch + 0.24);
        ctx.fillStyle = tint;
        const tail = low ? 8 : 12;
        for (let j = tail; j >= 1; j--) {
          const previous = Math.max(0, progress - j * 0.016);
          ctx.globalAlpha =
            charge * (1 - j / (tail + 1)) ** 1.3 * (0.53 + word.shine * 0.41);
          pixel(
            ctx,
            horizontal(previous),
            vertical(previous),
            j < 4 && unit > 400 ? 2 : 1,
          );
        }
        const size = unit > 500 || word.shine > 0.6 ? 3 : 2;
        ctx.globalAlpha = charge * (0.65 + word.shine * 0.34);
        pixel(ctx, sx, sy, size, size + 1);
        ctx.fillStyle = "#f2deff";
        pixel(ctx, sx + 1, sy, 1);
        if (index % 7 === 0 && span > 0.42)
          cross(ctx, sx + 1, sy + 1, Math.max(2, Math.round(unit * 0.005)));
      } else {
        const age = t - landing;
        const radius =
          Math.min(bed.scale * 0.19, unit * 0.059) *
          (0.2 + 0.8 * cue(age, 0, 0.86));
        const fade = 1 - cue(age, 0.09, 1.02);
        ctx.fillStyle = tint;
        ctx.globalAlpha = fade * 0.43;
        const ring = low ? 9 : 16;
        for (let j = 0; j < ring; j++) {
          const a = (j / ring) * Math.PI * 2 + word.phase;
          const p = project(camera, [
            root.x + (Math.cos(a) * radius) / bed.scale,
            0.012,
            root.z + (Math.sin(a) * radius) / bed.scale,
          ]);
          pixel(ctx, p.x, p.y, 1);
        }
        ctx.globalAlpha = fade * 0.95;
        cross(ctx, bed.x, bed.y, Math.round(2 + radius * 0.19));
        pixel(ctx, bed.x, bed.y, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  return { draw, scatter };
}
