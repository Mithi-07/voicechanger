import { useEffect, useRef, useState } from "react";
import { startRecording } from "./audio/recorder.js";
import { decodeBlob } from "./audio/decode.js";
import { analyze } from "./audio/analyzer.js";
import { render, NEUTRAL, clampParams } from "./audio/processor.js";
import { audioBufferToWav } from "./audio/wav.js";
import { DEFAULT_PRESETS } from "./presets/defaultPresets.js";
import {
  MAX_USER_PRESETS, loadUserPresets, saveUserPreset,
  renameUserPreset, deleteUserPreset, sameParams,
} from "./presets/presetStore.js";
import Recorder from "./components/Recorder.jsx";
import Waveform from "./components/Waveform.jsx";
import VoiceProfile from "./components/VoiceProfile.jsx";
import PresetList from "./components/PresetList.jsx";
import OptionsPanel from "./components/OptionsPanel.jsx";
import Player from "./components/Player.jsx";

export default function App() {
  const [status, setStatus] = useState("idle"); // idle | recording | ready
  const [buffer, setBuffer] = useState(null);
  const [profile, setProfile] = useState(null);
  const [url, setUrl] = useState(null);
  const [params, setParams] = useState(NEUTRAL);
  const [processed, setProcessed] = useState(null); // { url, duration }
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState("");
  const [userPresets, setUserPresets] = useState(loadUserPresets);
  const [presetError, setPresetError] = useState("");
  const session = useRef(null);
  const capTimer = useRef(null);

  // Highlight a preset while the sliders still match it exactly
  const activeId = [...DEFAULT_PRESETS, ...userPresets].find((p) =>
    sameParams(p.params, params)
  )?.id;

  // Free old object URLs when they are replaced
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => { if (processed) URL.revokeObjectURL(processed.url); }, [processed]);

  // Re-render 300 ms after the last change
  useEffect(() => {
    if (!buffer) return;
    let cancelled = false;
    setRendering(true);
    const timer = setTimeout(async () => {
      try {
        const out = await render(buffer, params);
        if (cancelled) return;
        setProcessed({
          url: URL.createObjectURL(audioBufferToWav(out)),
          duration: out.duration,
        });
        setError("");
      } catch (e) {
        console.error(e);
        if (!cancelled) setError("Could not apply those settings.");
      } finally {
        if (!cancelled) setRendering(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [buffer, params]);

  async function loadAudio(blob) {
    const decoded = await decodeBlob(blob);
    setUrl(URL.createObjectURL(blob));
    setBuffer(decoded);
    setProfile(analyze(decoded));
    setParams(NEUTRAL);
    setProcessed(null);
    setStatus("ready");
  }

  async function handleRecord() {
    setError("");
    try {
      session.current = await startRecording();
      setStatus("recording");
      capTimer.current = setTimeout(handleStop, 120000); // auto-stop at 2 min
    } catch {
      setError("Microphone unavailable. Check permissions and try again.");
    }
  }

  async function handleStop() {
    clearTimeout(capTimer.current);
    session.current.stop();
    const blob = await session.current.done;
    try {
      await loadAudio(blob);
    } catch {
      setError("Could not read that recording. Please try again.");
      setStatus("idle");
    }
  }

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      await loadAudio(file);
    } catch {
      setError("Could not read that file. Try a WAV or MP3.");
    }
    e.target.value = ""; // lets you pick the same file again
  }

  const setParam = (key, value) => setParams((p) => ({ ...p, [key]: value }));
  const applyPreset = (preset) => setParams(clampParams(preset.params));

  // Runs a preset-store action; returns true on success so the UI can clear its input
  function runPresetAction(action) {
    try {
      setUserPresets(action());
      setPresetError("");
      return true;
    } catch (e) {
      setPresetError(e.message);
      return false;
    }
  }

  return (
    <main className="app">
      <h1>Voice Changer</h1>

      <Recorder
        status={status}
        error={error}
        onRecord={handleRecord}
        onStop={handleStop}
        onFile={handleFile}
      />

      {status === "ready" && (
        <>
          <section className="panel">
            <Waveform buffer={buffer} />
            <p className="muted">{buffer.duration.toFixed(1)} s</p>
          </section>
          <VoiceProfile profile={profile} />
          <PresetList
            builtIn={DEFAULT_PRESETS}
            userPresets={userPresets}
            activeId={activeId}
            max={MAX_USER_PRESETS}
            error={presetError}
            onApply={applyPreset}
            onSave={(name) => runPresetAction(() => saveUserPreset(name, params))}
            onRename={(id, name) => runPresetAction(() => renameUserPreset(id, name))}
            onDelete={(id) => runPresetAction(() => deleteUserPreset(id))}
          />
          <OptionsPanel
            params={params}
            onChange={setParam}
            onReset={() => setParams(NEUTRAL)}
            profile={profile}
          />
          <Player originalUrl={url} processed={processed} rendering={rendering} />
        </>
      )}
    </main>
  );
}