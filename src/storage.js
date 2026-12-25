const KEY = 'x-tris';

export function loadRecords() {
  try {
    const { highScore, highestLevel, muted } = JSON.parse(localStorage.getItem(KEY)) ?? {};
    return { highScore: Number(highScore) || 0, highestLevel: Number(highestLevel) || 1, muted: muted === true };
  } catch {
    return { highScore: 0, highestLevel: 1, muted: false };
  }
}

export function saveRecords(records) {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
  } catch {
    // Storage can be blocked. The game still works, it just forgets the record.
  }
}
