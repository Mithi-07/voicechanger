import { RANGES } from "../audio/processor.js";
import { shiftedPitch } from "../audio/analyzer.js";

const sign = (v) => (v > 0 ? "+" : "");
const db = (v) => `${sign(v)}${v.toFixed(1)} dB`;
const pct = (v) => `${Math.round(v * 100)}%`;

const GROUPS = [
  {
    title: "Pitch & speed",
    controls: [
      { key: "pitch", label: "Pitch", step: 0.1, fmt: (v) => `${sign(v)}${v.toFixed(1)} st` },
      { key: "tempo", label: "Speed", step: 0.01, fmt: (v) => `${v.toFixed(2)}×` },
    ],
  },
  {
    title: "Tone",
    controls: [
      { key: "bass", label: "Bass (120 Hz)", step: 0.5, fmt: db },
      { key: "warmth", label: "Warmth (300 Hz)", step: 0.5, fmt: db },
      { key: "presence", label: "Presence (3 kHz)", step: 0.5, fmt: db },
      { key: "brightness", label: "Brightness (8 kHz)", step: 0.5, fmt: db },
    ],
  },
  {
    title: "Dynamics",
    controls: [
      { key: "compression", label: "Compression", step: 0.01, fmt: pct },
      { key: "reverb", label: "Reverb", step: 0.01, fmt: pct },
      { key: "gain", label: "Volume", step: 0.5, fmt: db },
    ],
  },
];

export default function OptionsPanel({ params, onChange, onReset, profile }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Options</h2>
        <button onClick={onReset}>Reset</button>
      </div>

      {GROUPS.map((group) => (
        <div className="group" key={group.title}>
          <h3>{group.title}</h3>
          {group.controls.map((c) => {
            const [min, max] = RANGES[c.key];
            const value = params[c.key];
            const hint =
              c.key === "pitch" && profile?.hasVoice
                ? ` · ≈ ${shiftedPitch(profile.medianF0, value)} Hz`
                : "";
            return (
              <label className="control" key={c.key}>
                <span className="control-head">
                  <span>{c.label}</span>
                  <span className="muted">{c.fmt(value)}{hint}</span>
                </span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={c.step}
                  value={value}
                  onChange={(e) => onChange(c.key, parseFloat(e.target.value))}
                />
              </label>
            );
          })}
        </div>
      ))}
    </section>
  );
}