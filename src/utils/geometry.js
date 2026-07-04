export const GRID_SIZE = 20;

export function snap(value, enabled) {
  return enabled ? Math.round(value / GRID_SIZE) * GRID_SIZE : value;
}
