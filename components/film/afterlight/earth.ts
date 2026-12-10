import { clamp, cue, cut, mix, randomFrom, type Stage } from "../timeline";
import { cross, pixel, surface, turbulence } from "./pixels";
import { departure } from "./departure";

const rad = Math.PI / 180;
const latitude = 27 * rad;
const tau = Math.PI * 2;

function cloudBank() {
  const ctx = surface(196, 143);
  const { width, height } = ctx.canvas;
  const data = ctx.createImageData(width, height);
  const rng = randomFrom(84733);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const u = (x - width / 2) / width,
        v = y / height - 0.52;
      const sweep = v + u * 0.39 + Math.sin(u * 9.2) * 0.099;
      const streak = turbulence(u * 11 + 69, sweep * 16 + 53);
      const fold = turbulence(u * 6 + 3, sweep * 8 + streak);
      const haze = Math.exp(-sweep * sweep * 25 - u * u * 2.4);
      const amount =
        clamp((streak + fold * 0.39 + rng() * 0.075 - 0.51) * 2.3) * haze;
      data.data[i] = 94 + amount * 89;
      data.data[i + 1] = 86 + amount * 72;
      data.data[i + 2] = 148 + amount * 84;
      data.data[i + 3] = amount * 169;
    }
  }
  ctx.putImageData(data, 0, 0);
  return ctx.canvas;
}

export function createEarth(ctx: CanvasRenderingContext2D, stage: Stage) {
  const clouds = cloudBank();
  const { width, height, unit, x, y } = stage;
  const siteLat = 41.7 * rad,
    siteLon = (44.8 - 5) * rad;
  const siteX = Math.cos(siteLat) * Math.sin(siteLon);
  const siteY =
    Math.sin(siteLat) * Math.cos(latitude) -
    Math.cos(siteLat) * Math.cos(siteLon) * Math.sin(latitude);
  return (
    t: number,
    site: { x: number; y: number },
    low: boolean,
    layer: "ground" | "air",
    planet?: HTMLImageElement,
  ) => {
    const approach = cue(t, cut.ascent + 1.26, cut.earth + 2.6);
    const flight = departure(t);
    const dim = 1 - cue(flight.distance, 0.98, 1.7);
    const orbital = cue(t, cut.earth - 0.9, cut.earth + 4.8);
    const near = Math.max(width, height) * 2.5;
    const radius =
      near *
      ((unit * 0.48) / near) ** orbital *
      Math.exp(-flight.distance * 3.55);
    const pivot = cue(t, cut.earth + 1.18, cut.earth + 3.9);
    const escape = flight.pullback ** 1.45;
    const mx = mix(site.x, x + radius * siteX, pivot) + width * escape * 0.27;
    const my = mix(site.y, y - radius * siteY, pivot) + height * escape * 0.27;
    if (layer === "ground") {
      const size = radius / 0.46;
      if (!planet || approach < 0.007 || dim < 0.009) return;
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha =
        approach *
        dim *
        mix(0.45, 1, cue(t, cut.earth + 0.2, cut.earth + 2.61));
      ctx.drawImage(
        planet,
        Math.round(mx - siteX * radius - size / 2),
        Math.round(my + siteY * radius - size / 2),
        Math.ceil(size),
        Math.ceil(size),
      );
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 1;
      return;
    }

    const mist =
      cue(t, cut.ascent + 1.64, cut.earth + 0.66) *
      (1 - cue(t, cut.earth + 0.98, cut.earth + 3.1));
    if (mist > 0.005) {
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = mist;
      ctx.drawImage(
        clouds,
        -width * 0.28,
        height * (-0.18 - approach * 0.11),
        width * 1.56,
        height * 1.36,
      );
      ctx.imageSmoothingEnabled = true;
    }

    const signal = cue(t, cut.ascent + 1.27, cut.earth + 0.62) * dim;
    if (signal > 0.01) {
      for (let i = 0; i < 3; i++) {
        const age = (t * 0.61 + i / 3) % 1;
        const ring = unit * (0.009 + age * 0.056) * (1 - escape * 0.86);
        ctx.globalAlpha = (1 - age) ** 1.5 * signal * 0.86;
        ctx.fillStyle = i === 2 ? "#f1d3ff" : "#c49ce9";
        const dots = low ? 22 : 36;
        for (let j = 0; j < dots; j++) {
          const a = (j / dots) * tau + t * 0.2;
          pixel(
            ctx,
            mx + Math.cos(a) * ring,
            my + Math.sin(a) * ring * mix(0.39, 0.68, pivot),
            1,
          );
        }
      }
      const ray = Math.round(2 + (1 - escape) * unit * 0.008);
      ctx.globalAlpha = signal * 0.61;
      ctx.fillStyle = "#cd9df5";
      cross(ctx, mx, my, ray * 2);
      ctx.globalAlpha = signal;
      ctx.fillStyle = "#f4d8fa";
      cross(ctx, mx, my, ray);
      ctx.fillStyle = "#fff6f5";
      pixel(ctx, mx - 1, my - 1, 3);
    }
    ctx.globalAlpha = 1;
  };
}
