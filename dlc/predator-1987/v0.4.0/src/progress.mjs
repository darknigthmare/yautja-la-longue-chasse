/** Keep the 16/12 historical chapter indices unchanged. Arrival has its own branch. */
export function freshProgress() {
  return { human: { unlocked: 0, completed: [] }, predator: { unlocked: 0, completed: [] },
    arrival: { unlocked: 0, completed: [] }, intel: [], mastery: {}, trophies: [], trapCraft: {}, totalPlaySeconds: 0 };
}

export function migrateProgress(raw) {
  const result = freshProgress();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const key of ['human', 'predator', 'arrival']) {
    const branch = raw[key];
    if (branch && typeof branch === 'object') {
      const max = key === 'human' ? 15 : key === 'predator' ? 11 : 1;
      result[key].unlocked = Math.max(0, Math.min(max, Math.floor(Number(branch.unlocked) || 0)));
      result[key].completed = [...new Set((Array.isArray(branch.completed) ? branch.completed : []).filter(id => typeof id === 'string'))];
    }
  }
  for (const key of ['intel', 'trophies']) result[key] = [...new Set((Array.isArray(raw[key]) ? raw[key] : []).filter(id => typeof id === 'string'))];
  for (const key of ['mastery', 'trapCraft']) if (raw[key] && typeof raw[key] === 'object' && !Array.isArray(raw[key])) result[key] = { ...raw[key] };
  result.totalPlaySeconds = Number.isFinite(raw.totalPlaySeconds) && raw.totalPlaySeconds >= 0 ? raw.totalPlaySeconds : 0;
  return result;
}

export function readProgress(storage) {
  // A damaged newest key must not hide an intact older campaign.
  for (const key of ['yautja.predator1987.v04', 'yautja.predator1987.v03', 'yautja.predator1987.v02', 'yautja.predator1987.v01']) {
    try { const text = storage.getItem(key); if (text) { const raw = JSON.parse(text); if (raw && typeof raw === 'object' && !Array.isArray(raw)) return migrateProgress(raw); } } catch { /* Continue to the next version. */ }
  }
  return freshProgress();
}
