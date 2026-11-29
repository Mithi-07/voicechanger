// Built-in presets: read-only, formal and engaging.
// Values are relative changes, so they suit any voice. Tune them by ear.
export const DEFAULT_PRESETS = [
    {
      id: "formal-broadcast",
      name: "Formal Broadcast",
      locked: true,
      params: { pitch: -1.5, tempo: 0.97, bass: 2, warmth: 1, presence: 3, brightness: 0, compression: 0.6, reverb: 0, gain: 0 },
    },
    {
      id: "engaging-narrator",
      name: "Engaging Narrator",
      locked: true,
      params: { pitch: -0.5, tempo: 1.0, bass: 1, warmth: 2, presence: 4, brightness: 1, compression: 0.5, reverb: 0.05, gain: 0 },
    },
    {
      id: "confident-presenter",
      name: "Confident Presenter",
      locked: true,
      params: { pitch: -2, tempo: 0.98, bass: 3, warmth: 0, presence: 3, brightness: 1, compression: 0.7, reverb: 0, gain: 0 },
    },
  ];