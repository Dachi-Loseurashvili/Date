"use client";

import { useEffect, useRef, useState } from "react";
import { VersionMenu } from "@/components/versions/VersionMenu";
import { recordPlayerVersion, versionHref } from "@/lib/versions";
import { loadClose, loadOpening, openingHold } from "./portrait";
import { createRenderer } from "./renderer";
import { chapterAt, chapters, cut, message } from "./timeline";
import { loadMemories, memoryStops } from "./afterlight/memories";
import { createSoundtrack } from "./soundtrack";
import styles from "./film.module.css";

type State =
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "stills"
  | "finished"
  | "fallback";

const stills = [
  {
    from: 0,
    time: 1.32,
    description: "Ninutsi’s portrait drawn in tiny colored characters",
  },
  {
    from: cut.widen,
    time: chapters[1].still,
    description: "Stars and a violet heart inside Ninutsi’s brown eye",
  },
  {
    from: cut.heart,
    time: chapters[2].still,
    description: "A violet heart made of love words, turning among the stars",
  },
  {
    from: cut.garden,
    time: chapters[3].still,
    description:
      "Layers of lavender, violet and periwinkle flowers under the stars",
  },
  ...memoryStops(),
  {
    from: cut.earth,
    time: chapters[5].still,
    description: "A blue Earth with a small violet light where the garden grew",
  },
  {
    from: cut.twins,
    time: chapters[6].still,
    description: "A cool blue star and a golden star circling each other",
  },
];

interface Playback {
  begin: () => void;
  pause: () => void;
  resume: () => void;
  advance: () => void;
  finish: () => void;
  jump: (index: number) => void;
  toggleSound: () => void;
}

export function Film() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstAction = useRef<HTMLButtonElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const playback = useRef<Playback | null>(null);
  const [state, setState] = useState<State>("loading");
  const [stillIndex, setStillIndex] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [soundRequested, setSoundRequested] = useState(false);
  const [muted, setMuted] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [stillDescription, setStillDescription] = useState(
    stills[0].description,
  );

  useEffect(() => {
    const node = canvas.current;
    const media = audio.current;
    if (!node || !media) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const supportsCanvas = node.getContext("2d", { alpha: false }) !== null;
    let renderer: ReturnType<typeof createRenderer> | undefined;
    let state: State = "loading";
    let disposed = false;
    let closeReady = false;
    let clock = 0;
    let frameIndex = 0;
    let raf: number | undefined;
    let stamp: number | undefined;
    let paintAt: number | undefined;
    let buffering = false;
    let focusFrame: number | undefined;
    let slowFrames = 0;
    let activeChapter = 0;
    let paintPending = false;
    let pendingStill: number | undefined;
    let muted = false;
    let soundBlocked = false;
    let preloadTimer: number | undefined;
    const soundtrack = createSoundtrack(media, (blocked) => {
      soundBlocked = blocked;
      setSoundBlocked(blocked);
    });

    function switchTo(next: State) {
      state = next;
      setState(next);
    }

    function markBuffering(next: boolean) {
      if (buffering === next) return;
      buffering = next;
      setBuffering(next);
    }

    function stop() {
      if (raf !== undefined) cancelAnimationFrame(raf);
      raf = stamp = paintAt = undefined;
    }

    function draw() {
      paintPending = false;
      renderer?.draw(clock, state === "ready");
      if (state === "stills") {
        const item = stills[frameIndex];
        setStillDescription(
          "photo" in item && !renderer?.hasMemory(item.photo)
            ? "A small violet constellation above the flower"
            : item.description,
        );
      }
      progress.current?.style.setProperty("--elapsed", String(clock / cut.end));
      const chapter = chapterAt(clock);
      if (activeChapter !== chapter) {
        activeChapter = chapter;
        setChapterIndex(chapter);
      }
    }

    function needsAssets(time: number) {
      return !closeReady && time >= openingHold && time < cut.portalExit;
    }

    function showStill(index: number) {
      frameIndex = index;
      setStillIndex(index);
      clock = stills[index].time;
      draw();
    }

    function assetReady() {
      if (disposed) return;
      paintPending = true;
      if (
        needsAssets(
          pendingStill === undefined ? clock : stills[pendingStill].time,
        )
      )
        return;
      const index = pendingStill;
      pendingStill = undefined;
      markBuffering(false);
      if (state === "stills" && index !== undefined) showStill(index);
      else if (state === "stills" || state === "paused") draw();
    }

    function moveFocus(target: typeof heading | typeof firstAction) {
      if (focusFrame !== undefined) cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        focusFrame = undefined;
        if (!disposed) target.current?.focus({ preventScroll: true });
      });
    }

    function finish(focus = false) {
      stop();
      pendingStill = undefined;
      const focusMessage =
        focus || !!controls.current?.contains(document.activeElement);
      clock = cut.end;
      switchTo("finished");
      markBuffering(false);
      draw();
      if (focusMessage) moveFocus(heading);
    }

    function fallback() {
      if (disposed) return;
      stop();
      pendingStill = undefined;
      switchTo("fallback");
      markBuffering(false);
      if (controls.current?.contains(document.activeElement))
        moveFocus(heading);
    }

    function startLoop() {
      if (!document.hidden && state === "playing" && raf === undefined) {
        raf = requestAnimationFrame(tick);
      }
    }

    function tick(now: number) {
      raf = undefined;
      if (document.hidden || state !== "playing") return;
      if (paintAt !== undefined && now - paintAt < 29) {
        startLoop();
        return;
      }
      paintAt = now;
      const previous = clock;
      if (stamp !== undefined) {
        const interval = now - stamp;
        slowFrames =
          interval > 46 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames > 10) renderer?.lowerDetail();
        const next = clock + Math.min(interval, 120) / 1000;
        const holdAt =
          !closeReady && next >= openingHold && clock < cut.portalExit
            ? openingHold
            : undefined;
        clock =
          holdAt === undefined
            ? Math.min(next, cut.end)
            : Math.max(clock, holdAt);
        markBuffering(holdAt !== undefined);
      }
      stamp = now;
      if (clock >= cut.end) finish();
      else {
        if (!buffering || clock !== previous || paintPending) draw();
        startLoop();
      }
    }

    function begin() {
      if (state !== "ready" && state !== "finished") return;
      soundtrack.play(soundBlocked);
      setSoundRequested(true);
      stop();
      frameIndex = 0;
      setStillIndex(0);
      if (motion.matches) {
        switchTo("stills");
        showStill(0);
      } else {
        clock = 0;
        switchTo("playing");
        draw();
        startLoop();
      }
      moveFocus(firstAction);
    }

    function pause() {
      if (state !== "playing") return;
      stop();
      switchTo("paused");
    }

    function resume() {
      if (state !== "paused") return;
      switchTo("playing");
      startLoop();
    }

    function advance() {
      if (state !== "stills") return;
      if (frameIndex >= stills.length - 1) {
        finish(true);
        return;
      }
      const next = stills[frameIndex + 1].time;
      if (needsAssets(next)) {
        pendingStill = frameIndex + 1;
        markBuffering(true);
        return;
      }
      showStill(frameIndex + 1);
    }

    function jump(index: number) {
      if (state !== "playing" && state !== "paused") return;
      stop();
      const chapter = chapters[index];
      clock = state === "paused" ? chapter.still : chapter.time;
      markBuffering(needsAssets(clock));
      draw();
      startLoop();
    }

    function onVisibility() {
      if (document.hidden) stop();
      else startLoop();
    }

    function onMotionChange() {
      setReducedMotion(motion.matches);
      if (motion.matches && (state === "playing" || state === "paused")) {
        stop();
        markBuffering(false);
        frameIndex = Math.max(
          0,
          stills.findLastIndex((still) => clock >= still.from),
        );
        setStillIndex(frameIndex);
        clock = stills[frameIndex].time;
        switchTo("stills");
        markBuffering(needsAssets(clock));
        draw();
      }
    }

    playback.current = {
      begin,
      pause,
      resume,
      advance,
      finish: () => finish(true),
      jump,
      toggleSound() {
        if (soundBlocked) {
          muted = false;
          soundtrack.setMuted(false);
          setMuted(false);
          soundtrack.play(true);
          return;
        }
        muted = !muted;
        soundtrack.setMuted(muted);
        setMuted(muted);
      },
    };
    setReducedMotion(motion.matches);
    const resize = new ResizeObserver(() => {
      if (!disposed && renderer) {
        renderer.resize();
        draw();
      }
    });
    resize.observe(node);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotionChange);

    if (!supportsCanvas) {
      fallback();
    } else {
      // Allow the small local soundtrack to decode before Begin. A slow or
      // unavailable soundtrack must not hold up the portrait indefinitely.
      const soundReady = new Promise<void>((resolve) => {
        preloadTimer = window.setTimeout(resolve, 1800);
        void soundtrack.prepared.then(() => {
          window.clearTimeout(preloadTimer);
          resolve();
        });
      });
      void Promise.all([
        loadOpening(),
        document.fonts.load('700 15px "Film Mono"'),
        document.fonts.load('48px "Film Serif"'),
        soundReady,
      ])
        .then(([opening]) => {
          if (disposed) return;
          renderer = createRenderer(node, opening);
          switchTo("ready");
          draw();
          renderer.prepareEarth(assetReady);
          return loadClose().then((close) => {
            if (disposed) return;
            closeReady = true;
            renderer?.setClose(close);
            assetReady();
            loadMemories((photo) => {
              if (disposed) return;
              renderer?.setMemory(photo);
              assetReady();
            });
          });
        })
        .catch(fallback);
    }

    return () => {
      disposed = true;
      playback.current = null;
      stop();
      soundtrack.dispose();
      if (focusFrame !== undefined) cancelAnimationFrame(focusFrame);
      window.clearTimeout(preloadTimer);
      resize.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotionChange);
    };
  }, []);

  const final = state === "finished" || state === "fallback";
  const inMotion = state === "playing" || state === "paused";
  const still = state === "stills";

  return (
    <main className={styles.film} data-state={state}>
      <audio ref={audio} src="/audio/coolaudio.mp3" preload="none" loop />
      <header className={styles.header}>
        <span className={styles.dedication}>For Ninutsi</span>
        <VersionMenu
          prominent
          onToggle={(open) => {
            setMenuOpen(open);
            if (open) playback.current?.pause();
          }}
        />
      </header>

      <section
        className={styles.stage}
        aria-label="Animated portrait and love letter"
      >
        <canvas
          className={styles.canvas}
          ref={canvas}
          role={still ? "img" : undefined}
          aria-label={still ? stillDescription : undefined}
          aria-hidden={!still}
        />
        {final && (
          <h1
            className={
              state === "fallback"
                ? styles.fallbackMessage
                : styles.visuallyHidden
            }
            ref={heading}
            tabIndex={-1}
          >
            {message}
          </h1>
        )}
        <noscript>
          <style>{`.${styles.canvas}, .${styles.controls} { display: none }`}</style>
          <h1 className={styles.fallbackMessage}>{message}</h1>
        </noscript>
      </section>

      <div className={styles.controls} ref={controls}>
        {inMotion && (
          <nav
            className={styles.chapters}
            aria-label="Film chapters"
            ref={progress}
          >
            {chapters.map((chapter, index) => (
              <button
                type="button"
                key={chapter.name}
                aria-current={index === chapterIndex ? "step" : undefined}
                aria-label={chapter.name}
                onClick={() => playback.current?.jump(index)}
              >
                <span aria-hidden="true" />
                <span className={styles.chapterName}>{chapter.name}</span>
              </button>
            ))}
          </nav>
        )}
        {(state === "loading" || state === "ready") && (
          <button
            className={styles.primary}
            type="button"
            disabled={state === "loading"}
            onClick={() => playback.current?.begin()}
          >
            {state === "loading" ? "Preparing…" : "Begin"}
            <span aria-hidden="true">→</span>
          </button>
        )}
        {inMotion && (
          <>
            <button
              ref={firstAction}
              type="button"
              className={styles.control}
              disabled={menuOpen && state === "paused"}
              onClick={() =>
                state === "playing"
                  ? playback.current?.pause()
                  : playback.current?.resume()
              }
            >
              {state === "playing" ? "Pause" : "Resume"}
            </button>
            <button
              type="button"
              className={styles.control}
              onClick={() => playback.current?.finish()}
            >
              Skip to message
            </button>
          </>
        )}
        {still && (
          <>
            <button
              ref={firstAction}
              className={styles.primary}
              type="button"
              aria-disabled={buffering || undefined}
              onClick={() => playback.current?.advance()}
            >
              {stillIndex === stills.length - 1 ? "Read message" : "Continue"}
              <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              className={styles.control}
              onClick={() => playback.current?.finish()}
            >
              Skip to message
            </button>
          </>
        )}
        {soundRequested && (
          <button
            className={styles.control}
            type="button"
            onClick={() => playback.current?.toggleSound()}
          >
            {soundBlocked ? "Enable sound" : muted ? "Unmute" : "Mute"}
          </button>
        )}
        {buffering && (
          <span className={styles.buffering} role="status">
            Preparing the next scene…
          </span>
        )}
        {final && (
          <>
            {state === "finished" && (
              <button
                className={styles.control}
                type="button"
                onClick={() => playback.current?.begin()}
              >
                {reducedMotion ? "Start over" : "Replay"}
              </button>
            )}
            <a
              className={styles.control}
              href={versionHref(recordPlayerVersion)}
            >
              Somewhere, only us. <span aria-hidden="true">↗</span>
            </a>
          </>
        )}
      </div>
    </main>
  );
}
