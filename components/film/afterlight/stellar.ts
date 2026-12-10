import {
  between,
  clamp,
  cue,
  cut,
  mix,
  randomFrom,
  type Stage,
} from "../timeline";
import { cross, pixel, surface, turbulence } from "./pixels";

const tau = Math.PI * 2;
const photosphereSize = 78;
const discRadius = photosphereSize * 0.445;
export const stellarPalettes = [
  {
    halo: [149, 82, 228],
    plasma: ["#8060be", "#ae80e6", "#c69bf7", "#e3c8ff", "#f8eaff"],
    surface: [
      [103, 53, 170],
      [146, 89, 217],
      [205, 159, 247],
      [246, 222, 255],
    ],
  },
  {
    halo: [69, 157, 128],
    plasma: ["#4d947a", "#6eb39a", "#97cbb4", "#bee0cd", "#e5f2e8"],
    surface: [
      [40, 93, 79],
      [72, 136, 112],
      [121, 176, 151],
      [194, 222, 204],
    ],
  },
] as const;

function corona(index: number) {
  const size = 210;
  const canvas = surface(size, size);
  const picture = canvas.createImageData(size, size);
  const random = randomFrom(14971 + index * 163);
  const palette = stellarPalettes[index].halo;
  for (let row = 0, at = 0; row < size; row++) {
    for (let col = 0; col < size; col++, at += 4) {
      const x = (col + 0.5 - size / 2) / (size / 2);
      const y = (row + 0.5 - size / 2) / (size / 2);
      const r = Math.hypot(x, y);
      if (r > 1) continue;
      const a = Math.atan2(y, x);
      const fold = turbulence(x * 9.2 + 3 + index * 4, y * 10.8 + 29);
      const gas = turbulence(x * 18.1 + fold * 5, y * 17.3 + 73);
      const tendril =
        (0.5 + 0.5 * Math.cos(a * 11 - r * 7.3 + fold * 3.2)) ** 3.9;
      const flare = (0.5 + 0.5 * Math.cos(a * 5 + r * 6.1 + fold * 3.6)) ** 6;
      const billow = Math.exp(-r * (4.15 - tendril * 2.5));
      const arc =
        Math.exp(-((r - 0.28 - 0.43 * flare + 0.1 * gas) ** 2) * 82) * flare;
      const glow = Math.exp(-r * r * 14);
      const light =
        (glow * 0.51 +
          billow * (0.11 + tendril * 0.38 + gas * 0.23) +
          arc * 0.26) *
        (1 - cue(r, 0.71, 1));
      const grain = random();
      for (let ch = 0; ch < 3; ch++)
        picture.data[at + ch] = mix(
          palette[ch],
          255,
          clamp(glow * 0.62 + gas * 0.2),
        );
      picture.data[at + 3] = 255 * clamp(light * (0.85 + grain * 0.27));
    }
  }
  canvas.putImageData(picture, 0, 0);
  return canvas.canvas;
}

function sphericalMaterial(seed: number) {
  const width = 178,
    height = 82;
  const data = new Float32Array(width * height);
  for (let j = 0; j < height; j++) {
    const latitude = (j / (height - 1) - 0.5) * Math.PI;
    const latitudeRadius = Math.cos(latitude);
    for (let i = 0; i < width; i++) {
      const longitude = (i / width) * tau;
      const x = Math.cos(longitude) * latitudeRadius;
      const z = Math.sin(longitude) * latitudeRadius;
      const y = Math.sin(latitude);
      const current = turbulence(
        3 + seed + x * 4.8 + z * 3.2,
        13 + y * 7.6 - z * 3.9,
      );
      const gas = turbulence(
        19 + x * 11 + y * 3.9 + z * 13 + current * 5,
        7 + y * 12 - z * 9 - current * 4,
      );
      const cells = turbulence(
        36 + x * 37.5 + z * 22 + current * 3,
        12 + y * 35 - z * 26 + gas * 3.2,
      );
      const grain =
        0.5 + 0.5 * Math.sin(36 * x - 33 * y + 62 * z + current * 17);
      data[j * width + i] = clamp(
        0.3 * current + 0.24 * gas + 0.39 * cells + 0.07 * grain,
      );
    }
  }
  return { data, width, height };
}

const normals = Array.from({ length: photosphereSize ** 2 }, (_, index) => {
  const x =
    ((index % photosphereSize) + 0.5 - photosphereSize * 0.5) / discRadius;
  const y =
    (Math.floor(index / photosphereSize) + 0.5 - photosphereSize * 0.5) /
    discRadius;
  const squared = x * x + y * y;
  if (squared > 1.015) return null;
  const z = Math.sqrt(Math.max(0.0001, 1 - squared));
  return {
    x,
    y,
    z,
    longitude: Math.atan2(x, z) / tau,
    latitude: Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + 0.5,
    alpha: 1 - cue(squared, 0.935, 1.015),
  };
});

function photosphere(index: number) {
  const canvas = surface(photosphereSize, photosphereSize);
  const pixels = canvas.createImageData(photosphereSize, photosphereSize);
  const material = sphericalMaterial(2 + index * 7);
  const palette = stellarPalettes[index].surface;
  return (
    rotation: number,
    facing: number,
    lightX: number,
    lightY: number,
    charge: number,
  ) => {
    for (let i = 0; i < normals.length; i++) {
      const p = normals[i];
      if (!p) continue;
      const longitude = (p.longitude + rotation) % 1;
      const u = (longitude < 0 ? longitude + 1 : longitude) * material.width;
      const v = p.latitude * (material.height - 1);
      const at = Math.floor(v) * material.width + Math.floor(u);
      const pattern = cue(material.data[at], 0.26, 0.74);
      const angle = Math.max(0, p.x * lightX + p.y * lightY);
      const deep = p.z ** 0.58;
      const luster =
        0.52 + 0.48 * Math.max(0, 0.48 - p.x * 0.28 - p.y * 0.43 + p.z * 0.64);
      const hot = clamp(
        0.14 +
          0.34 * deep +
          0.29 * pattern +
          luster * 0.2 +
          angle * (0.1 + 0.13 * charge) -
          0.055 * (1 - facing),
      );
      const color = hot * 3;
      const slot = Math.min(2, Math.floor(color));
      const strength = color - slot;
      const offset = i * 4;
      for (let ch = 0; ch < 3; ch++)
        pixels.data[offset + ch] = mix(
          palette[slot][ch],
          palette[slot + 1][ch],
          strength,
        );
      pixels.data[offset + 3] = 255 * p.alpha;
    }
    canvas.putImageData(pixels, 0, 0);
    return canvas.canvas;
  };
}

const random = randomFrom(61981);
const field = Array.from({ length: 550 }, (_, i) => ({
  azimuth: random() * tau,
  lift: (random() - 0.5) * 1.5,
  radius: 1.15 + random() ** 1.9 * 3.39,
  beat: random(),
  ink: i % stellarPalettes[0].plasma.length,
}));
const bridge = Array.from({ length: 330 }, (_, i) => ({
  phase: random(),
  channel: i % 4,
  spread: (random() - 0.5) * 0.58,
  speed: 0.2 + random() * 0.21,
  glow: 0.39 + random() * 0.61,
}));

function position(time: number, stage: Stage) {
  const { x, y, width, unit } = stage;
  const settle = cue(time, cut.twins - 1.06, cut.twins + 1.95);
  const lock = cue(time, cut.collision - 2.17, cut.collision - 0.43);
  const approach = between(time, cut.collision - 2.65, cut.collision);
  const turn = between(time, cut.twins - 0.81, cut.collision);
  const angle = -0.22 + 5.42 * turn + 4.0 * turn ** 3.3;
  const spinX = Math.cos(angle),
    spinZ = Math.sin(angle);
  const pitch = mix(0.51, 0.27, cue(turn, 0.31, 0.86));
  const tilt = -0.38 + 0.59 * Math.sin(turn * 2.7) - 0.29 * lock;
  const orbit =
    mix(width * 0.463, unit * 0.276, settle) *
    (1 + Math.sin(turn * tau * 1.19) * 0.12 * settle) *
    (1 - approach ** 2.14);
  const ox = spinX * orbit;
  const oy = spinZ * orbit * pitch;
  const depth = spinZ * orbit * Math.sqrt(1 - pitch * pitch);
  const co = Math.cos(tilt),
    si = Math.sin(tilt);
  const float = settle * (1 - approach) * unit * 0.046;
  const centerX = x + Math.sin(turn * 4.9) * float;
  const centerY = y + Math.cos(turn * 5.7) * float;
  const makeBody = (side: number) => {
    const z = depth * side;
    const perspective = 1 / (1 - z / (unit * 1.33));
    return {
      x: centerX + (co * ox - si * oy) * side * perspective,
      y: centerY + (si * ox + co * oy) * side * perspective,
      z,
      scale: perspective,
      facing: 0.5 + spinZ * side * 0.5,
    };
  };
  return {
    bodies: [makeBody(-1), makeBody(1)] as const,
    angle,
    lock,
    approach,
  };
}

function glare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  tilt: number,
  ink: string,
  energy: number,
) {
  const reach = Math.max(3, Math.round(radius * 4.85));
  const axes = [
    tilt,
    tilt + Math.PI / 2,
    tilt + Math.PI / 4,
    tilt - Math.PI / 4,
  ];
  ctx.fillStyle = ink;
  for (let i = 0; i < axes.length; i++) {
    const co = Math.cos(axes[i]),
      si = Math.sin(axes[i]);
    const span = Math.round(reach * (i === 0 ? 1 : i === 1 ? 0.84 : 0.57));
    const fade = energy * (i < 2 ? 0.92 : 0.52);
    for (let j = -span; j <= span; j++) {
      const range = Math.abs(j) / span;
      ctx.globalAlpha = fade * (1 - range) ** (i < 2 ? 1.7 : 2.3);
      pixel(ctx, x + co * j, y + si * j, range < 0.22 && i < 2 ? 2 : 1, 1);
      if (range < 0.54 && j % 2 === 0) {
        ctx.globalAlpha *= 0.3;
        pixel(ctx, x + co * j - si * 2, y + si * j + co * 2, 1);
      }
    }
  }
}

export function createStars(ctx: CanvasRenderingContext2D, stage: Stage) {
  const atmospheres = [corona(0), corona(1)];
  const spheres = [photosphere(0), photosphere(1)];
  const { unit } = stage;
  return (time: number, low: boolean) => {
    const reveal = cue(time, cut.twins - 2.4, cut.twins - 0.31);
    const finish = 1 - cue(time, cut.collision - 0.008, cut.collision + 0.29);
    if (reveal * finish < 0.005) return;
    const resolve = cue(time, cut.twins - 1.05, cut.twins + 1.88);
    const dance = position(time, stage);
    const [a, b] = dance.bodies;
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const separation = Math.max(1, Math.hypot(dx, dy));
    const glow = reveal * finish;
    const charge = dance.lock;

    // Two hot trails follow the same projected orbits, with gaps behind each body.
    const train = resolve * glow * (1 - cue(dance.approach, 0.39, 0.88));
    if (train > 0.01) {
      for (let i = 26; i >= 2; i--) {
        const scene = position(time - i * 0.043, stage);
        const falloff = (1 - i / 28) ** 1.34;
        for (let star = 0; star < scene.bodies.length; star++) {
          const p = scene.bodies[star];
          const width = unit * 0.037 * falloff * p.scale;
          const flecks = low ? 6 : 11;
          for (let j = 0; j < flecks; j++) {
            const q = field[i * 14 + j];
            const orbit = q.azimuth + time * 0.93;
            ctx.fillStyle = stellarPalettes[star].plasma[q.ink];
            ctx.globalAlpha = train * falloff * (0.22 + q.beat * 0.42);
            pixel(
              ctx,
              p.x + Math.cos(orbit) * width * q.radius * 0.57,
              p.y + Math.sin(orbit) * width * q.radius * 0.43,
              q.beat > 0.86 ? 2 : 1,
              1,
            );
          }
        }
      }
    }

    if (resolve > 0.09) {
      for (let i = 0; i < bridge.length; i += low ? 2 : 1) {
        const p = bridge[i];
        const t = (p.phase + time * p.speed) % 1;
        const f = p.channel % 2 ? t : 1 - t;
        const bend = Math.sin(f * Math.PI);
        const swash =
          bend *
          (p.spread +
            Math.sin(dance.angle * 0.72 + p.channel * 1.58 + t * 3.9) * 0.36) *
          (separation * 0.52 + unit * 0.13 * resolve) *
          (1 - dance.approach * 0.78);
        const x = mix(a.x, b.x, f) - (dy / separation) * swash;
        const y = mix(a.y, b.y, f) + (dx / separation) * swash;
        ctx.fillStyle = stellarPalettes[p.channel % 2].plasma[i % 5];
        ctx.globalAlpha =
          resolve * glow * bend * p.glow * (0.2 + charge * 0.58);
        pixel(ctx, x, y, i % 17 === 0 ? 2 : 1, 1);
      }
    }

    const order = a.z < b.z ? [0, 1] : [1, 0];
    for (const i of order) {
      const body = dance.bodies[i];
      const palette = stellarPalettes[i].plasma;
      const bodyRadius =
        mix(1.1, unit * (i ? 0.052 : 0.064), resolve) *
        body.scale *
        (0.96 + 0.04 * Math.sin(time * 5.1 + i * 1.93)) *
        (1 + charge * 0.18 - dance.approach * 0.33);
      const coronaRadius = bodyRadius * (4.67 + charge * 0.72);
      const angle = time * (i === 0 ? 0.21 : -0.25) + i * 0.75;
      const partner = dance.bodies[1 - i];
      ctx.save();
      ctx.translate(Math.round(body.x), Math.round(body.y));
      ctx.rotate(angle);
      ctx.globalCompositeOperation = "screen";
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = glow * (0.72 + resolve * 0.24);
      ctx.drawImage(
        atmospheres[i],
        -coronaRadius,
        -coronaRadius,
        coronaRadius * 2,
        coronaRadius * 2,
      );
      ctx.rotate(-angle * 1.41);
      ctx.globalAlpha = glow * (0.23 + charge * 0.21);
      ctx.drawImage(
        atmospheres[i],
        -coronaRadius * 0.68,
        -coronaRadius * 0.68,
        coronaRadius * 1.36,
        coronaRadius * 1.36,
      );
      ctx.restore();

      if (bodyRadius > 2.5) {
        const texture = spheres[i](
          time * (i === 0 ? 0.111 : -0.146),
          body.facing,
          (partner.x - body.x) / separation,
          (partner.y - body.y) / separation,
          charge,
        );
        const pad = ((bodyRadius * photosphereSize) / discRadius) * 0.5;
        ctx.globalAlpha = glow * (0.87 + body.facing * 0.13);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          texture,
          Math.round(body.x - pad),
          Math.round(body.y - pad),
          2 * pad,
          2 * pad,
        );
        ctx.imageSmoothingEnabled = true;
      }
      const richness = glow * resolve;
      if (richness > 0.02) {
        for (let j = 0; j < field.length; j += low ? 2 : 1) {
          const p = field[j];
          const azimuth = p.azimuth + angle * 2.75 + p.radius * 0.82;
          const r =
            bodyRadius * (p.radius + 0.19 * Math.sin(time * 2.18 + p.azimuth));
          const u = Math.cos(azimuth) * r;
          const depthY = Math.sin(azimuth) * r;
          const v =
            depthY * (0.35 + 0.1 * Math.cos(angle)) + bodyRadius * p.lift;
          const px = body.x + u * 0.89 - v * 0.39;
          const py = body.y + v * 0.89 + u * 0.39;
          if (depthY < 0 && Math.hypot(px - body.x, py - body.y) < bodyRadius)
            continue;
          ctx.fillStyle = palette[p.ink];
          ctx.globalAlpha =
            richness *
            (0.24 + 0.59 * p.beat) *
            (1 - p.radius * 0.12) *
            (depthY > 0 ? 1 : 0.6);
          if (j % 112 === 0 && p.beat > 0.5) cross(ctx, px, py, 2);
          else pixel(ctx, px, py, p.beat > 0.92 ? 2 : 1, 1);
        }
      }
      glare(
        ctx,
        body.x,
        body.y,
        bodyRadius * (1 + charge * 0.24),
        i
          ? -0.11 + 0.13 * Math.sin(time * 0.41)
          : 0.06 + 0.15 * Math.sin(time * 0.49),
        palette[4],
        glow * (0.76 + 0.24 * body.facing),
      );
    }
    ctx.globalAlpha = 1;
  };
}
