import { clampParams } from "../audio/processor.js";

const KEY = "vc_user_presets";
export const MAX_USER_PRESETS = 5;
const NAME_MAX = 24;

const cleanName = (n) => String(n ?? "").trim().slice(0, NAME_MAX);

// Reads saved presets and repairs anything corrupted or out of range
function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((p) => p && typeof p.id === "string" && typeof p.name === "string")
      .slice(0, MAX_USER_PRESETS)
      .map((p) => ({ id: p.id, name: cleanName(p.name) || "Preset", params: clampParams(p.params) }));
  } catch {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    throw new Error("Could not save in this browser (storage is blocked or full).");
  }
  return list;
}

export const loadUserPresets = read;

export function saveUserPreset(name, params) {
  const list = read();
  const clean = cleanName(name);
  if (!clean) throw new Error("Give the preset a name.");
  if (list.length >= MAX_USER_PRESETS) {
    throw new Error("Limit reached: delete a preset to save a new one.");
  }
  return write([...list, { id: crypto.randomUUID(), name: clean, params: clampParams(params) }]);
}

export function renameUserPreset(id, name) {
  const clean = cleanName(name);
  if (!clean) throw new Error("Give the preset a name.");
  return write(read().map((p) => (p.id === id ? { ...p, name: clean } : p)));
}

export function deleteUserPreset(id) {
  return write(read().filter((p) => p.id !== id));
}

// True when the current slider values match a preset (used to highlight it)
export function sameParams(a, b) {
  const x = clampParams(a);
  const y = clampParams(b);
  return Object.keys(x).every((k) => Math.abs(x[k] - y[k]) < 1e-6);
}