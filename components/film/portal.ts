import type { PortraitLens } from "./lens";
import { background, type Stage } from "./timeline";
import { surface } from "./afterlight/pixels";

// The rendered universe uses full-stage coordinates even while only a small
// ellipse is visible. Stars never re-seed or shift when the ellipse exits.
export function pupilPortal(stage: Stage) {
  const { width, height } = stage;
  // The star field uses whole CSS pixels. The eye can retain its finer grid
  // while the aperture is composited once at the scale of the artwork inside.
  const ctx = surface(width, height);
  const matte = surface(width, height);
  const render = (
    target: CanvasRenderingContext2D,
    eye: PortraitLens["portal"],
    alpha: number,
    content: (ctx: CanvasRenderingContext2D) => void,
  ) => {
    const radius = eye.radius + 2;
    const left = Math.max(0, Math.floor(eye.x - radius));
    const right = Math.min(width, Math.ceil(eye.x + radius));
    const top = Math.max(0, Math.floor(eye.y - radius));
    const bottom = Math.min(height, Math.ceil(eye.y + radius));
    if (left >= right || top >= bottom || !alpha) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    ctx.fillStyle = background;
    ctx.fillRect(left, top, right - left, bottom - top);
    content(ctx);

    matte.clearRect(left, top, right - left, bottom - top);
    matte.save();
    matte.translate(eye.x, eye.y);
    matte.rotate(eye.angle);
    matte.scale(1, eye.aspect);
    const gradient = matte.createRadialGradient(
      0,
      0,
      Math.max(0, radius - 11),
      0,
      0,
      radius,
    );
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(1, "#fff0");
    matte.fillStyle = gradient;
    matte.fillRect(-radius, -radius, radius * 2, radius * 2);
    matte.restore();
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(matte.canvas, 0, 0);
    ctx.restore();

    target.globalAlpha = alpha;
    target.imageSmoothingEnabled = false;
    target.drawImage(
      ctx.canvas,
      left,
      top,
      right - left,
      bottom - top,
      left,
      top,
      right - left,
      bottom - top,
    );
    target.imageSmoothingEnabled = true;
    target.globalAlpha = 1;
  };
  return render;
}
