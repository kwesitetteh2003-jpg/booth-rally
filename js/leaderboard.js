const KEY = "booth-rally-leaderboard-v1";
const LIMIT = 8;

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readBoard() {
  const store = storage();
  if (!store) return [];
  try {
    const raw = JSON.parse(store.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((row) => row && typeof row.score === "number") : [];
  } catch {
    return [];
  }
}

export function writeBoard(rows) {
  const store = storage();
  if (!store) return rows;
  const next = rows
    .slice()
    .sort((a, b) => b.score - a.score || b.holds - a.holds || a.at - b.at)
    .slice(0, LIMIT);
  store.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("booth-rally-board"));
  return next;
}

export function submitScore(entry) {
  const row = {
    name: String(entry.name || "FAN").slice(0, 12).toUpperCase(),
    score: Math.max(0, Math.round(entry.score || 0)),
    holds: Math.max(0, Math.round(entry.holds || 0)),
    bestCombo: Math.max(0, Math.round(entry.bestCombo || 0)),
    rank: entry.rank || "Yard Rookie",
    at: entry.at || Date.now(),
  };
  const board = writeBoard([...readBoard(), row]);
  return { board, row };
}

export function clearBoard() {
  const store = storage();
  if (store) store.removeItem(KEY);
  window.dispatchEvent(new CustomEvent("booth-rally-board"));
}

export function onBoardChange(handler) {
  const listener = () => handler(readBoard());
  window.addEventListener("storage", listener);
  window.addEventListener("booth-rally-board", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("booth-rally-board", listener);
  };
}
