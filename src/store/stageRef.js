// Mutable, non-reactive handle to the live Konva Stage instance so components
// outside the canvas tree (TopBar export button, etc.) can reach it without
// pushing a non-serializable node into the zustand store.
export const stageRef = { current: null };
