import { mix } from "../timeline";

export function surface(width: number, height: number, read = false) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: read });
  if (!ctx) throw new Error("Could not prepare the scene");
  return ctx;
}

export function pixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size = 1,
  height = size,
) {
  ctx.fillRect(Math.round(x), Math.round(y), size, height);
}

export function cross(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  pixel(ctx, x - size, y, size * 2 + 1, 1);
  pixel(ctx, x, y - size, 1, size * 2 + 1);
}

export function noise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const hash = (a: number, b: number) => {
    const n = Math.imul(a, 374761393) + Math.imul(b, 668265263);
    const h = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  return mix(
    mix(hash(ix, iy), hash(ix + 1, iy), u),
    mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), u),
    v,
  );
}

export function turbulence(x: number, y: number) {
  return (
    noise(x, y) * 0.56 +
    noise(x * 2.1 + 17, y * 2.1) * 0.27 +
    noise(x * 4.46, y * 4.46 + 13) * 0.12 +
    noise(x * 9.2 + 51, y * 9.2) * 0.05
  );
}

export async function image(path: string) {
  const asset = new Image();
  asset.src = path;
  await asset.decode();
  return asset;
}
