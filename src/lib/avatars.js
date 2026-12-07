// Kingdom-style avatars: royal emblems that sit on a gold-rimmed medallion.
export const AVATARS = ['👑', '🐅', '🐘', '🐟', '🐂', '🐎', '⚔️', '🛡️', '🏹', '🔱', '🪷', '🦚', '🦁', '🏛️', '🚩', '☸️'];
const TINTS = ['#8e2330', '#2456a8', '#1f7a45', '#6b3a9c', '#a8651a', '#3a3a48'];
export const tintFor = a => TINTS[Math.max(0, AVATARS.indexOf(a)) % TINTS.length];
