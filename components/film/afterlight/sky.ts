import { clamp, cue, cut, mix, randomFrom, type Stage } from "../timeline";
import { cross, pixel, surface, turbulence } from "./pixels";
import { departure } from "./departure";

const tau = Math.PI * 2;
const violet = [
  "#a59ad4",
  "#b8bef8",
  "#ce94df",
  "#efc9f1",
  "#818adc",
  "#efddff",
];
const rng = randomFrom(792113);

function point(cluster: boolean) {
  const theta = rng() * tau;
  const radius = cluster ? rng() ** 1.25 * 0.49 : Math.sqrt(rng()) * 1.43;
  return {
    x: Math.cos(theta) * radius,
    y: Math.sin(theta) * radius,
    depth: rng(),
    phase: rng() * tau,
    light: 0.22 + rng() * 0.78,
    ink: violet[Math.floor(rng() * violet.length)],
    speed: rng(),
  };
}

const stars = Array.from({ length: 1480 }, (_, i) => point(i < 280));
const braid = Array.from({ length: 875 }, (_, i) => ({
  r: rng() ** 1.44,
  phase: ((i % 4) * tau) / 4 + (rng() - 0.5) * 1.74,
  depth: rng(),
  light: rng(),
  ink: violet[i % violet.length],
}));

function nebula(stage: Stage, veil: boolean) {
  const pitch = Math.max(3, Math.sqrt((stage.width * stage.height) / 78000));
  const ctx = surface(stage.width / pitch, stage.height / pitch);
  const { width, height } = ctx.canvas;
  const data = ctx.createImageData(width, height);
  const rand = randomFrom(49878);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const u = (x - width / 2) / Math.min(width, height);
      const v = (y - height * 0.48) / Math.min(width, height);
      const along = u * 0.83 - v * 0.57;
      const across = u * 0.57 + v * 0.83;
      const grain = (rand() - 0.5) * 2;
      const flow = turbulence(along * 6 + 7, across * 4 + 20);
      const ridge =
        0.13 * Math.sin(along * 4.2 + 0.78) - 0.058 + (flow - 0.5) * 0.35;
      const lane = across - ridge;
      const fold = turbulence(13 + along * 5, lane * 9.7 + 4 + flow * 2.9);
      const trail = turbulence(along * 11 + 41, across * 15 + fold * 2.9);
      const fog = Math.exp(
        -lane * lane * (veil ? 27 : 8.4) - along * along * 1.11,
      );
      const edge = Math.max(0, (fold - 0.4) * 2.2 + trail * 0.15 - 0.11);
      const detail = veil
        ? edge ** 1.75 * fog
        : (0.2 * flow + edge * 0.41 + 0.27 * trail) * fog;
      const blush = cue(trail + u * 0.61, 0.26, 0.93);
      const d = Math.max(0, detail + grain * 0.055);
      data.data[i] = Math.round(mix(68, 164, blush) * d);
      data.data[i + 1] = Math.round(mix(70, 67, blush) * d);
      data.data[i + 2] = Math.round(mix(162, 188, blush) * d);
      data.data[i + 3] = Math.round(clamp(d * 1.32 + fog * 0.16) * 255);
    }
  }
  ctx.putImageData(data, 0, 0);
  return ctx.canvas;
}

const passingStars = Array.from({ length: 360 }, (_, i) => ({
  angle: rng() * tau,
  phase: rng(),
  depth: 0.27 + rng() * 0.73,
  light: rng(),
  ink: violet[i % violet.length],
}));

function drawPassage(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  flight: ReturnType<typeof departure>,
  low: boolean,
) {
  const { energy, distance, pullback } = flight;
  if (energy < 0.005) return;
  const { width, height, x, y } = stage;
  const originX = x + width * pullback * 0.045;
  const originY = y - height * pullback * 0.068;
  const span = Math.hypot(width, height) * 0.7;
  for (let i = 0; i < passingStars.length; i += low ? 2 : 1) {
    const p = passingStars[i];
    const journey = p.phase + distance * (0.56 + p.depth * 1.18);
    const z = journey - Math.floor(journey);
    const visibility = cue(z, 0, 0.115) * (1 - cue(z, 0.85, 1));
    const radius = span * (0.083 + z ** 2.06);
    const reach = energy * p.depth * radius * (0.31 + z * 0.83);
    const dx = Math.cos(p.angle),
      dy = Math.sin(p.angle);
    const tipX = originX + dx * radius;
    const tipY = originY + dy * radius * 0.81;
    if (
      tipX < -reach ||
      tipX > width + reach ||
      tipY < -reach ||
      tipY > height + reach
    )
      continue;
    const glow =
      visibility * energy * (0.39 + p.light * 0.61) * (0.62 + z * 0.38);
    const segments = Math.min(
      low ? 17 : 34,
      Math.max(3, Math.ceil(reach / 3.8)),
    );
    const size = p.depth > 0.73 && p.light > 0.43 ? 2 : 1;
    ctx.fillStyle = p.ink;
    for (let j = segments; j > 0; j--) {
      const part = j / segments;
      ctx.globalAlpha = glow * (1 - part * 0.89) ** 1.84;
      pixel(
        ctx,
        tipX - dx * part * reach,
        tipY - dy * part * reach * 0.81,
        size === 2 && part < 0.41 ? 2 : 1,
        1,
      );
    }
    ctx.globalAlpha = glow;
    if (i % 31 === 0 && z > 0.42) cross(ctx, tipX, tipY, 3);
    else pixel(ctx, tipX, tipY, size, 1);
  }
}

export function createSky(stage: Stage) {
  const bank = nebula(stage, false);
  const veil = nebula(stage, true);
  return (ctx: CanvasRenderingContext2D, clock: number, low: boolean) => {
    const { width, height, x, y, unit } = stage;
    const flight = departure(clock);
    const earth =
      cue(clock, cut.ascent + 0.75, cut.earth + 2.7) *
      (1 - cue(clock, cut.space + 1.1, cut.twins));
    const garden =
      cue(clock, cut.garden, cut.garden + 4.5) *
      (1 - cue(clock, cut.ascent + 0.7, cut.earth + 2.8));
    const ending = cue(clock, cut.write + 0.5, cut.end);
    const sky = mix(1, 0.35, ending);
    const drift = Math.max(0, clock - cut.portal);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = sky * (0.88 - garden * 0.32);
    const w = width * (1.18 + flight.pullback * 0.27);
    const h = height * (1.24 + flight.pullback * 0.27);
    ctx.drawImage(
      bank,
      (width - w) / 2 + Math.sin(drift * 0.14) * width * 0.035,
      (height - h) / 2 + Math.sin(drift * 0.128) * height * 0.052,
      w,
      h,
    );
    ctx.globalAlpha = sky * (0.78 - garden * 0.27);
    const veilScale =
      1.23 +
      0.16 * cue(clock, cut.portal, cut.heart + 1.2) +
      flight.pullback * 0.4;
    ctx.drawImage(
      veil,
      x -
        width * veilScale * 0.5 +
        Math.sin(drift * 0.21 + 0.2) * width * 0.057,
      y - height * veilScale * 0.5 + Math.sin(drift * 0.158) * height * 0.087,
      width * veilScale,
      height * veilScale,
    );

    const pull = cue(clock, cut.portal, cut.heart + 0.65);
    const flightShift = cue(flight.distance, 0, 1.35);
    for (let i = 0; i < stars.length; i += low ? 2 : 1) {
      const p = stars[i];
      const layer = 0.29 + p.depth * 0.71;
      const distance = 0.62 + pull * layer * 0.39;
      const radial =
        distance * (1 + flightShift * (0.21 + p.depth * 0.57 + p.speed * 0.09));
      const dx = p.x * width * radial;
      const dy = p.y * height * radial;
      const sx =
        x + dx + Math.sin(drift * 0.12 * layer + p.phase) * (4 + layer * 11);
      const sy =
        y +
        dy +
        Math.cos(drift * 0.11 + p.phase) * (3 + layer * 9) +
        garden * layer * -height * 0.096;
      if (sx < 0 || sx >= width || sy < 0 || sy >= height) continue;
      const twinkle = 0.7 + 0.3 * Math.sin(p.phase + clock * (0.65 + layer));
      const light =
        p.light * sky * twinkle * (0.65 - garden * 0.21 + earth * 0.16);
      const bright = i % 53 === 0;
      const size = bright
        ? 2 + Math.round(p.depth * (unit > 500 ? 3 : 2))
        : p.depth > 0.86 && i % 3 === 0
          ? 2
          : 1;
      ctx.fillStyle = p.ink;
      ctx.globalAlpha = light;
      if (bright) {
        cross(ctx, sx, sy, size);
        ctx.globalAlpha *= 0.25;
        cross(ctx, sx, sy, size * 2);
      } else pixel(ctx, sx, sy, size, 1);
    }

    drawPassage(ctx, stage, flight, low);

    const halo =
      cue(clock, cut.portal, cut.portal + 1.2) *
      (1 - cue(clock, cut.heart + 1.45, cut.garden + 1.8));
    if (halo > 0.006) {
      for (let i = 0; i < braid.length; i += low ? 2 : 1) {
        const p = braid[i];
        const spin = p.phase + p.r * 6.1 + drift * (0.095 + p.depth * 0.13);
        const radius = unit * p.r * mix(0.14, 1.07, pull);
        const u = Math.cos(spin) * radius;
        const v = Math.sin(spin) * radius * (0.53 + p.depth * 0.31);
        ctx.fillStyle = p.ink;
        ctx.globalAlpha = halo * (0.27 + p.light * 0.53) * (0.94 - p.r * 0.28);
        pixel(
          ctx,
          x + u * 0.92 - v * 0.39,
          y + u * 0.39 + v * 0.92,
          i % 29 ? 1 : 2,
          1,
        );
      }
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
  };
}
