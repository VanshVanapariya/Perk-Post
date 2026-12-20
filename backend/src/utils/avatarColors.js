// Curated high-contrast avatar colors aligned with the PerkPost design tokens
const AVATAR_COLORS = [
  '#3B5BDB', // Cobalt Indigo
  '#0C8599', // Deep Cyan
  '#2B8A3E', // Forest Green
  '#C2255C', // Berry Rose
  '#D9480F', // Burnt Coral
  '#5F3DC4', // Royal Violet
  '#1864AB', // Ocean Blue
  '#862E9C', // Plum
];

/**
 * Pick a deterministic avatar color for a given username.
 * @param {string} username
 * @returns {string} Hex color string
 */
function pickAvatarColor(username = '') {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[Math.abs(hash)];
}

module.exports = { AVATAR_COLORS, pickAvatarColor };
