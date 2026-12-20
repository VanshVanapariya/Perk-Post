/**
 * Format an ISO timestamp into a crisp readable date/time string,
 * e.g. "Sun, 20 Dec, 2026 · 12:38 pm".
 */
export function formatPostTimestamp(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const datePart = date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const timePart = date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  return `${datePart} · ${timePart}`;
}

/**
 * Format a compact relative time for comments (e.g. "just now", "5m", "2h", "3d").
 */
export function formatCompactTime(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d`;

  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/**
 * Get up to 2 uppercase initials from a username.
 */
export function getInitials(username = '?') {
  const cleaned = username.replace(/[^a-zA-Z0-9_]/g, '').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split('_').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
