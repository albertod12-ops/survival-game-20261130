// Screen names and the small text helpers the HUD and overlays share.

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** Short survival tip shown on the title screen's rotating line. */
export function tipFor(day) {
  const tips = [
    'Chop trees before dark — walls need wood.',
    'A campfire is warmth, light and safety in one.',
    'Wolves circle the fire. Spikes punish them for it.',
    'Berries are food. Meat from wolves is better food.',
    'Rain makes fires burn low. Build a second one.',
  ];
  return tips[(day - 1) % tips.length];
}
