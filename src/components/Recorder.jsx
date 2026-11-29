export default function Recorder({ status, error, onRecord, onStop, onFile }) {
    return (
      <section className="panel">
        <div className="row">
          {status !== "recording" ? (
            <button onClick={onRecord}>Record</button>
          ) : (
            <button className="active" onClick={onStop}>Stop</button>
          )}
          <label className="upload">
            Upload audio
            <input type="file" accept="audio/*" onChange={onFile} hidden />
          </label>
          <span className="muted">
            {status === "recording"
              ? "Recording… (stops automatically at 2:00)"
              : "Audio stays on your device."}
          </span>
        </div>
        {error && <p className="muted">{error}</p>}
      </section>
    );
  }