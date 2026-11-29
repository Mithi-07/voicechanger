export default function VoiceProfile({ profile }) {
    if (!profile) return null;
  
    if (!profile.hasVoice) {
      return (
        <section className="panel">
          <h2>Voice profile</h2>
          <p className="muted">
            No clear voice detected. Try recording closer to the mic in a quiet room.
          </p>
        </section>
      );
    }
  
    const rows = [
      ["Average pitch", `${profile.medianF0} Hz`],
      ["Pitch range", `${profile.f0Low}–${profile.f0High} Hz`],
      ["Loudness", `${profile.loudnessDb} dBFS`],
      ["Dynamic range", `${profile.dynamicRangeDb} dB`],
      ["Brightness", `${profile.brightnessHz} Hz`],
      [
        "Speaking rate (approx.)",
        profile.syllablesPerSec ? `${profile.syllablesPerSec.toFixed(1)} syl/s` : "n/a",
      ],
    ];
  
    return (
      <section className="panel">
        <h2>Voice profile</h2>
        <dl className="profile">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }