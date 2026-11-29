import { useRef, useState } from "react";

export default function Player({ originalUrl, processed, rendering }) {
  const [mode, setMode] = useState("processed");
  const audioRef = useRef(null);
  const resume = useRef({ time: 0, playing: false });

  const src = mode === "original" ? originalUrl : processed?.url;

  // Switching A/B keeps your position and keeps playing if it was playing
  function switchTo(next) {
    const a = audioRef.current;
    if (a) resume.current = { time: a.currentTime, playing: !a.paused };
    setMode(next);
  }

  function onLoaded() {
    const a = audioRef.current;
    const { time, playing } = resume.current;
    if (time && Number.isFinite(a.duration)) a.currentTime = Math.min(time, a.duration);
    if (playing) a.play().catch(() => {});
    resume.current = { time: 0, playing: false };
  }

  function download() {
    if (!processed || rendering) return;
    const a = document.createElement("a");
    a.href = processed.url;
    a.download = "voice-changed.wav";
    a.click();
  }

  return (
    <section className="panel">
      <div className="row">
        <button className={mode === "original" ? "active" : ""} onClick={() => switchTo("original")}>
          Original
        </button>
        <button className={mode === "processed" ? "active" : ""} onClick={() => switchTo("processed")}>
          Processed
        </button>
        <button onClick={download} disabled={!processed || rendering}>
          Download WAV
        </button>
        <span className="muted">
          {rendering ? "Rendering…" : processed ? `Processed: ${processed.duration.toFixed(1)} s` : ""}
        </span>
      </div>
      {src ? (
        <audio ref={audioRef} controls src={src} onLoadedMetadata={onLoaded} style={{ marginTop: 16 }} />
      ) : (
        <p className="muted">Rendering…</p>
      )}
    </section>
  );
}