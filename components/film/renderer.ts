import { createFinale } from "./celestial";
import { createGarden, gardenSite } from "./garden/garden";
import { cameraAt } from "./garden/path";
import { createHeart } from "./heart";
import { portraitLens } from "./lens";
import { pupilPortal } from "./portal";
import {
  portraitRenderer,
  type ClosePlates,
  type OpeningPlates,
} from "./portrait";
import { background, cue, cut, mix, type Stage } from "./timeline";
import { createSky } from "./afterlight/sky";
import {
  drawMemories,
  memoryView,
  type Memories,
  type MemoryPlate,
} from "./afterlight/memories";
import { createEarth } from "./afterlight/earth";
import { createStars } from "./afterlight/stellar";
import { image } from "./afterlight/pixels";

export function createRenderer(
  canvas: HTMLCanvasElement,
  opening: OpeningPlates,
) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas is unavailable");
  const ctx = context;
  const portrait = portraitRenderer();
  const memories: Memories = [];
  let stage: Stage;
  let portal: ReturnType<typeof pupilPortal> | undefined;
  let heart: ReturnType<typeof createHeart> | undefined;
  let sky: ReturnType<typeof createSky> | undefined;
  let garden: ReturnType<typeof createGarden> | undefined;
  let earth: ReturnType<typeof createEarth> | undefined;
  let stars: ReturnType<typeof createStars> | undefined;
  let finale: ReturnType<typeof createFinale> | undefined;
  let plates: ClosePlates | undefined;
  let planet: HTMLImageElement | undefined;
  let loadingPlanet = false;
  let lowPower = false;
  let gardenUnavailable = false;

  function resize() {
    const width = Math.max(1, Math.floor(canvas.clientWidth));
    const height = Math.max(1, Math.floor(canvas.clientHeight));
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      1.75,
      Math.sqrt(1_700_000 / (width * height)),
    );
    const physicalWidth = Math.max(1, Math.round(width * dpr));
    const physicalHeight = Math.max(1, Math.round(height * dpr));
    if (
      stage?.width === width &&
      stage?.height === height &&
      canvas.width === physicalWidth &&
      canvas.height === physicalHeight
    )
      return;
    canvas.width = physicalWidth;
    canvas.height = physicalHeight;
    stage = {
      width,
      height,
      x: width / 2,
      y: height * 0.49,
      unit: Math.min(width * 0.94, height * 0.89),
    };
    portal = heart = sky = garden = earth = stars = finale = undefined;
  }

  function cosmos(target: CanvasRenderingContext2D, time: number) {
    sky ??= createSky(stage);
    sky(target, time, lowPower);
    if (time > cut.heartRelease + 1.58) return;

    heart ??= createHeart(stage);
    const lens = portraitLens(stage, Math.min(time, cut.portalExit));
    const { x, y, radius } = lens.portal;
    const growth = cue(time, cut.portal + 1.2, cut.heart + 1.52);
    const scale = Math.min(0.41, (radius / stage.unit) * 0.71);
    const mag = mix(scale, 1, growth);
    heart.draw(target, time, { x, y, magnification: mag, alpha: 1 });
  }

  function draw(time: number, ready = false) {
    ctx.resetTransform();
    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const dpr = canvas.width / stage.width;
    ctx.setTransform(dpr, 0, 0, canvas.height / stage.height, 0, 0);
    if (ready || time < cut.portalExit) {
      const lens = portraitLens(stage, time);
      const { x, y, radius, aspect } = lens.portal;
      const clearOfEye =
        radius * aspect - 13 >=
        Math.hypot(Math.max(x, stage.width - x), Math.max(y, stage.height - y));
      if (!ready && time > cut.portal + 1.04 && clearOfEye) {
        cosmos(ctx, time);
        return;
      }
      const level =
        ready || !plates ? 0 : cue(time, cut.portal, cut.portal + 1.04);
      portrait(ctx, stage, time, opening, plates, ready, lowPower, lens, level);
      if (level <= 0) return;
      portal ??= pupilPortal(stage);
      portal(ctx, lens.portal, level, (target) => cosmos(target, time));
      return;
    }

    cosmos(ctx, time);
    if (time >= cut.ascent + 1.4 && time < cut.twins + 0.5) {
      earth ??= createEarth(ctx, stage);
      earth(time, gardenSite(stage, time), lowPower, "ground", planet);
    }

    const gardenLevel =
      cue(time, cut.garden - 1.16, cut.garden + 2.2) *
      (1 - cue(time, cut.earth - 0.07, cut.earth + 2.25));
    if (gardenLevel > 0.004) {
      const camera = cameraAt(stage, time);
      const memory = memoryView(stage, camera, time, memories);
      let depth: ReturnType<ReturnType<typeof createGarden>> = null;
      if (!gardenUnavailable) {
        try {
          garden ??= createGarden(ctx, stage);
          depth = garden(
            time,
            camera,
            gardenLevel,
            lowPower,
            memory?.photo ? memory : undefined,
          );
        } catch (error) {
          gardenUnavailable = true;
          ctx.globalAlpha = 1;
          console.error("Could not draw the garden", error);
        }
      }
      if (memory) drawMemories(ctx, stage, memory, lowPower, depth?.covered);
    }

    if (time >= cut.heartRelease && time < cut.memories) {
      heart ??= createHeart(stage);
      heart.scatter(ctx, time, lowPower);
    }
    if (earth && time >= cut.ascent + 1.4 && time < cut.twins + 0.5) {
      earth(time, gardenSite(stage, time), lowPower, "air");
    }
    if (time >= cut.twins - 2.4 && time <= cut.collision + 0.28) {
      stars ??= createStars(ctx, stage);
      stars(time, lowPower);
    }
    if (time >= cut.collision) {
      finale ??= createFinale(ctx, stage);
      finale(time, lowPower);
    }
  }

  resize();
  return {
    resize,
    draw,
    setClose(close: ClosePlates) {
      plates = close;
    },
    prepareEarth(refresh: () => void) {
      if (loadingPlanet) return;
      loadingPlanet = true;
      void image("/assets/afterlight/earth.webp").then(
        (plate) => {
          planet = plate;
          refresh();
        },
        () => undefined,
      );
    },
    setMemory(photo: MemoryPlate) {
      memories[photo.index] = photo;
    },
    hasMemory(index: number) {
      return Boolean(memories[index]);
    },
    lowerDetail() {
      lowPower = true;
    },
  };
}
