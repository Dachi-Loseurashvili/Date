const path = "/audio/coolaudio.mp3";
const overlapSeconds = 0.86;
const level = 0.76;

interface Loop {
  buffer: AudioBuffer;
  start: number;
  end: number;
}

async function loadLoop(signal: AbortSignal): Promise<Loop | undefined> {
  if (
    typeof OfflineAudioContext === "undefined" ||
    typeof AudioContext === "undefined"
  )
    return;
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error("The soundtrack could not be loaded");
  const decoder = new OfflineAudioContext(2, 1, 44100);
  const decoded = await decoder.decodeAudioData(await response.arrayBuffer());
  const overlap = Math.min(
    Math.round(overlapSeconds * decoded.sampleRate),
    Math.floor(decoded.length / 3),
  );
  const period = decoded.length - overlap;
  const loopEnd = decoded.length + period;
  const buffer = decoder.createBuffer(
    decoded.numberOfChannels,
    loopEnd,
    decoded.sampleRate,
  );
  // Keep the opening as a lead-in. The repeated section starts on the same
  // waveform both overlaps reach, preserving the first pass and subsequent wraps.
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const original = decoded.getChannelData(channel);
    const samples = buffer.getChannelData(channel);
    samples.set(original);
    samples.set(original.subarray(overlap), decoded.length);
    let headPower = 0;
    let tailPower = 0;
    for (let i = 0; i < overlap; i++) {
      headPower += original[i] ** 2;
      tailPower += original[period + i] ** 2;
    }
    const headGain = Math.min(
      1.7,
      Math.max(1, Math.sqrt(tailPower / Math.max(headPower, 1e-7))),
    );
    const recovery = Math.min(
      period - overlap,
      Math.round(buffer.sampleRate * 1.26),
    );
    for (let i = 0; i < overlap; i++) {
      const angle = ((i / Math.max(1, overlap - 1)) * Math.PI) / 2;
      const blended =
        original[period + i] * Math.cos(angle) +
        original[i] * headGain * Math.sin(angle);
      samples[period + i] = blended;
      samples[period * 2 + i] = blended;
    }
    for (let i = 0; i < recovery; i++) {
      const phase = ((i / recovery) * Math.PI) / 2;
      samples[decoded.length + i] *= 1 + (headGain - 1) * Math.cos(phase) ** 2;
    }
  }
  return { buffer, start: decoded.duration, end: loopEnd / buffer.sampleRate };
}

export function createSoundtrack(
  media: HTMLAudioElement,
  onBlocked: (blocked: boolean) => void,
) {
  const request = new AbortController();
  let loop: Loop | undefined;
  let context: AudioContext | undefined;
  let volume: GainNode | undefined;
  let source: AudioBufferSourceNode | undefined;
  let mode: "buffer" | "media" | undefined;
  let playing = false;
  let muted = false;
  let disposed = false;
  let attempt = 0;

  const prepared = loadLoop(request.signal).then(
    (decoded) => {
      loop = decoded;
    },
    () => {
      /* The media element can still play the MP3 directly. */
    },
  );
  media.volume = level;

  function playMedia(id: number) {
    void media.play().then(
      () => {
        if (id === attempt) onBlocked(false);
      },
      () => {
        if (id === attempt) onBlocked(true);
      },
    );
  }

  function releaseSource() {
    if (source) {
      source.stop();
      source.disconnect();
      source = undefined;
    }
  }

  function startBuffer(track: Loop, id: number) {
    if (!context) {
      context = new AudioContext();
      volume = context.createGain();
      volume.gain.value = muted ? 0 : level;
      volume.connect(context.destination);
    }
    if (!source && volume) {
      source = context.createBufferSource();
      source.buffer = track.buffer;
      source.loopStart = track.start;
      source.loopEnd = track.end;
      source.loop = true;
      source.connect(volume);
      source.start();
    }
    mode = "buffer";
    void context.resume().then(
      () => {
        if (id === attempt) onBlocked(false);
      },
      () => {
        if (id !== attempt) return;
        releaseSource();
        mode = "media";
        playMedia(id);
      },
    );
  }

  function play(retry = false) {
    if (disposed || (playing && !retry)) return;
    playing = true;
    const id = ++attempt;
    if (loop && mode !== "media") {
      try {
        startBuffer(loop, id);
        return;
      } catch {
        releaseSource();
      }
    }
    mode = "media";
    playMedia(id);
  }

  return {
    prepared,
    play,
    setMuted(value: boolean) {
      muted = value;
      media.muted = value;
      if (volume && context) {
        volume.gain.setTargetAtTime(
          value ? 0 : level,
          context.currentTime,
          0.02,
        );
      }
    },
    dispose() {
      disposed = true;
      attempt++;
      request.abort();
      media.pause();
      releaseSource();
      if (context) void context.close().catch(() => undefined);
    },
  };
}
