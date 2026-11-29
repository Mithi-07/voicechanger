import { useState } from "react";

export default function PresetList({
  builtIn, userPresets, activeId, max, error,
  onApply, onSave, onRename, onDelete,
}) {
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");
  const full = userPresets.length >= max;

  function submitSave(e) {
    e.preventDefault();
    if (onSave(name)) setName("");
  }

  function startEdit(p) {
    setEditingId(p.id);
    setDraft(p.name);
  }

  function submitEdit(e) {
    e.preventDefault();
    if (onRename(editingId, draft)) setEditingId(null);
  }

  return (
    <section className="panel">
      <h2>Presets</h2>

      <div className="group">
        <h3>Built-in</h3>
        <ul className="presets">
          {builtIn.map((p) => (
            <li key={p.id}>
              <button
                className={`preset ${p.id === activeId ? "active" : ""}`}
                onClick={() => onApply(p)}
              >
                {p.name}
              </button>
              <span className="muted">built-in</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="group">
        <h3>Yours ({userPresets.length}/{max})</h3>
        {userPresets.length === 0 && <p className="muted">No saved presets yet.</p>}
        <ul className="presets">
          {userPresets.map((p) => (
            <li key={p.id}>
              {editingId === p.id ? (
                <form className="row grow" onSubmit={submitEdit}>
                  <input
                    className="text"
                    value={draft}
                    maxLength={24}
                    autoFocus
                    aria-label="Preset name"
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button type="submit">Save</button>
                  <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
                </form>
              ) : (
                <>
                  <button
                    className={`preset ${p.id === activeId ? "active" : ""}`}
                    onClick={() => onApply(p)}
                  >
                    {p.name}
                  </button>
                  <button onClick={() => startEdit(p)}>Rename</button>
                  <button onClick={() => onDelete(p.id)}>Delete</button>
                </>
              )}
            </li>
          ))}
        </ul>

        <form className="row" onSubmit={submitSave}>
          <input
            className="text"
            placeholder="Name your current settings"
            value={name}
            maxLength={24}
            disabled={full}
            aria-label="New preset name"
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" disabled={full || !name.trim()}>Save current settings</button>
        </form>
        {full && <p className="muted">Limit reached ({max}/{max}). Delete a preset to save a new one.</p>}
        {error && <p className="muted">{error}</p>}
      </div>
    </section>
  );
}