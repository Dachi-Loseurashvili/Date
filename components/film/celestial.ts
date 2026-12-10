import { clamp, cue, cut, mix, randomFrom, type Stage } from "./timeline";
import { cross, pixel, surface, turbulence } from "./afterlight/pixels";
import { letterConstellation } from "./afterlight/constellation";
import { stellarPalettes } from "./afterlight/stellar";

const tau = Math.PI * 2;
const [violet, jade] = stellarPalettes;
const dustInks = [...violet.plasma.slice(1, 4), ...jade.plasma.slice(1, 4)];
const letterInks = [
  violet.plasma[2],
  jade.plasma[3],
  violet.plasma[3],
  jade.plasma[4],
  violet.plasma[4],
];
const random = randomFrom(110229);

const rays = Array.from({ length: 2250 }, (_, i) => {
  const a = random() * tau;
  const speed = random() ** 1.9;
  return {
    x: Math.cos(a),
    y: Math.sin(a),
    speed: 0.043 + speed * 1.26,
    delay: random() * 0.25,
    grain: random(),
    ink: i % dustInks.length,
  };
});

const ribbons = Array.from({ length: 1980 }, (_, i) => ({
  arm: ((i % 6) * tau) / 6,
  distance: 0.12 + random() ** 0.9 * 0.83,
  spread: (random() - 0.5) * 0.48,
  layer: random(),
  light: random(),
  ink: i % dustInks.length,
}));

const fronts = Array.from({ length: 960 }, (_, i) => ({
  phase: ((i % 191) * tau) / 191 + random() * 0.045,
  spread: random(),
  band: i % 5,
  ink: i % dustInks.length,
}));

function expansion(age: number, speed: number) {
  return 1 - Math.exp(-Math.max(0, age) * speed);
}

function shockCloud() {
  const count = 237;
  const cloud = surface(count, count);
  const data = cloud.createImageData(count, count);
  const rand = randomFrom(85177);
  for (let iy = 0, i = 0; iy < count; iy++) {
    for (let ix = 0; ix < count; ix++, i += 4) {
      const x = (ix + 0.5 - count / 2) / (count / 2);
      const y = (iy + 0.5 - count / 2) / (count / 2);
      const r = Math.hypot(x, y);
      if (r >= 1) continue;
      const a = Math.atan2(y, x);
      const weather = turbulence(38 + 9.6 * x, 22 + 9.6 * y);
      const detail = turbulence(48 + x * 21 + weather * 3.1, y * 27 + 59);
      const spoke =
        (0.5 + 0.5 * Math.sin(a * 6 - r * 6 + weather * 3.8)) ** 2.1;
      const curl =
        (0.5 + 0.5 * Math.cos(a * 3 + r * 9.2 + detail * 3.2)) ** 2.2;
      const edge = 0.34 + spoke * 0.36 + curl * 0.13;
      const folds = Math.exp(-((r - edge + (detail - 0.5) * 0.195) ** 2) * 38);
      const web = clamp((detail + weather * 0.24 - 0.24) * 1.32);
      const light =
        (folds * (0.315 + spoke * 0.375 + curl * 0.165) * web +
          Math.exp(-r * 14) * 0.58) *
        (1 - cue(r, 0.78, 0.995));
      const tint = cue(Math.cos(a + 0.56) * 0.6 + weather * 0.54, 0.08, 0.74);
      // Keep the two sides distinct. A smooth blend across the whole wave would wash both hues out.
      const hue = tint < 0.5 ? violet : jade;
      const shine = light * (0.61 + Math.abs(tint - 0.5) * 0.59);
      for (let ch = 0; ch < 3; ch++) {
        data.data[i + ch] = mix(hue.halo[ch], hue.surface[3][ch], shine);
      }
      data.data[i + 3] = 255 * light * (0.82 + rand() * 0.29);
    }
  }
  cloud.putImageData(data, 0, 0);
  return cloud.canvas;
}

function impactGlow() {
  const size = 114;
  const glow = surface(size, size);
  const data = glow.createImageData(size, size);
  const random = randomFrom(628471);
  for (let iy = 0, i = 0; iy < size; iy++) {
    for (let ix = 0; ix < size; ix++, i += 4) {
      const x = (ix + 0.5 - size / 2) / (size / 2);
      const y = (iy + 0.5 - size / 2) / (size / 2);
      const r = Math.hypot(x, y * 1.05);
      if (r >= 1) continue;
      const a = Math.atan2(y, x);
      const grain = random();
      const gas = turbulence(x * 13 + 29, y * 13 + 73);
      const filaments = (0.5 + 0.5 * Math.sin(a * 16 + 5 * gas - r * 9)) ** 3;
      const body = Math.exp(-4.3 * r * r * (1.5 + filaments * 0.77));
      const light = clamp(
        body * 0.81 + (filaments * 0.42 + 0.19) * Math.exp(-4.1 * r),
      );
      const hue = Math.cos(a + gas * 0.76) < 0 ? violet : jade;
      for (let ch = 0; ch < 3; ch++) {
        data.data[i + ch] = mix(hue.halo[ch], hue.surface[3][ch], light);
      }
      data.data[i + 3] =
        255 *
        light *
        (0.69 + 0.21 * gas + grain * 0.13) *
        (1 - cue(r, 0.73, 1));
    }
  }
  glow.putImageData(data, 0, 0);
  return glow.canvas;
}

function drawExplosion(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  age: number,
  clouds: HTMLCanvasElement,
  glow: HTMLCanvasElement,
  low: boolean,
) {
  if (age < 0 || age >= 5.9) return;
  const { width, height, x, y, unit } = stage;
  const reach = expansion(age, 1.23);
  const wave = expansion(age, 1.48);
  const fade = cue(age, 0, 0.3) * (1 - cue(age, 1.32, 5.9));
  if (fade > 0.004) {
    // Two colored, differently tilted clouds roll out with the debris.
    const cloudW = Math.min(width * 1.8, unit * 3.65) * (0.13 + reach);
    const cloudH = Math.min(height * 1.66, unit * 2.75) * (0.12 + reach);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(-0.22 + age * 0.045);
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = fade * (0.88 - 0.18 * reach);
    ctx.drawImage(clouds, -cloudW / 2, -cloudH / 2, cloudW, cloudH);
    ctx.rotate(0.545);
    ctx.globalAlpha = fade * 0.48;
    ctx.drawImage(
      clouds,
      -cloudW * 0.59,
      -cloudH * 0.3,
      cloudW * 1.18,
      cloudH * 0.6,
    );
    ctx.restore();
  }

  const ringLight = 1 - cue(age, 1, 3.42);
  const stride = low ? 2 : 1;
  if (ringLight > 0.005) {
    const radius = Math.hypot(width * 0.48, height * 0.52);
    for (let i = 0; i < fronts.length; i += stride) {
      const p = fronts[i];
      const t = age - p.band * 0.1;
      if (t <= 0) continue;
      const a = p.phase + p.band * 0.162 + t * 0.11;
      const r =
        radius *
        (expansion(t, 1.65) * (0.64 + p.band * 0.097) + p.spread * 0.032);
      const sx = Math.cos(a) * r,
        sy = Math.sin(a) * r * (0.48 + p.band * 0.095);
      const drift = p.band % 2 === 0 ? 0.482 : -0.24;
      ctx.fillStyle = dustInks[p.ink];
      ctx.globalAlpha =
        ringLight *
        cue(t, 0, 0.19) *
        (0.28 + p.spread * 0.56) *
        (0.62 + 0.38 * Math.sin(a * 3 + p.band) ** 2);
      pixel(
        ctx,
        x + sx * 0.88 - sy * drift,
        y + sy * 0.88 + sx * drift,
        i % 13 === 0 ? 2 : 1,
      );
    }
  }

  if (fade > 0.005) {
    for (let i = 0; i < ribbons.length; i += stride) {
      const p = ribbons[i];
      const angle =
        p.arm +
        p.spread +
        p.distance * (2.11 + p.layer * 0.61) +
        age * (0.2 + p.layer * 0.076);
      const r =
        Math.min(width * 0.9, unit * 1.68) * p.distance * (0.08 + reach);
      const u = Math.cos(angle) * r;
      const v = Math.sin(angle) * r * (0.32 + p.layer * 0.44);
      ctx.fillStyle = dustInks[p.ink];
      ctx.globalAlpha =
        fade *
        p.light *
        (0.57 + 0.43 * Math.sin(p.spread * 81 + age * 2.4) ** 2);
      const px = x + u * 0.89 + v * 0.44;
      const py = y + v * 0.89 - u * 0.44;
      if (i % 109 === 0) cross(ctx, px, py, 2);
      else pixel(ctx, px, py, p.light > 0.84 ? 2 : 1, 1);
    }
  }

  const rayLevel = (1 - cue(age, 1.2, 3.25)) * cue(age, 0, 0.16);
  if (rayLevel > 0.005) {
    for (let i = 0; i < rays.length; i += stride) {
      const p = rays[i];
      const t = age - p.delay;
      if (t < 0) continue;
      const d = expansion(t, 1.25) * p.speed;
      const sx = x + p.x * width * d;
      const sy = y + p.y * height * d;
      if (sx < -36 || sy < -36 || sx > width + 36 || sy > height + 36) continue;
      const long = Math.ceil(
        (1 - cue(t, 0.31, 1.1)) * (1 + p.grain ** 2 * (low ? 7 : 13)),
      );
      const span = 1.8 + p.speed * 2.2;
      ctx.fillStyle = dustInks[p.ink];
      for (let j = 0; j < long; j++) {
        ctx.globalAlpha =
          rayLevel * cue(t, 0, 0.13) * (0.43 + p.grain * 0.57) * (1 - j / long);
        pixel(
          ctx,
          sx - j * p.x * span,
          sy - j * p.y * span,
          p.grain > 0.82 ? 2 : 1,
          1,
        );
      }
      if (i % 141 === 0) cross(ctx, sx, sy, 2 + Math.round(p.grain * 2));
    }
  }

  const core = cue(age, 0.022, 0.23) * (1 - cue(age, 0.45, 1.57));
  if (core > 0.002) {
    const size = unit * (0.24 + 0.19 * wave);
    const beam = Math.max(1, Math.round(unit * (0.48 + wave * 0.52) * core));
    const grid = unit < 460 ? 2 : 3;
    ctx.save();
    ctx.globalAlpha = core * 0.94;
    ctx.globalCompositeOperation = "screen";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      glow,
      Math.round(x - size * 0.65),
      Math.round(y - size * 0.56),
      size * 1.3,
      size * 1.12,
    );
    ctx.restore();
    for (let d = -beam; d <= beam; d += grid) {
      const grain = Math.abs(d) / beam;
      ctx.globalAlpha = core * (1 - grain) ** 1.88;
      ctx.fillStyle = d < 0 ? violet.plasma[3] : jade.plasma[3];
      pixel(ctx, x + d, y, grid, grain < 0.42 ? 2 : 1);
      pixel(ctx, x, y + d * 0.53, grain < 0.42 ? 2 : 1, grid);
      ctx.globalAlpha *= 0.71;
      pixel(ctx, x + d * 0.6, y - d * 0.36, grid, 1);
      pixel(ctx, x + d * 0.46, y + d * 0.5, grid, 1);
    }
    ctx.fillStyle = violet.plasma[4];
    ctx.globalAlpha = core;
    cross(ctx, x, y, Math.round(unit * 0.015));
  }
  ctx.globalAlpha = 1;
}

function starPositions(
  stage: Stage,
  count: number,
  seed: number,
  clustered = false,
) {
  const rng = randomFrom(seed);
  return Array.from({ length: count }, (_, i) => {
    const depth = rng();
    const u = rng();
    let v = rng();
    if (clustered && i % 4 === 0) {
      const lane = rng() < 0.64 ? 0.47 : 0.57;
      const thickness = (rng() + rng() + rng() - 1.5) * (0.19 + depth * 0.11);
      v = clamp(
        lane + Math.sin((u - 0.12) * 5.1) * 0.17 - (u - 0.5) * 0.37 + thickness,
      );
    }
    return {
      x: stage.width * u,
      y: stage.height * v,
      depth,
      drift: rng() - 0.5,
      phase: rng() * tau,
      light: rng(),
      delay: rng(),
      tint: i % dustInks.length,
    };
  });
}

function drawAfterglow(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  age: number,
  settled: number,
  far: ReturnType<typeof starPositions>,
  low: boolean,
) {
  const { x, y, width, height, unit } = stage;
  const revealed = cue(age, 0.32, 2.82);
  if (revealed <= 0) return;
  const move = unit * 0.057 * expansion(age, 0.37);
  for (let i = 0; i < far.length; i++) {
    const p = far[i];
    // Keep closer and brighter stars in the reduced-detail tier.
    if (low && i % 3 === 1 && p.depth < 0.66) continue;
    const j = age - p.delay * 1.26;
    const reveal = cue(j, 0.03, 0.81 + p.depth * 0.91);
    if (reveal < 0.006) continue;
    const spread = mix(0.43, 1, expansion(j, 0.72 + p.depth * 0.83));
    const sx =
      x +
      (p.x - x) * spread +
      Math.sin(p.phase + age * (0.19 + p.depth * 0.38)) *
        move *
        p.drift *
        p.depth;
    const sy =
      y +
      (p.y - y) * spread +
      Math.cos(p.phase - age * (0.24 + p.depth * 0.42)) *
        move *
        p.drift *
        p.depth;
    const center = Math.hypot(
      (sx - x) / (width * 0.58),
      (sy - y) / (height * 0.41),
    );
    const attenuation = 1 - settled * 0.22 * (1 - cue(center, 0.1, 0.95));
    const pulse = 0.79 + 0.21 * Math.cos(p.phase + j * (0.85 + p.depth * 2.6));
    const light = (0.35 + 0.55 * p.light) * (0.48 + p.depth * 0.52) * pulse;
    ctx.fillStyle = dustInks[p.tint];
    ctx.globalAlpha = revealed * reveal * light * attenuation;
    if (p.depth > 0.83 && p.light > 0.91) {
      const ray = p.light > 0.982 && p.depth > 0.93 ? 5 : 2;
      cross(ctx, sx, sy, ray);
      pixel(ctx, sx, sy, ray > 2 ? 2 : 1);
    } else {
      pixel(ctx, sx, sy, p.depth > 0.76 && p.light > 0.8 ? 2 : 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

export function createFinale(ctx: CanvasRenderingContext2D, stage: Stage) {
  const clouds = shockCloud();
  const glow = impactGlow();
  const { points, links, size } = letterConstellation(stage);
  const field = starPositions(stage, points.length, 41233);
  const far = starPositions(
    stage,
    Math.round(Math.min(7800, 1040 + stage.width * stage.height * 0.0058)),
    526412,
    true,
  );
  const { x, y, unit, width, height } = stage;
  return (time: number, low: boolean) => {
    const age = time - cut.collision;
    if (age < 0) return;
    drawExplosion(ctx, stage, age, clouds, glow, low);

    const settle = cue(time, cut.write + 1.1, cut.end - 1.22);
    drawAfterglow(ctx, stage, age, settle, far, low);

    // Each moving star traces one point of a letter and keeps its own light.
    const connected = cue(time, cut.write + 2.27, cut.write + 3.44);
    if (connected > 0.01) {
      ctx.fillStyle = violet.plasma[2];
      for (const edge of links) {
        const from = points[edge.from],
          to = points[edge.to];
        const span = Math.hypot(to.x - from.x, to.y - from.y);
        if (span > size * 0.23) continue;
        ctx.globalAlpha = connected * (edge.light - 0.2) * 0.22;
        const stitches = Math.floor(span / 2);
        for (let j = 1; j <= stitches; j++) {
          const p = j / (stitches + 1);
          pixel(ctx, mix(from.x, to.x, p), mix(from.y, to.y, p), 1);
        }
      }
    }
    const tail =
      cue(time, cut.write - 0.44, cut.write + 0.62) *
      (1 - cue(time, cut.write + 1.94, cut.write + 2.7));
    const drift = (1 - settle) * unit * 0.021;
    const flare = Math.max(2, Math.min(5, Math.floor(size * 0.059)));
    for (let i = 0; i < points.length; i++) {
      const p = field[i];
      const cell = points[i];
      const local = time - (cut.write - 0.43 + cell.order * 1.6);
      const gather = cue(local, 0, 1.49 + p.delay * 0.24);
      const j = age - p.delay * 0.65;
      const appear = cue(j, 0.05, 0.51 + p.delay * 0.47);
      if (appear < 0.006) continue;
      const spread = expansion(j, 0.96 + p.light * 0.37);
      const sx =
        x + (p.x - x) * spread + Math.cos(p.phase + age * 0.57) * drift;
      const sy =
        y + (p.y - y) * spread + Math.sin(p.phase + age * 0.51) * drift;
      const arc = Math.sin(gather * Math.PI);
      const across = (sx - x) / width,
        tall = (sy - y) / height;
      const sweep = (0.22 + p.delay * 0.31) * (p.drift > 0 ? 1 : -1);
      const px = mix(sx, cell.x, gather) - arc * tall * unit * sweep;
      const py = mix(sy, cell.y, gather) + arc * across * unit * sweep;

      if (gather === 0 && low && i % 2 !== 0) continue;
      const near = gather ** 1.6;
      const shine = 0.82 + 0.18 * Math.cos(p.phase + age * 1.36);
      const orbitLight = shine * (0.35 + p.light * 0.6);
      const letterLight = (0.81 + cell.light * 0.19) * (0.88 + shine * 0.12);
      const luma = mix(orbitLight, letterLight, near);
      const tint =
        letterInks[gather > 0.7 ? cell.ink : p.tint % letterInks.length];
      if (arc > 0.19 && tail > 0.06 && i % (low ? 6 : 3) === 0) {
        ctx.fillStyle = tint;
        ctx.globalAlpha = appear * luma * tail * arc * 0.41;
        pixel(ctx, mix(px, sx, 0.08), mix(py, sy, 0.08), 1);
        ctx.globalAlpha *= 0.49;
        pixel(ctx, mix(px, sx, 0.17), mix(py, sy, 0.17), 1);
      }
      ctx.fillStyle = tint;
      ctx.globalAlpha = appear * luma;
      if ((cell.accent && gather > 0.79) || (gather < 0.73 && i % 23 === 0)) {
        const ray = gather > 0.79 && cell.light > 0.7 ? flare : 2;
        ctx.globalAlpha *= 0.69;
        cross(ctx, px, py, ray);
        ctx.globalAlpha = appear * luma;
        pixel(ctx, px, py, ray > 2 ? 2 : 1);
      } else {
        const pin =
          gather > 0.76 && cell.light > 0.17 ? 2 : p.light > 0.89 ? 2 : 1;
        pixel(ctx, px - (pin === 2 ? 0.5 : 0), py - (pin === 2 ? 0.5 : 0), pin);
      }
    }
    ctx.globalAlpha = 1;
  };
}
