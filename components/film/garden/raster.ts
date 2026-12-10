import { clamp } from "../timeline";
import { surface } from "../afterlight/pixels";
import type { Camera, Vec3 } from "./path";
import type { Material, Mesh } from "./mesh";

const sampleColors: Record<
  Material,
  readonly (readonly [number, number, number])[]
> = {
  indigo: [
    [20, 16, 49],
    [64, 49, 145],
    [120, 112, 246],
    [208, 202, 255],
  ],
  violet: [
    [32, 16, 52],
    [92, 48, 138],
    [163, 108, 229],
    [246, 207, 255],
  ],
  lilac: [
    [37, 24, 66],
    [104, 72, 156],
    [182, 147, 237],
    [246, 224, 255],
  ],
  leaf: [
    [12, 20, 37],
    [36, 50, 88],
    [75, 100, 145],
    [154, 165, 213],
  ],
  sepal: [
    [14, 17, 43],
    [42, 40, 92],
    [88, 87, 171],
    [168, 159, 228],
  ],
  pollen: [
    [35, 17, 69],
    [129, 65, 166],
    [208, 139, 246],
    [251, 225, 255],
  ],
};

const channels = 96;

function gradient(stops: typeof sampleColors.indigo) {
  const lut = new Uint32Array(channels);
  for (let i = 0; i < channels; i++) {
    const pos = (i / (channels - 1)) * (stops.length - 1);
    const j = Math.min(stops.length - 2, Math.floor(pos));
    const f = pos - j;
    const [ar, ag, ab] = stops[j],
      [br, bg, bb] = stops[j + 1];
    const r = Math.round((ar + (br - ar) * f) / 4) * 4;
    const g = Math.round((ag + (bg - ag) * f) / 4) * 4;
    const b = Math.round((ab + (bb - ab) * f) / 4) * 4;
    lut[i] =
      (Math.min(255, r) |
        (Math.min(255, g) << 8) |
        (Math.min(255, b) << 16) |
        (255 << 24)) >>>
      0;
  }
  return lut;
}

const inks = {
  indigo: gradient(sampleColors.indigo),
  violet: gradient(sampleColors.violet),
  lilac: gradient(sampleColors.lilac),
  leaf: gradient(sampleColors.leaf),
  sepal: gradient(sampleColors.sepal),
  pollen: gradient(sampleColors.pollen),
};

const bayer = new Int8Array([
  -7, 0, -5, 2, 4, -3, 6, -1, -4, 3, -6, 1, 7, -2, 5, -3,
]);

interface Pose {
  origin: Vec3;
  size: number;
  yaw: number;
  pitch?: number;
  opening: number;
  light: number;
  patch?: Material;
}

// A small software depth buffer. Stable order when the camera moves through
// petals is more important than drawing every surface at display resolution.
export interface Aperture {
  cx: number;
  cy: number;
  w: number;
  h: number;
  full: number;
}

export function raster(width: number, height: number, pitch: number) {
  const ctx = surface(width / pitch, height / pitch);
  const gw = ctx.canvas.width,
    gh = ctx.canvas.height;
  const dx = gw / width,
    dy = gh / height;
  const picture = ctx.createImageData(gw, gh);
  const colors = new Uint32Array(picture.data.buffer);
  const depth = new Float32Array(gw * gh);
  const clipDepth = 0.19;
  const x2 = new Float32Array(192),
    y2 = new Float32Array(192),
    z2 = new Float32Array(192);
  const shades = new Float32Array(192);
  let camera: Camera;

  function clear(view: Camera) {
    camera = view;
    colors.fill(0);
    depth.fill(Infinity);
  }

  function polygon(a: number, b: number, c: number, lut: Uint32Array) {
    const ax = x2[a],
      ay = y2[a],
      bx = x2[b],
      by = y2[b],
      cx = x2[c],
      cy = y2[c];
    const da = z2[a],
      db = z2[b],
      dc = z2[c];
    if (Math.min(da, db, dc) < clipDepth) return;
    const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
    const maxX = Math.min(gw - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    const minY = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
    const maxY = Math.min(gh - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    if (minX > maxX || minY > maxY) return;
    const ux = bx - ax,
      uy = by - ay,
      vx = cx - ax,
      vy = cy - ay;
    const area = ux * vy - uy * vx;
    if (Math.abs(area) < 0.07) return;
    const inv = 1 / area;
    const wbX = vy * inv,
      wcX = -uy * inv;
    const wbY = -vx * inv,
      wcY = ux * inv;
    const sa = shades[a],
      sb = shades[b] - sa,
      sc = shades[c] - sa;
    const dzb = db - da,
      dzc = dc - da;
    for (let y = minY; y <= maxY; y++) {
      const yy = y + 0.5 - ay;
      let wb = wbX * (minX + 0.5 - ax) + wbY * yy;
      let wc = wcX * (minX + 0.5 - ax) + wcY * yy;
      let at = y * gw + minX;
      for (let x = minX; x <= maxX; x++, at++, wb += wbX, wc += wcX) {
        if (wb < -0.00002 || wc < -0.00002 || wb + wc > 1.00003) continue;
        const d = da + wb * dzb + wc * dzc;
        if (d >= depth[at]) continue;
        const grain =
          ((Math.imul(x + 73, 793) ^ Math.imul(y + 13, 911)) & 31) - 15;
        const dither = bayer[(y & 3) * 4 + (x & 3)];
        const intensity = sa + sb * wb + sc * wc;
        const ink = Math.max(
          0,
          Math.min(
            channels - 1,
            (intensity * (channels - 1) + dither * 0.85 + grain * 0.42) | 0,
          ),
        );
        // Small skips on the unlit side give the deep layers a stipple instead of a solid silhouette.
        if (ink < 40 && grain < -13 && dither < 0) continue;
        depth[at] = d;
        colors[at] = lut[ink];
      }
    }
  }

  function draw(mesh: Mesh, pose: Pose) {
    const { origin, size, yaw, opening, light } = pose;
    const { eye, front, up, right, zoom, x, y } = camera;
    const cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    const co = Math.cos(pose.pitch ?? 0),
      si = Math.sin(pose.pitch ?? 0);
    const count = mesh.shade.length;
    const a = mesh.closedNormals,
      b = mesh.openNormals;
    for (let n = 0, i = 0; n < count; n++, i += 3) {
      const lx = mesh.closed[i] + (mesh.open[i] - mesh.closed[i]) * opening;
      const ly =
        mesh.closed[i + 1] + (mesh.open[i + 1] - mesh.closed[i + 1]) * opening;
      const lz =
        mesh.closed[i + 2] + (mesh.open[i + 2] - mesh.closed[i + 2]) * opening;
      const vy = ly * co - lz * si,
        vz = ly * si + lz * co;
      const px = (lx * cs + vz * sn) * size + origin[0] - eye[0];
      const py = vy * size + origin[1] - eye[1];
      const pz = (-lx * sn + vz * cs) * size + origin[2] - eye[2];
      const d = px * front[0] + py * front[1] + pz * front[2];
      const k = zoom / Math.max(clipDepth, d);
      x2[n] = (x + k * (px * right[0] + pz * right[2])) * dx;
      y2[n] = (y - k * (px * up[0] + py * up[1] + pz * up[2])) * dy;
      z2[n] = d;
      const lxN = a[i] + (b[i] - a[i]) * opening;
      const lyN = a[i + 1] + (b[i + 1] - a[i + 1]) * opening;
      const lzN = a[i + 2] + (b[i + 2] - a[i + 2]) * opening;
      const zy = lyN * co - lzN * si,
        zz = lyN * si + lzN * co;
      const zx = lxN * cs + zz * sn,
        wz = -lxN * sn + zz * cs;
      const length = Math.sqrt(zx * zx + zy * zy + wz * wz) || 1;
      // Lavender light hits the petal tops. The underside and rim catch a second source.
      const key = (-zx * 0.47 + zy * 0.67 - wz * 0.58) / length;
      const fill = Math.abs(zx * 0.91 + zy * 0.33 + wz * 0.1) / length;
      const facing = Math.min(
        1,
        Math.abs(zx * front[0] + zy * front[1] + wz * front[2]) / length,
      );
      const rim = (1 - facing) * (1 - facing);
      const luster =
        0.12 + Math.max(key * 0.43, -key * 0.205) + fill * 0.12 + rim * 0.19;
      shades[n] = (luster + mesh.shade[n] + mesh.edge * 0.055) * light;
    }
    const ink = inks[pose.patch ?? mesh.material];
    for (let j = 0; j < mesh.indices.length; j += 3) {
      polygon(mesh.indices[j], mesh.indices[j + 1], mesh.indices[j + 2], ink);
    }
  }

  function dot(
    x: number,
    y: number,
    at: number,
    size: number,
    material: Material,
    light: number,
  ) {
    if (at < clipDepth) return;
    const lut = inks[material];
    const column = Math.round(x * dx),
      row = Math.round(y * dy);
    const ink = Math.floor(clamp(light) * (channels - 1));
    for (let iy = 0; iy < size; iy++) {
      const sy = row + iy;
      if (sy < 0 || sy >= gh) continue;
      for (let ix = 0; ix < size; ix++) {
        const sx = column + ix;
        if (sx < 0 || sx >= gw) continue;
        const key = sy * gw + sx;
        if (depth[key] < at) continue;
        depth[key] = at;
        colors[key] = lut[ink];
      }
    }
  }

  function drawTo(
    target: CanvasRenderingContext2D,
    alpha: number,
    aperture?: Aperture,
  ) {
    ctx.putImageData(picture, 0, 0);
    if (aperture && aperture.full > 0.005) {
      const { cx, cy, w, h, full } = aperture;
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = full;
      ctx.translate(cx * dx, cy * dy);
      ctx.scale(w * dx * 0.65, h * dy * 0.65);
      const fade = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1.19);
      fade.addColorStop(0, "#000");
      fade.addColorStop(0.68, "#000f");
      fade.addColorStop(1, "#0000");
      ctx.fillStyle = fade;
      ctx.fillRect(-1.19, -1.19, 2.38, 2.38);
      ctx.restore();
    }
    target.imageSmoothingEnabled = false;
    target.globalAlpha = alpha;
    target.drawImage(ctx.canvas, 0, 0, width, height);
    target.globalAlpha = 1;
    target.imageSmoothingEnabled = true;
  }

  function covered(x: number, y: number, at: number) {
    const col = Math.floor(x * dx),
      row = Math.floor(y * dy);
    return (
      col >= 0 && col < gw && row >= 0 && row < gh && depth[row * gw + col] < at
    );
  }

  return { clear, draw, drawTo, dot, covered, pitch: width / gw };
}
