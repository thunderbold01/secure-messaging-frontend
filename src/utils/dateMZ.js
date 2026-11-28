const MZ_TIME_ZONE = 'Africa/Maputo';

export function formatMZTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('pt-PT', {
    timeZone: MZ_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatMZLongDate(value = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-PT', {
    timeZone: MZ_TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function mzLocalToISO(value) {
  if (!value) return null;
  const normalized = value.length === 16 ? `${value}:00` : value;
  const date = new Date(`${normalized}+02:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
