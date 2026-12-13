export const mediaSignals = ["Dark camera image", "Low microphone level"] as const;

// Require consecutive samples. A backgrounded or suspended tab breaks the interval.
export function sustainedSignal(report: (seconds?: number) => void) {
  let start: number | undefined;
  let previous: number | undefined;
  let reported = false;
  return (present: boolean, now: number) => {
    if (previous !== undefined && now - previous > 2500) {
      if (reported) report(Math.round((previous - start!) / 1000));
      start = undefined;
      reported = false;
    }
    previous = now;
    if (present) {
      start ??= now;
      if (!reported && now - start >= 5000) {
        reported = true;
        report();
      }
    } else {
      if (reported) report(Math.round((now - start!) / 1000));
      reported = false;
      start = undefined;
    }
  };
}

export function observeMedia(
  track: MediaStreamTrack,
  report: (seconds?: number) => void,
  unavailable: () => void,
) {
  const stream = new MediaStream([track]);
  let sample: () => boolean | undefined;
  let release = () => {};
  if (track.kind === "video") {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    void video.play().catch(() => { if (video.srcObject) unavailable(); });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) unavailable();
    sample = () => {
      if (!context || video.readyState < 2) return;
      context.drawImage(video, 0, 0, 16, 16);
      const pixels = context.getImageData(0, 0, 16, 16).data;
      let light = 0;
      for (let i = 0; i < pixels.length; i += 4)
        light += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
      return light / 256 < 22;
    };
    release = () => { video.pause(); video.srcObject = null; };
  } else {
    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    source.connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    let active = true;
    void context.resume().catch(() => { if (active) unavailable(); });
    sample = () => {
      if (context.state !== "running") return;
      analyser.getFloatTimeDomainData(data);
      return data.reduce((sum, value) => sum + value * value, 0) / data.length < 0.00001;
    };
    release = () => { active = false; source.disconnect(); void context.close(); };
  }
  const update = sustainedSignal(report);
  const timer = window.setInterval(() => {
    if (track.muted || !track.enabled || track.readyState !== "live" || document.hidden) return;
    try {
      const value = sample();
      if (value !== undefined) update(value, performance.now());
    } catch {
      clearInterval(timer);
      unavailable();
    }
  }, 1000);
  return () => { clearInterval(timer); release(); };
}
