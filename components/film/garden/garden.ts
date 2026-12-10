import { cue, cut, mix, randomFrom, visits, type Stage } from "../timeline";
import { cross, pixel } from "../afterlight/pixels";
import {
  bed,
  bloomPosition,
  cameraAt,
  heroes,
  project,
  pulseAt,
  rootRise,
  seedLanding,
  understory,
  type Camera,
  type Plant,
} from "./path";
import { bloomMeshes, leafMesh } from "./mesh";
import { raster, type Aperture } from "./raster";

const tau = Math.PI * 2;
const frost = ["#7654a6", "#9c79d4", "#cbb3ff", "#e4cafa", "#7778c4"];
const rng = randomFrom(278472);
const ground = Array.from({ length: 3900 }, (_, i) => {
  const a = rng() * tau;
  const r = Math.sqrt(rng());
  const x = Math.cos(a) * r * 6.8;
  const z = 1.7 + Math.sin(a) * r * 3.56;
  const flow =
    0.57 + 0.43 * Math.sin(z * 2.4 + x * 3.18 + 0.4 * Math.cos(x * 5.2));
  return {
    x,
    z,
    h: rng() * 0.028,
    a: rng() * (1 - r * 0.71) * flow,
    tint: i % 5,
  };
});
const seedbed = Array.from({ length: 256 }, (_, i) => ({
  angle: i * 2.399963,
  radius: Math.sqrt((i + 1) / 256),
  freckles: rng(),
  size: rng(),
}));
const drift = Array.from({ length: 420 }, (_, i) => ({
  hero: i % heroes.length,
  angle: rng() * tau,
  phase: rng(),
  r: rng(),
  tilt: rng(),
  hue: i % frost.length,
}));

export function memoryCenter(camera: Camera, time: number, index: number) {
  const plant = heroes[index];
  const [x, y, z] = bloomPosition(plant, time);
  return project(camera, [x, y + plant.radius * 0.26, z - plant.radius * 0.36]);
}

export function gardenSite(stage: Stage, time: number) {
  const camera = cameraAt(stage, time);
  const last = heroes[heroes.length - 1];
  const [x, y, z] = bloomPosition(last, time);
  const descent = cue(time, cut.ascent + 1.22, cut.earth + 0.65);
  return project(camera, [
    mix(x, last.x, descent),
    mix(y + 0.16, 0, descent),
    mix(z - 0.15, last.z, descent),
  ]);
}

type Raster = ReturnType<typeof raster>;

function plant(
  pixels: Raster,
  camera: Camera,
  stage: Stage,
  item: Plant,
  time: number,
  hero: number,
  low: boolean,
) {
  const lift = rootRise(time, item);
  if (lift < 0.022) return;
  const tip = bloomPosition(item, time);
  const view = project(camera, tip);
  const diameter = item.radius * view.scale;
  if (
    view.depth < 0.25 ||
    diameter < 1.25 ||
    view.x + diameter * 2.4 < 0 ||
    view.x - diameter * 2.4 > stage.width ||
    view.y > stage.height + 4 * diameter ||
    view.y + (camera.zoom * item.height) / view.depth < 0
  )
    return;
  const grown = seedLanding(item);
  const show =
    item.landing === undefined
      ? cue(time, grown + 2.13, grown + 5.97)
      : cue(time, grown + 0.93, grown + 2.9);
  const pulse = hero >= 0 ? pulseAt(time, hero) : 0;
  // The flower cups around the photo as the camera comes in. The underside is
  // still visible in the retreat because both positions are in the same world.
  const open = show * (1 - pulse * 0.065);
  const pitch =
    mix(0.43 + item.pitch * 0.45, item.pitch, show) +
    Math.cos(time * 0.67 + item.seed) * 0.1 -
    pulse * 0.083;
  const yaw =
    item.yaw + Math.sin(time * 0.76 + item.seed) * 0.12 + pulse * 0.16;
  const light =
    (hero < 0 ? 0.78 : 0.96) * (1 - cue(view.depth, 4.6, 12) * 0.34);
  const x0 = item.x,
    z0 = item.z;
  const stemAt = (p: number) =>
    [
      mix(x0, tip[0], p * p) + Math.sin(p * Math.PI) * item.lean * -0.27,
      tip[1] * p,
      mix(z0, tip[2], p * p) + Math.sin(p * Math.PI) * 0.053,
    ] as const;
  const segments = Math.min(25, Math.max(9, Math.floor(diameter * 0.11)));
  let previous = project(camera, stemAt(0));
  for (let i = 1; i <= segments; i++) {
    const end = i / segments;
    const next = project(camera, stemAt(end));
    const run = Math.hypot(next.x - previous.x, next.y - previous.y);
    const steps = Math.min(55, Math.ceil(run / pixels.pitch) + 1);
    for (let j = 0; j < steps; j++) {
      const f = j / steps,
        p = (i - 1 + f) / segments;
      const x = mix(previous.x, next.x, f),
        y = mix(previous.y, next.y, f);
      const depth = mix(previous.depth, next.depth, f);
      const scale = mix(previous.scale, next.scale, f);
      const thickness = Math.max(
        1,
        Math.min(
          5,
          Math.round((scale * 0.018 * (1 - p * 0.53)) / pixels.pitch),
        ),
      );
      const tone =
        (0.34 + 0.11 * Math.sin(p * 21 + item.seed) + p * 0.24) * light;
      pixels.dot(x, y, depth, thickness, "leaf", tone);
      if (thickness > 1)
        pixels.dot(
          x + 1,
          y,
          depth - 0.004,
          thickness - 1,
          "leaf",
          tone + 0.16 * light,
        );
    }
    previous = next;
  }

  const leaves = hero >= 0 ? 4 : low || item.landing !== undefined ? 2 : 3;
  for (let i = 0; i < leaves; i++) {
    const at = 0.22 + i * 0.171;
    if (lift < at) continue;
    const side = i % 2 === 0 ? 1 : -1;
    pixels.draw(leafMesh, {
      origin: stemAt(at),
      size:
        item.radius *
        mix(1.17, 0.58, at) *
        mix(0.16, 1, cue(lift, at, at + 0.17)),
      yaw:
        (side > 0 ? 0.36 : Math.PI - 0.53) +
        0.42 * Math.sin(item.seed * 0.18 + i * 1.92),
      pitch: 0.62 * Math.sin(i * 2.27 + time * 0.52 + item.seed),
      opening: 1,
      light: light * 0.88,
    });
  }

  if (lift < 0.36) return;
  const detail = hero >= 0;
  const radius = item.radius * mix(0.4, 1, cue(lift, 0.35, 0.83));
  const dull = hero >= 0 ? 1 - pulse * 0.27 : 1;
  for (const patch of bloomMeshes(item, detail)) {
    pixels.draw(patch, {
      origin: tip,
      size: radius,
      yaw,
      pitch,
      opening: open,
      light: light * dull,
    });
  }

  if (open < 0.26) return;
  const co = Math.cos(pitch),
    si = Math.sin(pitch),
    cs = Math.cos(yaw),
    sn = Math.sin(yaw);
  const exposed = item.landing !== undefined ? 6 : diameter > 38 ? 1 : 3;
  for (let i = 0; i < seedbed.length; i += exposed) {
    const p = seedbed[i];
    const localRadius = radius * 0.24 * p.radius;
    const xx = Math.cos(p.angle) * localRadius;
    const zz = Math.sin(p.angle) * localRadius;
    const yy = radius * (0.29 + 0.14 * (1 - p.radius) + p.size * 0.039);
    const yy2 = yy * co - zz * si,
      zz2 = yy * si + zz * co;
    const at = project(camera, [
      tip[0] + xx * cs + zz2 * sn,
      tip[1] + yy2,
      tip[2] - xx * sn + zz2 * cs,
    ]);
    pixels.dot(
      at.x,
      at.y,
      at.depth,
      diameter > 111 && i % 3 === 0 ? 2 : 1,
      "pollen",
      (0.36 + p.freckles * 0.47 + pulse * 0.085) * light,
    );
  }
}

function gardenFloor(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  camera: Camera,
  t: number,
  opacity: number,
  low: boolean,
) {
  const shown = cue(t, cut.garden - 1.2, cut.garden + 2.8);
  const bird = cue(t, 52.8, 56.2);
  for (let i = 0; i < ground.length; i += low ? 2 : 1) {
    const p = ground[i];
    const { x, y, depth, scale } = project(camera, [p.x, p.h, p.z]);
    if (x < 0 || x > stage.width || y < 0 || y > stage.height || depth <= 0.3)
      continue;
    const alpha = shown * opacity * (0.09 + 0.75 * p.a) * (1 - bird * 0.22);
    ctx.fillStyle = frost[p.tint];
    ctx.globalAlpha = alpha;
    const size = Math.min(5, Math.max(1, Math.floor(scale * p.a * 0.024)));
    pixel(ctx, x, y, size, size > 3 ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}

function pollen(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  camera: Camera,
  pixels: Raster,
  time: number,
  opacity: number,
  low: boolean,
) {
  const lit = cue(time, cut.garden + 1.5, cut.garden + 4.7) * opacity;
  if (lit < 0.01) return;
  const { width, height } = stage;
  for (let i = 0; i < drift.length; i += low ? 2 : 1) {
    const p = drift[i],
      item = heroes[p.hero];
    const strength = pulseAt(time, p.hero);
    const core = bloomPosition(item, time);
    const turn =
      p.angle +
      time * (0.21 + p.phase * 0.34) +
      strength * Math.sin(time * 2 + p.phase);
    const radius = item.radius * (0.62 + p.r * 1.25 + strength * 0.31);
    const raised =
      Math.sin(turn * 0.7 + p.tilt * tau) * item.radius * 0.53 +
      (p.tilt - 0.03) * 1.18;
    const at = project(camera, [
      core[0] + Math.cos(turn) * radius,
      core[1] + raised,
      core[2] + Math.sin(turn) * radius,
    ]);
    if (
      at.depth < 0.3 ||
      at.x < 0 ||
      at.x >= width ||
      at.y < 0 ||
      at.y >= height ||
      pixels.covered(at.x, at.y, at.depth)
    )
      continue;
    ctx.fillStyle = frost[p.hue];
    ctx.globalAlpha =
      lit * (0.3 + 0.5 * p.phase) * (0.57 + 0.43 * Math.sin(turn * 0.86) ** 2);
    if (p.phase > 0.96 && at.scale > 56)
      cross(ctx, at.x, at.y, Math.min(5, 1.7 + at.scale * 0.008));
    else pixel(ctx, at.x, at.y, p.tilt > 0.81 && at.scale > 63 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
}

export function createGarden(ctx: CanvasRenderingContext2D, stage: Stage) {
  const fine = raster(
    stage.width,
    stage.height,
    Math.max(1.6, Math.sqrt((stage.width * stage.height) / 327000)),
  );
  const coarse = raster(
    stage.width,
    stage.height,
    Math.max(2.15, Math.sqrt((stage.width * stage.height) / 183000)),
  );

  return (
    time: number,
    camera: Camera,
    opacity: number,
    low: boolean,
    aperture?: Aperture,
  ) => {
    if (opacity <= 0.004) return null;
    const pixels = low ? coarse : fine;
    pixels.clear(camera);
    gardenFloor(ctx, stage, camera, time, opacity, low);
    for (let i = 0; i < bed.length; i++) {
      if (low && i % 3 === 2 && bed[i].z > 3.6) continue;
      plant(pixels, camera, stage, bed[i], time, -1, low);
    }
    for (const [i, small] of understory.entries()) {
      if (!low || i % 3 !== 1)
        plant(pixels, camera, stage, small, time, -1, low);
    }
    for (const [i, hero] of heroes.entries())
      plant(pixels, camera, stage, hero, time, i, low);
    pixels.drawTo(ctx, opacity, aperture);
    pollen(ctx, stage, camera, pixels, time, opacity, low);

    // Three fine orbital traces sit on different spatial planes around the
    // flower being approached. Their back arcs disappear behind the petals.
    const active = visits.findIndex(
      (v) => time >= v.approach && time < v.depart,
    );
    if (active >= 0) {
      const power = pulseAt(time, active);
      if (power > 0.055) {
        const hero = heroes[active],
          core = bloomPosition(hero, time);
        for (let ring = 0; ring < 3; ring++) {
          const radial = hero.radius * (1.01 + ring * 0.28);
          for (let i = 0; i < (low ? 49 : 81); i++) {
            const phase = (i / (low ? 49 : 81)) * tau + time * 0.27;
            const at = project(camera, [
              core[0] + Math.cos(phase) * radial,
              core[1] + Math.sin(phase) * radial * (0.37 + ring * 0.16) + 0.16,
              core[2] + Math.sin(phase + ring * 0.33) * radial * 0.58,
            ]);
            if (at.depth < 0.25 || pixels.covered(at.x, at.y, at.depth))
              continue;
            ctx.fillStyle = frost[(i + ring * 2) % frost.length];
            ctx.globalAlpha =
              opacity * power * (0.14 + 0.35 * Math.sin(phase + ring) ** 2);
            pixel(ctx, at.x, at.y, i % 13 === 0 ? 2 : 1, 1);
          }
        }
        ctx.globalAlpha = 1;
      }
    }
    return pixels;
  };
}
