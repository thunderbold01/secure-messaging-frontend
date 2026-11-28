export function safeDuration(value) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function audioProgress(currentTime, duration) {
  const current = Number.isFinite(currentTime) && currentTime > 0 ? currentTime : 0;
  const total = safeDuration(duration);
  if (!total) return 0;
  return Math.min(100, Math.max(0, (current / total) * 100));
}

export function formatAudioTime(value) {
  const seconds = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}
